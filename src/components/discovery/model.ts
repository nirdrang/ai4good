import type {
  AboutFile,
  BriefQuestion,
  BriefSnapshot,
  BriefSource,
  BriefTopic,
  Confirmation,
  DiscoveryFile,
  DiscoveryState,
  DiscoveryUIMessage,
  DiscoveryUsage,
  Importance,
} from "@/lib/discovery-stream";
import { BRIEF_STATUS, IMPORTANCE, NAME, QUESTION_STATUS, TEXT, type QuestionStatus } from "./a11y";

export type Draft =
  | { kind: "option"; optionId: string }
  | { kind: "own"; text: string; from?: string }
  | { kind: "uncertain"; note?: string };

export function newerBrief(current: BriefSnapshot, incoming: BriefSnapshot): BriefSnapshot {
  return incoming.revision > current.revision ? incoming : current;
}

export function topicSettled(topic: BriefTopic): boolean {
  return topic.state.kind === "agreed" && topic.needsReview !== true;
}

export function importanceText(key: boolean, importance: Importance): string {
  return key ? TEXT.review.neededToFinish : IMPORTANCE[importance];
}

export function confirmationCurrent(brief: BriefSnapshot, confirmation: Confirmation | null): boolean {
  return confirmation !== null && confirmation.revision === brief.revision;
}

export function dataTierOf(brief: BriefSnapshot): 0 | 1 | 2 {
  const tier = brief.dataTier?.tier;
  return tier === 1 || tier === 2 ? tier : 0;
}

const LEAD_END = /^(?:[.,;:!?]|\s|$)/;

function afterLead(text: string, lead: string): string | null {
  if (!text.startsWith(lead)) return null;
  const rest = text.slice(lead.length);
  if (!/[.!?]$/.test(lead) && !LEAD_END.test(rest)) return null;
  return rest.replace(/^[.,;:!?]?\s*/, "").trim();
}

function tappedOption(question: BriefQuestion, draft: Draft | undefined) {
  const id = draft?.kind === "option" ? draft.optionId : draft?.kind === "own" ? draft.from : undefined;
  return question.options.find((option) => option.id === id);
}

export function typedWords(question: BriefQuestion, draft: Draft | undefined): string {
  if (!draft || draft.kind === "option") return "";
  if (draft.kind === "uncertain") return draft.note ?? "";
  const lead = tappedOption(question, draft);
  const text = draft.text.trim();
  return (lead ? afterLead(text, lead.label) : null) ?? text;
}

export function withLead(lead: string, typed: string): string {
  if (lead.length === 0 || typed.length === 0) return lead || typed;
  return `${/[.!?]$/.test(lead) ? lead : `${lead}.`} ${typed}`;
}

export function tap(question: BriefQuestion, current: Draft | undefined, tapped: Draft | null): Draft | null {
  if (tapped === null || tapped.kind === "own") return tapped;
  const typed = typedWords(question, current);
  if (typed.length === 0) return tapped;
  if (tapped.kind === "uncertain") return { kind: "uncertain", note: typed };
  const label = question.options.find((option) => option.id === tapped.optionId)?.label ?? "";
  return { kind: "own", text: withLead(label, typed), from: tapped.optionId };
}

export function ownStart(draft: Draft | undefined): string {
  if (draft?.kind === "own") return draft.text;
  return draft?.kind === "uncertain" ? (draft.note ?? "") : "";
}

export function putBack(sent: Draft, later: Draft | undefined): Draft {
  if (!later) return sent;
  if (!ownStart(sent)) return later;
  return ownStart(later) ? { kind: "own", text: bothTexts(ownStart(sent), ownStart(later)) } : sent;
}

export function bothTexts(sent: string, later: string): string {
  return later.trim() ? `${sent}\n\n${later}` : sent;
}

export function notSureNote(text: string): string | null {
  return afterLead(text.trim(), NAME.notSure);
}

export function keptNote(draft: Draft | undefined): string | null {
  if (draft?.kind === "uncertain") return draft.note ?? "";
  return draft?.kind === "own" ? notSureNote(draft.text) : null;
}

export function keptOpenText(note: string): string {
  return withLead(NAME.notSure, note.replace(/\n\s*\n/g, "\n"));
}

export function draftFromReply(question: BriefQuestion, text: string, before?: Draft): Draft | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;
  const note = notSureNote(trimmed);
  if (note !== null) return note ? { kind: "uncertain", note } : { kind: "uncertain" };
  const lead = tappedOption(question, before);
  if (lead && trimmed === lead.label) return { kind: "option", optionId: lead.id };
  return typedOwn(question, text, before);
}

export function typedOwn(question: BriefQuestion, text: string, before: Draft | undefined): Draft {
  const lead = tappedOption(question, before);
  return lead && afterLead(text.trim(), lead.label) !== null ? { kind: "own", text, from: lead.id } : { kind: "own", text };
}

function keptOpenSend(text: string): boolean {
  const paragraphs = paragraphsOf(text);
  return paragraphs.length > 0 && paragraphs.every((paragraph) => notSureNote(paragraph) !== null);
}

export function missingKeyTopics(brief: BriefSnapshot): BriefTopic[] {
  return brief.topics.filter((topic) => topic.key && !topicSettled(topic));
}

export function reviewReadiness(brief: BriefSnapshot): { ready: boolean; missingKey: BriefTopic[] } {
  const missingKey = missingKeyTopics(brief);
  const covered = brief.topics.every((topic) => topic.state.kind !== "open" && topic.needsReview !== true);
  return { ready: covered && missingKey.length === 0, missingKey };
}

export function answerText(question: BriefQuestion, draft: Draft | undefined): string | null {
  if (!draft) return null;
  if (draft.kind === "option") {
    return question.options.find((item) => item.id === draft.optionId)?.label ?? null;
  }
  if (draft.kind === "own") {
    const text = draft.text.trim();
    return text.length > 0 ? text : null;
  }
  return keptOpenText(draft.note ?? "");
}

export type AskState = { justAsked: readonly string[]; reopened: readonly string[]; pinned: readonly string[] };

export function reportedFile(message: DiscoveryUIMessage): (AboutFile & { facts: string[] }) | null {
  return message.parts.find((part) => part.type === "data-file-report")?.data ?? null;
}

export function isReply(message: DiscoveryUIMessage): boolean {
  return message.role === "assistant" && reportedFile(message) === null;
}

export function shownMessages(messages: readonly DiscoveryUIMessage[], files: readonly DiscoveryFile[]): DiscoveryUIMessage[] {
  return messages.filter((message) => {
    const reported = reportedFile(message);
    return reported === null || files.some((file) => file.id === reported.fileId);
  });
}

/** Nothing may follow `answeringId`: the AI SDK replaces the last message while its reply streams. */
export function mergeTranscript(
  current: DiscoveryUIMessage[],
  incoming: readonly DiscoveryUIMessage[],
  answeringId: string | null,
): DiscoveryUIMessage[] {
  const next = [...current];
  for (let index = incoming.length - 1; index >= 0; index -= 1) {
    const message = incoming[index]!;
    if (next.some((item) => item.id === message.id)) continue;
    const before = incoming[index + 1]?.id ?? answeringId;
    const at = next.findIndex((item) => item.id === before);
    next.splice(at === -1 ? next.length : at, 0, message);
  }
  return next.length === current.length ? current : next;
}

const REACHES_SERVER_MS = 10_000;

export function sendFate(
  sent: { messageId: string; sentAt: number },
  state: DiscoveryState,
  readNotBefore: number,
): "arrived" | "running" | "lost" {
  if (state.transcript.some((message) => message.id === sent.messageId)) return "arrived";
  const running = state.lastTurn?.messageId === sent.messageId ? state.lastTurn.running : Math.abs(readNotBefore - sent.sentAt) < REACHES_SERVER_MS;
  return running ? "running" : "lost";
}

export function latestAsks(messages: readonly DiscoveryUIMessage[]): string[] {
  const reply = [...messages].reverse().find(isReply);
  return reply?.parts.flatMap((part) => (part.type === "data-question" ? [part.data.id] : [])) ?? [];
}

export function currentQuestions(brief: BriefSnapshot, ask: AskState): BriefQuestion[] {
  return brief.questions.filter((question) => {
    if (ask.reopened.includes(question.id)) return true;
    const topic = brief.topics.find((item) => item.id === question.topicId);
    if (!topic || topicSettled(topic)) return false;
    if (topic.state.kind !== "not-sure" || topic.needsReview === true) return true;
    return ask.justAsked.includes(question.id) || ask.pinned.includes(question.id);
  });
}

export function replyTarget(brief: BriefSnapshot, ask: AskState, focusedId: string | null): BriefQuestion | null {
  const questions = currentQuestions(brief, ask);
  const focused = questions.find((question) => question.id === focusedId);
  if (focused) return focused;
  const changing = [...ask.reopened].reverse().find((id) => questions.some((question) => question.id === id));
  if (changing) return questions.find((question) => question.id === changing) ?? null;
  const asked = questions.filter((question) => !ask.reopened.includes(question.id));
  const latest = asked
    .filter((question) => brief.topics.find((topic) => topic.id === question.topicId)?.state.kind === "open")
    .reduce<BriefQuestion | null>((best, question) => (best && best.askedInRound >= question.askedInRound ? best : question), null);
  return latest ?? asked[0] ?? null;
}

export function stateText(topic: BriefTopic): string | null {
  if (topic.state.kind === "agreed") return topic.state.answer;
  return topic.state.kind === "not-sure" ? keptOpenText(topic.state.note ?? "") : null;
}

export function confirmsUnchanged(brief: BriefSnapshot, question: BriefQuestion, draft: Draft | undefined): boolean {
  const topic = brief.topics.find((item) => item.id === question.topicId);
  if (topic?.needsReview !== true) return false;
  return answerText(question, draft) === stateText(topic);
}

export function reviewReason(brief: BriefSnapshot, topic: BriefTopic | undefined): string | null {
  if (topic?.needsReview !== true) return null;
  const cause = brief.topics.find((item) => item.id === topic.reviewBecause);
  return cause ? TEXT.review.reopenedBy(cause.title) : null;
}

export function changeSavable(brief: BriefSnapshot, question: BriefQuestion, draft: Draft | undefined): boolean {
  const text = answerText(question, draft);
  if (!text) return false;
  const topic = brief.topics.find((item) => item.id === question.topicId);
  if (!topic || topic.needsReview === true) return true;
  return text !== stateText(topic);
}

export type PresentedMessage = {
  id: string;
  role: "user" | "assistant";
  about: string | null;
  report: AboutFile | null;
  paragraphs: string[];
  facts: { items: string[]; dropped: string[]; after: string | null } | null;
  filed: string[];
  receipt: string | null;
};

function paragraphsOf(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);
}

export function messageLead(message: DiscoveryUIMessage): string | null {
  for (const part of message.parts) {
    if (part.type !== "text") continue;
    const paragraph = paragraphsOf(part.text)[0];
    if (paragraph) return paragraph;
  }
  return null;
}

export function presentMessages(messages: readonly DiscoveryUIMessage[]): PresentedMessage[] {
  return messages.flatMap((message) => {
    if (message.role !== "user" && message.role !== "assistant") return [];
    const paragraphs: string[] = [];
    const filed: string[] = [];
    let about: string | null = null;
    let report: AboutFile | null = null;
    let facts: PresentedMessage["facts"] = null;
    let receipt: string | null = null;
    for (const part of message.parts) {
      if (part.type === "text") {
        paragraphs.push(...paragraphsOf(part.text));
        if (message.role === "user" && about === null && keptOpenSend(part.text)) receipt = TEXT.keptOpenReceipt;
      }
      else if (part.type === "data-filed") {
        for (const topic of part.data.topics) filed.push(topic.title);
      } else if (part.type === "data-charge" && part.data.kind !== "paid") {
        receipt = part.data.kind === "free" ? TEXT.freeReceipt : TEXT.noChargeReceipt;
      } else if (part.type === "data-about-file") {
        about = part.data.fileName;
      } else if (part.type === "data-file-report") {
        report = part.data;
        const found = part.data.facts.length > 0;
        paragraphs.push((found ? TEXT.fileReport.lead : TEXT.fileReport.nothing)(part.data.fileName));
        if (found) facts = { items: part.data.facts, dropped: [], after: null };
      } else if (part.type === "data-file-corrected") {
        const { fileName, changed, removed, kept } = part.data;
        const corrected = changed.length > 0;
        paragraphs.push((corrected ? TEXT.fileCorrected.changed : TEXT.fileCorrected.removed)(fileName));
        facts = { items: corrected ? changed : removed, dropped: corrected ? removed : [], after: kept > 0 ? TEXT.fileCorrected.kept : null };
      }
    }
    return [{ id: message.id, role: message.role, about, report, paragraphs, facts, filed, receipt }];
  });
}

export function isSpreadsheet(file: { name: string; type: string }): boolean {
  return (
    /\.(csv|tsv|xls|xlsx|xlsm|xlsb|xlt|xltx|xltm|ods|numbers)$/i.test(file.name) ||
    /csv|tab-separated|spreadsheet|ms-excel/i.test(file.type)
  );
}

export type FileBarTone = "reading";

export type FileRowView = {
  id: string;
  name: string;
  sizeText: string;
  statusText: string;
  percent: number | null;
  tone: FileBarTone | null;
  canOpen: boolean;
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function statusText(file: DiscoveryFile): string {
  switch (file.status.kind) {
    case "reading":
      return TEXT.fileStatus.reading(file.status.percent);
    case "ready":
      return TEXT.fileStatus.ready(file.status.facts);
    case "failed":
      return file.status.reason;
  }
}

function percentOf(file: DiscoveryFile): number | null {
  if (file.status.kind === "reading") return file.status.percent;
  return null;
}

function rowTone(file: DiscoveryFile): FileBarTone | null {
  if (file.status.kind === "reading") return "reading";
  return null;
}

/** The limit of three applies only while the project is not funded. */
export function fileRows(files: readonly DiscoveryFile[], funded: boolean): {
  rows: FileRowView[];
  discoveryCount: number;
  canAdd: boolean;
  limitText: string | null;
} {
  const discoveryCount = files.length;
  return {
    rows: files.map((file) => ({
      id: file.id,
      name: file.name,
      sizeText: formatFileSize(file.sizeBytes),
      statusText: statusText(file),
      percent: percentOf(file),
      tone: rowTone(file),
      canOpen: true,
    })),
    discoveryCount,
    canAdd: funded || discoveryCount < 3,
    limitText: funded ? null : discoveryCount >= 3 ? TEXT.fileLimitFull : TEXT.fileLimit,
  };
}

export type FileReadView = {
  name: string;
  sizeText: string;
  statusText: string;
  percent: number | null;
  tone: FileBarTone | null;
  factText: string | null;
};

export function fileReadView(file: DiscoveryFile): FileReadView {
  const factText = file.tookFromIt ? TEXT.review.took(file.tookFromIt) : null;
  if (file.status.kind === "reading") {
    return {
      name: file.name,
      sizeText: formatFileSize(file.sizeBytes),
      statusText: TEXT.fileStatus.reading(file.status.percent),
      percent: file.status.percent,
      tone: "reading",
      factText: null,
    };
  }
  if (file.status.kind === "failed") {
    return {
      name: file.name,
      sizeText: formatFileSize(file.sizeBytes),
      statusText: file.status.reason,
      percent: null,
      tone: null,
      factText,
    };
  }
  return {
    name: file.name,
    sizeText: formatFileSize(file.sizeBytes),
    statusText: TEXT.fileStatus.ready(file.status.facts),
    percent: null,
    tone: null,
    factText,
  };
}

function formatUsd(micros: number): string {
  const sign = micros < 0 ? "-" : "";
  const abs = Math.abs(micros);
  const whole = Math.trunc(abs / 1_000_000);
  const fraction = abs % 1_000_000;
  if (fraction % 10_000 === 0) {
    const cents = Math.trunc(fraction / 10_000);
    return `${sign}$${whole}.${String(cents).padStart(2, "0")}`;
  }
  const digits = String(fraction).padStart(6, "0").replace(/0+$/, "");
  return `${sign}$${whole}.${digits}`;
}

export function sourceText(source: BriefSource): string {
  switch (source.kind) {
    case "intake":
      return TEXT.source.intake;
    case "chat":
      return TEXT.source.chat(source.round);
    case "accepted-suggestion":
      return TEXT.source.accepted;
    case "edit":
      return TEXT.source.edit;
    case "file":
      return TEXT.source.file(source.fileName);
  }
}

export function progressOf(brief: BriefSnapshot): { agreed: number; total: number; percent: number } {
  const required = brief.topics.filter((topic) => topic.required);
  const agreed = required.filter((topic) => topicSettled(topic)).length;
  const total = required.length;
  return { agreed, total, percent: total === 0 ? 0 : Math.floor((agreed / total) * 100) };
}

export type QuestionRow = {
  topicId: string;
  questionId: string | null;
  text: string;
  status: QuestionStatus;
  note: string;
  canAnswer: boolean;
  canView: boolean;
};

function draftIsReady(draft: Draft | undefined): boolean {
  if (!draft) return false;
  if (draft.kind === "own") return draft.text.trim().length > 0;
  return true;
}

function draftNote(question: BriefQuestion, draft: Draft): string {
  if (draft.kind === "option") {
    return question.options.find((option) => option.id === draft.optionId)?.label ?? "";
  }
  if (draft.kind === "own") return draft.text.trim();
  return keptOpenText(draft.note ?? "");
}

export function questionRows(
  brief: BriefSnapshot,
  drafts: Readonly<Record<string, Draft>>,
  messageIds: ReadonlySet<string>,
  held: (questionId: string) => boolean,
): QuestionRow[] {
  return brief.topics.map((topic) => {
    const question = brief.questions.find((item) => item.topicId === topic.id) ?? null;
    if (topic.needsReview === true && topic.state.kind === "agreed") {
      return {
        topicId: topic.id,
        questionId: question?.id ?? null,
        text: question?.text ?? topic.plannedQuestion,
        status: "open",
        note: BRIEF_STATUS.needsReview,
        canAnswer: question !== null,
        canView: false,
      };
    }
    if (topic.state.kind === "agreed") {
      return {
        topicId: topic.id,
        questionId: question?.id ?? null,
        text: question?.text ?? topic.plannedQuestion,
        status: "answered",
        note: topic.state.answer,
        canAnswer: false,
        canView: topic.state.answerMessageId !== null && messageIds.has(topic.state.answerMessageId),
      };
    }
    if (topic.state.kind === "not-sure") {
      const questionId = topic.state.questionId;
      return {
        topicId: topic.id,
        questionId,
        text: question?.text ?? topic.plannedQuestion,
        status: "notSure",
        note:
          topic.needsReview === true
            ? BRIEF_STATUS.needsReview
            : topic.state.note
              ? TEXT.withNote("Stays open in your brief", topic.state.note)
              : "Stays open in your brief",
        canAnswer: brief.questions.some((item) => item.id === questionId),
        canView: false,
      };
    }
    if (question) {
      const draft = drafts[question.id];
      const ready = draftIsReady(draft);
      const waiting = ready && held(question.id);
      return {
        topicId: topic.id,
        questionId: question.id,
        text: question.text,
        status: ready && !waiting ? "ready" : "open",
        note: ready && draft ? (waiting ? TEXT.heldDraft(draftNote(question, draft)) : draftNote(question, draft)) : "Waiting for your answer",
        canAnswer: true,
        canView: false,
      };
    }
    return {
      topicId: topic.id,
      questionId: null,
      text: topic.plannedQuestion,
      status: "next",
      note: "After this round",
      canAnswer: false,
      canView: false,
    };
  });
}

export function questionStatusText(status: QuestionStatus): string {
  return QUESTION_STATUS[status];
}

export type BriefSectionView = {
  id: string;
  title: string;
  status: string;
  text: string;
  detail: string;
  questionId: string | null;
  editDraft: string | null;
};

export function briefSections(brief: BriefSnapshot): BriefSectionView[] {
  const sections: BriefSectionView[] = [
    {
      id: "need",
      title: "The need",
      status: sourceText(brief.need.source),
      text: brief.need.text,
      detail: "",
      questionId: null,
      editDraft: brief.need.text,
    },
  ];
  if (brief.usersToday) {
    sections.push({
      id: "usersToday",
      title: "Who uses it today",
      status: sourceText(brief.usersToday.source),
      text: brief.usersToday.text,
      detail: "",
      questionId: null,
      editDraft: brief.usersToday.text,
    });
  }
  if (brief.successMeasure) {
    sections.push({
      id: "successMeasure",
      title: "How you will know it works",
      status: sourceText(brief.successMeasure.source),
      text: brief.successMeasure.text,
      detail: "",
      questionId: null,
      editDraft: brief.successMeasure.text,
    });
  }
  for (const topic of brief.topics) {
    const question = brief.questions.find((item) => item.topicId === topic.id) ?? null;
    const importance = importanceText(topic.key, topic.importance);
    const questionLine = `Question: ${question?.text ?? topic.plannedQuestion}`;
    if (topic.needsReview === true) {
      const text =
        topic.state.kind === "agreed"
          ? topic.state.answer
          : topic.state.kind === "not-sure"
            ? topic.state.help
            : (question?.text ?? topic.plannedQuestion);
      const source = topic.state.kind === "agreed" ? `${sourceText(topic.state.source)}. ` : "";
      const questionId = question?.id ?? (topic.state.kind === "not-sure" ? topic.state.questionId : null);
      sections.push({
        id: topic.id,
        title: topic.title,
        status: BRIEF_STATUS.needsReview,
        text,
        detail: `${source}${importance}. ${questionLine}`,
        questionId,
        editDraft: questionId === null ? text : null,
      });
      continue;
    }
    if (topic.state.kind === "agreed") {
      sections.push({
        id: topic.id,
        title: topic.title,
        status: BRIEF_STATUS.agreed,
        text: topic.state.answer,
        detail: `${sourceText(topic.state.source)}. ${importance}. Question: ${question?.text ?? topic.plannedQuestion}`,
        questionId: question?.id ?? null,
        editDraft: question ? null : topic.state.answer,
      });
    } else if (topic.state.kind === "not-sure") {
      sections.push({
        id: topic.id,
        title: topic.title,
        status: topic.state.note ? TEXT.withNote(BRIEF_STATUS.notSure, topic.state.note) : BRIEF_STATUS.notSure,
        text: topic.state.help,
        detail: `${importance}. Question: ${question?.text ?? topic.plannedQuestion}`,
        questionId: topic.state.questionId,
        editDraft: null,
      });
    } else {
      sections.push({
        id: topic.id,
        title: topic.title,
        status: BRIEF_STATUS.open,
        text: question?.text ?? topic.plannedQuestion,
        detail: importance,
        questionId: null,
        editDraft: "",
      });
    }
  }
  return sections;
}

export type UsageTone = "green" | "yellow" | "red";

export type UsageLine =
  | { kind: "free"; left: number; grant: number; charged: boolean }
  | { kind: "free-none" }
  | { kind: "fuel-wait" }
  | { kind: "fuel"; fuelLeft: string; fill: number; tone: UsageTone; charged: boolean };

export function usageLine(usage: DiscoveryUsage, charged: boolean, waiting: boolean): UsageLine {
  if (usage.nextReply === "paid") {
    if (waiting) return { kind: "fuel-wait" };
    const consumed = usage.allocationMicros > 0 ? usage.settledMicros / usage.allocationMicros : 0;
    return { kind: "fuel", fuelLeft: formatUsd(usage.availableMicros), fill: fuelFill(usage), tone: gaugeTone(consumed), charged };
  }
  if (usage.dailyLeft <= 0 || usage.nextReply === "unavailable") return { kind: "free-none" };
  return { kind: "free", left: usage.dailyLeft, grant: usage.dailyGrant, charged };
}

function gaugeTone(consumed: number): UsageTone {
  if (consumed > 0.95) return "red";
  if (consumed >= 0.8) return "yellow";
  return "green";
}

function ratio(used: number, total: number): number {
  if (total <= 0) return 0;
  return used / total;
}

function freeFill(usage: DiscoveryUsage): number {
  const left = usage.dailyLeft;
  const grant = usage.dailyGrant;
  if (grant <= 0) return 0;
  return Math.min(1, Math.max(0, left / grant));
}

const FUEL_SLIVER = 0.05;

function fuelFill(usage: DiscoveryUsage): number {
  if (usage.availableMicros <= 0) return 0;
  const total = Math.max(usage.allocationMicros, usage.availableMicros + usage.reservedMicros + usage.settledMicros);
  return Math.min(1, Math.max(FUEL_SLIVER, usage.availableMicros / total));
}

export function fuelLeft(usage: DiscoveryUsage): string {
  return formatUsd(usage.availableMicros);
}

export type UsageView = {
  headline: string;
  spentToday: string | null;
  values: { daily: string; fuel: string };
  bar: { free: number; fuel: number; label: string; freeTone: UsageTone; fuelTone: UsageTone };
  footer: string;
};

export function usageView(usage: DiscoveryUsage, resetLocalTime: string): UsageView {
  const dailyConsumed = ratio(usage.dailyGrant - usage.dailyLeft, usage.dailyGrant);
  const freeTone = gaugeTone(dailyConsumed);
  const fuelConsumed = usage.allocationMicros > 0 ? usage.settledMicros / usage.allocationMicros : 0;
  const fuelTone = gaugeTone(fuelConsumed);
  const fuel = formatUsd(usage.availableMicros);
  const freeTitle = "Free replies";
  const freeCount = `${usage.dailyLeft} of ${usage.dailyGrant} left today`;
  const coversHold = usage.availableMicros >= usage.holdMicros;
  const returns =
    resetLocalTime.length > 0
      ? ` Free replies return at ${resetLocalTime}.`
      : "";
  let headline: string;
  if (usage.nextReply === "free") headline = `Next reply is free · ${usage.dailyLeft} left today`;
  else if (usage.nextReply === "unavailable") headline = `Not available now.${returns}`;
  else if (!coversHold) headline = `Using project credit · ${fuel} left. More credit needed to reply.${returns}`;
  else if (fuelTone === "green") headline = `Using project credit · ${fuel} left.`;
  else headline = `Using project credit · ${fuel} left. Low credit. Replies still work.`;
  const footer = `${TEXT.limitsFuel} ${TEXT.limitsReset(resetLocalTime)}`;
  return {
    headline,
    spentToday: usage.spentTodayMicros === undefined ? null : formatUsd(usage.spentTodayMicros),
    values: {
      daily: `${usage.dailyLeft} of ${usage.dailyGrant}`,
      fuel,
    },
    bar: {
      free: freeFill(usage),
      fuel: fuelFill(usage),
      label: `${freeTitle} ${freeCount}. Project credit ${fuel}.`,
      freeTone,
      fuelTone: usage.nextReply === "free" ? freeTone : fuelTone,
    },
    footer,
  };
}

export function resetClock(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

const IMPORTANCE_RANK: Record<Importance, number> = { needed: 0, suggested: 1, later: 2 };

export function quotedList(titles: readonly string[]): string {
  return titles.map((title) => `“${title}”`).join(", ");
}

export type OpenReviewItem = {
  topicId: string;
  topicTitle: string;
  key: boolean;
  questionId: string | null;
  importance: Importance;
  why: string;
  suggestion: string | null;
  reopenedBy: string | null;
};

export function openForReview(brief: BriefSnapshot): OpenReviewItem[] {
  const items = brief.topics.flatMap((topic): OpenReviewItem[] => {
    if (topicSettled(topic)) return [];
    const question = brief.questions.find((item) => item.topicId === topic.id) ?? null;
    const questionId =
      question?.id ?? (topic.state.kind === "not-sure" ? topic.state.questionId : null);
    return [
      {
        topicId: topic.id,
        topicTitle: topic.title,
        key: topic.key,
        questionId,
        importance: question?.importance ?? topic.importance,
        why: [
          topic.why,
          topic.state.kind === "agreed" ? `Current answer: ${topic.state.answer.replace(/[.\s]+$/, "")}.` : null,
          topic.state.kind === "not-sure" && topic.state.note ? `Note: ${topic.state.note.replace(/[.\s]+$/, "")}.` : null,
          question && question.reason !== topic.why ? question.reason : null,
        ].filter((part): part is string => part !== null).join(" "),
        suggestion: topic.suggestion,
        reopenedBy: reviewReason(brief, topic),
      },
    ];
  });
  return items.sort(
    (a, b) => Number(b.key) - Number(a.key) || IMPORTANCE_RANK[a.importance] - IMPORTANCE_RANK[b.importance],
  );
}

export type ReviewSection = {
  id: string;
  title: string;
  text: string;
  source: string;
  editable: boolean;
};

export function reviewSections(brief: BriefSnapshot): ReviewSection[] {
  const sections: ReviewSection[] = [
    {
      id: "need",
      title: TEXT.review.need,
      text: brief.need.text,
      source: sourceText(brief.need.source),
      editable: true,
    },
  ];
  if (brief.usersToday) {
    sections.push({
      id: "usersToday",
      title: TEXT.review.users,
      text: brief.usersToday.text,
      source: sourceText(brief.usersToday.source),
      editable: true,
    });
  }
  for (const topic of brief.topics) {
    if (topic.state.kind !== "agreed" || topic.needsReview === true) continue;
    sections.push({
      id: topic.id,
      title: topic.title,
      text: topic.state.answer,
      source: sourceText(topic.state.source),
      editable: true,
    });
  }
  if (brief.successMeasure) {
    sections.push({
      id: "successMeasure",
      title: TEXT.review.success,
      text: brief.successMeasure.text,
      source: sourceText(brief.successMeasure.source),
      editable: true,
    });
  }
  return sections;
}

export type ReviewTicks = {
  reviewedRevision: number | null;
  openGapsCount: number | null;
  data: boolean;
};

/** Finish stays unavailable while a file is reading or an edit is open. The review tick must match this revision. */
export function reviewGate(input: {
  revision: number;
  openCount: number;
  ticks: ReviewTicks;
  editing: boolean;
  reading: boolean;
  dataRequired: boolean;
  missingKey: readonly string[];
}): { canFinish: boolean; hint: string } {
  if (input.reading) return { canFinish: false, hint: TEXT.fileStillReading };
  if (input.editing) return { canFinish: false, hint: TEXT.review.gateEditing };
  if (input.missingKey.length > 0) return { canFinish: false, hint: TEXT.review.gateKey(quotedList(input.missingKey)) };
  if (boxesToTick(input).length === 0) {
    return { canFinish: true, hint: TEXT.review.gateReady(input.revision) };
  }
  return { canFinish: false, hint: TEXT.review.gateIdle };
}

export function boxesToTick(input: { revision: number; openCount: number; ticks: ReviewTicks; dataRequired: boolean }): string[] {
  const boxes: string[] = [];
  if (input.ticks.reviewedRevision !== input.revision) boxes.push(TEXT.review.boxes.reviewed);
  if (input.openCount > 0 && input.ticks.openGapsCount !== input.openCount) boxes.push(TEXT.review.boxes.gaps);
  if (input.dataRequired && !input.ticks.data) boxes.push(TEXT.review.boxes.data);
  return boxes;
}

export function fileTookLine(file: DiscoveryFile): string {
  const took = file.tookFromIt ? TEXT.review.took(file.tookFromIt) : TEXT.review.tookNothing;
  return `${file.name} · ${TEXT.review.addedInDiscovery}. ${took}`;
}
