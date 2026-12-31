import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { functionPost, stackFromEnv } from '../../harness/live-stack.ts';
import { seedFileProject } from '../req-032/_files.ts';
import { reserveSettings } from '../../../../supabase/functions/_shared/discovery-metering.ts';

const CREDIT = 25_000_000;
const SPEND = 1_250_000;
const MOVE = 10_000_000;
const BACK = 3_000_000;
const HOLD = 100_000;

function sqlState(error: unknown): string {
  const carrier = error as Record<string, unknown> | null;
  for (const field of ['errno', 'errcode', 'code'] as const) {
    const value = carrier?.[field];
    if (typeof value === 'string' && /^[0-9A-Z]{5}$/.test(value)) return value;
  }
  return '';
}

async function refusal(run: () => Promise<unknown>): Promise<string> {
  try {
    await run();
  } catch (error) {
    return sqlState(error);
  }
  return 'accepted';
}

atTest('AT-007.45', 'a platform credit tops up the NGO donation credit, the NGO moves money into and out of project credit, and a reply spend lowers only that project', { timeoutMs: { integration: 120_000 } }, {
  loop: async () => { throw new AtPending('AT-007.45', 'sut-missing', 'The loop tier has no database to hold the fuel ledger.'); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const adminEmail = w.email('admin');
    await sut.organizations.provisionPlatformAdmin(adminEmail);
    const seed = await seedFileProject(stack, sut.needs, w.email('ngo'));
    const { sql } = seed;
    try {
      const [admin] = await sql`select id from auth.users where email = ${adminEmail}` as { id: string }[];
      const adminId = admin.id;
      const orgId = seed.ngo.organizationId;
      const projectA = seed.projectId;
      const second = await sut.needs.startNeed(seed.ngo.session, { organizationId: orgId, title: 'Food bank delivery routes', description: 'Plan delivery routes for the food bank drivers.' });
      if (!second.ok) throw new Error(second.reason);
      const projectB = second.need.projectId;
      const json = (value: unknown) => (typeof value === 'string' ? JSON.parse(value) : value) as Record<string, unknown>;
      const projectCredit = async (projectId: string) => {
        const [row] = await sql`select public.project_fuel_available_micros(${projectId}::uuid)::text as credit` as { credit: string }[];
        return Number(row.credit);
      };
      const donationCredit = async () => {
        const [row] = await sql`select public.org_donation_credit_micros(${orgId}::uuid)::text as credit` as { credit: string }[];
        return Number(row.credit);
      };
      const allocate = (account: string, projectId: string, amount: number) =>
        sql`select public.allocate_project_credit(${account}::uuid, ${projectId}::uuid, ${amount}::bigint) as result` as Promise<{ result: unknown }[]>;
      expect(await donationCredit(), 'before any credit the NGO has no donation credit').toBe(0);
      expect(await projectCredit(projectA), 'before any credit the project has no credit').toBe(0);

      const [granted] = await sql`select public.grant_platform_credit(${adminId}::uuid, ${orgId}::uuid, ${CREDIT}::bigint, 'pilot credit from ai4good') as result` as { result: unknown }[];
      expect(json(granted.result)).toMatchObject({ org_id: orgId, amount_micros: CREDIT, donation_credit_micros: CREDIT });
      expect(await donationCredit(), 'the platform credit raises the donation credit').toBe(CREDIT);
      expect(await projectCredit(projectA), 'the platform credit leaves project A at zero').toBe(0);
      expect(await projectCredit(projectB), 'the platform credit leaves project B at zero').toBe(0);

      const [moved] = await allocate(seed.ngo.accountId, projectA, MOVE);
      expect(json(moved.result)).toMatchObject({ project_id: projectA, amount_micros: MOVE, donation_credit_micros: CREDIT - MOVE, project_credit_micros: MOVE });
      expect(await donationCredit(), 'moving money into project A lowers the donation credit').toBe(CREDIT - MOVE);
      expect(await projectCredit(projectA), 'project A holds the money moved').toBe(MOVE);
      expect(await projectCredit(projectB), 'project B still holds nothing').toBe(0);

      const loaded = await functionPost(stack, 'discovery-conversation', { projectId: projectA }, seed.bearer);
      expect(loaded.status, JSON.stringify(loaded.json)).toBe(200);
      expect((loaded.json.usage as { availableMicros: number }).availableMicros, 'the planning chat of project A shows its project credit').toBe(MOVE);

      const turn = (seq: number, status: 'open' | 'settled') =>
        sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day, user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, opened_at, settled_at)
          values (${projectA}::uuid, ${orgId}::uuid, ${seq}, ${status}::public.discovery_turn_status, 'fuel', current_date, 'reply', '{}'::jsonb, 1000, ${HOLD}::bigint, 0, now(), ${status === 'settled' ? new Date() : null})
          returning id` as Promise<{ id: string }[]>;
      const [settled] = await turn(1, 'settled');
      expect(await refusal(() => sql`insert into public.fuel_ledger_entries (org_id, project_id, kind, amount_micros)
        values (${orgId}::uuid, ${projectA}::uuid, 'reply_spend', ${-SPEND}::bigint)`), 'a spend names the reply it pays for').toBe('23514');
      await sql`insert into public.fuel_ledger_entries (org_id, project_id, turn_id, kind, amount_micros)
        values (${orgId}::uuid, ${projectA}::uuid, ${settled.id}::uuid, 'reply_spend', ${-SPEND}::bigint)`;
      expect(await projectCredit(projectA), 'a reply spend lowers project A by its amount').toBe(MOVE - SPEND);
      expect(await projectCredit(projectB), 'a reply spend on A leaves project B alone').toBe(0);
      expect(await donationCredit(), 'a reply spend on A leaves the donation credit alone').toBe(CREDIT - MOVE);

      const [back] = await allocate(seed.ngo.accountId, projectA, -BACK);
      expect(json(back.result)).toMatchObject({ amount_micros: -BACK, donation_credit_micros: CREDIT - MOVE + BACK, project_credit_micros: MOVE - SPEND - BACK });
      expect(await projectCredit(projectA), 'moving money back lowers project A').toBe(MOVE - SPEND - BACK);
      expect(await donationCredit(), 'moving money back raises the donation credit').toBe(CREDIT - MOVE + BACK);

      await turn(2, 'open');
      const detail = async (run: () => Promise<unknown>) => {
        try {
          await run();
        } catch (error) {
          return `${sqlState(error)} ${String((error as { detail?: unknown }).detail ?? '')}`.trim();
        }
        return 'accepted';
      };
      expect(await detail(() => allocate(seed.ngo.accountId, projectA, CREDIT - MOVE + BACK + 1)), 'moving more than the donation credit holds is refused').toBe('22023 insufficient-donation-credit');
      expect(await detail(() => allocate(seed.ngo.accountId, projectA, -(MOVE - SPEND - BACK))), 'moving back money that an open reply holds is refused').toBe('22023 insufficient-project-credit');
      expect(await refusal(() => allocate(seed.ngo.accountId, projectA, 0)), 'a zero move is refused').toBe('22023');
      expect(await detail(() => allocate(seed.ngo.accountId, projectB, 1_000_000)), 'credit does not move into a draft that the NGO may still discard').toBe('22023 project-not-posted');
      const strangerEmail = w.email('stranger');
      await sut.needs.provisionVolunteer(strangerEmail);
      const [stranger] = await sql`select id from auth.users where email = ${strangerEmail}` as { id: string }[];
      expect(await detail(() => allocate(stranger.id, projectA, 1_000_000)), 'an account outside the NGO cannot move its credit').toBe('42501 not-an-admin');
      const other = await sut.needs.provisionNgo(w.email('other-ngo'), { emailVerified: true });
      expect(await detail(() => allocate(other.accountId, projectA, 1_000_000)), 'a member of another NGO cannot move this NGO credit').toBe('42501 not-an-admin');
      expect(await donationCredit(), 'the refused moves leave the donation credit as it was').toBe(CREDIT - MOVE + BACK);
      expect(await projectCredit(projectA), 'the refused moves leave project A as it was').toBe(MOVE - SPEND - BACK);

      const grant = (account: string, amount: number, reason: string) => () =>
        sql`select public.grant_platform_credit(${account}::uuid, ${orgId}::uuid, ${amount}::bigint, ${reason})`;
      expect(await refusal(grant(seed.ngo.accountId, CREDIT, 'not an admin')), 'an NGO account cannot grant credit').toBe('42501');
      expect(await refusal(grant(adminId, 0, 'zero')), 'a zero amount is refused').toBe('22023');
      expect(await refusal(grant(adminId, -SPEND, 'negative')), 'a negative amount is refused').toBe('22023');
      expect(await refusal(grant(adminId, CREDIT, '   ')), 'a blank reason is refused').toBe('22023');
      for (const blank of ['\t', '\n\n', '\u00a0']) {
        expect(await refusal(grant(adminId, CREDIT, blank)), `a reason of only ${JSON.stringify(blank)} is refused`).toBe('22023');
      }

      expect(await refusal(() => sql`update public.fuel_ledger_entries set amount_micros = amount_micros * 2 where org_id = ${orgId}::uuid`), 'a ledger row cannot be updated').toBe('42501');
      expect(await refusal(() => sql`delete from public.fuel_ledger_entries where org_id = ${orgId}::uuid`), 'a ledger row cannot be deleted').toBe('42501');
      expect(await refusal(() => sql`truncate public.fuel_ledger_entries`), 'the ledger cannot be truncated').toBe('42501');
      const [unpaid] = await turn(3, 'settled');
      expect(await refusal(() => sql`insert into public.fuel_ledger_entries (org_id, project_id, turn_id, kind, amount_micros)
        values (${other.organizationId}::uuid, ${projectA}::uuid, ${unpaid.id}::uuid, 'reply_spend', ${-SPEND}::bigint)`), 'a spend cannot charge another NGO for this project').toBe('23503');
      expect(await refusal(() => sql`insert into public.fuel_ledger_entries (org_id, project_id, turn_id, kind, amount_micros)
        values (${orgId}::uuid, ${projectB}::uuid, ${unpaid.id}::uuid, 'reply_spend', ${-SPEND}::bigint)`), 'a reply on project A cannot be charged to project B').toBe('23503');
      expect(await projectCredit(projectA), 'the refused writes leave project A as it was').toBe(MOVE - SPEND - BACK);
      expect(await donationCredit(), 'the refused writes leave the donation credit as it was').toBe(CREDIT - MOVE + BACK);
    } finally {
      await sql.close();
    }
  },
  default: async () => { throw new AtPending('AT-007.45', 'sut-missing', 'The drill stack has not been configured.'); },
});

const PRICED_MODEL = 'gpt-6-luna';
const REPLY_REQUESTS = [
  { input: 60_000, cached: 0, output: 3_000 },
  { input: 60_000, cached: 50_000, output: 4_000 },
  { input: 12_345, cached: 0, output: 1 },
  { input: 200_000, cached: 150_000, output: 1_000 },
  { input: 272_000, cached: 272_000, output: 0 },
  { input: 272_001, cached: 0, output: 0 },
];
const REPLY_COST = 76_356;

atTest('AT-007.46', 'a paid planning-chat reply settles at its priced usage and lowers its project credit by that amount', { timeoutMs: { integration: 120_000 } }, {
  loop: async () => { throw new AtPending('AT-007.46', 'sut-missing', 'The loop tier has no database to hold the fuel ledger.'); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const adminEmail = w.email('admin');
    await sut.organizations.provisionPlatformAdmin(adminEmail);
    const seed = await seedFileProject(stack, sut.needs, w.email('ngo'));
    const { sql } = seed;
    try {
      const [admin] = await sql`select id from auth.users where email = ${adminEmail}` as { id: string }[];
      const orgId = seed.ngo.organizationId;
      const projectId = seed.projectId;
      await sql`select public.grant_platform_credit(${admin.id}::uuid, ${orgId}::uuid, ${CREDIT}::bigint, 'pilot credit from ai4good')`;
      await sql`select public.allocate_project_credit(${seed.ngo.accountId}::uuid, ${projectId}::uuid, ${MOVE}::bigint)`;
      await sql`insert into public.discovery_spend (org_id, utc_day, spent, granted)
        values (${orgId}::uuid, (clock_timestamp() at time zone 'utc')::date, 10, 10)
        on conflict (org_id, utc_day) do update set spent = excluded.granted`;
      const projectCredit = async () => {
        const [row] = await sql`select public.project_fuel_available_micros(${projectId}::uuid)::text as credit` as { credit: string }[];
        return Number(row.credit);
      };
      const reserve = (model: string) => sql`select public.discovery_turn_reserve(${seed.ngo.accountId}::uuid, ${orgId}::uuid, ${projectId}::uuid,
        'Which deadlines matter most?', ${JSON.stringify({ ...reserveSettings(), mode: 'answer', expected_charge: 'paid', model,
          user_message_id: crypto.randomUUID(), assistant_message_id: crypto.randomUUID(), answers: [] })}::text::jsonb) as value` as Promise<{ value: { turn: { id: string; billing: string } } }[]>;

      const [reserved] = await reserve(PRICED_MODEL);
      const turn = reserved.value.turn;
      expect(turn.billing, 'with the free replies of today used up, the reply is paid from project credit').toBe('fuel');
      expect(await projectCredit(), 'an open paid reply does not spend credit yet').toBe(MOVE);

      await sql`select public.discovery_turn_settle(${seed.ngo.accountId}::uuid, ${turn.id}::uuid, 'completed', 'Which funder deadline comes first?',
        132345, 4096, 'end_turn', ${PRICED_MODEL},
        ${JSON.stringify({ replyContract: true, ui: { id: crypto.randomUUID(), role: 'assistant', parts: [{ type: 'text', text: 'Which funder deadline comes first?' }] }, document: null })}::text::jsonb, null,
        ${JSON.stringify(REPLY_REQUESTS)}::text::jsonb)`;
      const [settled] = await sql`select status, actual_micros::text as actual from public.discovery_turns where id = ${turn.id}::uuid` as { status: string; actual: string }[];
      expect(settled, 'each model request of the paid reply is priced on its own rate card, cached input at the cache rate, all output counted').toEqual({ status: 'settled', actual: String(REPLY_COST) });
      const spends = await sql`select amount_micros::text as amount from public.fuel_ledger_entries where turn_id = ${turn.id}::uuid and kind = 'reply_spend'` as { amount: string }[];
      expect(spends.map((row) => row.amount), 'the ledger holds one spend for the reply').toEqual([String(-REPLY_COST)]);
      expect(await projectCredit(), 'the project credit falls by the reply cost').toBe(MOVE - REPLY_COST);
      expect(await refusal(() => reserve('a-model-with-no-rate')), 'a paid reply on a model with no rate is refused before the model is called').toBe('22023');
      const [unmetered] = await reserve(PRICED_MODEL);
      await sql`select public.discovery_turn_settle(${seed.ngo.accountId}::uuid, ${unmetered.value.turn.id}::uuid, 'completed', 'Which funder deadline comes first?',
        132345, 4096, 'end_turn', ${PRICED_MODEL},
        ${JSON.stringify({ replyContract: true, ui: { id: crypto.randomUUID(), role: 'assistant', parts: [{ type: 'text', text: 'Which funder deadline comes first?' }] }, document: null })}::text::jsonb, null, null)`;
      const [refused] = await sql`select status from public.discovery_turns where id = ${unmetered.value.turn.id}::uuid` as { status: string }[];
      expect(refused.status, 'a paid reply settled without its per-request usage fails instead of costing nothing').toBe('failed');
      expect(await projectCredit(), 'the failed reply spends no credit').toBe(MOVE - REPLY_COST);

      const sent = await functionPost(stack, 'discovery-message', { organizationId: orgId, projectId, mode: 'answer', message: 'Our two staff miss funder reporting deadlines.',
        userMessageId: crypto.randomUUID(), answers: [], expectedCharge: 'paid' }, await seed.freshBearer());
      expect(sent.json.ok, JSON.stringify(sent.json)).toBe(true);
      const [live] = await sql`select t.billing::text as billing, t.actual_micros::text as actual, e.amount_micros::text as spend
        from public.discovery_turns t join public.fuel_ledger_entries e on e.turn_id = t.id and e.kind = 'reply_spend'
        where t.project_id = ${projectId}::uuid and t.status = 'settled' and t.id <> ${turn.id}::uuid` as { billing: string; actual: string; spend: string }[];
      expect(live.billing, 'the planning chat sends a paid reply').toBe('fuel');
      expect(Number(live.actual), 'a real paid reply costs more than nothing').toBeGreaterThan(0);
      expect(Number(live.spend), 'its ledger spend is its cost').toBe(-Number(live.actual));
      expect(await projectCredit(), 'the project credit falls by both replies').toBe(MOVE - REPLY_COST - Number(live.actual));
    } finally {
      await sql.close();
    }
  },
  default: async () => { throw new AtPending('AT-007.46', 'sut-missing', 'The drill stack has not been configured.'); },
});
