import { expect, it } from 'vitest';
import {
  applyReplyTurn,
  BRIEF_REASONS,
  decideFinish,
  evolveBrief,
  requiredAgreement,
  snapshotOf,
  type BriefVersion,
  type Confirmation,
  type FinishInput,
} from '../../../supabase/functions/_shared/discovery-brief.ts';
import { decideDiscoveryBrief, prepareDiscoveryBrief, renderDiscoveryBrief } from '../../../supabase/functions/_shared/discovery-brief-write.ts';
import type { Caller } from '../../../supabase/functions/_shared/caller.ts';
import type { AccountWriteRouteInput } from '../../../supabase/functions/_shared/write-routes.ts';
import { testOpening } from './discovery-topic-plan.ts';
import { NAME, TEXT } from '../../../src/components/discovery/a11y.ts';

const NEED = 'We coordinate 45 volunteers across three community kitchens.';

function changedBrief(version: BriefVersion, command: Parameters<typeof evolveBrief>[1]): BriefVersion {
  const result = evolveBrief(version, command);
  expect(result.kind).toBe('changed');
  if (result.kind !== 'changed') throw new Error('expected a changed brief');
  return result.brief;
}

function withKeyTopics(version: BriefVersion): BriefVersion {
  return ['priority', 'owner', 'info'].reduce((brief, topicId) => changedBrief(brief, { kind: 'accept-suggestion', topicId }), version);
}

function finishInput(overrides: Partial<FinishInput> & { existing?: Confirmation | null } = {}): FinishInput {
  return {
    acks: { reviewed: true, openGaps: true, data: false },
    filesReading: false,
    actor: { id: 'actor-1', displayName: 'Sam Taylor' },
    at: '2026-10-02T12:00:00.000Z',
    existing: null,
    ...overrides,
  };
}

it('keeps an unchanged section edit on the same revision and source', () => {
  const version = testOpening(NEED);
  const result = evolveBrief(version, { kind: 'edit', sectionId: 'need', text: NEED });
  expect(result.kind).toBe('unchanged');
  if (result.kind !== 'unchanged') return;
  expect(result.brief.revision).toBe(1);
  expect(result.brief.document.need).toEqual({ text: NEED, source: { kind: 'intake' } });
});

it('bumps a real edit once and writes the person line', () => {
  const version = testOpening(NEED);
  const result = evolveBrief(version, { kind: 'edit', sectionId: 'need', text: 'A new need' });
  expect(result.kind).toBe('changed');
  if (result.kind !== 'changed') return;
  expect(result.brief.revision).toBe(2);
  expect(result.filed).toEqual([]);
  expect(result.personLine).toEqual({
    id: 'you-2',
    role: 'user',
    parts: [{ type: 'text', text: 'You changed The need: A new need' }],
  });
  expect(result.brief.document.need).toEqual({ text: 'A new need', source: { kind: 'edit', revision: 2 } });
  const again = evolveBrief(result.brief, { kind: 'edit', sectionId: 'need', text: 'A new need' });
  expect(again.kind).toBe('unchanged');
  if (again.kind !== 'unchanged') return;
  expect(again.brief.revision).toBe(2);
  expect(again.brief.document.need.source).toEqual({ kind: 'edit', revision: 2 });
});

it('keeps a topic not sure when the screen saves its not-sure answer as an edit', () => {
  const agreed = changedBrief(testOpening(NEED), { kind: 'edit', sectionId: 'priority', text: 'Less coordination time' });
  const kept = changedBrief(agreed, { kind: 'edit', sectionId: 'priority', text: NAME.notSure });
  expect(kept.document.topics.priority!.state.kind).toBe('not-sure');
  expect(evolveBrief(kept, { kind: 'edit', sectionId: 'priority', text: NAME.notSure }).kind).toBe('unchanged');
});

it('marks an answered dependent when an accepted suggestion changes its prerequisite', () => {
  const version = testOpening(NEED);
  version.document.topics.priority!.state = { kind: 'agreed', answer: 'Fewer unfilled shifts', source: { kind: 'chat', round: 1 }, answerMessageId: null };
  version.document.topics.measure!.state = {
    kind: 'agreed',
    answer: 'Two hours a week, down from four',
    source: { kind: 'chat', round: 1 },
    answerMessageId: 'msg-measure',
  };
  const result = evolveBrief(version, { kind: 'accept-suggestion', topicId: 'priority' });
  expect(result.kind).toBe('changed');
  if (result.kind !== 'changed') return;
  expect(result.brief.revision).toBe(2);
  expect(result.personLine).toEqual({
    id: 'you-2',
    role: 'user',
    parts: [{ type: 'text', text: 'You used the suggestion for Main priority: Less coordination time' }],
  });
  expect(result.brief.document.topics.priority?.state).toEqual({
    kind: 'agreed',
    answer: 'Less coordination time',
    source: { kind: 'accepted-suggestion' },
    answerMessageId: 'you-2',
  });
  const measure = result.brief.document.topics.measure!;
  expect(measure.needsReview).toBe(true);
  expect(measure.state).toEqual(version.document.topics.measure?.state);
  const repeat = evolveBrief(result.brief, { kind: 'accept-suggestion', topicId: 'priority' });
  expect(repeat.kind).toBe('unchanged');
});

it('asks a topic once and leaves a second ask unchanged', () => {
  const version = testOpening(NEED);
  const asked = evolveBrief(version, { kind: 'ask-topic', topicId: 'priority', round: 1 });
  expect(asked.kind).toBe('changed');
  if (asked.kind !== 'changed') return;
  expect(asked.brief.revision).toBe(2);
  expect(asked.personLine).toBeNull();
  expect(snapshotOf(asked.brief).questions).toHaveLength(1);
  expect(snapshotOf(asked.brief).questions[0]).toMatchObject({
    id: 'priority',
    topicId: 'priority',
    text: 'What should improve first?',
    askedInRound: 1,
  });
  const again = evolveBrief(asked.brief, { kind: 'ask-topic', topicId: 'priority' });
  expect(again.kind).toBe('unchanged');
  if (again.kind !== 'unchanged') return;
  expect(again.brief.revision).toBe(2);
  expect(snapshotOf(again.brief).questions).toHaveLength(1);
  expect(evolveBrief(version, { kind: 'ask-topic', topicId: 'missing' }).kind).toBe('refused');
});

it('leaves a missing cause label unchanged', () => {
  const version = testOpening(NEED);
  const result = evolveBrief(version, { kind: 'remove-label', label: 'Food' });
  expect(result.kind).toBe('unchanged');
  if (result.kind !== 'unchanged') return;
  expect(result.brief.revision).toBe(1);
  expect(result.brief.document.removedCauseLabels).toEqual([]);
});

it('applies the same answer twice and bumps once, keeping provenance', () => {
  const asked = changedBrief(testOpening(NEED), { kind: 'ask-topic', topicId: 'priority', round: 1 });
  const command = {
    kind: 'apply-answers' as const,
    round: 1,
    userMessageId: 'msg-1',
    answers: [{ questionId: 'priority', choice: 'o1', text: 'Less coordination time', certain: true }],
  };
  const first = evolveBrief(asked, command);
  expect(first.kind).toBe('changed');
  if (first.kind !== 'changed') return;
  expect(first.brief.revision).toBe(asked.revision + 1);
  expect(first.personLine).toBeNull();
  expect(first.filed).toEqual([{ id: 'priority', title: 'Main priority' }]);
  const second = evolveBrief(first.brief, command);
  expect(second.kind).toBe('unchanged');
  if (second.kind !== 'unchanged') return;
  expect(second.brief.revision).toBe(first.brief.revision);
  expect(second.brief.document.topics.priority?.state).toEqual({
    kind: 'agreed',
    answer: 'Less coordination time',
    source: { kind: 'chat', round: 1 },
    answerMessageId: 'msg-1',
  });
});

it('keeps a not-sure answer open with the note typed after it', () => {
  const asked = changedBrief(testOpening(NEED), { kind: 'ask-topic', topicId: 'priority', round: 1 });
  const answer = (text: string) => ({ kind: 'apply-answers' as const, round: 1, userMessageId: 'msg-1',
    answers: [{ questionId: 'priority', choice: 'uncertain', text, certain: false }] });
  const noted = changedBrief(asked, answer(`${NAME.notSure}Ask the kitchen leads first.`));
  expect(noted.document.topics.priority?.state).toMatchObject({ kind: 'not-sure', note: 'Ask the kitchen leads first.' });
  expect(evolveBrief(noted, answer(`${NAME.notSure} Ask the kitchen leads first.`)).kind).toBe('unchanged');
  const plain = changedBrief(noted, answer(NAME.notSure));
  expect(plain.document.topics.priority?.state).not.toHaveProperty('note');
  const edited = changedBrief(plain, { kind: 'edit', sectionId: 'priority', text: `${NAME.notSure} Board meets Monday.` });
  expect(edited.document.topics.priority?.state).toMatchObject({ kind: 'not-sure', note: 'Board meets Monday.' });
});

it('returns the same confirmation when finish is repeated at one revision', () => {
  const version = withKeyTopics(testOpening(NEED));
  const first = decideFinish(version, finishInput({ acks: { reviewed: true, openGaps: true, data: true } }));
  expect(first.ok).toBe(true);
  if (!first.ok) return;
  expect(first.confirmation.approver).toBe('Sam Taylor');
  expect(first.confirmation.revision).toBe(4);
  expect(first.confirmation.acceptedGaps.map((gap) => gap.topicId)).toEqual(['booking', 'measure', 'rules']);
  const second = decideFinish(version, finishInput({
    filesReading: true,
    at: '2026-10-03T00:00:00.000Z',
    actor: { id: 'other', displayName: 'Someone Else' },
    acks: { reviewed: true, openGaps: false, data: true },
    existing: first.confirmation,
  }));
  expect(second).toEqual(first);
  expect(version.revision).toBe(4);
});

it('refuses finish while a key topic has no agreed answer, and names it', () => {
  const opening = testOpening(NEED);
  expect(decideFinish(opening, finishInput({ acks: { reviewed: true, openGaps: true, data: true } }))).toEqual({
    ok: false, kind: 'key-topics-open',
    reason: 'Finish needs an agreed answer for: Main priority, Information handled, Maintenance owner.',
  });
  const twoAgreed = changedBrief(changedBrief(opening, { kind: 'accept-suggestion', topicId: 'priority' }),
    { kind: 'accept-suggestion', topicId: 'owner' });
  const keptOpen = changedBrief(twoAgreed, { kind: 'edit', sectionId: 'info', text: NAME.notSure });
  expect(keptOpen.document.topics.info!.state.kind).toBe('not-sure');
  expect(decideFinish(keptOpen, finishInput({ acks: { reviewed: true, openGaps: true, data: true } }))).toEqual({
    ok: false, kind: 'key-topics-open', reason: 'Finish needs an agreed answer for: Information handled.',
  });
  const reviewing = withKeyTopics(opening);
  reviewing.document.topics.owner!.needsReview = true;
  expect(decideFinish(reviewing, finishInput())).toMatchObject({ ok: false, kind: 'key-topics-open',
    reason: 'Finish needs an agreed answer for: Maintenance owner.' });
  const agreed = withKeyTopics(opening);
  expect(decideFinish(agreed, finishInput({ acks: { reviewed: true, openGaps: false, data: false } })))
    .toEqual({ ok: false, kind: 'open-gaps', reason: BRIEF_REASONS.openGaps });
  expect(decideFinish(agreed, finishInput()), 'a data answer the AI has not rated needs the data acknowledgement').toMatchObject({ ok: false, kind: 'data-ack' });
  expect(decideFinish(agreed, finishInput({ acks: { reviewed: true, openGaps: true, data: true } }))).toMatchObject({ ok: true, confirmation: { revision: 4 } });
});

it('counts a key topic as required even when its stored flag says otherwise, and derives key from the id', () => {
  const version = withKeyTopics(testOpening(NEED));
  for (const id of ['booking', 'measure', 'rules']) version.document.topics[id]!.required = false;
  version.document.topics.owner!.required = false;
  Object.assign(version.document.topics.owner!, { key: false });
  version.document.topics.owner!.state = { kind: 'open' };
  expect(requiredAgreement(version)).toEqual({ agreed: 2, total: 3, ready: false });
  const owner = snapshotOf(version).topics.find((topic) => topic.id === 'owner')!;
  expect(owner.key).toBe(true);
  expect(snapshotOf(version).topics.filter((topic) => topic.key).map((topic) => topic.id).sort()).toEqual(['info', 'owner', 'priority']);
});

it('refuses finish for a file still reading, open gaps, and a missing data acknowledgement', () => {
  const version = withKeyTopics(testOpening(NEED));
  expect(decideFinish(version, finishInput({ filesReading: true, acks: { reviewed: true, openGaps: false, data: false } })))
    .toEqual({ ok: false, kind: 'file-reading', reason: BRIEF_REASONS.fileReading });
  expect(decideFinish(version, finishInput({ acks: { reviewed: true, openGaps: false, data: false } })))
    .toEqual({ ok: false, kind: 'open-gaps', reason: BRIEF_REASONS.openGaps });
  version.document.dataTier = { tier: 2, kinds: ['special-category'], reason: 'The tool handles contact details.', responsibility: 'ngo' };
  expect(decideFinish(version, finishInput())).toEqual({ ok: false, kind: 'data-ack', reason: BRIEF_REASONS.dataAck });
  const allowed = decideFinish(version, finishInput({ acks: { reviewed: true, openGaps: true, data: true } }));
  expect(allowed.ok).toBe(true);
});

it('finishes a fully settled brief without a gaps acknowledgement', () => {
  let version = testOpening(NEED);
  for (const topicId of ['priority', 'measure', 'booking', 'rules', 'owner', 'info']) {
    version = changedBrief(version, { kind: 'accept-suggestion', topicId });
  }
  expect(version.revision).toBe(7);
  expect(version.document.topicOrder.every((id) => {
    const topic = version.document.topics[id]!;
    return topic.state.kind === 'agreed' && topic.needsReview !== true;
  })).toBe(true);
  const finished = decideFinish(version, finishInput({ acks: { reviewed: true, openGaps: false, data: true } }));
  expect(finished).toMatchObject({
    ok: true,
    confirmation: { revision: 7, approver: 'Sam Taylor', acceptedGaps: [] },
  });
  expect(version.revision).toBe(7);
});

it('projects a snapshot the screen can read, and keeps a removed label off it', () => {
  const version = testOpening(NEED);
  version.document.causeLabels = ['Food', 'Health'];
  const removed = evolveBrief(version, { kind: 'remove-label', label: 'Food' });
  expect(removed.kind).toBe('changed');
  if (removed.kind !== 'changed') return;
  expect(removed.brief.document.causeLabels).toEqual(['Health']);
  expect(removed.brief.document.removedCauseLabels).toEqual(['Food']);
  const snapshot = snapshotOf(removed.brief);
  expect(snapshotOf(removed.brief)).toEqual(snapshot);
  expect(Object.keys(snapshot)).toEqual([
    'revision', 'need', 'usersToday', 'successMeasure', 'topics', 'questions', 'dataTier', 'fit', 'causeLabels',
  ]);
  expect(snapshot.causeLabels).toEqual(['Health']);
  expect(snapshot.topics).toHaveLength(6);
  expect(Object.keys(snapshot.topics[0] ?? {})).toEqual([
    'id', 'title', 'required', 'key', 'importance', 'why', 'suggestion', 'plannedQuestion', 'state',
  ]);
  expect(snapshot.questions).toEqual([]);
  expect(snapshot.revision).toBe(2);
  const restored = evolveBrief(removed.brief, { kind: 'remove-label', label: 'Food' });
  expect(restored.kind).toBe('unchanged');
  if (restored.kind !== 'unchanged') return;
  expect(restored.brief.document.removedCauseLabels).toEqual(['Food']);
});

it('records file facts without agreeing any topic, and a later file never replaces a filled section', () => {
  const version = testOpening(NEED);
  version.document.topics.priority!.required = false;
  const applied = evolveBrief(version, {
    kind: 'apply-file-facts',
    fileId: 'rota',
    fileName: 'volunteer-rota.pdf',
    facts: [
      { sectionId: 'need', text: 'replaced intake' },
      { sectionId: 'priority', text: 'Less waiting' },
      { sectionId: 'measure', text: 'Two hours' },
      { sectionId: 'successMeasure', text: 'Scheduling takes 45 minutes.' },
      { sectionId: 'successMeasure', text: 'Checked after four weeks.' },
    ],
  });
  expect(applied.kind).toBe('changed');
  if (applied.kind !== 'changed') return;
  const document = applied.brief.document;
  expect(document.need.text).toBe(NEED);
  expect(document.topics.priority?.state).toEqual({ kind: 'open' });
  expect(document.topics.measure?.state).toEqual({ kind: 'open' });
  expect(document.fileFacts).toMatchObject([
    { sectionId: 'priority', text: 'Less waiting', source: { kind: 'file', fileId: 'rota' } },
    { sectionId: 'measure', text: 'Two hours' },
    { sectionId: 'successMeasure', text: 'Scheduling takes 45 minutes.' },
    { sectionId: 'successMeasure', text: 'Checked after four weeks.' },
  ]);
  expect(document.successMeasure).toEqual({
    text: 'Scheduling takes 45 minutes. Checked after four weeks.',
    source: { kind: 'file', fileId: 'rota', fileName: 'volunteer-rota.pdf' },
  });
  expect(applied.personLine).toBeNull();
  const later = evolveBrief(applied.brief, {
    kind: 'apply-file-facts',
    fileId: 'notice',
    fileName: 'notice.png',
    facts: [{ sectionId: 'successMeasure', text: 'Hilltop is closed on Wednesdays.' }],
  });
  expect(later.kind).toBe('changed');
  if (later.kind !== 'changed') return;
  expect(later.brief.document.successMeasure).toEqual(document.successMeasure);
  expect(later.brief.document.fileFacts?.at(-1)).toMatchObject({ text: 'Hilltop is closed on Wednesdays.', source: { fileId: 'notice' } });
});

it('reopens an agreed topic the AI lists as still open, so Discovery is not ready', () => {
  const version = testOpening(NEED);
  for (const topic of Object.values(version.document.topics)) {
    topic.state = { kind: 'agreed', answer: 'Agreed', source: { kind: 'chat', round: 1 }, answerMessageId: null };
  }
  expect(requiredAgreement(version).ready).toBe(true);
  const reopened = applyReplyTurn(version, {
    answers: [], userMessageId: 'm2', round: 2,
    update: { text: 'Who exactly will look after the tool?', questions: [], agreed: [], openQuestions: [{ topicId: 'owner', importance: 'needed' }] },
  });
  expect(reopened.kind).toBe('changed');
  if (reopened.kind !== 'changed') return;
  expect(reopened.brief.document.topics.owner?.needsReview).toBe(true);
  expect(reopened.brief.document.questions.owner).toBeDefined();
  expect(requiredAgreement(reopened.brief)).toMatchObject({ ready: false, agreed: 5, total: 6 });
  const edited = testOpening(NEED);
  edited.document.topics.owner!.state = { kind: 'agreed', answer: 'Our operations lead', source: { kind: 'edit', revision: 1 }, answerMessageId: null };
  const withdrawn = applyReplyTurn(edited, {
    answers: [], userMessageId: 'm2', round: 2,
    update: { text: 'Understood, that stays open.', questions: [], agreed: [], openQuestions: [{ topicId: 'owner', importance: 'needed' }] },
  });
  expect(withdrawn.kind).toBe('changed');
  if (withdrawn.kind !== 'changed') return;
  expect(withdrawn.brief.document.topics.owner).toMatchObject({ needsReview: true, state: { kind: 'agreed', answer: 'Our operations lead' } });
});

it('keeps settled answers settled when the NGO only keeps another question open', () => {
  const version = withKeyTopics(changedBrief(testOpening(NEED), { kind: 'ask-topic', topicId: 'booking', round: 1 }));
  const reopenOwner = { text: 'Who will look after the tool?', questions: [], agreed: [], openQuestions: [{ topicId: 'owner', importance: 'needed' as const }] };
  const ownerAfter = (text: string, typed?: string) => {
    const result = applyReplyTurn(version, { userMessageId: 'm2', round: 2, update: reopenOwner, typed,
      answers: [{ questionId: 'booking', choice: 'uncertain', text, certain: false }] });
    if (result.kind !== 'changed') throw new Error('the answer was not applied');
    return result.brief.document.topics.owner!.needsReview === true;
  };
  expect(ownerAfter(NAME.notSure)).toBe(false);
  expect(ownerAfter(`${NAME.notSure} Sam no longer looks after it.`)).toBe(true);
  expect(ownerAfter(NAME.notSure, 'Sam no longer looks after it.')).toBe(true);
});

it('keeps a required review when the NGO only keeps another question open', () => {
  const version = withKeyTopics(changedBrief(testOpening(NEED), { kind: 'ask-topic', topicId: 'booking', round: 1 }));
  const state = version.document.topics.info!.state;
  if (state.kind !== 'agreed') throw new Error('info not agreed');
  version.document.topics.info!.needsReview = true;
  const result = applyReplyTurn(version, { userMessageId: 'm2', round: 2,
    answers: [{ questionId: 'booking', choice: 'uncertain', text: NAME.notSure, certain: false }],
    update: { text: 'Noted.', questions: [], agreed: [{ topicId: 'info', answer: state.answer }], openQuestions: [{ topicId: 'info', importance: 'needed' }] } });
  if (result.kind !== 'changed') throw new Error('the answer was not applied');
  expect(result.brief.document.topics.info!.needsReview).toBe(true);
});

it('keeps dependent answers settled when the AI records the same answer again', () => {
  const agreed = changedBrief(withKeyTopics(testOpening(NEED)), { kind: 'accept-suggestion', topicId: 'measure' });
  const state = agreed.document.topics.priority!.state;
  if (state.kind !== 'agreed') throw new Error('priority not agreed');
  agreed.document.topics.priority!.needsReview = true;
  const recorded = (answer: string) => {
    const result = applyReplyTurn(agreed, { answers: [], userMessageId: 'm2', round: 2,
      update: { text: 'Noted.', questions: [], openQuestions: [], agreed: [{ topicId: 'priority', answer }] } });
    if (result.kind !== 'changed') throw new Error('priority not recorded');
    return result.brief.document.topics.measure!.needsReview === true;
  };
  expect(recorded(state.answer)).toBe(false);
  expect(recorded('Fewer unfilled shifts')).toBe(true);
});

it('gives a topic the AI records from chat a question, so the brief offers Edit for it', () => {
  const version = testOpening(NEED);
  const agreed = applyReplyTurn(version, {
    answers: [], userMessageId: 'm1', round: 1,
    update: { text: 'Noted.', questions: [], openQuestions: [], agreed: [{ topicId: 'measure', answer: 'At least 95% of shifts staffed' }] },
  });
  expect(agreed.kind).toBe('changed');
  if (agreed.kind !== 'changed') return;
  expect(agreed.brief.document.topics.measure?.state.kind).toBe('agreed');
  expect(agreed.brief.document.questions.measure).toBeDefined();
});

it('keeps the guidance and the blocker on the current decision when answers change', () => {
  const version = testOpening(NEED);
  const measured = applyReplyTurn(version, {
    answers: [], userMessageId: 'm1', round: 1,
    update: { text: 'Noted.', questions: [], openQuestions: [], agreed: [{ topicId: 'measure', answer: 'At least 95% of shifts staffed' }] },
  });
  if (measured.kind !== 'changed') throw new Error('measure not agreed');
  const measure = measured.brief.document.questions.measure!;
  expect(measure.options.map((option) => option.answer)).toEqual(['At least 95% of shifts staffed']);
  expect(measure.recommendation).toBe('Suggested: At least 95% of shifts staffed.');
  expect(measure.reason).toBe(measured.brief.document.topics.measure!.why);

  const ruled = applyReplyTurn(version, {
    answers: [], userMessageId: 'm1', round: 1,
    update: { text: 'Who approves training?', openQuestions: [], questions: [], agreed: [
      { topicId: 'booking', answer: 'Coordinators book shifts' },
      { topicId: 'rules', answer: 'Only trained cooks take lead shifts' },
    ] },
  });
  if (ruled.kind !== 'changed') throw new Error('rules not agreed');
  const blocked = applyReplyTurn(ruled.brief, {
    answers: [], userMessageId: 'm2', round: 2,
    update: { text: 'Who approves training?', agreed: [], openQuestions: [], questions: [{
      topicId: 'rules', suggestion: 'The kitchen manager approves training', suggested: 'The kitchen manager approves training',
      importance: 'needed', reason: 'Nobody is named to approve lead-cook training.',
    }] },
  });
  if (blocked.kind !== 'changed') throw new Error('rules question not applied');
  const rebooked = applyReplyTurn(blocked.brief, {
    answers: [], userMessageId: 'm3', round: 3,
    update: { text: 'Noted.', questions: [], openQuestions: [], agreed: [{ topicId: 'booking', answer: 'Volunteers book their own shifts' }] },
  });
  if (rebooked.kind !== 'changed') throw new Error('booking not changed');
  const rules = rebooked.brief.document.topics.rules!;
  expect(rules.needsReview).toBe(true);
  expect(rules.suggestion).toBe('The kitchen manager approves training');
  expect(rebooked.brief.document.questions.rules!.recommendation).toBe('Suggested: The kitchen manager approves training.');
  expect(rebooked.brief.document.questions.rules!.reason).toBe(
    'You changed Who books shifts. Check that this answer still fits. Nobody is named to approve lead-cook training.',
  );
  const finished = decideFinish(withKeyTopics(rebooked.brief), {
    acks: { reviewed: true, openGaps: true, data: true }, filesReading: false,
    actor: { id: 'a', displayName: 'Dana' }, at: '2026-10-25T00:00:00Z', existing: null,
  });
  if (!finished.ok) throw new Error('finish refused');
  const gap = finished.confirmation.acceptedGaps.find((item) => item.topicId === 'rules')!;
  expect(gap.reason).toContain('Current answer: Only trained cooks take lead shifts.');
  expect(gap.reason).toContain('Nobody is named to approve lead-cook training.');
});

it('replaces stale options when the AI recommends a new answer, and keeps the latest reason as the accepted gap', () => {
  const version = testOpening(NEED);
  const asked = applyReplyTurn(version, {
    answers: [], userMessageId: 'm1', round: 1,
    update: { text: 'Who approves lead training?', agreed: [], openQuestions: [], questions: [{
      topicId: 'rules', suggestion: 'Coordinators approve lead training', suggested: 'Coordinators approve lead training',
      importance: 'needed', reason: 'The tool needs a named role who can mark volunteers as trained.',
    }] },
  });
  expect(asked.kind).toBe('changed');
  if (asked.kind !== 'changed') return;
  const question = asked.brief.document.questions.rules!;
  expect(question.options).toEqual([{ id: 'round-1', label: 'Coordinators approve lead training', answer: 'Coordinators approve lead training' }]);
  expect(question.suggestedId).toBe('round-1');
  expect(question.recommendation).toBe('Suggested: Coordinators approve lead training.');
  expect(asked.brief.document.topics.rules?.suggestion).toBe('Coordinators approve lead training');
  expect(question.uncertaintyHelp).toBe('To find out: ask the people who do this work.');
  const finished = decideFinish(withKeyTopics(asked.brief), {
    acks: { reviewed: true, openGaps: true, data: true }, filesReading: false,
    actor: { id: 'a', displayName: 'Dana' }, at: '2026-10-25T00:00:00Z', existing: null,
  });
  expect(finished.ok).toBe(true);
  if (!finished.ok) return;
  expect(finished.confirmation.acceptedGaps.find((gap) => gap.topicId === 'rules')?.reason)
    .toBe('Clear limits keep the rota fair, whoever books the shifts. The tool needs a named role who can mark volunteers as trained.');
});

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const PROJECT_ID = '11111111-1111-4111-8111-111111111111';
const CALLER: Caller = { id: 'account-1', githubHandle: null, githubUserId: null, emailVerified: true };

function briefInput(body: Record<string, unknown>): AccountWriteRouteInput {
  return {
    caller: CALLER,
    standing: {
      kind: 'account', accountType: 'ngo', lifecycle: 'active', orgRole: 'admin',
      orgExists: true, orgSeatAccountId: null, subject: null,
    },
    body, target: ORG_ID, subject: null, ip: null,
  };
}

function storedBrief(version: BriefVersion, confirmation: Record<string, unknown> | null = null) {
  return { revision: version.revision, document: version.document, confirmation, lines: [] as unknown[] };
}

it('shapes an edit for the commit and leaves a stale base for the database to refuse', async () => {
  const refused = decideDiscoveryBrief(briefInput({ organizationId: ORG_ID, action: 'edit' }));
  expect(refused).toMatchObject({ ok: false, kind: 'invalid-request', status: 400 });
  const version = testOpening(NEED);
  const decided = decideDiscoveryBrief(briefInput({
    projectId: PROJECT_ID, action: 'edit', sectionId: 'need', text: 'A shorter need.', baseRevision: 1,
  }));
  expect(decided.ok).toBe(true);
  if (!decided.ok) return;
  const prepared = await prepareDiscoveryBrief(CALLER, decided.args, {
    discoveryBriefOf: async () => ({ ok: true, value: storedBrief(version) }),
  });
  expect(prepared.ok).toBe(true);
  if (!prepared.ok) return;
  expect(prepared.args.p_base_revision).toBe(1);
  expect(prepared.args.p_document?.need.text).toBe('A shorter need.');
  expect(prepared.args.p_person_line?.id).toBe('you-2');
  expect(prepared.args.p_confirmation).toBeNull();
  expect(prepared.args).not.toHaveProperty('clientBase');
  const stale = await prepareDiscoveryBrief(CALLER, { ...decided.args, clientBase: 4 }, {
    discoveryBriefOf: async () => ({ ok: true, value: storedBrief(version) }),
  });
  expect(stale.ok).toBe(true);
  if (!stale.ok) return;
  expect(stale.args.p_base_revision).toBe(4);
  expect(stale.args.p_document).toBeNull();
});

it('refuses a suggestion on a finished brief before it compares the base revision', async () => {
  const version = testOpening(NEED);
  const decided = decideDiscoveryBrief(briefInput({
    projectId: PROJECT_ID, action: 'accept', topicId: 'priority', baseRevision: 9,
  }));
  expect(decided.ok).toBe(true);
  if (!decided.ok) return;
  const finished = await prepareDiscoveryBrief(CALLER, decided.args, {
    discoveryBriefOf: async () => ({ ok: true, value: storedBrief(version, {
      revision: 1, actor_name: 'sam@example.com', confirmed_at: '2026-10-02T12:00:00.000Z', accepted_gaps: [],
    }) }),
  });
  expect(finished).toMatchObject({ ok: false, kind: 'finished', status: 409, reason: BRIEF_REASONS.finished });
  const missing = await prepareDiscoveryBrief(CALLER, decided.args, {
    discoveryBriefOf: async () => ({ ok: true, value: { revision: null, document: null, confirmation: null, lines: [] } }),
  });
  expect(missing).toMatchObject({ ok: false, kind: 'invalid-request', status: 409, reason: 'Discovery has no brief yet.' });
});

it('undoes a used suggestion by restoring the topics and questions of the revision before it', () => {
  const booked = changedBrief(testOpening(NEED), { kind: 'edit', sectionId: 'booking', text: 'Coordinators book every shift by phone' });
  const ruled = changedBrief(booked, { kind: 'edit', sectionId: 'rules', text: 'Weekly shift limit' });
  const used = changedBrief(ruled, { kind: 'accept-suggestion', topicId: 'booking' });
  expect(used.document.topics.rules!.needsReview).toBe(true);
  const undone = evolveBrief(used, { kind: 'undo-suggestion', topicId: 'booking', previous: ruled.document });
  expect(undone.kind).toBe('changed');
  if (undone.kind !== 'changed') return;
  expect(undone.brief.revision).toBe(used.revision + 1);
  expect(undone.brief.document.topics).toEqual(ruled.document.topics);
  expect(undone.brief.document.questions).toEqual(ruled.document.questions);
  expect(undone.brief.document.questionOrder).toEqual(ruled.document.questionOrder);
  expect(undone.personLine).toEqual({ id: `you-${used.revision + 1}`, role: 'user',
    parts: [{ type: 'text', text: 'You undid the suggestion for Who books shifts' }] });
  const noSuggestion = { kind: 'refused', refusal: { kind: 'no-suggestion', reason: BRIEF_REASONS.noUndo } };
  expect(evolveBrief(used, { kind: 'undo-suggestion', topicId: 'rules', previous: ruled.document })).toEqual(noSuggestion);
  expect(evolveBrief(used, { kind: 'undo-suggestion', topicId: 'booking', previous: used.document })).toEqual(noSuggestion);
  expect(evolveBrief(used, { kind: 'undo-suggestion', topicId: 'missing', previous: ruled.document })).toEqual(noSuggestion);
});

it('keeps the answers that depend on a topic settled when the topic is confirmed unchanged', () => {
  const agreed = changedBrief(withKeyTopics(testOpening(NEED)), { kind: 'accept-suggestion', topicId: 'measure' });
  const reviewing = structuredClone(agreed);
  reviewing.document.topics.priority!.needsReview = true;
  const state = reviewing.document.topics.priority!.state;
  if (state.kind !== 'agreed') throw new Error('priority not agreed');
  const edited = changedBrief(reviewing, { kind: 'edit', sectionId: 'priority', text: state.answer });
  const accepted = changedBrief(reviewing, { kind: 'accept-suggestion', topicId: 'priority' });
  for (const { document } of [edited, accepted]) {
    expect(document.topics.priority!.needsReview).not.toBe(true);
    expect(document.topics.measure).toEqual(agreed.document.topics.measure);
    expect(document.questions.measure).toEqual(agreed.document.questions.measure);
  }
  const changed = changedBrief(reviewing, { kind: 'edit', sectionId: 'priority', text: 'Fewer unfilled shifts' });
  expect(changed.document.topics.measure).toMatchObject({ needsReview: true, reviewBecause: 'priority' });
});

it('keeps answers settled when the topic they depend on gets its first answer', () => {
  const asked = changedBrief(testOpening(NEED), { kind: 'ask-topic', topicId: 'priority', round: 1 });
  const measured = changedBrief(asked, { kind: 'accept-suggestion', topicId: 'measure' });
  const answered = changedBrief(measured, { kind: 'apply-answers', round: 1, userMessageId: 'm1',
    answers: [{ questionId: 'priority', choice: 'Fewer unfilled shifts', text: 'Fewer unfilled shifts', certain: true }] });
  const edited = changedBrief(measured, { kind: 'edit', sectionId: 'priority', text: 'Fewer unfilled shifts' });
  const accepted = changedBrief(measured, { kind: 'accept-suggestion', topicId: 'priority' });
  for (const { document } of [answered, edited, accepted]) {
    expect(document.topics.priority!.state.kind).toBe('agreed');
    expect(document.topics.measure).toEqual(measured.document.topics.measure);
  }
});

it('says the NGO kept an answer it confirmed unchanged', () => {
  const reviewing = withKeyTopics(testOpening(NEED));
  reviewing.document.topics.priority!.needsReview = true;
  const state = reviewing.document.topics.priority!.state;
  if (state.kind !== 'agreed') throw new Error('priority not agreed');
  const kept = evolveBrief(reviewing, { kind: 'edit', sectionId: 'priority', text: state.answer });
  expect(kept).toMatchObject({ kind: 'changed', personLine: { parts: [{ text: TEXT.keptAnswer('Main priority', state.answer) }] } });
  const changed = evolveBrief(reviewing, { kind: 'edit', sectionId: 'priority', text: 'Fewer unfilled shifts' });
  expect(changed).toMatchObject({ kind: 'changed', personLine: { parts: [{ text: TEXT.changedAnswer('Main priority', 'Fewer unfilled shifts') }] } });
});

it('keeps the answers that depend on a topic settled when its not-sure note is confirmed unchanged', () => {
  const kept = `${NAME.notSure} Ask the board.`;
  const unsure = changedBrief(testOpening(NEED), { kind: 'edit', sectionId: 'priority', text: kept });
  const agreed = changedBrief(unsure, { kind: 'accept-suggestion', topicId: 'measure' });
  const reviewing = structuredClone(agreed);
  reviewing.document.topics.priority!.needsReview = true;
  const confirmed = changedBrief(reviewing, { kind: 'edit', sectionId: 'priority', text: kept });
  expect(confirmed.document.topics.priority!.needsReview).not.toBe(true);
  expect(confirmed.document.topics.measure).toEqual(agreed.document.topics.measure);
});

it('refuses to undo a suggestion once a later change touched the brief', () => {
  const prioritised = changedBrief(testOpening(NEED), { kind: 'edit', sectionId: 'priority', text: 'Less coordination time' });
  const used = changedBrief(prioritised, { kind: 'accept-suggestion', topicId: 'measure' });
  const edited = changedBrief(used, { kind: 'edit', sectionId: 'priority', text: 'Fewer unfilled shifts' });
  expect(edited.document.topics.measure!.needsReview).toBe(true);
  expect(evolveBrief(edited, { kind: 'undo-suggestion', topicId: 'measure', previous: used.document }))
    .toEqual({ kind: 'refused', refusal: { kind: 'no-suggestion', reason: BRIEF_REASONS.noUndo } });
});

it('shapes an undo for the commit and refuses it once finished, without a previous revision, or for a topic not from a suggestion', async () => {
  const opening = testOpening(NEED);
  const used = changedBrief(opening, { kind: 'accept-suggestion', topicId: 'priority' });
  const decided = decideDiscoveryBrief(briefInput({ projectId: PROJECT_ID, action: 'undo', topicId: 'priority', revision: used.revision }));
  expect(decided.ok).toBe(true);
  if (!decided.ok) return;
  const withPrevious = { ...storedBrief(used), previous: { revision: opening.revision, document: opening.document } };
  const prepared = await prepareDiscoveryBrief(CALLER, decided.args, { discoveryBriefOf: async () => ({ ok: true, value: withPrevious }) });
  expect(prepared).toMatchObject({ ok: true, args: { p_action: 'undo', p_base_revision: used.revision,
    p_person_line: { id: `you-${used.revision + 1}` } } });
  if (!prepared.ok) return;
  expect(prepared.args.p_document?.topics).toEqual(opening.document.topics);
  expect(await prepareDiscoveryBrief(CALLER, decided.args, { discoveryBriefOf: async () => ({ ok: true, value: storedBrief(used) }) }))
    .toMatchObject({ ok: false, kind: 'no-suggestion', status: 409, reason: BRIEF_REASONS.noUndo });
  const owner = decideDiscoveryBrief(briefInput({ projectId: PROJECT_ID, action: 'undo', topicId: 'owner', revision: used.revision }));
  if (!owner.ok) throw new Error(owner.reason);
  expect(await prepareDiscoveryBrief(CALLER, owner.args, { discoveryBriefOf: async () => ({ ok: true, value: withPrevious }) }))
    .toMatchObject({ ok: false, kind: 'no-suggestion' });
  const finished = { ...withPrevious, confirmation: { revision: used.revision, actor_name: 'sam@example.com',
    confirmed_at: '2026-10-02T12:00:00.000Z', accepted_gaps: [] } };
  expect(await prepareDiscoveryBrief(CALLER, decided.args, { discoveryBriefOf: async () => ({ ok: true, value: finished }) }))
    .toMatchObject({ ok: false, kind: 'finished', status: 409 });
  const stale = await prepareDiscoveryBrief(CALLER, { ...decided.args, clientBase: used.revision - 1 },
    { discoveryBriefOf: async () => ({ ok: true, value: withPrevious }) });
  expect(stale).toMatchObject({ ok: true, args: { p_base_revision: used.revision - 1, p_document: null } });
  expect(decideDiscoveryBrief(briefInput({ projectId: PROJECT_ID, action: 'undo', revision: 2 }))).toMatchObject({ ok: false, kind: 'invalid-request' });
});

it('publishes only the finished revision and reads the published revision back', async () => {
  const version = withKeyTopics(testOpening(NEED));
  const decided = decideDiscoveryBrief(briefInput({ projectId: PROJECT_ID, action: 'publish', revision: version.revision }));
  expect(decided.ok).toBe(true);
  if (!decided.ok) return;
  const notConfirmed = { ok: false, kind: 'not-confirmed', status: 409, reason: BRIEF_REASONS.notConfirmed };
  expect(await prepareDiscoveryBrief(CALLER, decided.args, { discoveryBriefOf: async () => ({ ok: true, value: storedBrief(version) }) }))
    .toMatchObject(notConfirmed);
  const confirmation = { revision: version.revision, actor_name: 'sam@example.com', confirmed_at: '2026-10-02T12:00:00.000Z', accepted_gaps: [] };
  const confirmed = storedBrief(version, confirmation);
  const prepared = await prepareDiscoveryBrief(CALLER, decided.args, { discoveryBriefOf: async () => ({ ok: true, value: confirmed }) });
  expect(prepared).toMatchObject({ ok: true, args: { p_action: 'publish', p_base_revision: version.revision,
    p_document: null, p_person_line: null, p_confirmation: null } });
  const older = decideDiscoveryBrief(briefInput({ projectId: PROJECT_ID, action: 'publish', revision: version.revision - 1 }));
  if (!older.ok) throw new Error(older.reason);
  expect(await prepareDiscoveryBrief(CALLER, older.args, { discoveryBriefOf: async () => ({ ok: true, value: confirmed }) }))
    .toMatchObject(notConfirmed);
  const edited = { ...storedBrief({ ...version, revision: version.revision + 1 }), confirmation };
  const later = decideDiscoveryBrief(briefInput({ projectId: PROJECT_ID, action: 'publish', revision: version.revision + 1 }));
  if (!later.ok) throw new Error(later.reason);
  expect(await prepareDiscoveryBrief(CALLER, later.args, { discoveryBriefOf: async () => ({ ok: true, value: edited }) }))
    .toMatchObject(notConfirmed);
  expect(decideDiscoveryBrief(briefInput({ projectId: PROJECT_ID, action: 'publish' }))).toMatchObject({ ok: false, kind: 'invalid-request' });
  expect(renderDiscoveryBrief({ ...confirmed, published: { revision: version.revision, document: version.document, published_at: '2026-10-03T00:00:00Z' } }).published)
    .toEqual({ revision: version.revision });
  expect(renderDiscoveryBrief({ ...confirmed, published: null }).published).toBeNull();
});

it('replaces only the corrected file\'s facts, in one revision, and leaves a section the NGO edited', () => {
  const rota = { fileId: 'rota', fileName: 'rota.pdf' };
  const read = changedBrief(changedBrief(testOpening(NEED), { kind: 'apply-file-facts', ...rota, facts: [
    { sectionId: 'usersToday', text: '45 volunteers' }, { sectionId: 'successMeasure', text: 'Two hours' }, { sectionId: 'priority', text: 'Fewer gaps' },
  ] }), { kind: 'apply-file-facts', fileId: 'notice', fileName: 'notice.png', facts: [{ sectionId: 'priority', text: 'Closed on Wednesdays' }] });
  const edited = changedBrief(read, { kind: 'edit', sectionId: 'successMeasure', text: 'One hour' });
  const reply = (version: BriefVersion, fileFacts: { sectionId: string; text: string }[]) => applyReplyTurn(version, {
    answers: [], userMessageId: 'about', round: 3, aboutFile: rota,
    update: { text: 'Corrected.', questions: [], agreed: [{ topicId: 'owner', answer: 'Sam' }], openQuestions: [], fileFacts },
  });
  const corrected = reply(edited, [{ sectionId: 'usersToday', text: '50 volunteers' }, { sectionId: 'successMeasure', text: 'Three hours' }]);
  if (corrected.kind !== 'changed') throw new Error('the correction did not change the brief');
  const { revision, document } = corrected.brief;
  expect(revision).toBe(edited.revision + 1);
  expect(document.usersToday).toEqual({ text: '50 volunteers', source: { kind: 'file', ...rota } });
  expect(document.successMeasure).toEqual(edited.document.successMeasure);
  expect(document.fileFacts!.map((fact) => [fact.source.fileId, fact.text])).toEqual([
    ['notice', 'Closed on Wednesdays'], ['rota', '50 volunteers'], ['rota', 'Three hours'],
  ]);
  const removed = reply(edited, []);
  expect(removed.kind === 'changed' && removed.brief.document.usersToday).toBeNull();
  const same = applyReplyTurn(edited, { answers: [], userMessageId: 'about', round: 3, aboutFile: rota,
    update: { text: 'Noted.', questions: [], agreed: [], openQuestions: [], fileFacts: [
      { sectionId: 'usersToday', text: '45 volunteers' }, { sectionId: 'successMeasure', text: 'Two hours' }, { sectionId: 'priority', text: 'Fewer gaps' },
    ] } });
  expect(same.kind).toBe('unchanged');
});
