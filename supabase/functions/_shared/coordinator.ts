export type CoordinatorFunction =
  | 'coord_set_push'
  | 'coord_post_message'
  | 'coord_chat'
  | 'coord_answer_ask'
  | 'coord_raise_ask'
  | 'coord_board_apply'
  | 'coord_board_read'
  | 'coord_turn_context'
  | 'coord_turn_claim'
  | 'coord_push_step'
  | 'coord_turn_finish'
  | 'coord_turn_fail';

export type Called = { ok: true; value: unknown } | { ok: false; message: string; details?: string | null; code?: string | null };
export type CoordinatorCall = (name: CoordinatorFunction, args: Record<string, unknown>) => Promise<Called>;

export type BoardState = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled';

export type BoardChange =
  | { kind: 'issue'; externalId: string; identifier: string; tree: 'pm' | 'dev'; title: string; state: BoardState; parentExternalId: string | null; removed: boolean }
  | { kind: 'relation'; blockerExternalId: string; blockedExternalId: string; removed: boolean };

export type BoardAction =
  | { action: 'pulled'; tree: 'pm'; item: string; title: string; thread: string }
  | { action: 'started'; tree: 'dev'; item: string; title: string; requirement: string; thread: string | null }
  | { action: 'asked'; kind: string; tree: 'dev'; item: string; title: string; ask: string };

export type ClaimedEvent = { id: string; source: string; kind: string; payload: Record<string, unknown> };

const LINEAR_WINDOW_MS = 60_000;
const PM_TEAM = /PM$/i;

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function hexBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  const bytes = new Uint8Array(32);
  for (let index = 0; index < 32; index += 1) bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  return bytes;
}

export async function linearSignatureMatches(secret: string, body: Uint8Array<ArrayBuffer>, header: string | null): Promise<boolean> {
  const given = header === null ? null : hexBytes(header.trim());
  if (given === null) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('HMAC', key, given, body);
}

export function linearTimestampFresh(payload: unknown, now: number): boolean {
  const stamp = record(payload)?.webhookTimestamp;
  return typeof stamp === 'number' && Math.abs(now - stamp) <= LINEAR_WINDOW_MS;
}

export function linearActorId(payload: unknown): string | null {
  return text(record(record(payload)?.actor)?.id);
}

function boardState(state: Record<string, unknown> | null): BoardState | null {
  switch (state?.type) {
    case 'triage':
    case 'backlog': return 'backlog';
    case 'unstarted': return 'todo';
    case 'started': return /review/i.test(String(state.name ?? '')) ? 'in_review' : 'in_progress';
    case 'completed': return 'done';
    case 'canceled': return 'cancelled';
    default: return null;
  }
}

export function linearChange(payload: unknown): BoardChange | null {
  const body = record(payload);
  const data = record(body?.data);
  if (body === null || data === null) return null;
  const removed = body.action === 'remove';
  if (body.type === 'Issue') {
    const externalId = text(data.id);
    const identifier = text(data.identifier);
    const title = text(data.title);
    const team = text(record(data.team)?.key);
    const state = boardState(record(data.state));
    if (externalId === null || identifier === null || title === null || team === null || (state === null && !removed)) return null;
    return {
      kind: 'issue', externalId, identifier, title, tree: PM_TEAM.test(team) ? 'pm' : 'dev', state: state ?? 'cancelled',
      parentExternalId: text(data.parentId), removed,
    };
  }
  if (body.type === 'IssueRelation' && data.type === 'blocks') {
    const blocker = text(data.issueId);
    const blocked = text(data.relatedIssueId);
    if (blocker === null || blocked === null) return null;
    return { kind: 'relation', blockerExternalId: blocker, blockedExternalId: blocked, removed };
  }
  return null;
}

function actionLine(action: BoardAction): string {
  switch (action.action) {
    case 'pulled': return `Pulled requirement ${action.item} (${action.title}) for you and opened its coordinator thread.`;
    case 'started': return `Started dev item ${action.item} (${action.title}) in the thread of requirement ${action.requirement}.`;
    case 'asked': return `Stopped at a ${action.kind}: ${action.item} (${action.title}) waits on your answer.`;
  }
}

export function reportText(actions: readonly BoardAction[], reminders: readonly string[]): string | null {
  const lines = [...actions.map(actionLine), ...reminders.map((question) => `Still waiting on you: ${question}`)];
  if (lines.length === 0) return null;
  return ['What I did on your boards:', ...lines.map((line) => `- ${line}`)].join('\n');
}

export type Talk = (projectId: string, call: CoordinatorCall) => Promise<{ reply: string | null; requests: number }>;

const TURN_PASSES = 3;

function valueOf(called: Called, name: string): unknown {
  if (!called.ok) throw new Error(`${name} failed: ${called.message}`);
  return called.value;
}

export async function runTurn(projectId: string, call: CoordinatorCall, talk: Talk | null): Promise<void> {
  for (let pass = 0; pass < TURN_PASSES; pass += 1) {
    const claimed = record(valueOf(await call('coord_turn_claim', { p_project_id: projectId }), 'coord_turn_claim'));
    const turnId = text(claimed?.turn_id);
    if (turnId === null) return;
    const events = (Array.isArray(claimed?.events) ? claimed.events : []) as ClaimedEvent[];
    try {
      const actions = valueOf(await call('coord_push_step', { p_project_id: projectId }), 'coord_push_step') as BoardAction[];
      const reminders = events.filter((event) => event.kind === 'ask.remind').map((event) => String(event.payload.question ?? ''));
      const wantsTalk = events.some((event) => event.kind === 'message.posted' || event.kind === 'ask.answered');
      const talked = wantsTalk && talk !== null ? await talk(projectId, call) : { reply: null, requests: 0 };
      const finished = record(valueOf(await call('coord_turn_finish', {
        p_turn_id: turnId, p_actions: actions, p_report: reportText(actions, reminders), p_reply: talked.reply, p_model_requests: talked.requests,
      }), 'coord_turn_finish'));
      if (finished?.more !== true) return;
    } catch (error) {
      await call('coord_turn_fail', { p_turn_id: turnId });
      throw error;
    }
  }
}
