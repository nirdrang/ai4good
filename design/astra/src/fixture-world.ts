import { NAME, SCREEN, TEXT } from "../../../src/components/discovery/a11y";
import { isReply, latestAsks, notSureNote, quotedList, stateText, topicSettled } from "../../../src/components/discovery/model";
import type {
  BriefSnapshot,
  BriefTopic,
  Confirmation,
  DiscoveryRequestBody,
  DiscoveryState,
  DiscoveryFile,
  DiscoveryUIMessage,
  DiscoveryUsage,
} from "../../../src/lib/discovery-stream";
import type { Result, ServerChange } from "../../../src/components/discovery/port";
import { correctFacts, fileFacts, nextFileId, nextOpenQuestions, questionForTopic, planStartedState, questionPart, replyKind, reportId, scriptForName, seedState } from "./fixture-data";
import { AI_ANSWER_UNUSABLE, AI_UNAVAILABLE } from "../../../supabase/functions/_shared/ai-unavailable";
import { SAMPLE_ACCOUNT, type Pace, type ScreenScenario } from "./givens";

const STALE = "The brief changed. Review the latest revision.";

const FILE_MEDIA_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/gif", "image/webp"];

export type AppliedTurn = {
  assistantId: string;
  reply: string;
  parts: DiscoveryUIMessage["parts"];
  brief: BriefSnapshot;
  usage: DiscoveryUsage;
};

type TurnInput = { messages: DiscoveryUIMessage[]; request: DiscoveryRequestBody };

type OpenTurn = TurnInput & { endsAt: number };

export type FixtureWorld = {
  load(): Promise<Result<DiscoveryState>>;
  read(): DiscoveryState;
  subscribe(listener: (change: ServerChange) => void): () => void;
  reserveHold(request: DiscoveryRequestBody): () => void;
  openTurn(input: TurnInput, ms: number): void;
  applyTurn(input: TurnInput): Result<AppliedTurn>;
  saveBriefEdit(input: { sectionId: string; text: string; baseRevision: number }): Promise<Result<BriefSnapshot>>;
  acceptSuggestion(input: { topicId: string; baseRevision: number }): Promise<Result<BriefSnapshot>>;
  undoSuggestion(input: { topicId: string; revision: number }): Promise<Result<BriefSnapshot>>;
  askTopic(input: { topicId: string }): Promise<Result<BriefSnapshot>>;
  removeCauseLabel(input: { label: string; baseRevision: number }): Promise<Result<BriefSnapshot>>;
  finish(input: { revision: number; acks: { reviewed: true; openGaps: boolean; data: boolean } }): Promise<Result<Confirmation>>;
  publish(input: { revision: number }): Promise<Result<{ revision: number }>>;
  buyFuel(amountMicros: number): DiscoveryUsage;
  fileRefusal(file: File, agreed: boolean): { kind: string; reason: string } | null;
  addFile(file: File, agreed: boolean): Result<DiscoveryFile>;
  removeFile(fileId: string): Promise<Result<DiscoveryFile>>;
};

function storageKey(scenario: ScreenScenario): string {
  return `ai4good.discovery.fixture.v2.${scenario}`;
}

function isState(value: unknown): value is DiscoveryState {
  if (value === null || typeof value !== "object") return false;
  const state = value as DiscoveryState;
  return (
    typeof state.brief?.revision === "number" &&
    Array.isArray(state.transcript) &&
    Array.isArray(state.files) &&
    typeof state.sampleDataAgreementNeeded === "boolean" &&
    typeof state.usage?.allocationMicros === "number" &&
    typeof state.project?.title === "string"
  );
}

function loadStored(scenario: ScreenScenario): DiscoveryState | null {
  try {
    const raw = localStorage.getItem(storageKey(scenario));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function refusal(kind: string, reason: string): Result<never> {
  return { ok: false, refusal: { kind, reason } };
}

function allRequiredAgreed(brief: BriefSnapshot): boolean {
  const required = brief.topics.filter((topic) => topic.required);
  return required.length > 0 && required.every((topic) => topicSettled(topic));
}

const DEPENDENTS: Record<string, readonly string[]> = {
  priority: ["measure"],
  booking: ["rules"],
  owner: ["info"],
};

function hasAnswer(topic: BriefTopic): boolean {
  return topic.state.kind === "agreed" || topic.state.kind === "not-sure";
}

function markDependents(brief: BriefSnapshot, topicId: string) {
  const ids = new Set(DEPENDENTS[topicId] ?? []);
  if (ids.size === 0) return;
  brief.topics = brief.topics.map((topic) => {
    if (!ids.has(topic.id) || !hasAnswer(topic)) return topic;
    return { ...topic, needsReview: true, reviewBecause: topicId };
  });
}

const SENSITIVE = /health|medical|immigration|abuse|financial|bank/i;

function dataTierFor(brief: BriefSnapshot): BriefSnapshot["dataTier"] {
  const info = brief.topics.find((topic) => topic.id === "info");
  if (info?.state.kind !== "agreed") return null;
  return SENSITIVE.test(info.state.answer)
    ? { tier: 2, reason: "The tool keeps sensitive information." }
    : { tier: 1, reason: "The tool keeps contact details." };
}

function infoState(brief: BriefSnapshot): string {
  return JSON.stringify(brief.topics.find((topic) => topic.id === "info")?.state ?? null);
}

function replyText(certain: string[], kept: string[]): string {
  const echoed = certain.map((text) => text.replace(/[.\s]+$/, "")).join(", ");
  if (certain.length > 0 && kept.length > 0) {
    return `I added this to your brief: ${echoed}. I kept ${quotedList(kept)} open. I will not invent it.`;
  }
  if (certain.length > 0) return `I added this to your brief: ${echoed}.`;
  if (kept.length > 0) return `I kept ${quotedList(kept)} open in your brief. I will not invent an answer.`;
  return "I read your note. The open questions stay in the chat.";
}

function roundsSoFar(snapshot: DiscoveryState): number {
  const brief = snapshot.brief;
  return Math.max(
    snapshot.transcript.filter(isReply).length,
    ...brief.questions.map((question) => question.askedInRound),
    ...brief.topics.map((topic) => (topic.state.kind === "agreed" && topic.state.source.kind === "chat" ? topic.state.source.round : 0)),
    brief.successMeasure?.source.kind === "chat" ? brief.successMeasure.source.round : 0,
  );
}

function nextReplyId(transcript: readonly DiscoveryUIMessage[]): string {
  let n = transcript.length + 1;
  while (transcript.some((message) => message.id === `reply-${n}`)) n += 1;
  return `reply-${n}`;
}

function userLineFrom(
  request: DiscoveryRequestBody,
  messages: DiscoveryUIMessage[],
  about: DiscoveryFile | undefined,
): DiscoveryUIMessage {
  const text = [...request.answers.map((answer) => answer.text), request.message]
    .filter((item) => item.length > 0)
    .join("\n\n");
  const last = messages.length > 0 ? messages[messages.length - 1] : undefined;
  const id = last?.role === "user" ? last.id : `you-${messages.length}`;
  return {
    id,
    role: "user",
    parts: [
      ...(about ? [{ type: "data-about-file" as const, data: { fileId: about.id, fileName: about.name } }] : []),
      { type: "text", text },
    ],
  };
}

function charge(usage: DiscoveryUsage): { usage: DiscoveryUsage; charge: DiscoveryUIMessage["parts"][number] } | null {
  const kind = replyKind(usage);
  if (kind === "unavailable") return null;
  const next = { ...usage };
  if (kind === "free") {
    next.dailyLeft -= 1;
  } else {
    next.availableMicros -= next.holdMicros;
    next.settledMicros += next.holdMicros;
    next.spentTodayMicros = (next.spentTodayMicros ?? 0) + next.holdMicros;
  }
  next.nextReply = replyKind(next);
  const part: DiscoveryUIMessage["parts"][number] =
    kind === "paid"
      ? { type: "data-charge", data: { kind: "paid", usageMicros: usage.holdMicros, feeMicros: 0 } }
      : { type: "data-charge", data: { kind: "free" } };
  return { usage: next, charge: part };
}

function keptOpenOnly(request: DiscoveryRequestBody): boolean {
  return request.answers.length > 0 && request.answers.every((answer) => !answer.certain) && request.message.trim() === "";
}

function held(usage: DiscoveryUsage, sign: 1 | -1): DiscoveryUsage {
  const next = {
    ...usage,
    availableMicros: usage.availableMicros - sign * usage.holdMicros,
    reservedMicros: usage.reservedMicros + sign * usage.holdMicros,
  };
  next.nextReply = replyKind(next);
  return next;
}

const worlds = new Map<string, FixtureWorld>();

export function openFixtureWorld(scenario: ScreenScenario, pace: Pace = "test"): FixtureWorld {
  const key = `${scenario}:${pace}`;
  const cached = worlds.get(key);
  if (cached) return cached;
  const created = createFixtureWorld(scenario, pace);
  worlds.set(key, created);
  return created;
}

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function readSampleDataAgreed(scenario: ScreenScenario): boolean {
  try {
    return localStorage.getItem(`${storageKey(scenario)}.sample-data-agreed`) === "true";
  } catch {
    return false;
  }
}

function readSpentDay(scenario: ScreenScenario): string {
  try {
    return localStorage.getItem(`${storageKey(scenario)}.spent-day`) ?? "";
  } catch {
    return "";
  }
}

function readOpenTurn(scenario: ScreenScenario): OpenTurn | null {
  try {
    return JSON.parse(localStorage.getItem(`${storageKey(scenario)}.open-turn`) ?? "null") as OpenTurn | null;
  } catch {
    return null;
  }
}

function writeOpenTurn(scenario: ScreenScenario, turn: OpenTurn | null) {
  try {
    localStorage.setItem(`${storageKey(scenario)}.open-turn`, JSON.stringify(turn));
  } catch {
    return;
  }
}

function createFixtureWorld(scenario: ScreenScenario, pace: Pace): FixtureWorld {
  let state = loadStored(scenario) ?? seedState(scenario);
  let spentDay = readSpentDay(scenario);
  let sampleDataAgreed = readSampleDataAgreed(scenario);
  let turnBeforeReload = readOpenTurn(scenario);
  let lastTurn: DiscoveryState["lastTurn"];
  let failingLoads = scenario === "load-fails" || scenario === "load-fails-review" ? 2 : 0;
  const listeners = new Set<(change: ServerChange) => void>();
  const accepted = new Map<number, { topicId: string; topics: BriefTopic[]; questions: BriefSnapshot["questions"] }>();

  function notify(change: ServerChange) {
    const snapshot = structuredClone(change);
    for (const listener of listeners) listener(snapshot);
  }

  function rollDay() {
    const today = utcDay();
    if (spentDay === today) return;
    spentDay = today;
    state = { ...state, usage: { ...state.usage, spentTodayMicros: 0 } };
  }
  rollDay();

  function commit(next: DiscoveryState, transcript = false) {
    if (infoState(next.brief) !== infoState(state.brief)) next.brief.dataTier = dataTierFor(next.brief);
    next.sampleDataAgreementNeeded = next.brief.dataTier?.tier === 2 && !sampleDataAgreed;
    state = next;
    try {
      localStorage.setItem(storageKey(scenario), JSON.stringify(state));
      localStorage.setItem(`${storageKey(scenario)}.spent-day`, spentDay);
      localStorage.setItem(`${storageKey(scenario)}.sample-data-agreed`, String(sampleDataAgreed));
    } catch {
      // A private window can refuse storage. The in-memory world still answers.
    }
    notify({
      files: state.files,
      sampleDataAgreementNeeded: state.sampleDataAgreementNeeded,
      brief: state.brief,
      usage: state.usage,
      confirmation: state.confirmation,
      published: state.published === true,
      ...(transcript ? { transcript: state.transcript } : {}),
    });
  }

  function sectionTitle(brief: BriefSnapshot, sectionId: string): string {
    if (sectionId === "need") return TEXT.review.need;
    if (sectionId === "usersToday") return TEXT.review.users;
    if (sectionId === "successMeasure") return TEXT.review.success;
    return brief.topics.find((item) => item.id === sectionId)?.title ?? sectionId;
  }

  function appendPersonLine(snapshot: DiscoveryState, revision: number, text: string): string {
    const id = `you-${revision}`;
    snapshot.transcript.push({ id, role: "user", parts: [{ type: "text", text }] });
    return id;
  }

  function stale(): Result<never> {
    notify({ brief: state.brief });
    return refusal("stale-revision", STALE);
  }

  function closed(): Result<never> | null {
    if (scenario === "plan-starting" && !state.frozen) {
      state = planStartedState();
      notify(state);
    }
    return state.frozen ? refusal("discovery-frozen", TEXT.closed.title) : null;
  }

  function finishTurnBeforeReload() {
    if (!turnBeforeReload) return;
    const messageId = turnBeforeReload.messages.at(-1)?.id ?? "";
    lastTurn = { messageId, running: Date.now() < turnBeforeReload.endsAt };
    if (lastTurn.running) return;
    world.applyTurn(turnBeforeReload);
    turnBeforeReload = null;
  }

  const world: FixtureWorld = {
    async load() {
      if (scenario === "ai-down-opening" || scenario === "ai-down-review") return { ok: false, refusal: AI_UNAVAILABLE };
      if (scenario === "ai-unusable-opening" || scenario === "ai-unusable-review") return { ok: false, refusal: AI_ANSWER_UNUSABLE };
      if (failingLoads > 0) {
        const left = failingLoads - 1;
        setTimeout(() => (failingLoads = left));
        return refusal("request-failed", "Failed to fetch");
      }
      if (scenario === "not-yours") return refusal("refused", "no such thing is visible to this caller");
      if (scenario === "wrong-link") return refusal("invalid-request", "the organisation id is not a well-formed id");
      finishTurnBeforeReload();
      return { ok: true, value: structuredClone({ ...state, lastTurn }) };
    },
    read() {
      return structuredClone(state);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reserveHold(request) {
      if (state.confirmation || request.expectedCharge !== "paid" || keptOpenOnly(request) || replyKind(state.usage) !== "paid") {
        return () => {};
      }
      commit({ ...state, usage: held(state.usage, 1) });
      return () => commit({ ...state, usage: held(state.usage, -1) });
    },
    openTurn(input, ms) {
      writeOpenTurn(scenario, { ...input, endsAt: Date.now() + ms });
    },
    applyTurn({ messages, request }) {
      writeOpenTurn(scenario, null);
      const refused = closed();
      if (refused) return refused;
      if (state.confirmation) return refusal("finished", TEXT.finishedClosed);
      if (request.mode !== "answer") return refusal("invalid-request", "The reply needs a project.");
      const about = state.files.find((file) => file.id === request.aboutFileId && file.status.kind === "ready");
      if (request.aboutFileId !== undefined && !about) return refusal("no-such-file", "The file is not in this project.");
      if (!about && allRequiredAgreed(state.brief) && request.answers.length === 0) {
        return refusal("discovery-ready", TEXT.readyInvite(SCREEN.finish.name));
      }
      if (scenario === "ai-down-reply") return { ok: false, refusal: AI_UNAVAILABLE };
      if (scenario === "ai-unusable-reply") return { ok: false, refusal: AI_ANSWER_UNUSABLE };
      rollDay();
      const actual = replyKind(state.usage);
      if (request.expectedCharge !== "free" && request.expectedCharge !== "paid") {
        return refusal("invalid-request", "The reply needs a project.");
      }
      if (actual !== "unavailable" && request.expectedCharge !== actual) {
        return refusal("mode-changed", TEXT.modeChanged);
      }
      const charged = keptOpenOnly(request)
        ? { usage: state.usage, charge: { type: "data-charge" as const, data: { kind: "none" as const } } }
        : charge(state.usage);
      if (!charged) {
        return refusal(
          "daily-limit",
          "Today's free replies are used and the project has no credit for the planning chat.",
        );
      }
      const userLine = userLineFrom(request, messages, about);
      const round = roundsSoFar(state) + 1;
      let brief = state.brief;
      const certain: { id: string; title: string; text: string }[] = [];
      const changedIds: string[] = [];
      const kept: { id: string; title: string }[] = [];
      const facts = about ? correctFacts(about, request.message) : [];
      let changed = about !== undefined;
      const topics = brief.topics.map((topic) => {
        const answer = request.answers.find((item) => {
          const question = brief.questions.find((entry) => entry.id === item.questionId);
          return question?.topicId === topic.id;
        });
        if (!answer) return topic;
        const question = brief.questions.find((entry) => entry.id === answer.questionId);
        if (!question) return topic;
        changed = true;
        const before =
          topic.state.kind === "agreed" ? topic.state.answer : topic.state.kind === "not-sure" ? NAME.notSure : null;
        const after = answer.certain ? answer.text : NAME.notSure;
        if (before !== null && before !== after) changedIds.push(topic.id);
        if (answer.certain) {
          certain.push({ id: topic.id, title: topic.title, text: answer.text });
          return {
            ...topic,
            needsReview: false,
            reviewBecause: undefined,
            state: {
              kind: "agreed" as const,
              answer: answer.text,
              source: { kind: "chat" as const, round },
              answerMessageId: userLine.id,
            },
          };
        }
        kept.push({ id: topic.id, title: topic.title });
        const note = notSureNote(answer.text);
        return {
          ...topic,
          needsReview: false,
          reviewBecause: undefined,
          state: { kind: "not-sure" as const, questionId: question.id, help: question.uncertaintyHelp, ...(note ? { note } : {}) },
        };
      });
      if (changed) brief = { ...brief, revision: brief.revision + 1, topics };
      for (const id of changedIds) markDependents(brief, id);
      const added = about ? [] : nextOpenQuestions(brief, round);
      if (added.length > 0) {
        brief = {
          ...brief,
          questions: [...brief.questions, ...added],
          revision: changed ? brief.revision : brief.revision + 1,
        };
      }
      const stillOpen = brief.topics.some((topic) => !topicSettled(topic));
      let replyBody = replyText(
        certain.map((item) => item.text),
        kept.map((item) => item.title),
      );
      if (about) replyBody = "Thanks.";
      if (added.length > 0) {
        replyBody = `${replyBody} ${added.map((question) => question.text).join(" ")}`;
      }
      if (allRequiredAgreed(brief)) {
        replyBody = `${replyBody} ${TEXT.readyReply}`;
      } else if (!stillOpen) {
        replyBody = `${replyBody} Nothing is left to ask. Open the review to finish.`;
      }
      const askedBefore = latestAsks(state.transcript);
      const before = about ? fileFacts(about) : [];
      const assistantId = nextReplyId(state.transcript);
      const parts: DiscoveryUIMessage["parts"] = [
        { type: "text", text: replyBody },
        ...(certain.length > 0
          ? [{ type: "data-filed" as const, data: { topics: certain.map((item) => ({ id: item.id, title: item.title })) } }]
          : []),
        ...(about
          ? [
              {
                type: "data-file-corrected" as const,
                data: {
                  fileId: about.id,
                  fileName: about.name,
                  changed: facts.filter((fact) => !before.includes(fact)),
                  removed: before.filter((fact) => !facts.includes(fact)),
                  kept: facts.filter((fact) => before.includes(fact)).length,
                },
              },
            ]
          : []),
        charged.charge,
        ...brief.questions
          .filter((question) => {
            const topic = brief.topics.find((item) => item.id === question.topicId);
            if (topic === undefined || topicSettled(topic)) return false;
            if (topic.state.kind !== "not-sure" || topic.needsReview === true) return true;
            return askedBefore.includes(question.id) && !kept.some((item) => item.id === topic.id);
          })
          .map(questionPart),
      ];
      const assistant: DiscoveryUIMessage = { id: assistantId, role: "assistant", parts };
      const next: DiscoveryState = {
        ...state,
        brief,
        files: state.files.map((file) =>
          file === about ? { ...file, status: { kind: "ready", facts: facts.length }, tookFromIt: facts.join(" ") } : file,
        ),
        usage: charged.usage,
        transcript: [...state.transcript, userLine, assistant],
      };
      commit(next);
      return {
        ok: true,
        value: {
          assistantId,
          reply: replyBody,
          parts,
          brief: structuredClone(next.brief),
          usage: structuredClone(next.usage),
        },
      };
    },
    async saveBriefEdit(input) {
      const refused = closed();
      if (refused) return refused;
      if (input.text.trim().length === 0) return refusal("empty-edit", TEXT.review.emptyEdit);
      if (input.baseRevision !== state.brief.revision) return stale();
      const next = structuredClone(state);
      const revision = next.brief.revision + 1;
      const source = { kind: "edit" as const, revision };
      let changed = false;
      let answerChanged = true;
      if (input.sectionId === "need") {
        changed = next.brief.need.text !== input.text;
        next.brief.need = { text: input.text, source };
      } else if (input.sectionId === "usersToday") {
        changed = next.brief.usersToday?.text !== input.text;
        next.brief.usersToday = { text: input.text, source };
      } else if (input.sectionId === "successMeasure") {
        changed = next.brief.successMeasure?.text !== input.text;
        next.brief.successMeasure = { text: input.text, source };
      } else {
        const topic = next.brief.topics.find((item) => item.id === input.sectionId);
        if (!topic) return refusal("unknown-section", "That part of the brief cannot be edited.");
        const previous = stateText(topic);
        answerChanged = previous !== input.text;
        changed = answerChanged || topic.needsReview === true;
        topic.needsReview = false;
        delete topic.reviewBecause;
        const note = notSureNote(input.text);
        if (note !== null) {
          const question = next.brief.questions.find((item) => item.topicId === topic.id);
          topic.state = {
            kind: "not-sure",
            questionId: question?.id ?? topic.id,
            help: question?.uncertaintyHelp ?? "",
            ...(note ? { note } : {}),
          };
        } else {
          topic.state = { kind: "agreed", answer: input.text, source, answerMessageId: null };
        }
        if (previous !== null && answerChanged) markDependents(next.brief, topic.id);
      }
      if (!changed) return { ok: true, value: structuredClone(state.brief) };
      const title = sectionTitle(next.brief, input.sectionId);
      const lineId = appendPersonLine(
        next,
        revision,
        answerChanged ? TEXT.changedAnswer(title, input.text) : TEXT.keptAnswer(title, input.text),
      );
      const edited = next.brief.topics.find((item) => item.id === input.sectionId);
      if (edited?.state.kind === "agreed") edited.state.answerMessageId = lineId;
      next.brief.revision = revision;
      next.confirmation = null;
      commit(next, true);
      return { ok: true, value: structuredClone(next.brief) };
    },
    async askTopic(input) {
      const refused = closed();
      if (refused) return refused;
      if (state.confirmation) return refusal("finished", TEXT.finishedClosed);
      const topic = state.brief.topics.find((item) => item.id === input.topicId);
      if (!topic) return refusal("unknown-topic", "That topic is not in the brief.");
      if (state.brief.questions.some((question) => question.topicId === topic.id)) {
        return { ok: true, value: structuredClone(state.brief) };
      }
      const next = structuredClone(state);
      next.brief.questions.push(questionForTopic(topic, Math.max(roundsSoFar(state), 1)));
      next.brief.revision += 1;
      commit(next);
      return { ok: true, value: structuredClone(next.brief) };
    },
    async acceptSuggestion(input) {
      const refused = closed();
      if (refused) return refused;
      if (state.confirmation) return refusal("finished", TEXT.finishedClosed);
      if (input.baseRevision !== state.brief.revision) return stale();
      const next = structuredClone(state);
      const topic = next.brief.topics.find((item) => item.id === input.topicId);
      if (!topic || topic.suggestion === null) {
        return refusal("no-suggestion", "This topic has no suggestion to accept.");
      }
      if (!next.brief.questions.some((question) => question.topicId === topic.id)) {
        next.brief.questions.push(questionForTopic(topic, Math.max(roundsSoFar(state), 1)));
      }
      const revision = next.brief.revision + 1;
      accepted.set(revision, {
        topicId: topic.id,
        topics: structuredClone(state.brief.topics),
        questions: structuredClone(state.brief.questions),
      });
      const lineId = appendPersonLine(next, revision, TEXT.usedSuggestion(topic.title, topic.suggestion));
      const previous =
        topic.state.kind === "agreed" ? topic.state.answer : topic.state.kind === "not-sure" ? NAME.notSure : null;
      topic.needsReview = false;
      delete topic.reviewBecause;
      topic.state = {
        kind: "agreed",
        answer: topic.suggestion,
        source: { kind: "accepted-suggestion" },
        answerMessageId: lineId,
      };
      if (previous !== null && previous !== topic.suggestion) markDependents(next.brief, topic.id);
      next.brief.revision = revision;
      commit(next, true);
      return { ok: true, value: structuredClone(next.brief) };
    },
    async undoSuggestion(input) {
      const refused = closed();
      if (refused) return refused;
      if (state.confirmation) return refusal("finished", TEXT.finishedClosed);
      const before = accepted.get(input.revision);
      if (!before || before.topicId !== input.topicId) {
        return refusal("no-suggestion", "There is no used suggestion to undo.");
      }
      if (state.brief.revision !== input.revision) return stale();
      const next = structuredClone(state);
      const title = next.brief.topics.find((item) => item.id === input.topicId)?.title ?? input.topicId;
      next.brief.topics = structuredClone(before.topics);
      next.brief.questions = structuredClone(before.questions);
      next.brief.revision = input.revision + 1;
      appendPersonLine(next, next.brief.revision, TEXT.undidSuggestion(title));
      accepted.delete(input.revision);
      commit(next, true);
      return { ok: true, value: structuredClone(next.brief) };
    },
    async removeCauseLabel(input) {
      const refused = closed();
      if (refused) return refused;
      if (state.confirmation) return refusal("finished", TEXT.finishedClosed);
      if (input.baseRevision !== state.brief.revision) return stale();
      if (!state.brief.causeLabels.includes(input.label)) {
        return { ok: true, value: structuredClone(state.brief) };
      }
      const next = structuredClone(state);
      next.brief.causeLabels = next.brief.causeLabels.filter((label) => label !== input.label);
      next.brief.revision += 1;
      commit(next);
      return { ok: true, value: structuredClone(next.brief) };
    },
    async publish(input) {
      if (!state.confirmation || state.confirmation.revision !== input.revision || state.brief.revision !== input.revision) {
        return refusal("not-confirmed", "Finish the planning chat before you publish the brief.");
      }
      if (scenario === "confirmed-unvetted") {
        return refusal("not-vetted", "ai4good vets your organisation before you can publish the brief.");
      }
      commit({ ...state, published: true, publishedBrief: structuredClone(state.brief) });
      return { ok: true, value: { revision: input.revision } };
    },
    async finish(input) {
      const refused = closed();
      if (refused) return refused;
      if (state.confirmation && state.confirmation.revision === input.revision) {
        return { ok: true, value: structuredClone(state.confirmation) };
      }
      if (state.files.some((file) => file.status.kind === "reading")) {
        return refusal("file-reading", TEXT.fileStillReading);
      }
      if (input.revision !== state.brief.revision) return stale();
      const open = state.brief.topics.filter((topic) => !topicSettled(topic));
      if (open.length > 0 && !input.acks.openGaps) {
        return refusal("open-gaps", "Open questions stay in the brief unless you accept them.");
      }
      const tier = state.brief.dataTier?.tier ?? 0;
      if ((tier === 1 || tier === 2) && !input.acks.data) {
        return refusal("data-ack", "Tick the data box before you finish.");
      }
      const confirmation: Confirmation = {
        revision: input.revision,
        approver: SAMPLE_ACCOUNT.name,
        at: new Date().toISOString(),
        acceptedGaps: open.map((topic) => ({
          topicId: topic.id,
          title: topic.title,
          importance: topic.importance,
          reason: topic.why,
        })),
      };
      commit({ ...state, confirmation, ...(state.published ? { publishedBrief: structuredClone(state.brief) } : {}) });
      return { ok: true, value: structuredClone(confirmation) };
    },
    fileRefusal,
    addFile,
    async removeFile(fileId) {
      const refused = closed();
      if (refused) return refused;
      if (state.confirmation) return refusal("finished", TEXT.finishedClosed);
      const file = state.files.find((item) => item.id === fileId);
      if (!file) return refusal("no-such-file", "The file is not in this project.");
      const next = structuredClone(state);
      next.files = next.files.filter((item) => item.id !== fileId);
      next.transcript = next.transcript.filter((message) => message.id !== reportId(fileId));
      if (file.tookFromIt) next.brief.revision += 1;
      commit(next);
      return { ok: true, value: structuredClone(file) };
    },
    buyFuel(amountMicros) {
      if (!Number.isFinite(amountMicros) || amountMicros <= 0) return structuredClone(state.usage);
      const next = structuredClone(state);
      const added = Math.round(amountMicros);
      next.usage.availableMicros += added;
      next.usage.allocationMicros += added;
      next.usage.nextReply = replyKind(next.usage);
      commit(next);
      return structuredClone(next.usage);
    },
  };

  const delay =
    pace === "test"
      ? { to35: 400, to70: 400, ready: 2200 }
      : { to35: 1200, to70: 1200, ready: 2400 };
  const timers = new Map<string, number[]>();

  function clearTimers(fileId: string) {
    const pending = timers.get(fileId);
    if (!pending) return;
    for (const handle of pending) window.clearTimeout(handle);
    timers.delete(fileId);
  }

  function later(fileId: string, ms: number, run: () => void) {
    const handle = window.setTimeout(run, ms);
    const pending = timers.get(fileId) ?? [];
    pending.push(handle);
    timers.set(fileId, pending);
  }

  function discoveryFile(snapshot: DiscoveryState, fileId: string) {
    return snapshot.files.find((item) => item.id === fileId) ?? null;
  }

  function setReadingPercent(fileId: string, percent: number): boolean {
    const next = structuredClone(state);
    const file = discoveryFile(next, fileId);
    if (!file || file.status.kind !== "reading") return false;
    file.status = { kind: "reading", percent };
    commit(next);
    return true;
  }

  function finishRead(fileId: string) {
    const next = structuredClone(state);
    const file = discoveryFile(next, fileId);
    if (!file || file.status.kind !== "reading") return;
    const script = scriptForName(file.name);
    file.status = { kind: "ready", facts: script.facts.length };
    if (!next.confirmation) {
      file.tookFromIt = script.facts.join(" ");
      next.brief.revision += 1;
      next.transcript.push({
        id: reportId(fileId),
        role: "assistant",
        parts: [{ type: "data-file-report", data: { fileId, fileName: file.name, facts: script.facts } }],
      });
    }
    commit(next, true);
  }

  function scheduleRead(fileId: string, from: number) {
    clearTimers(fileId);
    const file = discoveryFile(state, fileId);
    if (!file || file.status.kind !== "reading") return;
    if (from < 35) {
      later(fileId, delay.to35, () => {
        if (!setReadingPercent(fileId, 35)) return;
        scheduleRead(fileId, 35);
      });
      return;
    }
    if (from < 70) {
      later(fileId, delay.to70, () => {
        if (!setReadingPercent(fileId, 70)) return;
        scheduleRead(fileId, 70);
      });
      return;
    }
    later(fileId, delay.ready, () => {
      finishRead(fileId);
    });
  }

  function fileRefusal(file: File, agreed: boolean): { kind: string; reason: string } | null {
    const refused = closed();
    if (refused && !refused.ok) return refused.refusal;
    if (state.confirmation) return { kind: "finished", reason: TEXT.filesFinished };
    if (!FILE_MEDIA_TYPES.includes(file.type)) return { kind: "unsupported-file-type", reason: TEXT.fileType };
    if (state.sampleDataAgreementNeeded && !agreed) {
      return { kind: "sample-data-agreement-needed", reason: "Agree to the sample data statements before you add a file." };
    }
    const discoveryCount = state.files.length;
    if (!state.project.funded && discoveryCount >= 3) return { kind: "file-limit", reason: TEXT.fileLimit };
    if (state.files.some((item) => item.name === file.name)) {
      return { kind: "duplicate-file", reason: TEXT.fileDuplicate };
    }
    return null;
  }

  function addFile(file: File, agreed: boolean): Result<DiscoveryFile> {
    const blocked = fileRefusal(file, agreed);
    if (blocked) return refusal(blocked.kind, blocked.reason);
    const next = structuredClone(state);
    const id = nextFileId(file.name, next.files.map((item) => item.id));
    const created: DiscoveryFile = {
      id,
      name: file.name,
      sizeBytes: file.size,
      status: { kind: "reading", percent: 5 },
      tookFromIt: null,
    };
    if (state.sampleDataAgreementNeeded) sampleDataAgreed = true;
    next.files = [...next.files, created];
    commit(next);
    scheduleRead(id, 5);
    const saved = discoveryFile(state, id);
    if (!saved) return refusal("send-failed", "The file was not added.");
    return { ok: true, value: structuredClone(saved) };
  }

  for (const file of state.files) {
    if (file.status.kind === "reading") scheduleRead(file.id, file.status.percent);
  }

  return world;
}
