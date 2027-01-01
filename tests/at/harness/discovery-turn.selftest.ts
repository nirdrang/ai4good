import { expect, it, vi } from 'vitest';
import { decideDiscoveryMessage, discoveryAct, discoveryPrepare, discoveryStream, discoveryTranscript, lastTurnOf, replyStreamHead, turnViewFromSql, type CallerReads, type DiscoveryReserveArgs, type DiscoveryTurnSqlRow, type MessagesPort } from '../../../supabase/functions/_shared/discovery-turn.ts';
import { reserveSettings } from '../../../supabase/functions/_shared/discovery-metering.ts';
import { evolveBrief, NOT_SURE } from '../../../supabase/functions/_shared/discovery-brief.ts';
import type { FileRow } from '../../../supabase/functions/_shared/discovery-files.ts';
import { sendFate } from '../../../src/components/discovery/model.ts';
import type { DiscoveryState } from '../../../src/lib/discovery-stream.ts';
import { AI_ANSWER_UNUSABLE, AI_UNAVAILABLE } from '../../../supabase/functions/_shared/ai-unavailable.ts';
import { planToolInput, TEST_TOPIC_PLAN, testOpening } from './discovery-topic-plan.ts';
import type { AccountWriteRouteInput } from '../../../supabase/functions/_shared/write-routes.ts';

const projectId = '11111111-1111-4111-8111-111111111111';
const orgId = '22222222-2222-4222-8222-222222222222';
const caller = { id: 'account', githubHandle: null, githubUserId: null, emailVerified: true };
const body = { projectId, mode: 'answer', userMessageId: 'message-1', message: 'Continue.', answers: [], expectedCharge: 'free' };
function decision(input: Record<string, unknown>) {
  return decideDiscoveryMessage({ caller, target: orgId, body: input,
    standing: { orgExists: true, orgRole: 'admin' } } as AccountWriteRouteInput);
}
function args(): DiscoveryReserveArgs {
  const result = decision(body);
  if (!result.ok) throw new Error(result.reason);
  return result.args;
}
const reads: CallerReads = {
  organization: async () => ({ ok: true, rows: [] }),
  seatsOf: async () => ({ ok: true, rows: [] }), projectsOf: async () => ({ ok: true, rows: [] }),
  project: async () => ({ ok: true, rows: [{ id: projectId, name: 'Tracker', org_id: orgId, assigned_volunteer_id: null }] }),
  need: async () => ({ ok: true, rows: [{ project_id: projectId, description: 'Need', urgency: 'soon',
    stage: 'discovery_in_progress', cause_labels: [], tier2_classified_at: null,
    submitted_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' }] }),
  discoveryTurnsOf: async () => ({ ok: true, rows: [{ seq: 1, status: 'settled', user_message: 'Hello', assistant_message: '' } as DiscoveryTurnSqlRow] }),
  discoveryScopesOf: async () => ({ ok: true, rows: [] }),
  discoveryBriefOf: async () => ({ ok: true, value: { revision: null, document: null, confirmation: null, lines: [] } }),
  discoveryAllowance: async () => ({ ok: true, value: {} }),
};

it('requires the screen mode, message id and displayed charge', () => {
  expect(decision(body).ok).toBe(true);
  for (const field of ['mode', 'userMessageId', 'expectedCharge']) {
    const missing: Record<string, unknown> = { ...body };
    delete missing[field];
    expect(decision(missing)).toMatchObject({ ok: false, kind: 'invalid-request' });
  }
  expect(decision({ projectId, message: 'Old shape' })).toMatchObject({ ok: false, kind: 'invalid-request' });
});

it('accepts an answer with an empty note and refuses an empty submission', () => {
  expect(decision({ ...body, message: '', answers: [{ questionId: 'priority', choice: 'own', text: 'Track deadlines', certain: true }] }).ok).toBe(true);
  expect(decision({ ...body, message: '' })).toMatchObject({ ok: false, kind: 'invalid-request' });
  expect(decision({ ...body, mode: 'opening', message: '', expectedCharge: undefined }).ok).toBe(true);
});

it('stores a kept-open answer as its own text and passes the note to the reserve', () => {
  const keptOpen = { questionId: 'priority', choice: 'uncertain', text: NOT_SURE, certain: false };
  const kept = decision({ ...body, message: '', answers: [keptOpen] });
  expect(kept).toMatchObject({ ok: true, args: { p_message: NOT_SURE, p_settings: { note: '', answers: [keptOpen] } } });
  const noted = decision({ ...body, message: 'We will ask.', answers: [keptOpen] });
  expect(noted).toMatchObject({ ok: true, args: { p_message: `${NOT_SURE}\nWe will ask.`, p_settings: { note: 'We will ask.' } } });
  const other = decision({ ...body, message: '', answers: [{ ...keptOpen, text: 'Maybe the coordinators' }] });
  expect(other).toMatchObject({ ok: true, args: { p_message: 'Not sure. Maybe the coordinators' } });
});

it('prepares a forced reply without a provider call and skips an empty assistant message', async () => {
  const unused = async () => { throw new Error('preparation must not call the provider'); };
  const port: MessagesPort = { model: 'test-model', create: unused, stream: unused };
  const prepared = await discoveryPrepare(port, [])(caller, args(), reads);
  expect(prepared.ok).toBe(true);
  if (!prepared.ok) return;
  const seen: unknown[] = [];
  const invalid: MessagesPort = { model: 'test-model', stream: unused,
    create: async (request) => {
      seen.push(request);
      return { ok: true, text: '', model: 'test-model', stopReason: 'tool_use', usage: { inputTokens: 100, outputTokens: 20 }, toolUse: { name: 'reply', input: {} } };
    } };
  const result = await discoveryAct(invalid)({ turn: { id: 'turn', max_output_tokens: 4096 }, need: {}, context: [] }, prepared.args);
  expect(seen).toMatchObject([{ toolChoice: { type: 'tool', name: 'plan_topics' }, messages: [{ role: 'user', content: 'Continue.' }] }]);
  expect(result.args).toMatchObject({ p_outcome: 'failed', p_turn_id: 'turn' });
});

it.each([429, 500, null])('a provider failure with status %s settles as failed and tells the NGO only that the AI is unavailable', async (status) => {
  const down = async () => ({ ok: false as const, status, reason: `the provider answered ${status}` });
  const port: MessagesPort = { model: 'test-model', create: down, stream: down };
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const prepared = await discoveryPrepare(port, [])(caller, args(), reads);
  if (!prepared.ok) throw new Error(prepared.reason);
  const running = { revision: 1, document: testOpening('Need').document };
  const streamed = (value: unknown, given: DiscoveryReserveArgs) => discoveryStream(port)(value, given, () => {}, new AbortController().signal);
  for (const [act, brief] of [[discoveryAct(port), undefined], [discoveryAct(port), running], [streamed, running]] as const) {
    const reserved = { turn: { id: 'turn', max_output_tokens: 4096 }, need: {}, context: [], brief };
    const acted = await act(reserved, prepared.args);
    expect(acted.args).toMatchObject({ p_outcome: 'failed' });
    expect(JSON.parse(acted.failure!)).toEqual(AI_UNAVAILABLE);
    expect(log).toHaveBeenLastCalledWith(expect.stringContaining(`the provider answered ${status}`));
  }
  log.mockRestore();
});

const usage = { daily_left: 1, daily_grant: 3, available_micros: 0, reserved_micros: 0, allocation_micros: 0, settled_micros: 0, hold_micros: 0, next_reply: 'free' };

it.each([
  ['records nothing', { stopReason: 'tool_use', toolUse: null }],
  ['records an empty reply', { stopReason: 'tool_use', toolUse: { name: 'reply', input: {} } }],
  ['says nothing and asks nothing', { stopReason: 'tool_use', toolUse: { name: 'reply', input: { text: ' ', questions: [], agreed: [], openQuestions: [] } } }],
  ['refuses', { stopReason: 'refusal', toolUse: null }],
])('an AI answer that %s settles as failed and gives the NGO no technical sentence', async (_what, answer) => {
  const reply = async () => ({ ok: true as const, text: '', model: 'test-model', usage: { inputTokens: 100, outputTokens: 20 }, ...answer });
  const port: MessagesPort = { model: 'test-model', create: reply, stream: reply };
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const prepared = await discoveryPrepare(port, [])(caller, args(), reads);
  if (!prepared.ok) throw new Error(prepared.reason);
  const running = { revision: 1, document: testOpening('Need').document };
  const streamed = (value: unknown, given: DiscoveryReserveArgs) => discoveryStream(port)(value, given, () => {}, new AbortController().signal);
  for (const [act, brief] of [[discoveryAct(port), undefined], [discoveryAct(port), running], [streamed, running]] as const) {
    log.mockClear();
    const acted = await act({ turn: { id: 'turn', seq: 2, billing: 'free', max_output_tokens: 4096, request_settings: {} }, need: {}, context: [], brief, usage }, prepared.args);
    expect(acted.args).toMatchObject({ p_outcome: 'failed' });
    expect(JSON.parse(acted.failure!)).toEqual(AI_ANSWER_UNUSABLE);
    expect(log, 'the cause is in the log').toHaveBeenCalledWith(expect.stringMatching(/^discovery-message: .+/));
  }
  log.mockRestore();
});

it('takes characters the database refuses out of an AI answer', async () => {
  const reply = async () => ({ ok: true as const, text: '', model: 'test-model', stopReason: 'tool_use', usage: { inputTokens: 1, outputTokens: 1 },
    toolUse: { name: 'reply', input: { text: 'Than\u0000ks\ud83d. \u{1f600}', questions: [], agreed: [], openQuestions: [] } } });
  const port: MessagesPort = { model: 'test-model', create: reply, stream: reply };
  const prepared = await discoveryPrepare(port, [])(caller, args(), reads);
  if (!prepared.ok) throw new Error(prepared.reason);
  const acted = await discoveryAct(port)({ turn: { id: 'turn', seq: 2, billing: 'free', max_output_tokens: 4096, request_settings: {} }, need: { title: 'Need' }, context: [], brief: { revision: 1, document: testOpening('Need').document }, usage }, prepared.args);
  expect(acted.args).toMatchObject({ p_outcome: 'completed' });
  expect(JSON.stringify(acted.args)).toContain('Thanks. \u{1f600}');
  expect(JSON.stringify(acted.args)).not.toContain('\\u0000');
});

const SILENT = { text: ' ', questions: [], agreed: [], openQuestions: [] };
const answering = (inputs: Record<string, unknown>): MessagesPort['create'] => async (request) => ({ ok: true as const, text: '', model: 'test-model', stopReason: 'tool_use',
  usage: { inputTokens: 1, outputTokens: 1 }, toolUse: { name: request.toolChoice!.name, input: inputs[request.toolChoice!.name] } });
async function act(inputs: Record<string, unknown>, sent: Record<string, unknown>, brief?: ReturnType<typeof testOpening>) {
  const port: MessagesPort = { model: 'test-model', create: answering(inputs), stream: answering(inputs) as MessagesPort['stream'] };
  const decided = decision({ ...body, ...sent });
  if (!decided.ok) throw new Error(decided.reason);
  const prepared = await discoveryPrepare(port, [])(caller, decided.args, { ...reads,
    discoveryTurnsOf: async () => ({ ok: true, rows: [] }),
    ...(brief ? { discoveryBriefOf: async () => ({ ok: true as const, value: { revision: brief.revision, document: brief.document, confirmation: null, lines: [], vocabulary: [] } as never }) } : {}) });
  if (!prepared.ok) throw new Error(prepared.reason);
  return discoveryAct(port)({ turn: { id: 'turn', seq: 2, billing: 'free', max_output_tokens: 4096, request_settings: {} }, need: { title: 'Need' }, context: [], brief, usage }, prepared.args);
}

it('refuses a first reply in which the AI says and asks nothing', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const acted = await act({ plan_topics: planToolInput(TEST_TOPIC_PLAN), reply: SILENT }, { mode: 'opening', message: '', expectedCharge: undefined });
  expect(JSON.parse(acted.failure!)).toEqual(AI_ANSWER_UNUSABLE);
  expect(log).toHaveBeenCalledWith('discovery-message: The model said nothing, asked nothing and recorded nothing.');
  log.mockRestore();
});

it('refuses a reply without words to an answer, and keeps one that reopens a question or records an answer', async () => {
  const first = evolveBrief(testOpening('Need'), { kind: 'ask-topic', topicId: 'priority', round: 1 });
  if (first.kind !== 'changed') throw new Error(first.kind);
  const opened = first.brief;
  const [questionId, question] = Object.entries(opened.document.questions)[0]!;
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const pick = { message: '', answers: [{ questionId, choice: 'custom', text: 'Fewer gaps', certain: true }] };
  const picked = await act({ reply: SILENT }, pick, opened);
  expect(JSON.parse(picked.failure!), 'the NGO gets its answer back and pays nothing').toEqual(AI_ANSWER_UNUSABLE);
  const agrees = { ...SILENT, agreed: [{ topicId: question.topicId, answer: 'Fewer gaps' }] };
  for (const message of [pick, {}]) {
    expect(await act({ reply: agrees }, message, opened)).toMatchObject({ failure: null, args: { p_outcome: 'completed' } });
  }
  const asked = await act({ reply: { ...SILENT, openQuestions: [{ topicId: question.topicId, importance: 'needed' }] } }, {}, opened);
  expect(asked).toMatchObject({ failure: null, args: { p_outcome: 'completed' } });
  log.mockRestore();
});

it('takes broken characters out of the topic plan and out of a reply with small form slips', async () => {
  const plan = JSON.parse(JSON.stringify(planToolInput(TEST_TOPIC_PLAN)).replace('"title":"', '"title":"\\u0000')) as Record<string, unknown>;
  const acted = await act({ plan_topics: plan, reply: { ' text': 'Hel\u0000lo.', questions: [], agreed: [], openQuestions: [], causeLabels: ['\u0000', 'food'], fit: null } }, { mode: 'opening', message: '', expectedCharge: undefined });
  expect(acted).toMatchObject({ failure: null, args: { p_outcome: 'completed' } });
  expect(JSON.stringify(acted.args)).toContain('Hello.');
  expect(JSON.stringify(acted.args)).not.toContain('\\u0000');
});

it('has no token prices in reserve settings', () => {
  expect(Object.keys(reserveSettings()).sort()).toEqual(['effort', 'max_output_tokens', 'message_max_chars', 'model', 'turn_deadline_seconds']);
});

const fileId = '33333333-3333-4333-8333-333333333333';
const rota = { id: fileId, name: 'rota.pdf', status: 'read', removed_at: null, read_at: '2026-01-01T10:00:00.5+00:00',
  read_facts: [{ sectionId: 'usersToday', text: '45 volunteers' }],
  digest: { facts: [{ sectionId: 'usersToday', text: '45 volunteers' }, { sectionId: 'priority', text: 'Fewer gaps' }], questions: ['Which days?'] } } as FileRow;
const aboutFile = { fileId, fileName: 'rota.pdf' };
const settledTurn = (seq: number, openedAt: string, more: Partial<DiscoveryTurnSqlRow> = {}) => ({
  id: `turn-${seq}`, project_id: projectId, seq, status: 'settled', billing: 'free', utc_day: '2026-01-01', opened_at: openedAt,
  user_message_id: `user-${seq}`, user_message: `Message ${seq}`, assistant_message: `Reply ${seq}`,
  assistant_ui: { id: `reply-${seq}`, role: 'assistant', parts: [] }, base_revision: seq, request_settings: { model: 'm', max_tokens: 1, effort: 'low' }, ...more,
}) as DiscoveryTurnSqlRow;

it('places each file message between the turns around the end of its read', () => {
  const ids = (files: FileRow[]) => discoveryTranscript({ intake: 'Our need', lines: [], files, turns: [
    settledTurn(1, '2026-01-01T09:00:00+00:00'), settledTurn(2, '2026-01-01T11:00:00+00:00'),
  ].map(turnViewFromSql) }).map((message) => (message as { id: string }).id);
  const at = (id: string, read_at: string | null) => ({ ...rota, id, read_at });
  expect(ids([rota])).toEqual(['intake', 'user-1', 'reply-1', `file-report:${fileId}`, 'user-2', 'reply-2']);
  expect(ids([at('late', '2026-01-01T12:00:00+00:00')])).toEqual(['intake', 'user-1', 'reply-1', 'user-2', 'reply-2', 'file-report:late']);
  expect(ids([at('second', '2026-01-01T10:30:00+00:00'), at('first', '2026-01-01T10:00:00+00:00')]))
    .toEqual(['intake', 'user-1', 'reply-1', 'file-report:first', 'file-report:second', 'user-2', 'reply-2']);
  expect(ids([at('old', null)])).toEqual(['intake', 'user-1', 'reply-1', 'user-2', 'reply-2']);
});

it('shows what the read first reported and the file a message was about', () => {
  const about = settledTurn(1, '2026-01-01T11:00:00+00:00', { request_settings: { model: 'm', max_tokens: 1, effort: 'low', about_file: aboutFile } });
  expect(discoveryTranscript({ intake: null, lines: [], files: [rota], turns: [turnViewFromSql(about)] })).toMatchObject([
    { role: 'assistant', parts: [{ type: 'data-file-report', data: { ...aboutFile, facts: ['45 volunteers'] } }] },
    { id: 'user-1', role: 'user', parts: [{ type: 'data-about-file', data: aboutFile }, { type: 'text', text: 'Message 1' }] },
    { id: 'reply-1' },
  ]);
});

it('shows no free reply used on an opening or a kept-open reply stored as free', () => {
  const ui = { id: 'reply', role: 'assistant', parts: [{ type: 'text', text: 'Hello' }, { type: 'data-charge', data: { kind: 'free' } }] };
  const charges = (['opening', 'kept-open', 'free'] as const).map((billing) => discoveryTranscript({ intake: null, lines: [], files: [],
    turns: [turnViewFromSql(settledTurn(1, '2026-01-01T09:00:00+00:00', { billing, assistant_ui: ui }))] }).at(-1));
  expect(charges).toMatchObject([{ kind: 'none' }, { kind: 'none' }, { kind: 'free' }].map((data) => ({ parts: [{ text: 'Hello' }, { type: 'data-charge', data }] })));
});

const aboutBody = { ...body, message: 'We are 50 now.', aboutFileId: fileId };

it('takes a reply about a file only with a file id, a message and no answers', () => {
  expect(decision(aboutBody)).toMatchObject({ ok: true, args: { p_message: 'We are 50 now.', p_settings: { about_file_id: fileId } } });
  const answers = [{ questionId: 'priority', choice: 'own', text: 'Track deadlines', certain: true }];
  for (const wrong of [{ aboutFileId: 'rota' }, { aboutFileId: null }, { message: '', answers }, { answers }, { mode: 'opening' }]) {
    expect(decision({ ...aboutBody, ...wrong })).toMatchObject({ ok: false, kind: 'invalid-request' });
  }
});

function aboutReads(files: FileRow[], turns: DiscoveryTurnSqlRow[] = []): CallerReads {
  const read = evolveBrief(testOpening('Need'), { kind: 'apply-file-facts', ...aboutFile, facts: rota.digest!.facts });
  if (read.kind !== 'changed') throw new Error('the file facts did not reach the brief');
  const asked = evolveBrief(read.brief, { kind: 'ask-topic', topicId: 'info', round: 1 });
  if (asked.kind !== 'changed') throw new Error('the topic was not asked');
  return { ...reads, discoveryFilesOf: async () => ({ ok: true, rows: files }), discoveryTurnsOf: async () => ({ ok: true, rows: turns }),
    discoveryBriefOf: async () => ({ ok: true, value: asked.brief }) };
}
function aboutArgs(): DiscoveryReserveArgs {
  const result = decision(aboutBody);
  if (!result.ok) throw new Error(result.reason);
  return result.args;
}
const noProvider = async () => { throw new Error('preparation must not call the provider'); };

it('refuses a file that is not in the project, but still replays a stored reply about it', async () => {
  const prepare = discoveryPrepare({ model: 'm', create: noProvider, stream: noProvider }, []);
  for (const files of [[], [{ ...rota, status: 'reading' as const }], [{ ...rota, removed_at: '2026-01-02' }]]) {
    expect(await prepare(caller, aboutArgs(), aboutReads(files))).toMatchObject({ ok: false, kind: 'no-such-file', status: 409, reason: 'The file is not in this project.' });
  }
  const parts = [{ type: 'text', text: 'Corrected.' }, { type: 'data-file-corrected', data: { ...aboutFile, changed: ['50 volunteers'], removed: [], kept: 1 } }];
  const stored = settledTurn(1, '2026-01-01T09:00:00+00:00', { user_message_id: 'message-1', assistant_ui: { id: 'reply-1', role: 'assistant', parts } });
  const prepared = await prepare(caller, aboutArgs(), aboutReads([], [stored]));
  if (!prepared.ok) throw new Error(prepared.reason);
  expect(replyStreamHead({ turn: stored, need: {}, context: [], replay: 'stored' }, prepared.args)?.replay).toEqual({ text: 'Corrected.', parts: [parts[1]] });
});

it('sends the corrected digest to settle and reports the change, also after a separate data report', async () => {
  const seen: Parameters<MessagesPort['create']>[0][] = [];
  const answer = (name: string, input: unknown) => ({ ok: true as const, text: '', model: 'm', stopReason: 'tool_use', usage: { inputTokens: 1, outputTokens: 1 }, toolUse: { name, input } });
  const port: MessagesPort = { model: 'm', stream: noProvider, create: async (request) => {
    seen.push(request);
    return request.toolChoice?.name === 'data_report' ? answer('data_report', { kinds: ['none'], reason: 'No personal\u0000 data.' })
      : answer('reply', { ' text': 'I corrected it.', ' data': null, questions: [], agreed: [{ topicId: 'info', answer: 'No personal data' }], openQuestions: [],
        fileFacts: [{ sectionId: 'usersToday', text: '50 volunteers' }, { sectionId: 'priority', text: 'Fewer gaps' }] });
  } };
  const earlier = settledTurn(1, '2026-01-01T09:00:00+00:00', { request_settings: { model: 'm', max_tokens: 1, effort: 'low', about_file: aboutFile } });
  const source = aboutReads([rota], [earlier]);
  const prepared = await discoveryPrepare(port, [])(caller, aboutArgs(), source);
  if (!prepared.ok) throw new Error(prepared.reason);
  expect(prepared.args.p_settings.about_file_digest).toEqual(rota.digest);
  const brief = await source.discoveryBriefOf(projectId);
  const acted = await discoveryAct(port)({ turn: { id: 'turn', seq: 2, billing: 'free', max_output_tokens: 4096, request_settings: {} },
    need: { title: 'Tracker' }, context: [], brief: brief.ok && brief.value, usage }, prepared.args);
  expect(acted.failure).toBeNull();
  expect(JSON.stringify(acted.args)).not.toContain('\\u0000');
  expect(seen.map((request) => request.toolChoice?.name)).toEqual(['reply', 'data_report']);
  expect(seen[1]!.messages.at(-2)).toEqual({ role: 'assistant', content: 'I corrected it.' });
  expect(seen[0]!.messages[0]!.content).toBe('About the file "rota.pdf": Message 1');
  expect(seen[0]!.messages.at(-1)!.content).toBe('About the file "rota.pdf": We are 50 now.');
  expect(acted.args?.p_elicitation).toMatchObject({
    fileDigest: { fileId, digest: { facts: [{ sectionId: 'usersToday', text: '50 volunteers' }, { sectionId: 'priority', text: 'Fewer gaps' }], questions: ['Which days?'] } },
    document: { usersToday: { text: '50 volunteers' }, dataTier: { tier: 0 } },
  });
  const corrected = { type: 'data-file-corrected', data: { ...aboutFile, changed: ['50 volunteers'], removed: ['45 volunteers'], kept: 1 } };
  expect(acted.tail).toContainEqual(corrected);
  expect((acted.args?.p_elicitation?.ui as { parts: unknown[] }).parts).toContainEqual(corrected);
});

it.each([
  ['fails', { ok: false as const, status: 429, reason: 'the provider answered 429' }, AI_UNAVAILABLE, 'the provider answered 429'],
  ['cannot be used', { ok: true as const, text: '', model: 'm', stopReason: 'tool_use', usage: { inputTokens: 1, outputTokens: 1 }, toolUse: null }, AI_ANSWER_UNUSABLE, 'The model did not report the data the tool will handle.'],
])('tells the NGO what happened when only the separate data report %s', async (_what, report, told, cause) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const port: MessagesPort = { model: 'm', stream: noProvider, create: async (request) => request.toolChoice?.name === 'data_report'
    ? report
    : { ok: true, text: '', model: 'm', stopReason: 'tool_use', usage: { inputTokens: 1, outputTokens: 1 }, toolUse: { name: 'reply',
      input: { text: 'I corrected it.', questions: [], agreed: [{ topicId: 'info', answer: 'No personal data' }], openQuestions: [], fileFacts: rota.digest!.facts } } } };
  const source = aboutReads([rota], []);
  const prepared = await discoveryPrepare(port, [])(caller, aboutArgs(), source);
  if (!prepared.ok) throw new Error(prepared.reason);
  const brief = await source.discoveryBriefOf(projectId);
  const acted = await discoveryAct(port)({ turn: { id: 'turn', seq: 2, max_output_tokens: 4096 }, need: { title: 'Tracker' }, context: [], brief: brief.ok && brief.value }, prepared.args);
  expect(JSON.parse(acted.failure!)).toEqual(told);
  expect(log).toHaveBeenCalledWith(`discovery-message: ${cause}`);
  log.mockRestore();
});

it('calls the newest turn running only while it is open and inside its deadline', () => {
  const opened = Date.parse('2027-01-01T10:00:00Z');
  const turn = (status: string) => turnViewFromSql(settledTurn(1, new Date(opened).toISOString(), { status, user_message_id: 'sent-1' } as Partial<DiscoveryTurnSqlRow>));
  expect(lastTurnOf([], opened)).toBeNull();
  expect(lastTurnOf([turn('open')], opened + 149_000)).toEqual({ messageId: 'sent-1', running: true });
  expect(lastTurnOf([turn('open')], opened + 151_000)).toEqual({ messageId: 'sent-1', running: false });
  expect(lastTurnOf([turn('failed')], opened + 1_000)).toEqual({ messageId: 'sent-1', running: false });
});

it('calls a sent message lost only when the server closed its turn or never got it', () => {
  const sent = { messageId: 'sent-1', sentAt: 50_000 };
  const state = (ids: string[], lastTurn: DiscoveryState['lastTurn'] = null) => ({ transcript: ids.map((id) => ({ id })), lastTurn }) as unknown as DiscoveryState;
  expect(sendFate(sent, state(['sent-1', 'reply']), 500_000)).toBe('arrived');
  expect(sendFate(sent, state([], { messageId: 'sent-1', running: true }), 190_000)).toBe('running');
  expect(sendFate(sent, state([], { messageId: 'sent-1', running: false }), 50_100)).toBe('lost');
  expect(sendFate(sent, state([], { messageId: 'older', running: false }), 52_000)).toBe('running');
  expect(sendFate(sent, state([], { messageId: 'older', running: false }), 61_000)).toBe('lost');
  expect(sendFate(sent, null, 61_000)).toBe('lost');
  expect(sendFate(sent, state([]), 20_000), 'a clock that went back does not hold the text').toBe('lost');
});
