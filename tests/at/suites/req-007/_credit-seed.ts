import { authPost, sqlClient, type Stack } from "../../harness/live-stack.ts";
import { testOpening } from "../../harness/discovery-topic-plan.ts";
import type { NeedsSut } from "../req-003/_contract.ts";
import type { Credit } from "../../../../src/components/ngo-credit/port.ts";
import { PASSWORD } from "./_match.ts";

const DOLLAR = 1_000_000;
const CENT = 10_000;
const NEED = "Coordinators schedule volunteers by hand and lose four hours each week.";

export type CreditSeed = {
  readonly session: unknown;
  readonly organizationId: string;
  readonly projectIds: ReadonlyMap<string, string>;
  allocate(projectId: string, micros: number): Promise<void>;
  openReply(projectId: string, heldMicros: number): Promise<void>;
  deleteProject(projectId: string): Promise<void>;
};

export async function seedCredit(
  stack: Stack,
  needs: NeedsSut,
  email: string,
  credit: Credit,
): Promise<CreditSeed> {
  const ngo = await needs.provisionNgo(email, { emailVerified: true });
  const { organizationId, accountId } = ngo;

  async function withSql<T>(run: (sql: ReturnType<typeof sqlClient>) => Promise<T>): Promise<T> {
    const sql = sqlClient(stack);
    try {
      return await run(sql);
    } finally {
      await sql.close();
    }
  }

  const allocate = (projectId: string, micros: number) =>
    withSql(async (sql) => {
      await sql`select public.allocate_project_credit(${accountId}::uuid, ${projectId}::uuid, ${micros}::bigint)`;
    });

  const openReply = (projectId: string, heldMicros: number) =>
    withSql(async (sql) => {
      await sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day, user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, opened_at)
        values (${projectId}::uuid, ${organizationId}::uuid,
          (select coalesce(max(seq), 0) + 1 from public.discovery_turns where project_id = ${projectId}::uuid),
          'open', 'fuel', current_date, 'reply', '{}'::jsonb, 1000, ${heldMicros}::bigint, 0, now())`;
    });

  const deleteProject = (projectId: string) =>
    withSql(async (sql) => {
      await sql`update public.projects set deleted_at = now() where id = ${projectId}::uuid`;
    });

  const spend = (projectId: string, micros: number) =>
    withSql(async (sql) => {
      await sql`with reply as (
          insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day, user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, actual_micros, opened_at, settled_at)
          values (${projectId}::uuid, ${organizationId}::uuid, 1, 'settled', 'fuel', current_date, 'reply', '{}'::jsonb, 1000, ${micros}::bigint, 0, ${micros}::bigint, now(), now())
          returning id
        )
        insert into public.fuel_ledger_entries (org_id, project_id, turn_id, kind, amount_micros)
        select ${organizationId}::uuid, ${projectId}::uuid, id, 'reply_spend', ${-micros}::bigint from reply`;
    });

  async function start(title: string): Promise<string> {
    const started = await needs.startNeed(ngo.session, {
      organizationId,
      title,
      description: NEED,
      urgency: "soon",
    });
    if (!started.ok) throw new Error(started.reason);
    return started.need.projectId;
  }

  const allocated = credit.projects.map(({ leftMicros }) =>
    leftMicros % CENT === 0 ? leftMicros : Math.ceil(leftMicros / DOLLAR) * DOLLAR,
  );
  const granted = allocated.reduce((sum, micros) => sum + micros, credit.donatedMicros);
  await withSql(async (sql) => {
    await sql`update public.organizations set mission = 'Feed our neighbours.', country = 'Kenya'
      where id = ${organizationId}::uuid`;
    if (granted > 0)
      await sql`insert into public.fuel_ledger_entries (org_id, kind, amount_micros, reason, created_by)
        values (${organizationId}::uuid, 'platform_credit', ${granted}::bigint, 'pilot credit from ai4good', ${accountId}::uuid)`;
  });

  const projectIds = new Map<string, string>();
  for (const [index, project] of credit.projects.entries()) {
    const projectId = await start(project.title);
    const posted = await needs.submitNeed(ngo.session, { organizationId, projectId });
    if (!posted.ok) throw new Error(posted.reason);
    projectIds.set(project.id, projectId);
    const given = allocated[index]!;
    if (given > 0) await allocate(projectId, given);
    if (given > project.leftMicros) await spend(projectId, given - project.leftMicros);
    if (project.heldMicros > 0) await openReply(projectId, project.heldMicros);
    if (project.deleted) await deleteProject(projectId);
  }
  for (const draft of credit.drafts) await start(draft);

  const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
    email,
    password: PASSWORD,
  });
  if (typeof login.json.access_token !== "string")
    throw new Error(`signing the NGO admin in answered ${login.status}`);
  return { session: login.json, organizationId, projectIds, allocate, openReply, deleteProject };
}

export async function seedPlanningChat(stack: Stack, projectId: string): Promise<void> {
  const sql = sqlClient(stack);
  try {
    await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      select p.id, 1, ${JSON.stringify(testOpening(NEED).document)}::text::jsonb, m.account_id
        from public.projects p join public.org_memberships m on m.org_id = p.org_id
       where p.id = ${projectId}::uuid`;
    await sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day, user_message, assistant_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, input_tokens, output_tokens, actual_micros, charged_credits, opened_at, settled_at)
      select id, org_id, 1, 'settled', 'free', current_date, 'From your intake', 'The planning chat has started.', '{}'::jsonb, 1000, 0, 1, 100, 20, 0, 1, now(), now()
        from public.projects where id = ${projectId}::uuid`;
  } finally {
    await sql.close();
  }
}
