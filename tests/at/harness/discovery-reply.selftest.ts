import { expect, it } from 'vitest';
import { snapshotOf } from '../../../supabase/functions/_shared/discovery-brief.ts';
import { planToolInput, TEST_TOPIC_PLAN, testOpening } from './discovery-topic-plan.ts';
import { parseReplyInput, parseTopicPlan, planReplyTurn, replyCharge, replyTool, screenUsage } from '../../../supabase/functions/_shared/discovery-reply.ts';
import { SCOPE_COPY } from '../../../supabase/functions/_shared/scope-copy.ts';
import { NAME } from '../../../src/components/discovery/a11y.ts';
import { evolveBrief, type TopicPlan } from '../../../supabase/functions/_shared/discovery-brief.ts';

const TOPICS = ['priority', 'booking', 'measure', 'owner', 'info', 'rules'];

function askedBrief() {
  const opened = testOpening('Track grants.');
  const planned = planReplyTurn({
    current: opened, need: 'Track grants.', answers: [], userMessageId: 'open-1', round: 1,
    plan: null, topicIds: TOPICS, openingTitle: null, discoveryFileCount: 3,
    toolInput: {
      text: 'What should improve first?',
      questions: [{ topicId: 'priority', suggestion: 'Less coordination time', suggested: 'o1', importance: 'needed', reason: 'A clear priority keeps the first version small.' }],
      agreed: [], openQuestions: [],
    },
  });
  if (!planned.ok) throw new Error('the opening question did not parse');
  return planned.brief;
}

it('parses a reply and rejects an unknown topic, a missing field and an extra field', () => {
  const valid = {
    text: 'Noted.',
    questions: [{ topicId: 'booking', suggestion: 'Volunteers book themselves', suggested: 'o1', importance: 'needed', reason: 'This decides who needs access.' }],
    agreed: [{ topicId: 'priority', answer: 'Less coordination time' }],
    openQuestions: [{ topicId: 'measure', importance: 'later' }],
  };
  expect(parseReplyInput(valid, TOPICS)).toEqual(valid);
  expect(replyTool(TOPICS).input_schema.required[0]).toBe('text');
  expect(parseReplyInput({ ...valid, text: 1 }, TOPICS)).toBeNull();
  expect(parseReplyInput({ ...valid, extra: true }, TOPICS)).toBeNull();
  expect(parseReplyInput({ ...valid, questions: [{ ...valid.questions[0], topicId: 'nope' }] }, TOPICS)).toBeNull();
  expect(parseReplyInput({ ...valid, openQuestions: [{ topicId: 'measure', importance: 'urgent' }] }, TOPICS)).toBeNull();
});

it('reads an open question sent as a bare topic id, taking its importance from the question card', () => {
  const parsed = parseReplyInput({
    text: 'Let us start with the main goal.',
    questions: [{ topicId: 'booking', suggestion: 'Volunteers book themselves', suggested: 'o1', importance: 'later', reason: 'This decides who needs access.' }],
    agreed: [],
    openQuestions: ['booking', 'measure'],
  }, TOPICS);
  expect(parsed?.openQuestions).toEqual([{ topicId: 'booking', importance: 'later' }, { topicId: 'measure', importance: 'needed' }]);
  expect(parseReplyInput({ text: 'x', questions: [], agreed: [], openQuestions: ['nope'] }, TOPICS)).toBeNull();
});

it('reads a complete reply that sends an optional field as null or with a space in its name', () => {
  const reply = { text: 'Noted.', questions: [], agreed: [{ topicId: 'owner', answer: 'Our operations lead' }], openQuestions: [] };
  const fit = { verdict: 'fits', cause: 'none', reason: '', reshaping: '' };
  expect(parseReplyInput({ ...reply, data: null, fit }, TOPICS)).toEqual({ ...reply, data: { kinds: [], reason: '' }, fit: { verdict: 'fits', reason: '' } });
  expect(parseReplyInput({ ...reply, causeLabels: null, fit: null }, TOPICS)).toEqual(reply);
  expect(parseReplyInput({ ...reply, ' fit': fit }, TOPICS)).toEqual({ ...reply, fit: { verdict: 'fits', reason: '' } });
  expect(parseReplyInput({ ...reply, agreed: null }, TOPICS)).toBeNull();
  expect(parseReplyInput({ ...reply, ' fit': { ...fit, verdict: 'maybe' } }, TOPICS)).toBeNull();
  const health = { kinds: ['health'], reason: 'Medical records.' };
  expect(parseReplyInput({ ...reply, data: health, ' data': { kinds: ['none'], reason: 'Counts only.' } }, TOPICS)).toBeNull();
  expect(parseReplyInput({ ...reply, data: health, ' data': null }, TOPICS)).toBeNull();
  expect(parseReplyInput({ ...reply, agreed: null, ' agreed': [] }, TOPICS)).toBeNull();
});

it('asks for the data report again when the reply names no kind of data', () => {
  const asked = evolveBrief(askedBrief(), { kind: 'ask-topic', topicId: 'info', round: 1 });
  if (asked.kind !== 'changed') throw new Error('info was not asked');
  const planned = planReplyTurn({
    current: asked.brief, need: 'Track grants.', userMessageId: 'user-1', round: 2, plan: null, topicIds: TOPICS, openingTitle: null, discoveryFileCount: 0,
    answers: [{ questionId: 'info', choice: 'o1', text: 'Availability and shifts', certain: true }],
    toolInput: { text: 'Noted.', questions: [], agreed: [], openQuestions: [], data: { kinds: [], reason: 'Availability and shifts.' } },
  });
  expect(planned).toMatchObject({ ok: true, dataReportMissing: true });
  if (!planned.ok) return;
  expect(planned.brief.document.dataTier).toBeNull();
  const reply = { text: 'Noted.', questions: [], agreed: [], openQuestions: [] };
  expect(parseReplyInput({ ...reply, data: { kinds: ['secret'], reason: 'Unknown kind.' } }, TOPICS)).toBeNull();
});

it('asks for the data report again when a later answer makes the reply name no kind of data', () => {
  const asked = evolveBrief(askedBrief(), { kind: 'ask-topic', topicId: 'info', round: 1 });
  if (asked.kind !== 'changed') throw new Error('info was not asked');
  const rated = structuredClone(asked.brief);
  rated.document.topics.info!.state = { kind: 'agreed', answer: 'Shift counts only', source: { kind: 'chat', round: 2 }, answerMessageId: null };
  rated.document.dataTier = { tier: 0, kinds: ['none'], reason: 'No personal data.', responsibility: 'ngo' };
  const edited = evolveBrief(rated, { kind: 'edit', sectionId: 'info', text: 'Medical records of clients' });
  if (edited.kind !== 'changed') throw new Error('info was not edited');
  const withEmptyReport = (current: typeof rated, answers: Parameters<typeof planReplyTurn>[0]['answers'], data: unknown = { kinds: [], reason: 'See the answer.' }) => planReplyTurn({
    current, need: 'Track grants.', userMessageId: 'user-3', round: 3, plan: null, topicIds: TOPICS, openingTitle: null, discoveryFileCount: 0, answers,
    toolInput: { text: 'Noted.', questions: [], agreed: [], openQuestions: [], data },
  });
  expect(withEmptyReport(rated, [{ questionId: 'info', choice: 'uncertain', text: NAME.notSure, certain: false }])).toMatchObject({ dataReportMissing: true });
  expect(withEmptyReport(rated, [{ questionId: 'priority', choice: 'own', text: 'Track medical conditions', certain: true }])).toMatchObject({ dataReportMissing: true });
  expect(withEmptyReport(edited.brief, [])).toMatchObject({ dataReportMissing: true });
  expect(withEmptyReport(rated, [{ questionId: 'priority', choice: 'own', text: 'Track medical conditions', certain: true }], null)).toMatchObject({ dataReportMissing: true });
});

function askedData() {
  const asked = evolveBrief(askedBrief(), { kind: 'ask-topic', topicId: 'info', round: 1 });
  if (asked.kind !== 'changed') throw new Error('info was not asked');
  return asked.brief;
}

function dataTurn(current: ReturnType<typeof askedData>, round: number, fields: Record<string, unknown>, answer?: { text: string; certain: boolean }) {
  const planned = planReplyTurn({ current, need: 'Track grants.', userMessageId: `user-${round}`, round, plan: null, topicIds: TOPICS,
    answers: answer ? [{ questionId: 'info', choice: 'own', ...answer }] : [],
    openingTitle: null, discoveryFileCount: 0, toolInput: { text: 'Noted.', questions: [], agreed: [], openQuestions: [], ...fields } });
  if (!planned.ok) throw new Error('the reply did not parse');
  return planned;
}

const owner = (answer: string) => ({ topicId: 'owner', answer });
const reports = (kind: string) => ({ kinds: [kind], reason: `Reported ${kind}.` });
const withdrawn = [{ topicId: 'info', importance: 'needed' }];
const ratedTier0 = () => dataTurn(askedData(), 2, { agreed: [{ topicId: 'info', answer: 'Shift counts' }, owner('Dana')], data: reports('none') }).brief;

it('keeps a withdrawn data answer unsure when the answer it depends on changes', () => {
  const rated = ratedTier0();
  expect(rated.document.dataTier?.tier).toBe(0);
  const together = dataTurn(rated, 3, { agreed: [owner('Sam')], openQuestions: withdrawn });
  const later = dataTurn(dataTurn(rated, 3, { openQuestions: withdrawn }).brief, 4, { agreed: [owner('Sam')] });
  const underReview = dataTurn(rated, 3, { agreed: [owner('Sam')] }).brief;
  expect(underReview.document.topics.info).toMatchObject({ needsReview: true, reviewBecause: 'owner' });
  const afterReview = dataTurn(underReview, 4, { openQuestions: withdrawn });
  for (const planned of [together, later, afterReview]) {
    expect(planned.brief.document.dataTier).toMatchObject({ tier: 2, kinds: ['unsure'] });
    expect(planned.dataReportMissing).toBe(false);
  }
});

it('ignores a data report on a withdrawn answer', () => {
  const together = dataTurn(ratedTier0(), 3, { openQuestions: withdrawn, data: reports('health') });
  const later = dataTurn(together.brief, 4, { data: reports('health') });
  const empty = dataTurn(together.brief, 4, { data: { kinds: [], reason: 'No answer.' } });
  for (const planned of [together, later, empty]) {
    expect(planned.brief.document.dataTier).toMatchObject({ tier: 2, kinds: ['unsure'] });
    expect(planned.dataReportMissing).toBe(false);
  }
});

it('states a data tier in the chat only when the AI rates the answer', () => {
  const removed = dataTurn(ratedTier0(), 3, { openQuestions: withdrawn });
  expect(removed.text).toBe('Noted.');
  expect(dataTurn(removed.brief, 4, { data: reports('health') }, { text: 'Medical notes', certain: true }).text).toContain(SCOPE_COPY.dataTier.tier2);
  const unsure = dataTurn(askedData(), 2, {}, { text: NAME.notSure, certain: false });
  expect(unsure.text).toBe('Noted.');
  expect(dataTurn(unsure.brief, 3, { data: reports('unsure') }).text).toContain(SCOPE_COPY.dataTier.tier2);
});

it('applies the answer before the model update and ignores a repeated agreed topic', () => {
  const current = askedBrief();
  const planned = planReplyTurn({
    current, need: 'Track grants.', userMessageId: 'user-1', round: 2, plan: null, topicIds: TOPICS, openingTitle: null, discoveryFileCount: 0,
    answers: [{ questionId: 'priority', choice: 'o1', text: 'Less coordination time', certain: true }],
    toolInput: {
      text: 'I recorded a different priority.',
      questions: [],
      agreed: [{ topicId: 'priority', answer: 'The model invented this' }],
      openQuestions: [],
    },
  });
  expect(planned.ok).toBe(true);
  if (!planned.ok) return;
  expect(planned.brief.revision).toBe(current.revision + 1);
  expect(planned.brief.document.topics.priority?.state).toMatchObject({ kind: 'agreed', answer: 'Less coordination time' });
  expect(planned.filed).toEqual([{ id: 'priority', title: 'Main priority' }]);
  const repeated = planReplyTurn({
    current: planned.brief, need: 'Track grants.', answers: [], userMessageId: 'user-2', round: 3,
    plan: null, topicIds: TOPICS, openingTitle: null, discoveryFileCount: 0,
    toolInput: {
      text: 'Still the same priority.',
      questions: [],
      agreed: [{ topicId: 'priority', answer: 'Less coordination time' }],
      openQuestions: [],
    },
  });
  expect(repeated.ok).toBe(true);
  if (!repeated.ok) return;
  expect(repeated.changed).toBe(false);
  expect(repeated.brief.revision).toBe(planned.brief.revision);
});

it('releases the credit when the tool input is invalid', () => {
  const current = testOpening('Track grants.');
  expect(planReplyTurn({
    current, need: 'Track grants.', answers: [], userMessageId: 'user-3', round: 1,
    plan: null, topicIds: TOPICS, openingTitle: null, discoveryFileCount: 0, toolInput: { text: 'No update.' },
  })).toEqual({ ok: false, release: true });
});


it('bounds, canonicalises and deduplicates labels in the reply tool', () => {
  const input = { text: 'Recorded.', questions: [], agreed: [], openQuestions: [], causeLabels: [' Food  Security ', 'food security'] };
  expect(parseReplyInput(input, TOPICS)?.causeLabels).toEqual(['food security']);
  expect(parseReplyInput({ ...input, causeLabels: [''] }, TOPICS)?.causeLabels, 'a blank label means no label').toEqual([]);
  expect(parseReplyInput({ ...input, causeLabels: ['Unknown'] }, TOPICS)?.causeLabels, 'the word unknown means no label').toEqual([]);
  for (const causeLabels of [['a', 'b', 'c', 'd'], ['x'.repeat(41)], [1]]) {
    expect(parseReplyInput({ ...input, causeLabels }, TOPICS)).toBeNull();
  }
});
it('a later reply cannot restore a label the NGO removed', () => {
  const current = testOpening('Food bank shelf list.');
  current.document.removedCauseLabels = ['food security'];
  const plan = planReplyTurn({ current, need: current.document.need.text, answers: [], userMessageId: 'turn', round: 2,
    plan: null, topicIds: TOPICS, openingTitle: null, discoveryFileCount: 0,
    toolInput: { text: 'Recorded.', questions: [], agreed: [], openQuestions: [], causeLabels: ['food security'] } });
  expect(plan.ok && plan.brief.document.causeLabels).toEqual([]);
});

const OPENING_TURN = { current: null, need: 'Track donors.', answers: [], userMessageId: 'open', round: 1, openingTitle: 'Donor tracking', discoveryFileCount: 0 };
const OPENING_REPLY = {
  text: 'Let us start with your main priority.',
  questions: [{ topicId: 'donors', suggestion: 'A shared donor list', suggested: 'A shared donor list', importance: 'needed', reason: 'The list decides what the tool keeps.' }],
  agreed: [], openQuestions: [],
};
const DONOR_TOPIC = {
  id: 'donors', title: 'Donor records', why: 'The donor list is what the tool keeps up to date.', dependsOn: ['priority'],
  question: 'Where do you keep donors today?', options: ['A shared donor list', 'Paper forms'], suggested: 'A shared donor list',
  recommendation: 'Suggested: a shared donor list.', uncertaintyHelp: 'To find out: ask who records a new gift.',
};
const KEY_ENTRIES = planToolInput(TEST_TOPIC_PLAN).topics.slice(0, 3);
const withTopics = (topics: Record<string, unknown>[]) => ({ topics: [...KEY_ENTRIES, ...topics], fileExamples: ['donor list'] });
const DONOR_PLAN = parseTopicPlan(withTopics([DONOR_TOPIC]))!;
const DONOR_IDS = ['priority', 'donors', 'info', 'owner'];

function openingWith(plan: TopicPlan | null, discoveryFileCount = 0, toolInput: unknown = OPENING_REPLY) {
  return planReplyTurn({ ...OPENING_TURN, discoveryFileCount, plan, topicIds: DONOR_IDS, toolInput });
}

it('builds the opening brief from the plan, with fixed titles for the key topics', () => {
  expect(DONOR_PLAN).not.toBeNull();
  const planned = openingWith(DONOR_PLAN);
  expect(planned.ok).toBe(true);
  if (!planned.ok) return;
  const topics = snapshotOf(planned.brief).topics;
  expect(topics.map((topic) => [topic.id, topic.title])).toEqual([
    ['priority', 'Main priority'],
    ['donors', 'Donor records'],
    ['info', 'Information handled'],
    ['owner', 'Maintenance owner'],
  ]);
  expect(planned.brief.document.topics.donors?.definition.options.map((option) => option.label)).toEqual(['A shared donor list', 'Paper forms']);
  expect(planned.brief.document.questions.donors).toBeDefined();
  expect(planned.brief.document.dependsOn).toEqual({ donors: ['priority'] });
});

it('rejects a plan with a duplicate id, a key topic twice, a reserved id, too many topics, a missing key topic or an unknown dependency', () => {
  const bad = [
    withTopics([DONOR_TOPIC, DONOR_TOPIC]),
    withTopics([{ ...DONOR_TOPIC, id: 'owner' }]),
    withTopics([{ ...DONOR_TOPIC, id: 'need' }]),
    withTopics(['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map((id) => ({ ...DONOR_TOPIC, id, dependsOn: [] }))),
    { topics: [...KEY_ENTRIES.slice(0, 2), DONOR_TOPIC], fileExamples: ['donor list'] },
    withTopics([{ ...DONOR_TOPIC, dependsOn: ['grants'] }]),
    withTopics([{ ...DONOR_TOPIC, dependsOn: ['donors'] }]),
    { ...withTopics([DONOR_TOPIC]), fileExamples: [] },
  ];
  for (const plan of bad) expect(parseTopicPlan(plan)).toBeNull();
  expect(parseTopicPlan(withTopics(['a1', 'a2', 'a3', 'a4', 'a5'].map((id) => ({ ...DONOR_TOPIC, id, dependsOn: [] }))))).not.toBeNull();
});

it('takes a new topic id that has an underscore', () => {
  expect(parseTopicPlan(withTopics([{ ...DONOR_TOPIC, id: 'date_changes' }]))?.topics[0]?.id).toBe('date_changes');
});

it('offers the suggested answer of a plan as an option when the options leave it out', () => {
  const optionsOf = (topic: Record<string, unknown>) => parseTopicPlan(withTopics([{ ...DONOR_TOPIC, ...topic }]))?.topics[0]?.options;
  expect(optionsOf({ suggested: 'A spreadsheet' })).toEqual(['A spreadsheet', 'A shared donor list', 'Paper forms']);
  expect(optionsOf({ suggested: 'A spreadsheet', options: ['One', 'Two', 'Three', 'Four'] })).toEqual(['A spreadsheet', 'One', 'Two', 'Three']);
  expect(optionsOf({})).toEqual(DONOR_TOPIC.options);
});

it('releases the first reply when there is no brief and no plan', () => {
  expect(openingWith(null)).toEqual({ ok: false, release: true });
});

it('names the files that would help this need on the opening reply, unless the NGO already has three files', () => {
  const asked = openingWith(DONOR_PLAN);
  expect(asked.ok && asked.suffix).toContain('Files that would help this need: donor list.');
  const full = openingWith(DONOR_PLAN, 3);
  expect(full.ok).toBe(true);
  if (!full.ok) return;
  expect(full.text).not.toContain('Files that would help this need');
});

it('gives the screen the fuel used today, which is none while the server spends no fuel', () => {
  const payload = {
    daily_left: 0, daily_grant: 10, available_micros: 1_600_000, reserved_micros: 0, allocation_micros: 0,
    settled_micros: 0, hold_micros: 100_000, next_reply: 'paid', next_reset_at: '2026-12-11T00:00:00.000Z',
  };
  expect(screenUsage(payload)?.spentTodayMicros).toBe(0);
  expect(screenUsage({ ...payload, spent_today_micros: 250_000 })?.spentTodayMicros).toBe(250_000);
});

it('requires the complete fact list on a reply about a file and refuses it on any other reply', () => {
  const plain = { text: 'Corrected.', questions: [], agreed: [], openQuestions: [] };
  const about = { ...plain, fileFacts: [{ sectionId: 'usersToday', text: ' 50 volunteers ' }, { sectionId: 'booking', text: 'By phone' }] };
  expect(replyTool(TOPICS, true).input_schema.required).toContain('fileFacts');
  expect(replyTool(TOPICS).input_schema.properties).not.toHaveProperty('fileFacts');
  expect(parseReplyInput(about, TOPICS, true)?.fileFacts).toEqual([{ sectionId: 'usersToday', text: '50 volunteers' }, { sectionId: 'booking', text: 'By phone' }]);
  expect(parseReplyInput(plain, TOPICS, true)).toBeNull();
  expect(parseReplyInput(about, TOPICS)).toBeNull();
  expect(parseReplyInput({ ...about, fileFacts: [{ sectionId: 'need', text: 'A rota' }] }, TOPICS, true)).toBeNull();
});

it('charges nothing for the opening and for a kept-open reply', () => {
  expect(['opening', 'kept-open', 'free', 'fuel'].map((billing) => replyCharge(billing).kind)).toEqual(['none', 'none', 'free', 'paid']);
});
