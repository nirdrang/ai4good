import { functionPostRaw, sqlClient, type Stack } from '../../harness/live-stack.ts';
import type { NeedsSut } from '../req-003/_contract.ts';
import { bearer } from '../req-007/_match.ts';
import { adminUser, seedProject, type Cast } from '../req-010/_page-seed.ts';

export type Stage = 'building' | 'ngo_trial' | 'online' | 'complete';
export type Who = 'ngo' | 'otherNgo' | 'volunteer' | 'unassigned' | 'admin';
export type Answer = { status: number; json: Record<string, unknown> };
export type MoveRecord = { from: string | null; to: string; actor: string; actorId: string | null; note: string | null; movedAt: Date };

export const STAGES: readonly Stage[] = ['building', 'ngo_trial', 'online', 'complete'];
export const SECTION_KEYS = Array.from({ length: 9 }, (_, index) => `topic-${index + 1}`);
const SHA = '0123456789abcdef0123456789abcdef01234567';

function parsed(text: string): Record<string, unknown> {
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { raw: text };
  }
}

function sqlstate(error: unknown): { code: string; detail: string | null } {
  const carrier = error as Record<string, unknown> | null;
  const code = (['errno', 'errcode', 'code'] as const)
    .map((field) => carrier?.[field])
    .find((value): value is string => typeof value === 'string' && /^[0-9A-Z]{5}$/.test(value)) ?? '';
  return { code, detail: typeof carrier?.detail === 'string' ? carrier.detail : null };
}

export async function stagedCast(stack: Stack, sut: NeedsSut, email: (tag: string) => string) {
  const ngo = await sut.provisionNgo(email('ngo'), { emailVerified: true });
  const otherNgo = await sut.provisionNgo(email('other-ngo'), { emailVerified: true });
  const volunteer = await sut.provisionVolunteer(email('volunteer'));
  const unassigned = await sut.provisionVolunteer(email('unassigned'));
  const admin = await adminUser(stack, email('admin'));
  const sql = sqlClient(stack);
  await sql`insert into public.accounts (id, account_type) values (${admin}::uuid, 'platform_admin')`;
  const ids: Record<Who, string> = {
    ngo: ngo.accountId, otherNgo: otherNgo.accountId,
    volunteer: volunteer.accountId, unassigned: unassigned.accountId, admin,
  };
  const emails: Record<Who, string> = {
    ngo: email('ngo'), otherNgo: email('other-ngo'),
    volunteer: email('volunteer'), unassigned: email('unassigned'), admin: email('admin'),
  };
  const bearers = {} as Record<Who, string>;
  for (const who of Object.keys(emails) as Who[]) bearers[who] = await bearer(stack, emails[who]);
  const cast: Cast = {
    organizationId: ngo.organizationId,
    'ngo-admin': { accountId: ids.ngo, email: emails.ngo },
    'other-ngo-admin': { accountId: ids.otherNgo, email: emails.otherNgo },
    volunteer: { accountId: ids.volunteer, email: emails.volunteer },
    'unassigned-volunteer': { accountId: ids.unassigned, email: emails.unassigned },
    'platform-admin': { accountId: ids.admin, email: emails.admin },
    'no-role': { accountId: ids.otherNgo, email: emails.otherNgo },
  };

  const project = async () => {
    const { projectId } = await seedProject(stack, cast, { who: 'volunteer', stage: 'prd', waiting: false });

    const post = async (token: string | null, body: Record<string, unknown>): Promise<Answer> => {
      const answer = await functionPostRaw(stack, 'project-stage', { projectId, ...body }, token);
      return { status: answer.status, json: parsed(answer.text) };
    };
    const move = (who: Who, to: Stage, note?: string) => post(bearers[who], { to, ...(note === undefined ? {} : { note }) });
    const anonymousMove = (to: Stage) => post(null, { to });

    const systemMove = async (to: Stage): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; code: string; detail: string | null }> => {
      try {
        const [row] = await sql`select public.move_build_stage(${projectId}::uuid, ${to}::public.build_stage, null, null) as moved` as
          { moved: Record<string, unknown> | string }[];
        const moved = row!.moved;
        return { ok: true, value: typeof moved === 'string' ? JSON.parse(moved) as Record<string, unknown> : moved };
      } catch (error) {
        return { ok: false, ...sqlstate(error) };
      }
    };

    const stage = async (): Promise<string | null> => {
      const [row] = await sql`select public.build_stage_of(${projectId}::uuid)::text as stage` as { stage: string | null }[];
      return row!.stage;
    };

    const moves = async (): Promise<MoveRecord[]> => {
      const rows = await sql`select from_stage::text as from_stage, to_stage::text as to_stage, actor::text as actor,
          actor_id, note, moved_at
        from public.build_stage_moves where project_id = ${projectId}::uuid order by id` as
        { from_stage: string | null; to_stage: string; actor: string; actor_id: string | null; note: string | null; moved_at: Date }[];
      return rows.map((row) => ({
        from: row.from_stage, to: row.to_stage, actor: row.actor, actorId: row.actor_id, note: row.note, movedAt: new Date(row.moved_at),
      }));
    };

    const closePrd = async () => {
      await sql`insert into public.prd_revisions (project_id, revision, discovery_revision, manifest, commit_sha)
        select project_id, 1, discovery_revision, '{}'::jsonb, ${SHA} from public.prd_records where project_id = ${projectId}::uuid
        on conflict do nothing`;
      await sql`insert into public.prd_closes (project_id, revision, manifest, commit_sha, actor_id, closed_anyway)
        values (${projectId}::uuid, 1, '{}'::jsonb, ${SHA}, ${ids.volunteer}::uuid, false) on conflict do nothing`;
      await sql`update public.prd_records set state = 'closed', closed_revision = 1 where project_id = ${projectId}::uuid`;
    };

    const divergePrd = async () => {
      await sql`update public.prd_records set state = 'diverged' where project_id = ${projectId}::uuid`;
    };

    const markDone = async (key: string): Promise<boolean> => {
      const [row] = await sql`select public.mark_requirement_done(${projectId}::uuid, ${key}) as settled` as { settled: boolean }[];
      return row!.settled;
    };

    const setRepo = async (url: string | null) => {
      await sql`update public.prd_records set repo_url = ${url} where project_id = ${projectId}::uuid`;
    };

    const drive = async (...path: Stage[]) => {
      for (const to of path) {
        const answer = await move(to === 'building' ? 'ngo' : 'volunteer', to, to === 'building' ? 'The sign-up form loses the phone number.' : undefined);
        if (answer.status !== 200) throw new Error(`driving to ${to} answered ${answer.status}: ${JSON.stringify(answer.json)}`);
      }
    };

    const page = async (who: Who | null): Promise<Record<string, unknown>> => {
      const answer = await functionPostRaw(stack, 'project-page', { organizationId: cast.organizationId, projectId }, who === null ? null : bearers[who]);
      const body = parsed(answer.text);
      if (answer.status !== 200) throw new Error(`project-page answered ${answer.status}: ${answer.text}`);
      return body.page as Record<string, unknown>;
    };

    const turnContext = async (): Promise<Record<string, unknown>> => {
      const [row] = await sql`select public.coord_turn_context(${projectId}::uuid) as context` as { context: Record<string, unknown> | string }[];
      const context = row!.context;
      return typeof context === 'string' ? JSON.parse(context) as Record<string, unknown> : context;
    };

    return { projectId, move, anonymousMove, systemMove, stage, moves, closePrd, divergePrd, markDone, setRepo, drive, page, turnContext };
  };

  const demoteNgo = () => sut.setMembershipRoleAsOperator(ngo.organizationId, ngo.accountId, 'member');

  return { ids, sql, project, demoteNgo, close: () => sql.close() };
}

export type StagedProject = Awaited<ReturnType<Awaited<ReturnType<typeof stagedCast>>['project']>>;
