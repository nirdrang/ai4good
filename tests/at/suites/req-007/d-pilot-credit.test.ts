import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { functionPost, stackFromEnv } from '../../harness/live-stack.ts';
import { seedFileProject } from '../req-032/_files.ts';

const CREDIT = 25_000_000;
const SPEND = 1_250_000;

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

atTest('AT-007.45', 'a pilot credit from ai4good is the NGO fuel on every project, and a reply spend lowers it', { timeoutMs: { integration: 120_000 } }, {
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
      const second = await sut.needs.startNeed(seed.ngo.session, { organizationId: orgId, title: 'Food bank delivery routes', description: 'Plan delivery routes for the food bank drivers.' });
      if (!second.ok) throw new Error(second.reason);
      const fuelOf = async (projectId: string) => {
        const [row] = await sql`select public.project_fuel_available_micros(${projectId}::uuid)::text as fuel` as { fuel: string }[];
        return Number(row.fuel);
      };
      expect(await fuelOf(seed.projectId), 'before any credit the project has no fuel').toBe(0);

      const [granted] = await sql`select public.grant_platform_credit(${adminId}::uuid, ${orgId}::uuid, ${CREDIT}::bigint, 'pilot credit from ai4good') as result` as { result: unknown }[];
      const result = (typeof granted.result === 'string' ? JSON.parse(granted.result) : granted.result) as Record<string, unknown>;
      expect(result).toMatchObject({ org_id: orgId, amount_micros: CREDIT, balance_micros: CREDIT });
      expect(await fuelOf(seed.projectId), 'the project reads the credit as its fuel').toBe(CREDIT);
      expect(await fuelOf(second.need.projectId), 'another project of the same NGO reads the same balance').toBe(CREDIT);

      const loaded = await functionPost(stack, 'discovery-conversation', { projectId: seed.projectId }, seed.bearer);
      expect(loaded.status, JSON.stringify(loaded.json)).toBe(200);
      expect((loaded.json.usage as { availableMicros: number }).availableMicros, 'the planning chat shows the credit to the NGO').toBe(CREDIT);

      await sql`insert into public.fuel_ledger_entries (org_id, project_id, kind, amount_micros)
        values (${orgId}::uuid, ${seed.projectId}::uuid, 'reply_spend', ${-SPEND}::bigint)`;
      expect(await fuelOf(seed.projectId), 'a reply spend lowers the fuel by its amount').toBe(CREDIT - SPEND);
      expect(await fuelOf(second.need.projectId), 'the spend lowers the shared NGO balance').toBe(CREDIT - SPEND);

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
      const other = await sut.needs.provisionNgo(w.email('other-ngo'), { emailVerified: true });
      expect(await refusal(() => sql`insert into public.fuel_ledger_entries (org_id, project_id, kind, amount_micros)
        values (${other.organizationId}::uuid, ${seed.projectId}::uuid, 'reply_spend', ${-SPEND}::bigint)`), 'a spend cannot charge another NGO for this project').toBe('23503');
      expect(await fuelOf(seed.projectId), 'the refused writes leave the balance as it was').toBe(CREDIT - SPEND);
    } finally {
      await sql.close();
    }
  },
  default: async () => { throw new AtPending('AT-007.45', 'sut-missing', 'The drill stack has not been configured.'); },
});
