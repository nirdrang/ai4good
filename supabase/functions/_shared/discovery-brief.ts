export const SCOPE_CAUSE_LABELS_MAX = 3;
export const SCOPE_CAUSE_LABEL_MAX_CHARS = 40;

export function canonicalLabel(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export type Importance = 'needed' | 'suggested' | 'later';

export type BriefSource =
  | { kind: 'intake' }
  | { kind: 'chat'; round: number }
  | { kind: 'accepted-suggestion' }
  | { kind: 'edit'; revision: number }
  | { kind: 'file'; fileId: string; fileName: string };

export type SuggestedAnswer = { id: string; label: string; answer: string };

export type BriefSection = { text: string; source: BriefSource };

export type TopicDefinition = {
  text: string;
  options: SuggestedAnswer[];
  suggestedId: string;
  recommendation: string;
  uncertaintyHelp: string;
};

export type TopicState =
  | { kind: 'open' }
  | { kind: 'not-sure'; questionId: string; help: string; note?: string }
  | { kind: 'agreed'; answer: string; source: BriefSource; answerMessageId: string | null };

export type StoredTopic = {
  id: string;
  title: string;
  required: boolean;
  importance: Importance;
  why: string;
  suggestion: string | null;
  plannedQuestion: string;
  state: TopicState;
  needsReview?: boolean;
  reviewBecause?: string;
  definition: TopicDefinition;
};

export type StoredQuestion = {
  topicId: string;
  text: string;
  reason: string;
  options: SuggestedAnswer[];
  suggestedId: string;
  importance: Importance;
  recommendation: string;
  uncertaintyHelp: string;
  askedInRound: number;
};

export const DATA_KINDS = ['none', 'ordinary-pii', 'special-category', 'high-volume',
  'health', 'immigration', 'abuse-victim', 'financial', 'unsure'] as const;
export type DataKind = (typeof DATA_KINDS)[number];
export const DATA_TOPIC_ID = 'info';

export type Tier = 0 | 1 | 2;
export type DataTier = { tier: Tier; kinds: DataKind[]; reason: string; responsibility: 'ngo'; awaitingReport?: true };

const TIER_OF_KIND: Record<DataKind, Tier> = {
  'none': 0,
  'ordinary-pii': 1,
  'special-category': 2,
  'high-volume': 2,
  'health': 2,
  'immigration': 2,
  'abuse-victim': 2,
  'financial': 2,
  'unsure': 2,
};

export function tierFor(kinds: readonly DataKind[], dataTopicNotSure: boolean): Tier {
  if (dataTopicNotSure || kinds.length === 0) return 2;
  return kinds.reduce<Tier>((tier, kind) => Math.max(tier, TIER_OF_KIND[kind]) as Tier, 0);
}

export const DECLINE_CAUSES = ['developer-maintenance', 'confidential-codebase'] as const;
export type DeclineCause = (typeof DECLINE_CAUSES)[number];
export type BriefFit =
  | { verdict: 'fits'; reason: string }
  | { verdict: 'declined'; cause: DeclineCause; reason: string; reshaping: string };
export type DeclinedFit = Extract<BriefFit, { verdict: 'declined' }>;

export type BriefDocument = {
  schemaVersion: 1;
  need: BriefSection;
  usersToday: BriefSection | null;
  successMeasure: BriefSection | null;
  topicOrder: string[];
  topics: Record<string, StoredTopic>;
  questionOrder: string[];
  questions: Record<string, StoredQuestion>;
  dependsOn: Record<string, string[]>;
  dataTier: DataTier | null;
  fit: BriefFit | null;
  causeLabels: string[];
  removedCauseLabels: string[];
  fileFacts?: { text: string; sectionId: string; source: Extract<BriefSource, { kind: 'file' }> }[];
};

export type BriefVersion = { revision: number; document: BriefDocument };

export type BriefQuestion = {
  id: string;
  topicId: string;
  text: string;
  reason: string;
  options: SuggestedAnswer[];
  suggestedId: string;
  importance: Importance;
  recommendation: string;
  uncertaintyHelp: string;
  askedInRound: number;
  files: QuestionFile[];
};

export type QuestionFile = { fileId: string; fileName: string };

export type BriefTopic = {
  id: string;
  title: string;
  required: boolean;
  key: boolean;
  importance: Importance;
  why: string;
  suggestion: string | null;
  plannedQuestion: string;
  state: TopicState;
  needsReview?: boolean;
  reviewBecause?: string;
};

export type BriefSnapshot = {
  revision: number;
  need: BriefSection;
  usersToday: BriefSection | null;
  successMeasure: BriefSection | null;
  topics: BriefTopic[];
  questions: BriefQuestion[];
  dataTier: DataTier | null;
  fit: BriefFit | null;
  causeLabels: string[];
};

export type DiscoveryAnswer = {
  questionId: string;
  choice: string;
  text: string;
  certain: boolean;
};

export type FileFact = { sectionId: string; text: string };

export type BriefCommand =
  | { kind: 'edit'; sectionId: string; text: string }
  | { kind: 'accept-suggestion'; topicId: string; round?: number }
  | { kind: 'ask-topic'; topicId: string; round?: number }
  | { kind: 'remove-label'; label: string }
  | { kind: 'apply-answers'; answers: readonly DiscoveryAnswer[]; round: number; userMessageId: string }
  | { kind: 'apply-file-facts'; fileId: string; fileName: string; facts: readonly FileFact[] }
  | { kind: 'undo-suggestion'; topicId: string; previous: BriefDocument };

export type PersonLine = { id: string; role: 'user'; parts: [{ type: 'text'; text: string }] };

export type FiledTopic = { id: string; title: string };

export type BriefTransition =
  | { kind: 'unchanged'; brief: BriefVersion }
  | { kind: 'changed'; brief: BriefVersion; personLine: PersonLine | null; filed: FiledTopic[] }
  | { kind: 'refused'; refusal: { kind: string; reason: string } };

export type AcceptedGap = { topicId: string; title: string; importance: Importance; reason: string };

export type Confirmation = {
  revision: number;
  approver: string;
  at: string;
  acceptedGaps: AcceptedGap[];
};

export type FinishInput = {
  acks: { reviewed: true; openGaps: boolean; data: boolean };
  filesReading: boolean;
  actor: { id: string; displayName: string };
  at: string;
  existing: Confirmation | null;
};

export type FinishDecision =
  | { ok: true; confirmation: Confirmation }
  | { ok: false; kind: 'declined' | 'file-reading' | 'key-topics-open' | 'open-gaps' | 'data-ack' | 'invalid-request'; reason: string };

export type OpeningTopic = {
  id: string;
  title: string;
  required?: boolean;
  importance?: Importance;
  why: string;
  suggestion: string | null;
  plannedQuestion: string;
  definition?: TopicDefinition;
  dependsOn?: readonly string[];
};

export const NOT_SURE = "I'm not sure yet. Keep it open.";

export function notSureNote(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith(NOT_SURE)) return null;
  return trimmed.slice(NOT_SURE.length).trim();
}

function notSureState(topicId: string, help: string, note: string): Extract<TopicState, { kind: 'not-sure' }> {
  return { kind: 'not-sure', questionId: topicId, help, ...(note ? { note } : {}) };
}

function sameNote(state: TopicState, note: string): boolean {
  return state.kind === 'not-sure' && (state.note ?? '') === note;
}
const SECTION_TITLE: Record<string, string> = {
  need: 'The need',
  usersToday: 'Who uses it, and what they do today',
  successMeasure: 'How you will know it works',
};

export const BRIEF_REASONS = {
  stale: 'The brief changed. Review the latest revision.',
  finished: 'Discovery is finished. No further reply is charged.',
  fileReading: 'A file is still being read. You can finish when it is ready.',
  openGaps: 'Open questions stay in the brief unless you accept them.',
  dataAck: 'Tick the data box before you finish.',
  declined: 'Discovery declined this need, so it has no publishable scope.',
  unknownSection: 'That part of the brief cannot be edited.',
  unknownTopic: 'That topic is not in the brief.',
  noSuggestion: 'This topic has no suggestion to accept.',
  noUndo: 'There is no used suggestion to undo.',
  notConfirmed: 'Finish the planning chat before you publish the brief.',
  frozen: 'The planning chat is closed. Your volunteer started the detailed plan from your confirmed brief.',
  notVetted: 'ai4good vets your organisation before you can publish the brief.',
} as const;

function option(id: string, label: string): SuggestedAnswer {
  return { id, label, answer: label };
}

function definitionOf(
  text: string,
  options: SuggestedAnswer[],
  suggestedId: string,
  recommendation: string,
  uncertaintyHelp: string,
): TopicDefinition {
  return { text, options, suggestedId, recommendation, uncertaintyHelp };
}

export const KEY_TOPICS = [
  { id: 'priority', title: 'Main priority', why: 'A clear priority keeps the first version small and useful.' },
  { id: DATA_TOPIC_ID, title: 'Information handled', why: 'Less personal information means less risk and simpler rules.' },
  { id: 'owner', title: 'Maintenance owner', why: 'Someone must manage access and small changes after handoff.' },
] as const;
export type KeyTopicId = (typeof KEY_TOPICS)[number]['id'];
export const KEY_TOPIC_IDS: readonly string[] = KEY_TOPICS.map((topic) => topic.id);

export function isKeyTopic(id: string): boolean {
  return KEY_TOPIC_IDS.includes(id);
}

export const PLANNED_TOPICS_MAX = 5;
export const PLAN_OPTIONS_MIN = 2;
export const PLAN_OPTIONS_MAX = 4;
export const PLAN_TITLE_MAX_CHARS = 40;
export const PLAN_TEXT_MAX_CHARS = 240;
export const PLAN_FILE_EXAMPLES_MAX = 3;
export const PLANNED_TOPIC_ID = /^[a-z][a-z0-9_-]{1,30}$/;

export type TopicWording = {
  question: string;
  options: string[];
  suggested: string;
  recommendation: string;
  uncertaintyHelp: string;
};

export type PlannedTopic = TopicWording & { id: string; title: string; why: string; dependsOn: string[] };

export type TopicPlan = {
  keyTopics: Record<KeyTopicId, TopicWording>;
  topics: PlannedTopic[];
  fileExamples: string[];
};

function wordedTopic(id: string, title: string, why: string, wording: TopicWording): OpeningTopic {
  const options = wording.options.map((label, index) => option(`o${index + 1}`, label));
  const suggested = options.find((item) => item.label === wording.suggested) ?? options[0]!;
  return {
    id, title, why,
    suggestion: suggested.label,
    plannedQuestion: wording.question,
    definition: definitionOf(wording.question, options, suggested.id, wording.recommendation, wording.uncertaintyHelp),
  };
}

export function plannedOpeningTopics(plan: TopicPlan): OpeningTopic[] {
  const [priority, ...rest] = KEY_TOPICS.map((key) => wordedTopic(key.id, key.title, key.why, plan.keyTopics[key.id]));
  return [
    priority!,
    ...plan.topics.map((topic) => ({ ...wordedTopic(topic.id, topic.title, topic.why, topic), dependsOn: topic.dependsOn })),
    ...rest,
  ];
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function topicSettled(topic: { state: { kind: string }; needsReview?: boolean }): boolean {
  return topic.state.kind === 'agreed' && topic.needsReview !== true;
}

function hasAnswer(topic: StoredTopic): boolean {
  return topic.state.kind === 'agreed' || topic.state.kind === 'not-sure';
}

const UNSURE_HELP = 'To find out: ask the people who do this work.';

function answerOf(topic: StoredTopic): string | null {
  if (topic.state.kind === 'agreed') return topic.state.answer;
  return topic.state.kind === 'not-sure' ? `${NOT_SURE} ${topic.state.note ?? ''}` : null;
}

function genericDefinition(topic: OpeningTopic): TopicDefinition {
  const suggestion = topic.suggestion ?? 'Something else';
  return definitionOf(
    topic.plannedQuestion,
    [option('suggested', suggestion), option('other', 'Something else')],
    'suggested',
    `Suggested: ${suggestion}.`,
    UNSURE_HELP,
  );
}

function storedTopic(seed: OpeningTopic): StoredTopic {
  return {
    id: seed.id,
    title: seed.title,
    required: seed.required ?? true,
    importance: seed.importance ?? 'needed',
    why: seed.why,
    suggestion: seed.suggestion,
    plannedQuestion: seed.plannedQuestion,
    state: { kind: 'open' },
    definition: clone(seed.definition ?? genericDefinition(seed)),
  };
}

export function openingDocument(input: { need: string; topics: readonly OpeningTopic[] }): BriefVersion {
  const seeds = input.topics;
  const topics: Record<string, StoredTopic> = {};
  const topicOrder: string[] = [];
  for (const seed of seeds) {
    if (topics[seed.id]) continue;
    topics[seed.id] = storedTopic(seed);
    topicOrder.push(seed.id);
  }
  const present = new Set(topicOrder);
  const dependsOn: Record<string, string[]> = {};
  for (const seed of seeds) {
    if (!present.has(seed.id) || !seed.dependsOn) continue;
    const prerequisites = seed.dependsOn.filter((id) => present.has(id) && id !== seed.id);
    if (prerequisites.length > 0) dependsOn[seed.id] = [...prerequisites];
  }
  return {
    revision: 1,
    document: {
      schemaVersion: 1,
      need: { text: input.need, source: { kind: 'intake' } },
      usersToday: null,
      successMeasure: null,
      topicOrder,
      topics,
      questionOrder: [],
      questions: {},
      dependsOn,
      dataTier: null,
      fit: null,
      causeLabels: [],
      removedCauseLabels: [],
    },
  };
}

function topicSnapshot(topic: StoredTopic): BriefTopic {
  const projected: BriefTopic = {
    id: topic.id,
    title: topic.title,
    required: topic.required,
    key: isKeyTopic(topic.id),
    importance: topic.importance,
    why: topic.why,
    suggestion: topic.suggestion,
    plannedQuestion: topic.plannedQuestion,
    state: clone(topic.state),
  };
  if (topic.needsReview === true) projected.needsReview = true;
  if (topic.needsReview === true && topic.reviewBecause !== undefined) projected.reviewBecause = topic.reviewBecause;
  return projected;
}

function filesFor(document: BriefDocument, topicId: string): QuestionFile[] {
  const files = new Map<string, QuestionFile>();
  for (const fact of document.fileFacts ?? []) {
    if (fact.sectionId !== topicId || files.has(fact.source.fileId)) continue;
    files.set(fact.source.fileId, { fileId: fact.source.fileId, fileName: fact.source.fileName });
  }
  return [...files.values()];
}

export function snapshotOf(version: BriefVersion): BriefSnapshot {
  const document = version.document;
  return {
    revision: version.revision,
    need: clone(document.need),
    usersToday: clone(document.usersToday),
    successMeasure: clone(document.successMeasure),
    topics: document.topicOrder.filter((id) => document.topics[id]).map((id) => topicSnapshot(document.topics[id]!)),
    questions: document.questionOrder.filter((id) => document.questions[id]).map((id) => {
      const question = document.questions[id]!;
      return { ...clone(question), id, files: filesFor(document, question.topicId) };
    }),
    dataTier: clone(document.dataTier),
    fit: clone(document.fit),
    causeLabels: [...document.causeLabels],
  };
}

function changed(
  document: BriefDocument,
  revision: number,
  personLine: PersonLine | null,
  filed: FiledTopic[],
): BriefTransition {
  return { kind: 'changed', brief: { revision, document }, personLine, filed };
}

function unchanged(version: BriefVersion): BriefTransition {
  return { kind: 'unchanged', brief: clone(version) };
}

function refused(kind: string, reason: string): BriefTransition {
  return { kind: 'refused', refusal: { kind, reason } };
}

function personLine(revision: number, text: string): PersonLine {
  return { id: `you-${revision}`, role: 'user', parts: [{ type: 'text', text }] };
}

function sectionTitle(document: BriefDocument, sectionId: string): string {
  return SECTION_TITLE[sectionId] ?? document.topics[sectionId]?.title ?? sectionId;
}

function ensureQuestion(document: BriefDocument, topic: StoredTopic, round: number): boolean {
  if (document.questions[topic.id]) return false;
  document.questions[topic.id] = {
    topicId: topic.id,
    text: topic.definition.text,
    reason: topic.why,
    options: clone(topic.definition.options),
    suggestedId: topic.definition.suggestedId,
    importance: topic.importance,
    recommendation: topic.definition.recommendation,
    uncertaintyHelp: topic.definition.uncertaintyHelp,
    askedInRound: Math.max(round, 1),
  };
  document.questionOrder.push(topic.id);
  return true;
}

function clearReview(topic: StoredTopic): void {
  delete topic.needsReview;
  delete topic.reviewBecause;
}

function markDependents(document: BriefDocument, topicId: string, skip: ReadonlySet<string>): void {
  for (const [dependentId, prerequisites] of Object.entries(document.dependsOn)) {
    if (!prerequisites.includes(topicId) || skip.has(dependentId)) continue;
    const dependent = document.topics[dependentId];
    if (!dependent || !hasAnswer(dependent)) continue;
    if (dependent.needsReview !== true || dependent.reviewBecause !== undefined) dependent.reviewBecause = topicId;
    dependent.needsReview = true;
    const question = document.questions[dependentId];
    const prerequisite = document.topics[topicId];
    if (!question || !prerequisite) continue;
    const check = `You changed ${prerequisite.title}. Check that this answer still fits.`;
    const earlier = question.reason.replace(/^You changed .+?\. Check that this answer still fits\.\s*/, '');
    const blocked = earlier !== '' && earlier !== dependent.why;
    if (dependent.state.kind === 'agreed' && !blocked) settleGuidance(dependent, question, dependent.state.answer, question.askedInRound);
    question.reason = earlier === '' || earlier === dependent.why ? check : `${check} ${earlier}`;
  }
}

function settleGuidance(topic: StoredTopic, question: StoredQuestion, answer: string, round: number): void {
  const id = `round-${round}`;
  question.options = [{ id, label: answer, answer }];
  question.suggestedId = id;
  question.recommendation = `Suggested: ${answer.replace(/[.\s]+$/, '')}.`;
  question.uncertaintyHelp = UNSURE_HELP;
  topic.suggestion = answer;
}

function clearBlocker(document: BriefDocument, topic: StoredTopic): void {
  const question = document.questions[topic.id];
  if (question) question.reason = topic.why;
}

function agreedSameText(topic: StoredTopic, text: string): boolean {
  return topic.state.kind === 'agreed' && topic.state.answer === text;
}

function editTopic(topic: StoredTopic, text: string, document: BriefDocument): boolean {
  const note = notSureNote(text);
  const sameSettled = topic.needsReview !== true && (
    (note !== null && sameNote(topic.state, note)) || agreedSameText(topic, text)
  );
  if (sameSettled) return false;
  clearReview(topic);
  if (note !== null) {
    topic.state = notSureState(topic.id, document.questions[topic.id]?.uncertaintyHelp ?? '', note);
    return true;
  }
  topic.state = { kind: 'agreed', answer: text, source: { kind: 'edit', revision: 0 }, answerMessageId: null };
  clearBlocker(document, topic);
  return true;
}

function applyEdit(version: BriefVersion, command: Extract<BriefCommand, { kind: 'edit' }>): BriefTransition {
  const document = clone(version.document);
  const revision = version.revision + 1;
  if (command.sectionId === 'need' || command.sectionId === 'usersToday' || command.sectionId === 'successMeasure') {
    const current = command.sectionId === 'need'
      ? document.need.text
      : document[command.sectionId]?.text ?? null;
    if (current === command.text) return unchanged(version);
    const section: BriefSection = { text: command.text, source: { kind: 'edit', revision } };
    document[command.sectionId] = section;
    return changed(document, revision, personLine(revision, `You changed ${sectionTitle(document, command.sectionId)}: ${command.text}`), []);
  }
  const topic = document.topics[command.sectionId];
  if (!topic) return refused('unknown-section', BRIEF_REASONS.unknownSection);
  const previous = answerOf(topic);
  if (!editTopic(topic, command.text, document)) return unchanged(version);
  if (topic.state.kind === 'agreed' && topic.state.source.kind === 'edit') topic.state.source.revision = revision;
  rateEditedAnswer(document, version.document);
  const kept = answerOf(topic) === previous;
  if (previous !== null && !kept) markDependents(document, topic.id, new Set());
  const line = personLine(revision, `You ${kept ? 'kept' : 'changed'} ${sectionTitle(document, command.sectionId)}: ${command.text}`);
  if (topic.state.kind === 'agreed') topic.state.answerMessageId = line.id;
  return changed(document, revision, line, []);
}

function applyAccept(version: BriefVersion, command: Extract<BriefCommand, { kind: 'accept-suggestion' }>): BriefTransition {
  const topic = version.document.topics[command.topicId];
  if (!topic || topic.suggestion === null) return refused('no-suggestion', BRIEF_REASONS.noSuggestion);
  const questionReady = version.document.questions[topic.id] !== undefined;
  const settled = questionReady
    && topic.needsReview !== true
    && topic.state.kind === 'agreed'
    && topic.state.answer === topic.suggestion
    && topic.state.source.kind === 'accepted-suggestion';
  if (settled) return unchanged(version);
  const document = clone(version.document);
  const next = document.topics[command.topicId]!;
  const revision = version.revision + 1;
  ensureQuestion(document, next, command.round ?? 1);
  const line = personLine(revision, `You used the suggestion for ${next.title}: ${next.suggestion}`);
  const previous = answerOf(next);
  clearReview(next);
  next.state = {
    kind: 'agreed',
    answer: next.suggestion ?? '',
    source: { kind: 'accepted-suggestion' },
    answerMessageId: line.id,
  };
  clearBlocker(document, next);
  rateEditedAnswer(document, version.document);
  if (previous !== null && previous !== answerOf(next)) markDependents(document, next.id, new Set());
  return changed(document, revision, line, []);
}

function applyUndo(version: BriefVersion, command: Extract<BriefCommand, { kind: 'undo-suggestion' }>): BriefTransition {
  const topic = version.document.topics[command.topicId];
  const before = command.previous.topics[command.topicId];
  const used = topic?.state.kind === 'agreed' && topic.state.source.kind === 'accepted-suggestion';
  const replay = applyAccept({ revision: version.revision - 1, document: command.previous }, { kind: 'accept-suggestion', topicId: command.topicId });
  const lastChange = replay.kind === 'changed' && JSON.stringify(replay.brief.document.topics) === JSON.stringify(version.document.topics);
  if (!topic || !before || !used || !lastChange) return refused('no-suggestion', BRIEF_REASONS.noUndo);
  const document = clone(version.document);
  document.topics = clone(command.previous.topics);
  document.questions = clone(command.previous.questions);
  document.questionOrder = [...command.previous.questionOrder];
  document.dataTier = clone(command.previous.dataTier);
  const revision = version.revision + 1;
  return changed(document, revision, personLine(revision, `You undid the suggestion for ${topic.title}`), []);
}

function applyAsk(version: BriefVersion, command: Extract<BriefCommand, { kind: 'ask-topic' }>): BriefTransition {
  const topic = version.document.topics[command.topicId];
  if (!topic) return refused('unknown-topic', BRIEF_REASONS.unknownTopic);
  if (version.document.questions[topic.id]) return unchanged(version);
  const document = clone(version.document);
  ensureQuestion(document, document.topics[command.topicId]!, command.round ?? 1);
  return changed(document, version.revision + 1, null, []);
}

function applyRemoveLabel(version: BriefVersion, command: Extract<BriefCommand, { kind: 'remove-label' }>): BriefTransition {
  if (!version.document.causeLabels.includes(command.label)) return unchanged(version);
  const document = clone(version.document);
  document.causeLabels = document.causeLabels.filter((label) => label !== command.label);
  if (!document.removedCauseLabels.includes(command.label)) document.removedCauseLabels.push(command.label);
  return changed(document, version.revision + 1, null, []);
}

function sameChatProvenance(topic: StoredTopic, text: string, round: number, userMessageId: string): boolean {
  return topic.state.kind === 'agreed'
    && topic.state.answer === text
    && topic.state.source.kind === 'chat'
    && topic.state.source.round === round
    && topic.state.answerMessageId === userMessageId
    && topic.needsReview !== true;
}

function applyAnswers(version: BriefVersion, command: Extract<BriefCommand, { kind: 'apply-answers' }>): BriefTransition {
  const document = clone(version.document);
  const touched = new Set<string>();
  const contentChanged = new Set<string>();
  const filed: FiledTopic[] = [];
  let changedDocument = false;
  for (const answer of command.answers) {
    const question = document.questions[answer.questionId];
    const topic = question ? document.topics[question.topicId] : undefined;
    if (!question || !topic) continue;
    touched.add(topic.id);
    if (answer.certain) {
      if (sameChatProvenance(topic, answer.text, command.round, command.userMessageId)) continue;
      if (agreedSameText(topic, answer.text)) {
        if (topic.needsReview === true) {
          clearReview(topic);
          changedDocument = true;
        }
        continue;
      }
      if (hasAnswer(topic)) contentChanged.add(topic.id);
      clearReview(topic);
      topic.state = {
        kind: 'agreed',
        answer: answer.text,
        source: { kind: 'chat', round: command.round },
        answerMessageId: command.userMessageId,
      };
      clearBlocker(document, topic);
      filed.push({ id: topic.id, title: topic.title });
      changedDocument = true;
      continue;
    }
    const note = notSureNote(answer.text) ?? '';
    const wasUnsure = topic.state.kind === 'not-sure' && topic.state.questionId === topic.id;
    if (wasUnsure && sameNote(topic.state, note) && topic.needsReview !== true) continue;
    if (hasAnswer(topic) && !wasUnsure) contentChanged.add(topic.id);
    clearReview(topic);
    topic.state = notSureState(topic.id, question.uncertaintyHelp, note);
    changedDocument = true;
  }
  for (const id of contentChanged) markDependents(document, id, touched);
  if (!changedDocument) return unchanged(version);
  return changed(document, version.revision + 1, null, filed);
}

function recordFileFacts(document: BriefDocument, source: Extract<BriefSource, { kind: 'file' }>, facts: readonly FileFact[]): boolean {
  const sectionTexts: Partial<Record<'usersToday' | 'successMeasure', string[]>> = {};
  let changedDocument = false;
  for (const fact of facts) {
    if (fact.sectionId === 'need') continue;
    if (fact.sectionId !== 'usersToday' && fact.sectionId !== 'successMeasure' && !document.topics[fact.sectionId]) continue;
    const recorded = document.fileFacts ?? [];
    if (!recorded.some((item) => item.sectionId === fact.sectionId && item.text === fact.text && item.source.fileId === source.fileId)) {
      document.fileFacts = [...recorded, { ...fact, source }];
      changedDocument = true;
    }
    if (fact.sectionId === 'usersToday' || fact.sectionId === 'successMeasure') {
      (sectionTexts[fact.sectionId] ??= []).push(fact.text);
    }
  }
  for (const sectionId of ['usersToday', 'successMeasure'] as const) {
    const texts = sectionTexts[sectionId];
    if (!texts || document[sectionId] !== null) continue;
    document[sectionId] = { text: texts.join(' '), source };
    changedDocument = true;
  }
  return changedDocument;
}

function applyFileFacts(version: BriefVersion, command: Extract<BriefCommand, { kind: 'apply-file-facts' }>): BriefTransition {
  const document = clone(version.document);
  if (!recordFileFacts(document, { kind: 'file', fileId: command.fileId, fileName: command.fileName }, command.facts)) return unchanged(version);
  return changed(document, version.revision + 1, null, []);
}

function reviseFileFacts(document: BriefDocument, file: { fileId: string; fileName: string }, facts: readonly FileFact[]): void {
  const recorded = document.fileFacts ?? [];
  const earlier = recorded.filter((item) => item.source.fileId === file.fileId);
  const same = earlier.length === facts.length
    && earlier.every((item, index) => item.sectionId === facts[index]!.sectionId && item.text === facts[index]!.text);
  if (same) return;
  document.fileFacts = recorded.filter((item) => item.source.fileId !== file.fileId);
  for (const sectionId of ['usersToday', 'successMeasure'] as const) {
    const source = document[sectionId]?.source;
    if (source?.kind === 'file' && source.fileId === file.fileId) document[sectionId] = null;
  }
  recordFileFacts(document, { kind: 'file', fileId: file.fileId, fileName: file.fileName }, facts);
}

export type ReplyQuestionUpdate = {
  topicId: string;
  suggestion: string;
  suggested: string;
  importance: Importance;
  reason: string;
};

export type ReplyAgreedUpdate = { topicId: string; answer: string };
export type ReplyOpenUpdate = { topicId: string; importance: Importance };

export type ReplyDataReport = { kinds: readonly DataKind[]; reason: string };

export type ReplyUpdate = {
  text: string;
  causeLabels?: readonly string[];
  data?: ReplyDataReport;
  fit?: BriefFit;
  questions: readonly ReplyQuestionUpdate[];
  agreed: readonly ReplyAgreedUpdate[];
  openQuestions: readonly ReplyOpenUpdate[];
  fileFacts?: readonly FileFact[];
};

function matchOption(options: readonly SuggestedAnswer[], suggested: string): string | null {
  const trimmed = suggested.trim();
  const byId = options.find((option) => option.id === trimmed);
  if (byId) return byId.id;
  const byLabel = options.find((option) => option.label === trimmed || option.answer === trimmed);
  return byLabel?.id ?? null;
}

function applyModelQuestion(document: BriefDocument, item: ReplyQuestionUpdate, round: number): boolean {
  const topic = document.topics[item.topicId];
  if (!topic) return false;
  let changed = false;
  if (topic.importance !== item.importance) {
    topic.importance = item.importance;
    changed = true;
  }
  if (ensureQuestion(document, topic, round)) changed = true;
  const question = document.questions[topic.id];
  const offered = item.suggested.trim();
  if (question && offered !== '' && matchOption(question.options, offered) === null) {
    question.options = [{ id: `round-${round}`, label: offered, answer: offered }];
    question.uncertaintyHelp = UNSURE_HELP;
    changed = true;
  }
  const suggestedId = question ? matchOption(question.options, item.suggested) ?? question.suggestedId : null;
  const option = question?.options.find((candidate) => candidate.id === suggestedId);
  const suggestion = option?.answer ?? item.suggestion.trim();
  if (suggestion !== '' && topic.suggestion !== suggestion) {
    topic.suggestion = suggestion;
    changed = true;
  }
  if (!question) return changed;
  if (suggestedId !== null && question.suggestedId !== suggestedId) {
    question.suggestedId = suggestedId;
    changed = true;
  }
  const recommendation = option ? `Suggested: ${option.label.replace(/[.\s]+$/, '')}.` : null;
  if (recommendation !== null && question.recommendation !== recommendation) {
    question.recommendation = recommendation;
    changed = true;
  }
  if (question.importance !== item.importance) {
    question.importance = item.importance;
    changed = true;
  }
  if (item.reason.trim() !== '' && question.reason !== item.reason) {
    question.reason = item.reason;
    changed = true;
  }
  return changed;
}

function applyModelAgreed(
  document: BriefDocument,
  item: ReplyAgreedUpdate,
  round: number,
  userMessageId: string,
  answered: ReadonlySet<string>,
): FiledTopic | null {
  const topic = document.topics[item.topicId];
  if (!topic || answered.has(topic.id)) return null;
  if (topic.state.kind === 'agreed' && topic.state.answer === item.answer && topic.needsReview !== true) return null;
  clearReview(topic);
  ensureQuestion(document, topic, round);
  const question = document.questions[topic.id];
  if (question) settleGuidance(topic, question, item.answer, round);
  else topic.suggestion = item.answer;
  clearBlocker(document, topic);
  topic.state = {
    kind: 'agreed',
    answer: item.answer,
    source: { kind: 'chat', round },
    answerMessageId: userMessageId,
  };
  return { id: topic.id, title: topic.title };
}

function applyModelOpen(document: BriefDocument, item: ReplyOpenUpdate, round: number): boolean {
  const topic = document.topics[item.topicId];
  if (!topic) return false;
  let changed = false;
  if (topicSettled(topic)) {
    topic.needsReview = true;
    changed = true;
  }
  if (topic.importance !== item.importance) {
    topic.importance = item.importance;
    changed = true;
  }
  if (ensureQuestion(document, topic, round)) changed = true;
  const question = document.questions[topic.id];
  if (question && question.importance !== item.importance) {
    question.importance = item.importance;
    changed = true;
  }
  return changed;
}

const UNSURE_REPORT: ReplyDataReport = { kinds: ['unsure'], reason: 'The NGO is not sure what data the tool will handle.' };
const UNRATED_REPORT: ReplyDataReport = { kinds: ['unsure'], reason: 'The latest answer about data is not rated yet.' };

function dataWithdrawn(document: BriefDocument): boolean {
  const topic = document.topics[DATA_TOPIC_ID];
  return topic?.state.kind === 'agreed' && topic.needsReview === true && topic.reviewBecause === undefined;
}

export function dataAnswer(document: BriefDocument): string | null {
  const topic = document.topics[DATA_TOPIC_ID];
  if (topic === undefined) return null;
  return dataWithdrawn(document) ? NOT_SURE : answerOf(topic);
}

function dataUnsure(document: BriefDocument): boolean {
  return dataAnswer(document)?.startsWith(NOT_SURE) === true;
}

function rateData(document: BriefDocument, report: ReplyDataReport): void {
  document.dataTier = {
    tier: tierFor(report.kinds, dataUnsure(document)),
    kinds: [...report.kinds],
    reason: report.reason,
    responsibility: 'ngo',
    ...(report === UNRATED_REPORT || report === UNSURE_REPORT ? { awaitingReport: true as const } : {}),
  };
}

function rateEditedAnswer(document: BriefDocument, previous: BriefDocument): void {
  if (dataAnswer(document) !== dataAnswer(previous)) rateData(document, dataUnsure(document) ? UNSURE_REPORT : UNRATED_REPORT);
}

function dataAsked(previous: BriefDocument): boolean {
  return previous.questions[DATA_TOPIC_ID] !== undefined || dataAnswer(previous) !== null;
}

export function toldTier(document: BriefDocument): Tier | null {
  return document.dataTier === null || document.dataTier.awaitingReport === true ? null : document.dataTier.tier;
}

function ratingOutdated(document: BriefDocument, previous: BriefDocument): boolean {
  return toldTier(document) === null || dataAnswer(document) !== dataAnswer(previous);
}

function applyDataReport(document: BriefDocument, previous: BriefDocument, report: ReplyDataReport | undefined): void {
  if (dataAnswer(document) === null) return;
  const asked = dataAsked(previous);
  const outdated = ratingOutdated(document, previous);
  if (asked && report?.kinds.length && !dataWithdrawn(document)) {
    if (outdated || tierFor(report.kinds, false) >= (document.dataTier?.tier ?? 0)) rateData(document, report);
  } else if (outdated && dataUnsure(document)) rateData(document, UNSURE_REPORT);
  else if (outdated && !asked) rateData(document, UNRATED_REPORT);
}

export function dataReportMissing(document: BriefDocument, previous: BriefDocument, report: ReplyDataReport | undefined): boolean {
  if (dataAnswer(document) === null || dataWithdrawn(document) || !dataAsked(previous)) return false;
  if (report !== undefined) return report.kinds.length === 0;
  return !dataUnsure(document) && ratingOutdated(document, previous);
}

/** Answers land first. A model entry that repeats an answer already stored does not change the brief. */
export function applyReplyTurn(current: BriefVersion, input: {
  answers: readonly DiscoveryAnswer[];
  userMessageId: string;
  round: number;
  update: ReplyUpdate;
  aboutFile?: { fileId: string; fileName: string };
  typed?: string;
}): BriefTransition {
  const answered = evolveBrief(current, {
    kind: 'apply-answers',
    answers: input.answers,
    round: input.round,
    userMessageId: input.userMessageId,
  });
  const base = answered.kind === 'refused' ? current : answered.brief;
  const filed = answered.kind === 'changed' ? [...answered.filed] : [];
  const protectedIds = new Set<string>();
  for (const answer of input.answers) {
    const question = current.document.questions[answer.questionId];
    if (question) protectedIds.add(question.topicId);
  }
  const document = clone(base.document);
  const before = JSON.stringify(document);
  for (const question of input.update.questions) applyModelQuestion(document, question, input.round);
  const changedAnswers: string[] = [];
  for (const agreed of input.update.agreed) {
    const earlier = document.topics[agreed.topicId];
    const previous = earlier === undefined ? null : answerOf(earlier);
    const filedTopic = applyModelAgreed(document, agreed, input.round, input.userMessageId, protectedIds);
    if (!filedTopic) continue;
    filed.push(filedTopic);
    if (previous !== null && previous !== agreed.answer) changedAnswers.push(filedTopic.id);
  }
  const touched = new Set([...protectedIds, ...input.update.agreed.map((item) => item.topicId)]);
  for (const id of changedAnswers) markDependents(document, id, touched);
  const onlyKeepsOpen = !input.typed && input.answers.length > 0
    && input.answers.every((answer) => !answer.certain && notSureNote(answer.text) === '');
  for (const open of input.update.openQuestions) {
    const before = current.document.topics[open.topicId];
    if (onlyKeepsOpen && before && topicSettled(before)) continue;
    applyModelOpen(document, open, input.round);
    if (open.topicId === DATA_TOPIC_ID) delete document.topics[DATA_TOPIC_ID]?.reviewBecause;
  }
  if (input.aboutFile && input.update.fileFacts) reviseFileFacts(document, input.aboutFile, input.update.fileFacts);
  if (input.update.causeLabels !== undefined) {
    document.causeLabels = [...new Set(input.update.causeLabels.map(canonicalLabel))]
      .filter((label) => label !== '' && label.length <= SCOPE_CAUSE_LABEL_MAX_CHARS && !document.removedCauseLabels.includes(label))
      .slice(0, SCOPE_CAUSE_LABELS_MAX);
  }
  applyDataReport(document, current.document, input.update.data);
  if (input.update.fit !== undefined && document.fit?.verdict !== 'declined') document.fit = { ...input.update.fit };
  const modelChanged = JSON.stringify(document) !== before;
  if (!modelChanged) return answered.kind === 'changed' ? answered : unchanged(current);
  const revision = answered.kind === 'changed' ? answered.brief.revision : current.revision + 1;
  const line = answered.kind === 'changed' ? answered.personLine : null;
  return changed(document, revision, line, filed);
}

export function requiredAgreement(version: BriefVersion): { agreed: number; total: number; ready: boolean } {
  const required = version.document.topicOrder
    .map((id) => version.document.topics[id])
    .filter((topic): topic is StoredTopic => topic !== undefined && (topic.required || isKeyTopic(topic.id)));
  const agreed = required.filter((topic) => topicSettled(topic)).length;
  return { agreed, total: required.length, ready: required.length > 0 && agreed === required.length };
}

export function evolveBrief(current: BriefVersion, command: BriefCommand): BriefTransition {
  switch (command.kind) {
    case 'edit':
      return applyEdit(current, command);
    case 'accept-suggestion':
      return applyAccept(current, command);
    case 'ask-topic':
      return applyAsk(current, command);
    case 'remove-label':
      return applyRemoveLabel(current, command);
    case 'apply-answers':
      return applyAnswers(current, command);
    case 'apply-file-facts':
      return applyFileFacts(current, command);
    case 'undo-suggestion':
      return applyUndo(current, command);
    default: {
      const unreachable: never = command;
      return unreachable;
    }
  }
}

function dataTierOf(document: BriefDocument): 0 | 1 | 2 {
  const tier = document.dataTier?.tier;
  return tier === 1 || tier === 2 ? tier : 0;
}

function openTopics(version: BriefVersion): StoredTopic[] {
  return version.document.topicOrder
    .map((id) => version.document.topics[id])
    .filter((topic): topic is StoredTopic => topic !== undefined && !topicSettled(topic));
}

function gapReason(topic: StoredTopic, question: StoredQuestion | undefined): string {
  const parts = [topic.why];
  if (topic.state.kind === 'agreed') parts.push(`Current answer: ${topic.state.answer.replace(/[.\s]+$/, '')}.`);
  if (question && question.reason !== topic.why) parts.push(question.reason);
  return parts.join(' ');
}

export function decideFinish(version: BriefVersion, input: FinishInput): FinishDecision {
  if (input.existing && input.existing.revision === version.revision) {
    return { ok: true, confirmation: clone(input.existing) };
  }
  if (version.document.fit?.verdict === 'declined') return { ok: false, kind: 'declined', reason: BRIEF_REASONS.declined };
  if (input.filesReading) return { ok: false, kind: 'file-reading', reason: BRIEF_REASONS.fileReading };
  const missingKey = openTopics(version).filter((topic) => isKeyTopic(topic.id));
  if (missingKey.length > 0) {
    return { ok: false, kind: 'key-topics-open', reason: `Finish needs an agreed answer for: ${missingKey.map((topic) => topic.title).join(', ')}.` };
  }
  if (input.acks.reviewed !== true) return { ok: false, kind: 'invalid-request', reason: 'Finish needs the review acknowledgement.' };
  const open = openTopics(version);
  if (open.length > 0 && !input.acks.openGaps) return { ok: false, kind: 'open-gaps', reason: BRIEF_REASONS.openGaps };
  const tier = dataTierOf(version.document);
  if ((tier === 1 || tier === 2) && !input.acks.data) return { ok: false, kind: 'data-ack', reason: BRIEF_REASONS.dataAck };
  return {
    ok: true,
    confirmation: {
      revision: version.revision,
      approver: input.actor.displayName,
      at: input.at,
      acceptedGaps: open.map((topic) => ({
        topicId: topic.id,
        title: topic.title,
        importance: topic.importance,
        reason: gapReason(topic, version.document.questions[topic.id]),
      })),
    },
  };
}

function isSource(value: unknown): value is BriefSource {
  if (!isRecord(value) || typeof value.kind !== 'string') return false;
  if (value.kind === 'intake' || value.kind === 'accepted-suggestion') return true;
  if (value.kind === 'chat') return typeof value.round === 'number';
  if (value.kind === 'edit') return typeof value.revision === 'number';
  if (value.kind === 'file') return typeof value.fileId === 'string' && typeof value.fileName === 'string';
  return false;
}

function isSection(value: unknown): value is BriefSection {
  return isRecord(value) && typeof value.text === 'string' && isSource(value.source);
}

export function isBriefDocument(value: unknown): value is BriefDocument {
  if (!isRecord(value) || value.schemaVersion !== 1) return false;
  if (!isSection(value.need)) return false;
  if (value.usersToday !== null && !isSection(value.usersToday)) return false;
  if (value.successMeasure !== null && !isSection(value.successMeasure)) return false;
  if (!Array.isArray(value.topicOrder) || !value.topicOrder.every((id) => typeof id === 'string')) return false;
  if (!Array.isArray(value.questionOrder) || !value.questionOrder.every((id) => typeof id === 'string')) return false;
  if (!isRecord(value.topics) || !isRecord(value.questions) || !isRecord(value.dependsOn)) return false;
  if (!Array.isArray(value.causeLabels) || !value.causeLabels.every((label) => typeof label === 'string')) return false;
  if (!Array.isArray(value.removedCauseLabels) || !value.removedCauseLabels.every((label) => typeof label === 'string')) return false;
  if (value.dataTier !== null && !isRecord(value.dataTier)) return false;
  if (value.fit !== null && !isRecord(value.fit)) return false;
  return true;
}

export function revisionNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1) return value;
  if (typeof value === 'string' && /^[0-9]+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 1) return parsed;
  }
  return null;
}

export function briefVersionFrom(revision: unknown, document: unknown): BriefVersion | null {
  const parsed = revisionNumber(revision);
  if (parsed === null || !isBriefDocument(document)) return null;
  return { revision: parsed, document };
}

export function staleBriefDetail(hint: string | null): { brief: BriefSnapshot } | null {
  if (hint === null || hint.trim() === '' || hint.trim() === 'null') return null;
  try {
    const parsed: unknown = JSON.parse(hint);
    if (!isRecord(parsed)) return null;
    const version = briefVersionFrom(parsed.revision, parsed.document);
    return version === null ? null : { brief: snapshotOf(version) };
  } catch {
    return null;
  }
}

function isPersonLine(value: unknown): value is PersonLine {
  if (!isRecord(value) || value.role !== 'user' || typeof value.id !== 'string') return false;
  return Array.isArray(value.parts) && value.parts.length > 0;
}

function confirmationFrom(value: unknown): Confirmation | null {
  if (!isRecord(value)) return null;
  const revision = revisionNumber(value.revision);
  const approver = typeof value.actor_name === 'string' ? value.actor_name : typeof value.approver === 'string' ? value.approver : null;
  const at = typeof value.confirmed_at === 'string' ? value.confirmed_at : typeof value.at === 'string' ? value.at : null;
  const gaps = value.accepted_gaps ?? value.acceptedGaps;
  if (revision === null || approver === null || at === null || !Array.isArray(gaps)) return null;
  return { revision, approver, at, acceptedGaps: gaps as AcceptedGap[] };
}

export type FrozenBrief = { laterChanges: boolean; planReady: boolean };

export function frozenFromRead(value: unknown): FrozenBrief | null {
  if (!isRecord(value) || !isRecord(value.frozen)) return null;
  return { laterChanges: value.frozen.later_changes === true, planReady: value.frozen.plan_ready === true };
}

export function briefViewFromRead(value: unknown): { brief: BriefSnapshot | null; confirmation: Confirmation | null; lines: PersonLine[] } {
  const lines = isRecord(value) && Array.isArray(value.lines) ? value.lines.filter(isPersonLine) : [];
  if (!isRecord(value)) return { brief: null, confirmation: null, lines };
  const version = briefVersionFrom(value.revision, value.document);
  if (version === null) return { brief: null, confirmation: null, lines };
  return { brief: snapshotOf(version), confirmation: confirmationFrom(value.confirmation), lines };
}
