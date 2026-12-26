import { expect } from 'vitest';
import { TAXONOMY } from '../../../../supabase/functions/_shared/notification-taxonomy.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { functionPost, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import type { NeedsSut, NgoActor } from '../req-003/_contract.ts';
import { bearer } from '../req-007/_match.ts';
import { atTest } from './_bind.ts';

const PAST_EVERY_DEADLINE_DAYS = 800;
const DAY_MS = 86_400_000;

const DEADLINE_EVENTS = [
  'abandonment.released', 'abandonment.reminder_14d', 'funding.deadline_expired', 'funding.pre_deadline_reminder',
];

function deadlineEvents(): string[] {
  return TAXONOMY.filter((row) => row.class === 'deadline').map((row) => row.event).sort();
}

async function scopedProject(stack: Stack, needs: NeedsSut, ngo: NgoActor) {
  const started = await needs.startNeed(ngo.session, {
    organizationId: ngo.organizationId, title: 'Shelter bed board', description: 'Show which shelter beds are free tonight.',
  });
  if (!started.ok) throw new Error(started.reason);
  const projectId = started.need.projectId;
  const submitted = await needs.submitNeed(ngo.session, { organizationId: ngo.organizationId, projectId });
  if (!submitted.ok) throw new Error(submitted.reason);
  const sql = sqlClient(stack);
  try {
    await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      values (${projectId}::uuid, 1, ${JSON.stringify(testOpening(started.need.description!).document)}::text::jsonb, ${ngo.accountId}::uuid)`;
    await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
      values (${projectId}::uuid, 1, ${ngo.accountId}::uuid, 'Dana Okonkwo', clock_timestamp(), '[]'::jsonb)`;
  } finally { await sql.close(); }
  return projectId;
}

async function observe(stack: Stack, needs: NeedsSut, ngo: NgoActor, ngoBearer: string, projectId: string) {
  const home = await functionPost(stack, 'project-intake', { organizationId: ngo.organizationId }, ngoBearer);
  const dashboard = await functionPost(stack, 'organization-dashboard', { organizationId: ngo.organizationId }, ngoBearer);
  const conversation = await functionPost(stack, 'discovery-conversation', { projectId }, ngoBearer);
  const need = await needs.readNeed(ngo.session, projectId);
  const page = await needs.publicProjectPage(projectId);
  const cards = await functionPost(stack, 'public-projects', {}, stack.anonKey);
  const card = (cards.json.cards as { id: string; state: string; postedAt: string }[]).find((row) => row.id === projectId);
  return {
    view: {
      home: home.status,
      listed: (home.json.projects as { id: string }[] | undefined)?.find((row) => row.id === projectId) ?? null,
      dashboard: dashboard.status,
      dashboardRow: (dashboard.json.projects as { projectId: string }[] | undefined)?.find((row) => row.projectId === projectId) ?? null,
      conversation: conversation.status,
      revision: (conversation.json.brief as { revision: number } | null)?.revision ?? null,
      confirmed: (conversation.json.confirmation as { revision: number } | null)?.revision ?? null,
      published: conversation.json.published ?? null,
      stage: need.ok ? need.value.need.stage : need.answer.status,
      page: page.ok ? page.page.status : page.answer.status,
      card: card?.state ?? null,
    },
    postedAt: card === undefined ? null : Date.parse(card.postedAt),
  };
}

async function outbox(stack: Stack, keys: string[]): Promise<string[]> {
  const sql = sqlClient(stack);
  try {
    const events = await sql`select id::text as id, event, payload::text || recipients::text as body
      from public.notification_events` as { id: string; event: string; body: string }[];
    const deliveries = await sql`select id::text as id, event, recipient_id::text as recipient
      from public.notification_deliveries` as { id: string; event: string; recipient: string }[];
    return [
      ...events.filter((row) => keys.some((key) => row.body.includes(key))).map((row) => `${row.event} ${row.id}`),
      ...deliveries.filter((row) => keys.includes(row.recipient)).map((row) => `${row.event} ${row.id}`),
    ].sort();
  } finally { await sql.close(); }
}

async function runTimeDrivenJobs(stack: Stack): Promise<void> {
  const sql = sqlClient(stack);
  try {
    await sql`do $$
      declare
        j record;
      begin
        if to_regclass('cron.job') is not null then
          for j in execute 'select command from cron.job order by jobid' loop
            execute j.command;
          end loop;
        end if;
        perform public.expire_volunteer_matches();
      end
    $$`;
  } finally { await sql.close(); }
}

async function ageWorld(stack: Stack, ids: { project: string; organization: string; account: string }, days: number): Promise<string[]> {
  const sql = sqlClient(stack);
  try {
    return await sql.begin(async (tx) => {
      await tx`create temp table aged (name text) on commit drop`;
      await tx`select set_config('at.aged_project', ${ids.project}, true), set_config('at.aged_org', ${ids.organization}, true),
        set_config('at.aged_account', ${ids.account}, true), set_config('at.aged_by', ${`${days} days`}, true)`;
      await tx`do $$
        declare
          t record;
          v_key text;
          v_id uuid;
          v_rows integer;
        begin
          for t in
            select c.table_name,
                   string_agg(format('%I = %I - $1', c.column_name, c.column_name), ', ') as sets,
                   array_agg(c.table_name || '.' || c.column_name order by c.column_name) as names,
                   exists (select 1 from information_schema.columns k where k.table_schema = 'public'
                     and k.table_name = c.table_name and k.column_name = 'project_id') as by_project,
                   exists (select 1 from information_schema.columns k where k.table_schema = 'public'
                     and k.table_name = c.table_name and k.column_name = 'org_id') as by_org,
                   exists (select 1 from information_schema.columns k where k.table_schema = 'public'
                     and k.table_name = c.table_name and k.column_name = 'account_id') as by_account
              from information_schema.columns c
              join information_schema.tables b on b.table_schema = c.table_schema and b.table_name = c.table_name
               and b.table_type = 'BASE TABLE'
             where c.table_schema = 'public' and c.data_type in ('timestamp with time zone', 'date')
               and c.is_generated = 'NEVER'
             group by c.table_name
          loop
            if t.table_name = 'projects' then v_key := 'id'; v_id := current_setting('at.aged_project')::uuid;
            elsif t.table_name = 'organizations' then v_key := 'id'; v_id := current_setting('at.aged_org')::uuid;
            elsif t.table_name = 'accounts' then v_key := 'id'; v_id := current_setting('at.aged_account')::uuid;
            elsif t.by_project then v_key := 'project_id'; v_id := current_setting('at.aged_project')::uuid;
            elsif t.by_org then v_key := 'org_id'; v_id := current_setting('at.aged_org')::uuid;
            elsif t.by_account then v_key := 'account_id'; v_id := current_setting('at.aged_account')::uuid;
            else continue;
            end if;
            execute format('alter table public.%I disable trigger user', t.table_name);
            execute format('update public.%I set %s where %I = $2', t.table_name, t.sets, v_key)
              using current_setting('at.aged_by')::interval, v_id;
            get diagnostics v_rows = row_count;
            execute format('alter table public.%I enable trigger user', t.table_name);
            if v_rows > 0 then insert into pg_temp.aged select unnest(t.names); end if;
          end loop;
        end
      $$`;
      const rows = await tx`select name from pg_temp.aged order by name` as { name: string }[];
      return rows.map((row) => row.name);
    });
  } finally { await sql.close(); }
}

atTest('AT-005.12', 'a scoped project stays scoped past every lifecycle deadline', { timeoutMs: { integration: 120_000 } }, {
  default: async ({ open }) => {
    await open();
    expect(deadlineEvents()).toEqual(DEADLINE_EVENTS);
  },
  integration: async ({ open }) => {
    expect(deadlineEvents()).toEqual(DEADLINE_EVENTS);
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const admin = await sut.organizations.provisionPlatformAdmin(w.email('admin'));
    const ngoEmail = w.email('ngo');
    const ngo = await sut.needs.provisionNgo(ngoEmail, { emailVerified: true });
    const vetted = await sut.organizations.setVetting(admin, {
      organizationId: ngo.organizationId, action: 'vet', organizationName: 'Riverside Shelter',
      publicReferenceUrl: 'https://example.org/riverside', contactName: 'Dana Okonkwo', contactTitle: 'Executive Director',
      authorityAttestation: 'The named contact attests they have authority to bind the organisation.',
      evidenceType: 'organization_website', note: 'The website and named contact match the organisation.',
    });
    expect(vetted).toMatchObject({ ok: true, vetted: true });
    const projectId = await scopedProject(stack, sut.needs, ngo);
    const ngoBearer = await bearer(stack, ngoEmail);
    const keys = [projectId, ngo.organizationId, ngo.accountId];

    const before = await observe(stack, sut.needs, ngo, ngoBearer, projectId);
    expect(before.view).toEqual({
      home: 200, listed: expect.objectContaining({ id: projectId, title: 'Shelter bed board' }),
      dashboard: 200, dashboardRow: expect.objectContaining({ projectId }),
      conversation: 200, revision: 1, confirmed: 1, published: null, stage: 'discovery_in_progress', page: 'planning_chat', card: 'intake',
    });
    const outboxBefore = await outbox(stack, keys);

    const aged = await ageWorld(stack, { project: projectId, organization: ngo.organizationId, account: ngo.accountId }, PAST_EVERY_DEADLINE_DAYS);
    expect(aged).toEqual(expect.arrayContaining([
      'projects.created_at', 'need_intakes.submitted_at', 'discovery_confirmations.confirmed_at', 'brief_revisions.created_at',
    ]));
    await runTimeDrivenJobs(stack);

    const after = await observe(stack, sut.needs, ngo, ngoBearer, projectId);
    expect(after.view).toEqual(before.view);
    expect(before.postedAt! - after.postedAt!).toBe(PAST_EVERY_DEADLINE_DAYS * DAY_MS);
    expect(await outbox(stack, keys)).toEqual(outboxBefore);
  },
});
