import { renderDiscoveryAllowance, type Allowance } from './discovery-allowance.ts';
import { BRIEF_REASONS, briefVersionFrom, briefViewFromRead, dataAnswer, frozenFromRead, notSureNote, plannedOpeningTopics, snapshotOf, type BriefSnapshot, type BriefVersion, type Confirmation, type DeclinedFit, type DiscoveryAnswer, type FrozenBrief, type OpeningTopic, type PersonLine, type TopicPlan } from './discovery-brief.ts';
import { askedQuestionIds, dataReportRequest, DATA_REPORT_TOOL, DISCOVERY_FILE_LIMIT, OPENING_TEXT_RULE, openQuestions, parseDataReport, parseTopicPlan, persistedParts, planReplyTurn, replyCharge, replyFields, replyPrefix, replySystemPrompt, replyTail, replyTool, screenUsage, TOPIC_PLAN_TOOL, topicPlanSystem } from './discovery-reply.ts';
import { DISCOVERY_MESSAGE_MAX_CHARS, DISCOVERY_REQUEST_SETTINGS, DISCOVERY_TURN_DEADLINE_SECONDS, reserveSettings, type DiscoveryReserveSettings, type ModelUsage } from './discovery-metering.ts';
import { contextMessagesFrom, type DiscoveryNeed, type SystemBlock } from './discovery-prompt.ts';
import { renderCopy } from './notification-copy.ts';
import { channelsFor, taxonomyRow, type Channel } from './notification-taxonomy.ts';
import { DECLINE_COPY } from './scope-copy.ts';
import { scopeSourceFromBrief, scopeViewFromSql, type ScopeView } from './scope.ts';
import type { DiscoverySkill } from './discovery-skills.ts';
import { TENANT_NOT_FOUND, TENANT_READ_FAILED } from './tenant-reads.ts';
import type { CallerReads, DiscoveryTurnSqlRow } from './discovery-reads.ts';
import { orgAdminActionAllowed } from './memberships.ts';
import { needIntakeAnswer } from './need-intake.ts';
import type { Caller } from './caller.ts';
import { AI_ANSWER_UNUSABLE, AI_UNAVAILABLE } from './ai-unavailable.ts';
import { isRecord, refuseWrite, stringField, uuidField, type AccountWriteRouteInput, type WriteRouteDecision } from './write-routes.ts';
import { fileCorrection, fileDigestContext, type AboutFile, type FileDigest, type FileRow } from './discovery-files.ts';
import { aboutFileText, currentAnswersText } from './discovery-prompt.ts';
import type { Decision } from './accounts.ts';

export type { CallerReads, DiscoveryReads, DiscoveryTurnSqlRow } from './discovery-reads.ts';
export type Elicitation = NonNullable<DiscoveryTurnSqlRow['elicitation']>;
export type DiscoveryModelRequest = {
  model: string; maxTokens: number; effort: 'low'; system: SystemBlock[];
  tools: readonly { name: string; description: string; strict?: boolean; input_schema: { type: 'object'; [key: string]: unknown } }[];
  images?: { mediaType: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp'; data: string }[];
  files?: { name: string; mediaType: 'application/pdf'; data: string }[];
  toolChoice?: { type: 'tool'; name: string };
  messages: { role: 'user' | 'assistant'; content: string }[];
  reply?: {
    messageId: string; opening: boolean; discoveryFileCount: number;
    answers: DiscoveryAnswer[]; topicIds: string[]; userMessageId: string;
    askedBefore: string[]; about?: { file: AboutFile; digest: FileDigest };
  };
};
export type DiscoveryModelAnswer =
  | { ok: true; text: string; stopReason: string; usage: ModelUsage; requestUsage?: ModelUsage[]; model: string; toolUse?: { name: string; input: unknown } | null }
  | { ok: false; status: number | null; reason: string };
export type MessagesPort = {
  model: string;
  create(request: DiscoveryModelRequest): Promise<DiscoveryModelAnswer>;
  stream(request: DiscoveryModelRequest, onDelta: (text: string) => void, signal: AbortSignal): Promise<DiscoveryModelAnswer>;
};
export function turnViewFromSql(row: DiscoveryTurnSqlRow) {
  return {
    id: row.id, projectId: row.project_id, seq: row.seq, status: row.status, billing: row.billing,
    userMessageId: row.user_message_id ?? `${row.id}:user`, assistantUI: row.assistant_ui ?? null,
    baseRevision: row.base_revision ?? 0,
    utcDay: row.utc_day.slice(0, 10), userMessage: row.user_message, assistantMessage: row.assistant_message,
    elicitation: row.elicitation, requestSettings: {
      model: row.request_settings.model, maxTokens: row.request_settings.max_tokens, effort: row.request_settings.effort,
    }, maxOutputTokens: row.max_output_tokens,
    reservedCredits: row.reserved_credits, chargedCredits: row.charged_credits,
    reservedMicros: row.reserved_micros, actualMicros: row.actual_micros, overrunMicros: row.overrun_micros,
    inputTokens: row.input_tokens, outputTokens: row.output_tokens, stopReason: row.stop_reason,
    servedModel: row.served_model, openedAt: row.opened_at, settledAt: row.settled_at,
    ...(row.assistant_ui != null ? { assistantUi: row.assistant_ui } : {}),
    ...(row.request_settings.about_file ? { aboutFile: row.request_settings.about_file } : {}),
  };
}
export type DiscoveryTurnView = ReturnType<typeof turnViewFromSql>;
function withCharge(ui: unknown, billing: string): unknown {
  if (!isRecord(ui) || !Array.isArray(ui.parts)) return ui;
  return { ...ui, parts: ui.parts.map((part) => isRecord(part) && part.type === 'data-charge' ? { ...part, data: replyCharge(billing) } : part) };
}
export function discoveryTranscript(input: {
  intake: string | null | undefined; turns: readonly DiscoveryTurnView[]; lines: readonly PersonLine[]; files: readonly FileRow[];
}): unknown[] {
  const transcript: unknown[] = input.intake ? [{ id: 'intake', role: 'user', parts: [{ type: 'text', text: `From your request\n\n${input.intake}` }] }] : [];
  const lines = [...input.lines];
  const reports = input.files.flatMap((file) => file.read_at === null ? [] : [{
    at: Date.parse(file.read_at),
    message: { id: `file-report:${file.id}`, role: 'assistant', parts: [{ type: 'data-file-report',
      data: { fileId: file.id, fileName: file.name, facts: (file.read_facts ?? []).map((fact) => fact.text) } }] },
  }]).sort((a, b) => a.at - b.at);
  for (const turn of input.turns) {
    while (lines.length > 0 && Number(lines[0]!.id.replace('you-', '')) <= turn.baseRevision) transcript.push(lines.shift());
    while (reports.length > 0 && reports[0]!.at < Date.parse(turn.openedAt)) transcript.push(reports.shift()!.message);
    if (turn.status !== 'settled') continue;
    if (turn.billing !== 'opening') transcript.push({ id: turn.userMessageId, role: 'user', parts: [
      ...(turn.aboutFile ? [{ type: 'data-about-file', data: turn.aboutFile }] : []), { type: 'text', text: turn.userMessage },
    ] });
    if (turn.assistantUI !== null) transcript.push(withCharge(turn.assistantUI, turn.billing));
    else if (turn.assistantMessage) transcript.push({ id: `${turn.id}:assistant`, role: 'assistant', parts: [{ type: 'text', text: turn.assistantMessage }] });
  }
  transcript.push(...lines, ...reports.map((report) => report.message));
  return transcript;
}
export function lastTurnOf(turns: readonly DiscoveryTurnView[], now: number): { messageId: string; running: boolean } | null {
  const turn = turns.at(-1);
  if (turn === undefined) return null;
  return { messageId: turn.userMessageId, running: turn.status === 'open' && Date.parse(turn.openedAt) > now - DISCOVERY_TURN_DEADLINE_SECONDS * 1000 };
}
const PREPARED_REQUEST = Symbol('discovery prepared request');
const PREPARED_PLANNING = Symbol('discovery prepared topic planning');
type TopicPlanning = { request: DiscoveryModelRequest; withTopics(topicIds: readonly string[], planned?: readonly OpeningTopic[]): Pick<DiscoveryModelRequest, 'system' | 'tools'> };
export type ReplyReserveFields = {
  mode: 'answer' | 'opening'; user_message_id: string;
  answers: DiscoveryAnswer[]; note: string; expected_charge: 'free' | 'paid'; assistant_message_id: string;
  about_file_id?: string; about_file_digest?: FileDigest | null;
};
export type DiscoveryReserveArgs = {
  p_account_id: string; p_organization_id: string; p_project_id: string; p_message: string;
  p_settings: DiscoveryReserveSettings & ReplyReserveFields;
  [PREPARED_REQUEST]?: DiscoveryModelRequest;
  [PREPARED_PLANNING]?: TopicPlanning;
};
export type Reservation = {
  turn: DiscoveryTurnSqlRow; need: DiscoveryNeed; context: DiscoveryModelRequest['messages']; allowance: unknown; brief?: BriefVersion | null; usage?: unknown; replay?: string;
};
export function renderReservation(value: unknown): Reservation {
  if (!isRecord(value) || !isRecord(value.turn) || !Array.isArray(value.context) || !isRecord(value.need)) {
    throw new Error('discovery reserve returned no turn context');
  }
  return value as Reservation;
}
export function decideDiscoveryMessage(input: AccountWriteRouteInput): WriteRouteDecision<DiscoveryReserveArgs> {
  if (input.target === null) return refuseWrite('invalid-request', 400, 'a Discovery message must name its organisation');
  if (!input.standing.orgExists) return refuseWrite('no-such-organisation', 409, 'no such organisation');
  const allowed = orgAdminActionAllowed(input.standing.orgRole);
  if (!allowed.ok) return refuseWrite(allowed.kind, 403, allowed.reason);
  return decideReplyMessage(input);
}
export { contextMessagesFrom } from './discovery-prompt.ts';

export function discoveryPrepare(port: MessagesPort, skills: readonly DiscoverySkill[]) {
  return async (_caller: Caller, args: DiscoveryReserveArgs, reads: CallerReads): Promise<WriteRouteDecision<DiscoveryReserveArgs>> =>
    prepareReply(port, skills, args, reads);
}
export type DeclineNotice = {
  readonly channels: readonly Channel[];
  readonly copy: { readonly subject: string; readonly body: string };
  readonly payload: Record<string, string>;
};
export type DiscoveryDecline = Omit<DeclinedFit, 'verdict'> & { ngo: DeclineNotice; review: DeclineNotice };
function declineNotice(event: string, payload: Record<string, string>): Decision<DeclineNotice> {
  const row = taxonomyRow(event);
  if (row === undefined) return { ok: false, reason: `${event} is missing from the notification taxonomy` };
  return { ok: true, value: { channels: channelsFor(row), copy: renderCopy(row, payload), payload } };
}
export function discoveryDecline(fit: Omit<DeclinedFit, 'verdict'>): Decision<DiscoveryDecline> {
  const ngo = declineNotice('discovery.fit_declined', {
    declineCause: fit.cause, reshapingSuggestion: fit.reshaping, oversightSentence: DECLINE_COPY.oversight,
  });
  if (!ngo.ok) return ngo;
  const review = declineNotice('discovery.fit_decline_review', { declineCause: fit.cause });
  if (!review.ok) return review;
  return { ok: true, value: { cause: fit.cause, reason: fit.reason, reshaping: fit.reshaping, ngo: ngo.value, review: review.value } };
}
export type DiscoverySettleArgs = {
  p_account_id: string; p_turn_id: string; p_outcome: 'completed' | 'failed'; p_assistant_message: string | null;
  p_input_tokens: number | null; p_output_tokens: number | null; p_stop_reason: string | null;
  p_served_model: string | null; p_elicitation: Record<string, unknown> | null;
  p_decline: DiscoveryDecline | null;
  p_requests: { input: number; cached: number; output: number }[] | null;
};
export function discoveryAct(port: MessagesPort) {
  return async (value: unknown, args: DiscoveryReserveArgs) => actReply(port, value, args, null, undefined);
}
export function discoveryStream(port: MessagesPort) {
  return async (value: unknown, args: DiscoveryReserveArgs, onDelta: (text: string) => void, signal: AbortSignal) =>
    actReply(port, value, args, onDelta, signal);
}
export type DiscoveryConversationView = {
  projectId: string; turns: DiscoveryTurnView[]; elicitation: Elicitation | null;
  scopes: ScopeView[]; scope: ScopeView | null;
};
export type DiscoveryConversationAnswer = {
  status: 200;
  body: {
    ok: true; conversation: DiscoveryConversationView; allowance: Allowance | null;
    brief: BriefSnapshot | null; confirmation: Confirmation | null; lines: PersonLine[]; published: BriefSnapshot | null; frozen: FrozenBrief | null;
  };
} | typeof TENANT_NOT_FOUND | typeof TENANT_READ_FAILED;
export async function conversationAnswer(
  reads: Pick<CallerReads, 'project' | 'discoveryTurnsOf' | 'discoveryAllowance' | 'discoveryScopesOf' | 'discoveryBriefOf'>,
  projectId: string,
): Promise<DiscoveryConversationAnswer> {
  const project = await reads.project(projectId);
  if (!project.ok) return TENANT_READ_FAILED;
  const source = project.rows[0];
  if (source === undefined) return TENANT_NOT_FOUND;
  const rows = await reads.discoveryTurnsOf(projectId);
  if (!rows.ok) return TENANT_READ_FAILED;
  const scopeRows = await reads.discoveryScopesOf(projectId);
  if (!scopeRows.ok) return TENANT_READ_FAILED;
  const briefRead = await reads.discoveryBriefOf(projectId);
  if (!briefRead.ok) return TENANT_READ_FAILED;
  const allowance = await reads.discoveryAllowance(source.org_id);
  try {
    const turns = [...rows.rows].sort((a, b) => a.seq - b.seq).map(turnViewFromSql);
    const elicitation = turns.filter((turn) => turn.elicitation !== null).at(-1)?.elicitation ?? null;
    const scopes = [...scopeRows.rows].sort((a, b) => a.version - b.version).map(scopeViewFromSql);
    const scope = scopes.find((row) => row.status === 'current') ?? null;
    const view = briefViewFromRead(briefRead.value);
    const published = isRecord(briefRead.value) && isRecord(briefRead.value.published)
      ? briefVersionFrom(briefRead.value.published.revision, briefRead.value.published.document) : null;
    return { status: 200, body: { ok: true, conversation: { projectId, turns, elicitation, scopes, scope },
      allowance: allowance.ok ? renderDiscoveryAllowance(allowance.value) : null,
      brief: view.brief, confirmation: view.confirmation, lines: view.lines, published: published === null ? null : snapshotOf(published),
      frozen: frozenFromRead(briefRead.value) } };
  } catch {
    return TENANT_READ_FAILED;
  }
}
export function renderDiscoveryMessage(value: unknown): {
  turn: DiscoveryTurnView; reply: string; elicitation: Elicitation | null; allowance: Allowance | null; scopeReady: boolean;
} {
  if (!isRecord(value) || !isRecord(value.turn)) throw new Error('discovery settle returned no turn');
  const turn = turnViewFromSql(value.turn as DiscoveryTurnSqlRow);
  return { turn, reply: turn.assistantMessage ?? '', elicitation: turn.elicitation,
    allowance: value.allowance === null ? null : renderDiscoveryAllowance(value.allowance),
    scopeReady: turn.elicitation?.complete === true };
}

const USER_MESSAGE_ID_MAX = 200;

function messageText(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() : null;
}

function parseAnswers(value: unknown): DiscoveryAnswer[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return null;
  const answers: DiscoveryAnswer[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    const questionId = stringField(item.questionId);
    const choice = stringField(item.choice);
    if (questionId === null || choice === null || typeof item.text !== 'string' || typeof item.certain !== 'boolean') return null;
    answers.push({ questionId, choice, text: item.text, certain: item.certain });
  }
  return answers;
}

function replyUserText(message: string, answers: readonly DiscoveryAnswer[], opening: boolean): string {
  const lines = answers.map((answer) => {
    const text = answer.text.trim();
    return answer.certain || notSureNote(text) !== null ? text : `Not sure. ${text}`.trim();
  }).filter((line) => line.length > 0);
  if (message.length > 0) lines.push(message);
  if (lines.length > 0) return lines.join('\n');
  if (opening) return 'Begin Discovery.';
  if (answers.length > 0) return 'The answer is recorded.';
  return '';
}

function decideReplyMessage(input: AccountWriteRouteInput): WriteRouteDecision<DiscoveryReserveArgs> {
  if (input.target === null) return refuseWrite('invalid-request', 400, 'a Discovery message must name its organisation');
  const projectId = uuidField(input.body.projectId);
  const mode = input.body.mode === 'opening' ? 'opening' : 'answer';
  const userMessageId = stringField(input.body.userMessageId);
  const message = input.body.message === undefined ? '' : messageText(input.body.message);
  const answers = parseAnswers(input.body.answers);
  const expected = input.body.expectedCharge;
  if (projectId === null || userMessageId === null || userMessageId.length > USER_MESSAGE_ID_MAX
    || message === null || message.length > DISCOVERY_MESSAGE_MAX_CHARS || answers === null
    || (input.body.mode !== 'opening' && input.body.mode !== 'answer')) {
    return refuseWrite('invalid-request', 400, 'a Discovery reply needs a project, a message id, and text within the message limit');
  }
  if (mode === 'answer' && message.length === 0 && answers.length === 0) {
    return refuseWrite('invalid-request', 400, 'a Discovery reply needs a note or an answer');
  }
  if (mode === 'answer' && expected !== 'free' && expected !== 'paid') {
    return refuseWrite('invalid-request', 400, 'a Discovery reply needs the charge the screen showed');
  }
  const aboutFileId = input.body.aboutFileId === undefined ? undefined : uuidField(input.body.aboutFileId);
  if (aboutFileId === null || (aboutFileId !== undefined && (mode === 'opening' || message.length === 0 || answers.length > 0))) {
    return refuseWrite('invalid-request', 400, 'a reply about a file needs the file id and a message, and takes no answers');
  }
  const composed = replyUserText(message, answers, mode === 'opening');
  if (composed.length === 0 || composed.length > DISCOVERY_MESSAGE_MAX_CHARS) {
    return refuseWrite('invalid-request', 400, 'a Discovery reply needs a project, a message id, and text within the message limit');
  }
  const expectedCharge: 'free' | 'paid' = mode === 'opening' || expected !== 'paid' ? 'free' : 'paid';
  return { ok: true, args: {
    p_account_id: input.caller.id, p_organization_id: input.target, p_project_id: projectId,
    p_message: composed,
    p_settings: {
      ...reserveSettings(), mode,
      user_message_id: userMessageId, answers, note: message, expected_charge: expectedCharge,
      assistant_message_id: crypto.randomUUID(),
      ...(aboutFileId === undefined ? {} : { about_file_id: aboutFileId }),
    },
  } };
}

async function prepareReply(
  port: MessagesPort, skills: readonly DiscoverySkill[], args: DiscoveryReserveArgs, reads: CallerReads,
): Promise<WriteRouteDecision<DiscoveryReserveArgs>> {
  const need = await needIntakeAnswer(reads, args.p_project_id);
  if (need.status === 502) throw new Error(need.body.reason);
  if (need.status === 404) return refuseWrite('no-such-project', 409, need.body.reason);
  if (need.body.need.stage !== 'discovery_in_progress') {
    return refuseWrite('need-not-in-discovery', 409, 'the need is not in Discovery');
  }
  const turns = await reads.discoveryTurnsOf(args.p_project_id);
  if (!turns.ok) throw new Error(turns.detail);
  const briefRead = await reads.discoveryBriefOf(args.p_project_id);
  if (!briefRead.ok) throw new Error(briefRead.detail);
  const current = isRecord(briefRead.value) ? briefVersionFrom(briefRead.value.revision, briefRead.value.document) : null;
  if (current?.document.fit?.verdict === 'declined') return refuseWrite('discovery-declined', 409, BRIEF_REASONS.declined);
  const settled = turns.rows.filter((row) => row.status === 'settled').sort((a, b) => a.seq - b.seq);
  const opening = args.p_settings.mode === 'opening';
  const files = reads.discoveryFilesOf ? await reads.discoveryFilesOf(args.p_project_id) : { ok: true as const, rows: [] as FileRow[] };
  if (!files.ok) throw new Error(files.detail);
  const discoveryFileCount = files.rows.length;
  const aboutFileId = args.p_settings.about_file_id;
  const aboutRow = aboutFileId === undefined ? undefined
    : files.rows.find((file) => file.id === aboutFileId && file.status === 'read' && file.removed_at === null);
  if (aboutFileId !== undefined && aboutRow === undefined && !settled.some((row) => row.user_message_id === args.p_settings.user_message_id)) {
    return refuseWrite('no-such-file', 409, 'The file is not in this project.');
  }
  const about = aboutRow === undefined ? undefined
    : { file: { fileId: aboutRow.id, fileName: aboutRow.name }, digest: aboutRow.digest ?? { facts: [], questions: [] } };
  const intake: DiscoveryNeed = { title: need.body.need.title, description: need.body.need.description, urgency: need.body.need.urgency };
  const context = `\nCause-label vocabulary: ${JSON.stringify(isRecord(briefRead.value) ? briefRead.value.vocabulary ?? [] : [])}\nCurrent brief: ${JSON.stringify(current)}${currentAnswersText(current)}\nThe NGO can add files: ${discoveryFileCount < DISCOVERY_FILE_LIMIT ? 'yes' : 'no'}${opening ? `\n${OPENING_TEXT_RULE}` : ''}`;
  const withTopics = (topicIds: readonly string[], planned?: readonly OpeningTopic[]) => {
    const system = replySystemPrompt(intake, topicIds, skills);
    system[1].text += context + (planned ? `\nPlanned topics: ${JSON.stringify(planned)}` : '');
    return { system, tools: [replyTool(topicIds, about !== undefined)] };
  };
  const messages: DiscoveryModelRequest['messages'] = [...contextMessagesFrom(settled), ...fileDigestContext(files.rows), { role: 'user', content: about ? aboutFileText(about.file, args.p_message) : args.p_message }];
  const topicIds = current?.document.topicOrder ?? [];
  const settings = { model: port.model, maxTokens: DISCOVERY_REQUEST_SETTINGS.maxOutputTokens, effort: DISCOVERY_REQUEST_SETTINGS.effort };
  const request: DiscoveryModelRequest = {
    ...settings, ...withTopics(topicIds), messages, toolChoice: { type: 'tool', name: 'reply' },
    reply: {
      messageId: args.p_settings.assistant_message_id ?? crypto.randomUUID(),
      opening, discoveryFileCount, answers: args.p_settings.answers ?? [], topicIds: [...topicIds],
      userMessageId: args.p_settings.user_message_id ?? '',
      askedBefore: askedQuestionIds(settled.at(-1)?.assistant_ui), ...(about === undefined ? {} : { about }),
    },
  };
  const planning: TopicPlanning | undefined = current === null ? { withTopics, request: {
    ...settings, system: topicPlanSystem(intake), messages, tools: [TOPIC_PLAN_TOOL], toolChoice: { type: 'tool', name: TOPIC_PLAN_TOOL.name },
  } } : undefined;
  return { ok: true, args: {
    ...args,
    p_settings: { ...args.p_settings, model: port.model, ...(aboutRow === undefined ? {} : { about_file_digest: aboutRow.digest }) },
    [PREPARED_REQUEST]: request,
    ...(planning === undefined ? {} : { [PREPARED_PLANNING]: planning }),
  } };
}

function briefFromReservation(value: unknown): BriefVersion | null {
  if (!isRecord(value) || !isRecord(value.brief)) return null;
  return briefVersionFrom(value.brief.revision, value.brief.document);
}

function assistantMessageId(turn: DiscoveryTurnSqlRow, fallback: string): string {
  const settings = turn.request_settings as { assistant_message_id?: unknown };
  if (typeof settings.assistant_message_id === 'string') return settings.assistant_message_id;
  if (isRecord(turn.assistant_ui) && typeof turn.assistant_ui.id === 'string') return turn.assistant_ui.id;
  return fallback;
}

function storedParts(ui: unknown): { text: string; parts: Record<string, unknown>[] } | null {
  if (!isRecord(ui) || !Array.isArray(ui.parts)) return null;
  const text = ui.parts.filter(isRecord).map((part) => part.type === 'text' && typeof part.text === 'string' ? part.text : '').join('');
  const parts = ui.parts.filter(isRecord).flatMap((part) => (
    typeof part.type === 'string' && part.type !== 'text' ? [{ type: part.type, data: part.data }] : []
  ));
  return { text, parts };
}

export function replyStreamHead(value: unknown, args: DiscoveryReserveArgs): {
  messageId: string; textId: string; prefix?: string;
  replay: { text: string; parts: readonly Record<string, unknown>[] } | null;
} | null {
  const reservation = renderReservation(value);
  const prepared = args[PREPARED_REQUEST];
  const messageId = assistantMessageId(reservation.turn, prepared?.reply?.messageId ?? args.p_settings.assistant_message_id ?? reservation.turn.id);
  if (isRecord(value) && value.replay === 'stored') {
    return { messageId, textId: 'reply', prefix: '', replay: storedParts(reservation.turn.assistant_ui) ?? { text: '', parts: [] } };
  }
  const billing: string = reservation.turn.billing;
  const opening = billing === 'opening' || prepared?.reply?.opening === true;
  return {
    messageId, textId: 'reply', replay: null,
    prefix: replyPrefix(opening ? reservation.need.title : null, prepared?.reply?.discoveryFileCount ?? 0),
  };
}

function storable<T>(answer: T): T {
  return JSON.parse(JSON.stringify(answer), (_key, value: unknown) => typeof value === 'string' ? value.replace(/[\0\p{Surrogate}]/gu, '') : value) as T;
}

async function actReply(
  port: MessagesPort, value: unknown, args: DiscoveryReserveArgs,
  onDelta: ((text: string) => void) | null, signal: AbortSignal | undefined,
): Promise<{
  args: DiscoverySettleArgs | null; failure: string | null; skipSettle?: boolean; suffix?: string;
  tail?: readonly Record<string, unknown>[];
}> {
  if (isRecord(value) && value.replay === 'stored') return { args: null, failure: null, skipSettle: true };
  const reservation = renderReservation(value);
  const prepared = args[PREPARED_REQUEST];
  if (prepared?.reply === undefined) throw new Error('Discovery has no prepared reply');
  const failed = (reason: string): { args: DiscoverySettleArgs; failure: string } => ({
    args: {
      p_account_id: args.p_account_id, p_turn_id: reservation.turn.id, p_outcome: 'failed',
      p_assistant_message: null, p_input_tokens: null, p_output_tokens: null, p_stop_reason: null,
      p_served_model: null, p_elicitation: null, p_decline: null, p_requests: null,
    },
    failure: reason,
  });
  const failedTelling = (told: typeof AI_UNAVAILABLE | typeof AI_ANSWER_UNUSABLE) => (reason: string) => {
    console.error(`discovery-message: ${reason}`);
    return failed(JSON.stringify(told));
  };
  const providerFailed = failedTelling(AI_UNAVAILABLE);
  const unusable = failedTelling(AI_ANSWER_UNUSABLE);
  const current = briefFromReservation(value);
  let request = { ...prepared, maxTokens: reservation.turn.max_output_tokens };
  let topicPlan: TopicPlan | null = null;
  const requests: ModelUsage[] = [];
  const planning = args[PREPARED_PLANNING];
  if (current === null && planning !== undefined) {
    const planned = await port.create({ ...planning.request, maxTokens: reservation.turn.max_output_tokens });
    if (!planned.ok) return providerFailed(planned.reason);
    topicPlan = planned.toolUse?.name === TOPIC_PLAN_TOOL.name && isRecord(planned.toolUse.input) ? parseTopicPlan(storable(planned.toolUse.input)) : null;
    if (topicPlan === null) return unusable('The model did not plan the Discovery topics.');
    requests.push(...planned.requestUsage ?? [planned.usage]);
    const openingTopics = plannedOpeningTopics(topicPlan);
    const topicIds = openingTopics.map((topic) => topic.id);
    request = { ...request, ...planning.withTopics(topicIds, openingTopics), reply: { ...prepared.reply, topicIds } };
  }
  const answer = onDelta
    ? await port.stream(request, onDelta, signal ?? new AbortController().signal)
    : await port.create(request);
  if (signal?.aborted) return failed('the client cancelled the reply');
  if (!answer.ok) return providerFailed(answer.reason);
  if (answer.stopReason === 'refusal') return unusable('the model refused the request');
  const reply = request.reply!;
  const planWith = (toolInput: unknown) => planReplyTurn({
    current, need: reservation.need.description ?? reservation.need.title,
    answers: reply.answers, typed: args.p_settings.note, userMessageId: reply.userMessageId, round: reservation.turn.seq,
    toolInput, plan: topicPlan, topicIds: reply.topicIds, openingTitle: reply.opening ? reservation.need.title : null, discoveryFileCount: reply.discoveryFileCount,
    aboutFile: reply.about?.file,
  });
  const toolInput = answer.toolUse?.name === 'reply' ? replyFields(storable(answer.toolUse.input)) : null;
  let plan = planWith(toolInput);
  if (!plan.ok) return unusable('The model did not record a valid reply tool answer.');
  const corrected = reply.about && plan.fileFacts ? fileCorrection(reply.about.file, reply.about.digest.facts, plan.fileFacts) : null;
  if (plan.silent && corrected === null) return unusable('The model said nothing, asked nothing and recorded nothing.');
  requests.push(...answer.requestUsage ?? [answer.usage]);
  if (plan.dataReportMissing) {
    const followUp = await port.create({
      ...request,
      messages: [...request.messages, { role: 'assistant', content: (toolInput as { text: string }).text }, { role: 'user', content: dataReportRequest(dataAnswer(plan.brief.document) ?? '') }],
      tools: [DATA_REPORT_TOOL], toolChoice: { type: 'tool', name: DATA_REPORT_TOOL.name },
    });
    if (!followUp.ok) return providerFailed(followUp.reason);
    requests.push(...followUp.requestUsage ?? [followUp.usage]);
    const data = followUp.toolUse?.name === DATA_REPORT_TOOL.name ? parseDataReport(storable(followUp.toolUse.input)) : null;
    if (data === null) return unusable('The model did not report the data the tool will handle.');
    plan = planWith({ ...toolInput, data });
    if (!plan.ok) return unusable('The model did not record a valid reply tool answer.');
  }
  const usage = screenUsage(isRecord(value) ? value.usage : null);
  if (usage === null) return unusable('Discovery usage could not be read');
  const declined = plan.brief.document.fit?.verdict === 'declined';
  const tail = replyTail({
    filed: plan.filed, charge: replyCharge(reservation.turn.billing), questions: declined ? [] : openQuestions(plan.brief, reply),
    ready: declined ? null : plan.ready, brief: snapshotOf(plan.brief), usage,
    corrected,
  });
  const decline = plan.decline === null ? null : discoveryDecline(plan.decline);
  if (decline !== null && !decline.ok) return unusable(decline.reason);
  const messageId = assistantMessageId(reservation.turn, prepared.reply.messageId);
  return {
    args: {
      p_account_id: args.p_account_id, p_turn_id: reservation.turn.id, p_outcome: 'completed',
      p_assistant_message: plan.text,
      p_input_tokens: Math.max(0, requests.reduce((sum, used) => sum + used.inputTokens, 0)),
      p_output_tokens: Math.min(reservation.turn.max_output_tokens, Math.max(0, requests.reduce((sum, used) => sum + used.outputTokens, 0))),
      p_stop_reason: answer.stopReason, p_served_model: answer.model,
      p_elicitation: {
        replyContract: true,
        ui: { id: messageId, role: 'assistant', parts: persistedParts(plan.text, tail) },
        document: plan.changed ? plan.brief.document : null,
        baseRevision: current?.revision ?? null,
        source: scopeSourceFromBrief(plan.brief),
        ...(reply.about && plan.fileFacts ? { fileDigest: { fileId: reply.about.file.fileId, digest: { ...reply.about.digest, facts: plan.fileFacts } } } : {}),
      },
      p_decline: decline === null ? null : decline.value,
      p_requests: requests.map((used) => ({ input: used.inputTokens, cached: used.cachedInputTokens ?? 0, output: used.outputTokens })),
    },
    failure: null, suffix: plan.suffix, tail,
  };
}
