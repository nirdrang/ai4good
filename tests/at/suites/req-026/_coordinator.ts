import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { functionPost, sqlClient, type Stack } from '../../harness/live-stack.ts';
import type { NeedsSut } from '../req-003/_contract.ts';
import { bearer, seedProject } from '../req-007/_match.ts';

type Sql = ReturnType<typeof sqlClient>;
type StateType = 'backlog' | 'unstarted' | 'started' | 'completed' | 'canceled';

export type Item = { id: string; identifier: string; team: 'PRJPM' | 'PRJDEV'; title: string; parentId: string | null };

function linearSecret(): string {
  for (const line of readFileSync('supabase/functions/.env', 'utf8').split(/\r?\n/)) {
    const match = /^LINEAR_WEBHOOK_SECRET=(.*)$/.exec(line);
    if (match && match[1]!.trim() !== '') return match[1]!.trim().replace(/^['"]|['"]$/g, '');
  }
  throw new Error('LINEAR_WEBHOOK_SECRET is missing from supabase/functions/.env');
}

export async function coordinatorProject(stack: Stack, needs: NeedsSut, email: (tag: string) => string) {
  const { projectId } = await seedProject(stack, needs, email('ngo'), true);
  const volunteerEmail = email('volunteer');
  const volunteer = await needs.provisionVolunteer(volunteerEmail);
  const sql = sqlClient(stack);
  await sql`update public.projects set assigned_volunteer_id = ${volunteer.accountId}::uuid where id = ${projectId}::uuid`;
  const volunteerBearer = await bearer(stack, volunteerEmail);
  const secret = linearSecret();
  let counter = 0;

  let tick = Date.now();

  const hook = async (payload: { data: Record<string, unknown> } & Record<string, unknown>) => {
    tick += 1;
    const data = { ...payload.data, updatedAt: new Date(tick).toISOString() };
    const body = JSON.stringify({ ...payload, data, actor: { id: 'linear-user-1', type: 'user' }, webhookTimestamp: Date.now() });
    const response = await fetch(`${stack.apiUrl}/functions/v1/coordinator-linear-hook?project=${projectId}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'linear-delivery': crypto.randomUUID(),
        'linear-signature': createHmac('sha256', secret).update(body).digest('hex'),
      },
      body,
    });
    const answer = await response.json() as Record<string, unknown>;
    if (response.status !== 200 || answer.queued !== true) throw new Error(`the Linear hook answered ${response.status}: ${JSON.stringify(answer)}`);
    await settled(sql, projectId);
  };

  const issue = async (tree: 'pm' | 'dev', title: string, state: StateType, parent: Item | null = null): Promise<Item> => {
    counter += 1;
    const item: Item = {
      id: crypto.randomUUID(), identifier: `${tree === 'pm' ? 'PRJPM' : 'PRJDEV'}-${counter}`, team: tree === 'pm' ? 'PRJPM' : 'PRJDEV',
      title, parentId: parent?.id ?? null,
    };
    await move(item, state);
    return item;
  };

  const move = (item: Item, state: StateType, stateName: string = state) => hook({
    action: 'update', type: 'Issue',
    data: { id: item.id, identifier: item.identifier, title: item.title, team: { key: item.team }, state: { type: state, name: stateName }, parentId: item.parentId },
  });

  const blocks = (blocker: Item, blocked: Item) => hook({
    action: 'create', type: 'IssueRelation', data: { id: crypto.randomUUID(), type: 'blocks', issueId: blocker.id, relatedIssueId: blocked.id },
  });

  const push = async (action: 'on' | 'pause' | 'resume') => {
    const answer = await functionPost(stack, 'coordinator-push', { projectId, action }, volunteerBearer);
    await settled(sql, projectId);
    return answer;
  };

  const chat = () => functionPost(stack, 'coordinator-message', { projectId }, volunteerBearer);

  const board = async () => {
    const rows = await sql`select identifier, state, coord_thread_id from public.board_items where project_id = ${projectId}::uuid` as
      { identifier: string; state: string; coord_thread_id: string | null }[];
    return new Map(rows.map((row) => [row.identifier, row]));
  };

  const pulls = async () => [...await sql`select b.identifier, l.authority, l.volunteer_id, l.push_id, l.coord_thread_id, l.voided_at, t.requirement_id = b.id as thread_matches, t.brief
      from public.pm_pulls l join public.board_items b on b.id = l.requirement_id
      left join public.coord_threads t on t.id = l.coord_thread_id
     where l.project_id = ${projectId}::uuid order by l.created_at` as
    { identifier: string; authority: string; volunteer_id: string; push_id: string | null; coord_thread_id: string | null; voided_at: Date | null; thread_matches: boolean | null; brief: string | null }[]];

  const reports = async () => [...await sql`select body, actions from public.coord_messages
     where project_id = ${projectId}::uuid and author = 'coordinator' order by created_at, id` as { body: string; actions: { action: string; item: string }[] }[]];

  return { projectId, volunteerId: volunteer.accountId, volunteerBearer, sql, issue, move, blocks, push, chat, board, pulls, reports, settle: () => settled(sql, projectId) };
}

export async function settled(sql: Sql, projectId: string, timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const [row] = await sql`select
        (select count(*) from public.coord_events where project_id = ${projectId}::uuid and source <> 'clock' and status in ('pending', 'claimed'))::int as waiting,
        (select count(*) from public.coord_turns where project_id = ${projectId}::uuid and state = 'running')::int as running` as { waiting: number; running: number }[];
    if (row!.waiting === 0 && row!.running === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`the coordinator did not settle project ${projectId} within ${timeoutMs} ms`);
}
