import { authPost, sqlClient, type Stack } from '../../harness/live-stack.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import type { NeedsSut } from '../req-003/_contract.ts';

export const PASSWORD = 'correct horse battery staple';

export async function bearer(stack: Stack, email: string): Promise<string> {
  const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password: PASSWORD });
  if (login.status !== 200) throw new Error(`signing ${email} in answered ${login.status}`);
  return String(login.json.access_token);
}

export async function creditProject(stack: Stack, ngo: { accountId: string; organizationId: string }, projectId: string, micros = 5_000_000) {
  const sql = sqlClient(stack);
  try {
    await sql`insert into public.fuel_ledger_entries (org_id, kind, amount_micros, reason, created_by)
      values (${ngo.organizationId}::uuid, 'platform_credit', ${micros}::bigint, 'pilot credit from ai4good', ${ngo.accountId}::uuid)`;
    await sql`insert into public.fuel_ledger_entries (org_id, project_id, kind, amount_micros, created_by)
      values (${ngo.organizationId}::uuid, ${projectId}::uuid, 'project_allocation', ${micros}::bigint, ${ngo.accountId}::uuid)`;
  } finally { await sql.close(); }
}

export async function seedProject(stack: Stack, needs: NeedsSut, email: string, briefConfirmed: boolean, credited = true) {
  const ngo = await needs.provisionNgo(email, { emailVerified: true });
  const started = await needs.startNeed(ngo.session, { organizationId: ngo.organizationId, title: 'Kitchen volunteer rota', description: 'Coordinate volunteers across three community kitchens.' });
  if (!started.ok) throw new Error(started.reason);
  const projectId = started.need.projectId;
  const sql = sqlClient(stack);
  try {
    const document = JSON.stringify(testOpening(started.need.description!).document);
    await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      values (${projectId}::uuid, 1, ${document}::text::jsonb, ${ngo.accountId}::uuid)`;
    await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
      values (${projectId}::uuid, 1, ${ngo.accountId}::uuid, 'Maya Levi', clock_timestamp(), '[]'::jsonb)`;
    if (!briefConfirmed) {
      await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
        values (${projectId}::uuid, 2, ${document}::text::jsonb, ${ngo.accountId}::uuid)`;
    }
  } finally { await sql.close(); }
  if (credited) await creditProject(stack, ngo, projectId);
  return { ngo, projectId, ngoBearer: await bearer(stack, email) };
}

export async function assignedVolunteer(stack: Stack, projectId: string): Promise<string | null> {
  const sql = sqlClient(stack);
  try {
    const rows = await sql`select assigned_volunteer_id from public.projects where id = ${projectId}::uuid` as { assigned_volunteer_id: string | null }[];
    return rows[0]!.assigned_volunteer_id;
  } finally { await sql.close(); }
}

export async function declineRequest(stack: Stack, projectId: string, organizationId: string, beforeCommit = async (_tx: ReturnType<typeof sqlClient>) => {}) {
  const sql = sqlClient(stack);
  try {
    await sql.begin(async (tx) => {
      const [turn] = await tx`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day, user_message, request_settings,
          max_output_tokens, reserved_micros, reserved_credits, charged_credits, opened_at, settled_at)
        values (${projectId}::uuid, ${organizationId}::uuid, 1, 'failed', 'fuel', current_date, 'seed', '{}'::jsonb, 0, 0, 0, 0, now(), now())
        returning id` as { id: string }[];
      await tx`insert into public.discovery_declines (project_id, org_id, turn_id, cause, reason, reshaping)
        values (${projectId}::uuid, ${organizationId}::uuid, ${turn!.id}::uuid, 'developer-maintenance', 'It needs a developer.', 'A sign-up form.')`;
      await beforeCommit(tx);
    });
  } finally { await sql.close(); }
}
