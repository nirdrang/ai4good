import { Chat, useChat } from "@ai-sdk/react";
import { generateId } from "ai";
import { useEffect, useRef, useState } from "react";
import type {
  AboutFile,
  BriefQuestion,
  BriefSnapshot,
  Confirmation,
  DiscoveryAnswer,
  DiscoveryFile,
  DiscoveryRequestBody,
  DiscoveryState,
  DiscoveryUIMessage,
  DiscoveryUsage,
} from "@/lib/discovery-stream";
import { FILE_MEDIA_TYPES } from "../../../supabase/functions/_shared/file-media-types.ts";
import { isAiFailure } from "../../../supabase/functions/_shared/ai-unavailable.ts";
import { NAME, TEXT } from "./a11y";
import {
  answerText,
  boxesToTick,
  changeSavable,
  confirmationCurrent,
  confirmsUnchanged,
  currentQuestions,
  dataTierOf,
  draftFromReply,
  fileReadView,
  fileRows,
  isReply,
  isSpreadsheet,
  latestAsks,
  mergeTranscript,
  messageLead,
  newerBrief,
  missingKeyTopics,
  keptNote,
  keptOpenText,
  notSureNote,
  ownStart,
  bothTexts,
  putBack,
  reportedFile,
  shownMessages,
  tap,
  withLead,
  openForReview,
  progressOf,
  replyTarget,
  reviewGate,
  reviewSections,
  sendFate,
  type AskState,
  type Draft,
  type FileReadView,
  type ReviewTicks,
} from "./model";
import type { DiscoveryPort } from "./port";

export type DiscoveryPanel =
  | { kind: "brief" }
  | { kind: "questions" }
  | { kind: "limits" }
  | { kind: "chooser" }
  | { kind: "files" }
  | { kind: "file"; key: string; onFiles: boolean };

export type DiscoveryOpener =
  | "brief"
  | "questions"
  | "limits"
  | "files"
  | "add"
  | { kind: "file"; fileId: string };

type Restore = { nonce: number; opener: DiscoveryOpener; onFiles?: boolean };

export type HeldFile = { file: File; agreed: boolean };

export type DiscoveryController = {
  project: DiscoveryState["project"];
  brief: DiscoveryState["brief"];
  files: DiscoveryState["files"];
  usage: DiscoveryState["usage"];
  confirmation: Confirmation | null;
  published: boolean;
  heldFile: HeldFile | null;
  sendingFile: boolean;
  messages: DiscoveryUIMessage[];
  drafts: Readonly<Record<string, Draft>>;
  bound: string | null;
  answering: BriefQuestion | null;
  about: AboutFile | null;
  ask: AskState;
  composerText: string;
  canSend: boolean;
  charged: boolean;
  fuelGate: FuelGate;
  chooseFuel(choice: FuelChoice): void;
  heldBack: number;
  keptOpenFree: boolean;
  refusal: { kind: string; reason: string } | null;
  reopened: readonly string[];
  pinned: readonly string[];
  panel: DiscoveryPanel | null;
  fileView: FileReadView | null;
  fileNotice: string | null;
  highlight: { messageId: string; text: string } | null;
  focus: { id: string; nonce: number } | null;
  oneAtATime: boolean;
  questionIndex: number;
  assistantCount: number;
  replying: boolean;
  waiting: "next" | "brief" | null;
  saving: boolean;
  unsent: boolean;
  waitingCorrections: Readonly<Record<string, string>>;
  unsentCorrections: Readonly<Record<string, string>>;
  parkedNote: string;
  unsentNote: string;
  pick(questionId: string, draft: Draft | null): void;
  writeOwn(questionId: string): void;
  setComposerText(text: string): void;
  send(): Promise<void>;
  startAbout(fileId: string): void;
  cancelAbout(): void;
  saveChange(questionId: string): Promise<void>;
  cancelChange(questionId: string): void;
  openPanel(panel: "brief" | "questions" | "limits"): void;
  closePanel(): void;
  closeFile(): void;
  openFiles(): void;
  openChooser(): void;
  chooseFile(file: File): Promise<void>;
  agreeToHeldFile(agreed: boolean): void;
  addHeldFile(): Promise<void>;
  releaseHeldFile(): void;
  removeFile(fileId: string): Promise<void>;
  openFile(fileId: string): void;
  reopen(questionId: string): void;
  saveSection(sectionId: string, text: string): Promise<string | null>;
  focusQuestion(questionId: string): void;
  viewAnswer(questionId: string): void;
  showOne(): void;
  showTogether(): void;
  nextQuestion(): void;
  previousQuestion(): void;
  restore: Restore | null;
};

const RESULT_UNKNOWN = "request-failed";

function parseRefusal(error: unknown): { kind: string; reason: string } {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const fallback = { kind: RESULT_UNKNOWN, reason: message || "The reply did not finish." };
  try {
    const parsed: unknown = JSON.parse(message);
    if (
      parsed !== null &&
      typeof parsed === "object" &&
      typeof (parsed as { kind?: unknown }).kind === "string" &&
      typeof (parsed as { reason?: unknown }).reason === "string"
    ) {
      const refusal = parsed as { kind: string; reason: string };
      return { kind: refusal.kind, reason: refusal.reason };
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function draftReady(questionId: string, options: { id: string }[], draft: Draft | undefined): boolean {
  if (!draft) return false;
  if (draft.kind === "option") return options.some((option) => option.id === draft.optionId);
  if (draft.kind === "uncertain") return true;
  return draft.text.trim().length > 0 && questionId.length > 0;
}

function answersFromDrafts(
  drafts: Readonly<Record<string, Draft>>,
  questions: ReturnType<typeof currentQuestions>,
): DiscoveryAnswer[] {
  return questions.flatMap((question): DiscoveryAnswer[] => {
    const draft = drafts[question.id];
    if (!draftReady(question.id, question.options, draft) || !draft) return [];
    if (draft.kind === "option") {
      const option = question.options.find((item) => item.id === draft.optionId);
      if (!option) return [];
      return [{ questionId: question.id, choice: option.id, text: option.label, certain: true }];
    }
    if (draft.kind === "own" && notSureNote(draft.text) === null) {
      return [{ questionId: question.id, choice: "custom", text: draft.text.trim(), certain: true }];
    }
    return [{ questionId: question.id, choice: "uncertain", text: keptOpenText(keptNote(draft) ?? ""), certain: false }];
  });
}

type ReplyPlan = { answers: DiscoveryAnswer[]; note: string; free: boolean; held: number; noteSent: boolean };

function replyPlan(answers: DiscoveryAnswer[], note: string, nextReply: DiscoveryUsage["nextReply"]): ReplyPlan {
  const [only] = answers;
  if (note.length > 0 && answers.length === 1 && only && !only.certain) {
    const text = keptOpenText([notSureNote(only.text), note].filter((part): part is string => !!part).join(" "));
    return { ...replyPlan([{ ...only, text }], "", nextReply), noteSent: true };
  }
  const keptOpen = answers.filter((answer) => !answer.certain);
  if (nextReply === "unavailable") {
    return { answers: keptOpen, note: "", free: true, held: answers.length - keptOpen.length + (note.length > 0 ? 1 : 0), noteSent: false };
  }
  return { answers, note, free: note.length === 0 && answers.length > 0 && keptOpen.length === answers.length, held: 0, noteSent: note.length > 0 };
}

function inReplyBox(
  questions: readonly BriefQuestion[],
  reopened: readonly string[],
  bound: string | null,
  oneBox: boolean,
): BriefQuestion[] {
  return questions.filter((question) => !reopened.includes(question.id) && (!oneBox || question.id === bound));
}

function draftStillMatches(draft: Draft | undefined, answer: DiscoveryAnswer): boolean {
  if (!draft) return false;
  if (!answer.certain) return keptNote(draft) !== null;
  if (answer.choice === "custom") return draft.kind === "own" && draft.text.trim() === answer.text;
  return draft.kind === "option" && draft.optionId === answer.choice;
}

type AboutDraft = { fileId: string; text: string };

type Refusal = { kind: string; reason: string };
type FailedText = { questionIds: string[]; note: boolean };
type SentTurn = {
  messageId: string;
  sentAt: number;
  text: string;
  about: AboutFile | null;
  drafts: Record<string, Draft>;
  box: { text: string; bound: string | null } | null;
  waiting: "next" | "brief";
};
type Failure = Refusal & FailedText;

const CHAT = "chat";

type SavedDraft = {
  drafts: Record<string, Draft>;
  composerText: string;
  bound: string | null;
  reopened: string[];
  about: AboutDraft | null;
  otherCorrections: Record<string, string>;
  parkedNote: string;
  sent: SentTurn | null;
};

function sentMessage(sent: SentTurn): DiscoveryUIMessage {
  const about = sent.about ? [{ type: "data-about-file" as const, data: sent.about }] : [];
  return { id: sent.messageId, role: "user", parts: [...about, { type: "text", text: sent.text }] };
}

function readDraft(key: string | null): SavedDraft {
  const empty: SavedDraft = { drafts: {}, composerText: "", bound: null, reopened: [], about: null, otherCorrections: {}, parkedNote: "", sent: null };
  if (!key) return empty;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved === null || typeof saved !== "object") return empty;
    const { drafts, composerText, bound, reopened, about, otherCorrections, parkedNote, sent } = saved as Partial<SavedDraft>;
    return {
      drafts: drafts !== null && typeof drafts === "object" ? drafts : {},
      composerText: typeof composerText === "string" ? composerText : "",
      bound: typeof bound === "string" ? bound : null,
      reopened: Array.isArray(reopened) ? reopened.filter((id): id is string => typeof id === "string") : [],
      about: typeof about?.fileId === "string" && typeof about.text === "string" ? { fileId: about.fileId, text: about.text } : null,
      otherCorrections: Object.fromEntries(Object.entries(otherCorrections ?? {}).filter(([, text]) => typeof text === "string")),
      parkedNote: typeof parkedNote === "string" ? parkedNote : "",
      sent: typeof sent?.messageId === "string" && typeof sent.text === "string" ? sent : null,
    };
  } catch {
    return empty;
  }
}

function writeDraft(key: string | null, draft: SavedDraft) {
  if (!key) return;
  try {
    if (Object.keys(draft.drafts).length === 0 && draft.composerText.length === 0 && draft.reopened.length === 0 && draft.about === null && Object.keys(draft.otherCorrections).length === 0 && draft.parkedNote.length === 0 && draft.sent === null) {
      localStorage.removeItem(key);
    } else localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    return;
  }
}

export type FuelChoice = "wait" | "fuel";
export type FuelGate = "open" | "notice" | "wait";
type FuelPick = { day: string; choice: FuelChoice };

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function fuelGateOf(usage: DiscoveryUsage, pick: FuelPick | null): FuelGate {
  if (usage.nextReply !== "paid") return "open";
  const choice = pick?.day === utcDay() ? pick.choice : null;
  if (choice === "fuel") return "open";
  return choice === "wait" ? "wait" : "notice";
}

function sendableReply(usage: DiscoveryUsage, pick: FuelPick | null): DiscoveryUsage["nextReply"] {
  return fuelGateOf(usage, pick) === "open" ? usage.nextReply : "unavailable";
}

function readFuelPick(key: string | null): FuelPick | null {
  if (!key) return null;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved === null || typeof saved !== "object") return null;
    const { day, choice } = saved as Partial<FuelPick>;
    return typeof day === "string" && (choice === "wait" || choice === "fuel") ? { day, choice } : null;
  } catch {
    return null;
  }
}

function writeFuelPick(key: string | null, pick: FuelPick) {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(pick));
  } catch {
    return;
  }
}

type SavedReviewEdit = { editingId: string; draft: string; editBase: number } | null;

function readReviewEdit(key: string | null): SavedReviewEdit {
  if (!key) return null;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved === null || typeof saved !== "object") return null;
    const { editingId, draft, editBase } = saved as Record<string, unknown>;
    if (typeof editingId !== "string" || typeof draft !== "string" || typeof editBase !== "number") return null;
    return { editingId, draft, editBase };
  } catch {
    return null;
  }
}

function writeReviewEdit(key: string | null, edit: SavedReviewEdit) {
  if (!key) return;
  try {
    if (edit === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(edit));
  } catch {
    return;
  }
}

function draftWords(question: BriefQuestion, draft: Draft | undefined): string {
  if (!draft) return "";
  if (draft.kind === "uncertain") return withLead(NAME.notSure, draft.note ?? "");
  return draft.kind === "own" ? draft.text : (answerText(question, draft) ?? "");
}

function joined(first: string, second: string): string {
  return first.trim() ? bothTexts(first, second) : second;
}

function aimedAt(brief: BriefSnapshot, ask: AskState, bound: string | null, focusId: string | null): BriefQuestion | null {
  return brief.questions.find((question) => question.id === bound) ?? replyTarget(brief, ask, focusId);
}

function answerTarget(
  brief: BriefSnapshot,
  messages: readonly DiscoveryUIMessage[],
  questionId: string,
): { messageId: string; text: string } | null {
  const question = brief.questions.find((item) => item.id === questionId);
  const topic = brief.topics.find((item) => item.id === question?.topicId);
  if (!topic || topic.state.kind !== "agreed") return null;
  const messageId = topic.state.answerMessageId;
  if (!messageId) return null;
  const message = messages.find((item) => item.id === messageId);
  const text = message ? messageLead(message) : null;
  return { messageId, text: text ?? topic.state.answer };
}

export function useDiscovery(
  port: DiscoveryPort,
  initial: DiscoveryState,
  active = true,
  returnFocus: { questionId: string; nonce: number } | null = null,
  draftKey: string | null = null,
  oneBox = false,
): DiscoveryController {
  const [saved] = useState(() => {
    const draft = readDraft(draftKey);
    return draft.sent && sendFate(draft.sent, initial, draft.sent.sentAt) === "arrived" ? { ...draft, sent: null } : draft;
  });
  const noticeKey = draftKey === null ? null : `${draftKey}:fuel-notice`;
  const [fuelPick, setFuelPick] = useState(() => readFuelPick(noticeKey));
  const [brief, setBrief] = useState(initial.brief);
  const [files, setFiles] = useState(initial.files);
  const [usage, setUsage] = useState(initial.usage);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(initial.confirmation);
  const [published, setPublished] = useState(initial.published === true);
  const [sampleDataAgreementNeeded, setSampleDataAgreementNeeded] = useState(initial.sampleDataAgreementNeeded);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(saved.drafts);
  const [composerText, setComposerText] = useState(saved.composerText);
  const [bound, setBound] = useState<string | null>(saved.bound);
  const [about, setAbout] = useState(saved.about);
  const [otherCorrections, setOtherCorrections] = useState(saved.otherCorrections);
  const [sent, setSent] = useState(saved.sent);
  const [waiting, setWaiting] = useState(saved.sent?.waiting ?? null);
  const [writes, setWrites] = useState(0);
  const [parkedNote, setParkedNote] = useState(saved.parkedNote);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [failures, setFailures] = useState<Record<string, Failure>>({});
  const [failedElsewhere, setFailedElsewhere] = useState<{ place: string; openThen: string } | null>(null);
  const [reopened, setReopened] = useState<string[]>(saved.reopened);
  const [pinned, setPinned] = useState<string[]>([]);
  const [panel, setPanel] = useState<DiscoveryPanel | null>(null);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [heldFile, setHeldFile] = useState<HeldFile | null>(null);
  const [sendingFile, setSendingFile] = useState(false);
  const [highlight, setHighlight] = useState<{ messageId: string; text: string } | null>(null);
  const [focus, setFocus] = useState<{ id: string; nonce: number } | null>(null);
  const [restore, setRestore] = useState<Restore | null>(null);
  const openerRef = useRef<DiscoveryOpener | null>(null);
  const [oneAtATime, setOneAtATime] = useState(false);
  const [shownId, setShownId] = useState<string | null>(null);
  const briefRef = useRef(brief);
  const draftsRef = useRef(drafts);
  const aboutRef = useRef(about);
  const sentRef = useRef(sent);
  const otherCorrectionsRef = useRef(otherCorrections);
  const composerRef = useRef(composerText);
  const parkedRef = useRef(parkedNote);
  const boundRef = useRef(bound);
  const focusRef = useRef(focus);
  const reopenedRef = useRef(reopened);
  const pinnedRef = useRef(pinned);
  const filesRef = useRef(files);
  const panelRef = useRef(panel);
  const sending = useRef(saved.sent !== null);
  const savingChange = useRef(false);
  const adding = useRef(false);
  const confirmationRef = useRef(confirmation);
  const usageRef = useRef(usage);
  const fuelPickRef = useRef(fuelPick);
  const shownGeneration = useRef(0);
  confirmationRef.current = confirmation;
  usageRef.current = usage;
  fuelPickRef.current = fuelPick;
  briefRef.current = brief;
  draftsRef.current = drafts;
  aboutRef.current = about;
  sentRef.current = sent;
  otherCorrectionsRef.current = otherCorrections;
  composerRef.current = composerText;
  parkedRef.current = parkedNote;
  boundRef.current = bound;
  focusRef.current = focus;
  reopenedRef.current = reopened;
  pinnedRef.current = pinned;
  filesRef.current = files;
  panelRef.current = panel;

  const chatStore = useRef<Chat<DiscoveryUIMessage> | null>(null);
  if (chatStore.current === null) {
    chatStore.current = new Chat<DiscoveryUIMessage>({
      id: "discovery",
      messages: [...structuredClone(initial.transcript), ...(saved.sent ? [sentMessage(saved.sent)] : [])],
      transport: port.chat,
      onData: (part) => {
        if (part.type === "data-brief") setBrief((current) => newerBrief(current, part.data));
        if (part.type === "data-usage") setUsage(part.data);
      },
    });
  }
  const chat = chatStore.current;
  const { messages, status, setMessages } = useChat<DiscoveryUIMessage>({ chat });
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    if (!active || !returnFocus) return;
    bringBack(returnFocus.questionId);
  }, [active, returnFocus]);

  useEffect(() => {
    if (!active) return;
    let live = true;
    const generationAtLoad = shownGeneration.current;
    port.load().then((result) => {
      if (!live || !result.ok) return;
      const incoming = result.value.confirmation;
      if (incoming && confirmationRef.current === null && shownGeneration.current === generationAtLoad) {
        setReopened([]);
        setPinned([]);
      }
      setConfirmation(incoming);
      setPublished(result.value.published === true);
      setBrief((current) => newerBrief(current, result.value.brief));
      setUsage(result.value.usage);
      setFiles(result.value.files);
      takeTranscript(result.value.transcript);
      setSampleDataAgreementNeeded(result.value.sampleDataAgreementNeeded);
    });
    return () => {
      live = false;
    };
  }, [active, port]);

  useEffect(() => {
    return port.subscribe((change) => {
      if (change.files) {
        filesRef.current = change.files;
        setFiles(change.files);
      }
      const incomingBrief = change.brief;
      if (incomingBrief) setBrief((current) => newerBrief(current, incomingBrief));
      if (change.usage) setUsage(change.usage);
      if ("confirmation" in change) setConfirmation(change.confirmation ?? null);
      if (change.published !== undefined) setPublished(change.published);
      if (change.transcript) takeTranscript(change.transcript);
      if (change.sampleDataAgreementNeeded !== undefined) setSampleDataAgreementNeeded(change.sampleDataAgreementNeeded);
    });
  }, [port, setMessages]);

  const unsendRef = useRef(unsend);
  unsendRef.current = unsend;
  useEffect(() => {
    const before = saved.sent;
    if (!before) return;
    let live = true;
    void arrives(before, initial).then((arrived) => {
      if (!live) return;
      if (arrived) setSent(null);
      else {
        setMessages((current) => current.filter((message) => message.id !== before.messageId));
        unsendRef.current(before);
      }
      sending.current = false;
      setWaiting(null);
    });
    return () => {
      live = false;
    };
  }, []);

  const waitingCorrections = Object.fromEntries(
    Object.entries(otherCorrections).filter(([fileId, text]) => text.trim() && aboutTarget({ fileId, text })),
  );
  useEffect(() => {
    writeDraft(draftKey, { drafts, composerText, bound, reopened, about: aboutTarget(about) && about, otherCorrections: waitingCorrections, parkedNote, sent });
  }, [draftKey, drafts, composerText, bound, reopened, about, otherCorrections, parkedNote, sent, files]);

  useEffect(() => {
    if (!highlight) return;
    const timer = window.setTimeout(() => setHighlight(null), 2000);
    return () => window.clearTimeout(timer);
  }, [highlight]);

  const assistantCount = messages.filter(isReply).length;
  const ask: AskState = { justAsked: latestAsks(messages), reopened, pinned };
  const questions = currentQuestions(brief, ask);
  const sendable = inReplyBox(questions, reopened, bound, oneBox);
  const confirming = sendable.filter((question) => confirmsUnchanged(brief, question, drafts[question.id]));
  const busy = status === "submitted" || status === "streaming" || sent !== null;
  const progress = progressOf(brief);
  const requiredDone = progress.total > 0 && progress.agreed === progress.total;
  const plan = replyPlan(
    answersFromDrafts(drafts, sendable.filter((question) => !confirming.includes(question))),
    bound === null ? composerText.trim() : "",
    sendableReply(usage, fuelPick),
  );
  const savesOnly = confirming.length > 0 && plan.answers.length === 0 && plan.note.length === 0;
  const changing = bound !== null && reopened.includes(bound) ? brief.questions.find((item) => item.id === bound) : undefined;
  const aboutFile = aboutTarget(about);
  const canSend = aboutFile
    ? !busy && writes === 0 && aboutFile.text.trim().length > 0 && sendableReply(usage, fuelPick) !== "unavailable"
    : changing
      ? !busy && writes === 0 && changeSavable(brief, changing, drafts[changing.id])
      : !busy && (savesOnly || plan.answers.length > 0 || (!requiredDone && plan.note.length > 0));
  const waits = (question: BriefQuestion | undefined) => !!question && draftReady(question.id, question.options, drafts[question.id]);
  const noteWaits = (composerText.trim().length > 0 && !changing) || parkedNote.trim().length > 0;
  const chatUnsent = noteWaits || questions.some((question) => !reopened.includes(question.id) && waits(question));
  const unsentCorrections = aboutFile?.text.trim() ? { ...waitingCorrections, [aboutFile.fileId]: aboutFile.text } : waitingCorrections;
  const unsent = chatUnsent || Object.keys(unsentCorrections).length > 0;
  const stillWaits = (place: string, failed: FailedText) =>
    place === CHAT
      ? (failed.note && noteWaits) || failed.questionIds.some((id) => waits(brief.questions.find((question) => question.id === id)))
      : !!unsentCorrections[place];
  const waitingFailures = Object.fromEntries(Object.entries(failures).filter(([place, failed]) => stillWaits(place, failed)));
  if (Object.keys(waitingFailures).length < Object.keys(failures).length) setFailures(waitingFailures);
  const openPlace = aboutFile?.fileId ?? CHAT;
  if (failedElsewhere && failedElsewhere.openThen !== openPlace) setFailedElsewhere(null);
  const notice = refusal ?? waitingFailures[openPlace] ?? (failedElsewhere ? waitingFailures[failedElsewhere.place] : undefined) ?? null;
  const shown = questions.findIndex((question) => question.id === shownId);
  const firstOpen = questions.findIndex(
    (question) => brief.topics.find((topic) => topic.id === question.topicId)?.state.kind === "open",
  );
  const index = shown >= 0 ? shown : Math.max(firstOpen, 0);
  const answering = oneBox && !aboutFile ? aimedAt(brief, ask, bound, focus?.id ?? null) : null;
  const boundSettled = bound !== null && !reopened.includes(bound) && !questions.some((question) => question.id === bound);

  const parkedCanMove = parkedNote.length > 0 && bound === null;
  useEffect(() => {
    if (!oneBox || waiting !== null) return;
    const current = boundRef.current;
    if (current !== null && boundSettled) settle(current);
    else if (current === null) moveToBox();
  }, [oneBox, waiting, boundSettled, parkedCanMove]);
  useEffect(() => {
    if (oneBox) return;
    if (boundRef.current !== null) {
      const onCard = questions.some((question) => question.id === boundRef.current);
      boundRef.current = null;
      setBound(null);
      if (onCard) setBox("");
    }
    if (parkedRef.current.length > 0) {
      setBox(joined(composerRef.current, parkedRef.current));
      setParked("");
    }
  }, [oneBox, bound, parkedNote]);
  useEffect(() => {
    if (oneBox) return;
    if (panel?.kind === "files") {
      remember("add");
      setPanel(heldFile ? { kind: "chooser" } : null);
    } else if (panel?.kind === "file" && panel.onFiles) {
      remember({ kind: "file", fileId: panel.key });
      setPanel({ ...panel, onFiles: false });
    }
  }, [oneBox, panel]);

  function askNow(): AskState {
    return { justAsked: latestAsks(messagesRef.current), reopened: reopenedRef.current, pinned: pinnedRef.current };
  }

  function setBox(text: string) {
    composerRef.current = text;
    setComposerText(text);
  }

  function setParked(text: string) {
    parkedRef.current = text;
    setParkedNote(text);
  }

  function moveToBox() {
    const note = joined(composerRef.current, parkedRef.current);
    const now = askNow();
    const focusId = focusRef.current?.id ?? null;
    const words = (question: BriefQuestion | null) => (question ? draftWords(question, draftsRef.current[question.id]) : "");
    const change = aimedAt(briefRef.current, now, null, focusId);
    if (note.length === 0) {
      const open = currentQuestions(briefRef.current, { ...now, reopened: [] });
      const question = words(change) ? change : open.find((item) => words(item));
      if (question) aim(question.id, words(question));
      return;
    }
    const question = aimedAt(briefRef.current, { ...now, reopened: [] }, null, focusId);
    if (!question && change) {
      aim(change.id, words(change));
      return;
    }
    setParked("");
    if (!question) {
      setBox(note);
      return;
    }
    boundRef.current = question.id;
    type(joined(words(question), note));
    setFailures((current) => {
      const failed = current[CHAT];
      return failed?.note ? { ...current, [CHAT]: { ...failed, note: false, questionIds: [...failed.questionIds, question.id] } } : current;
    });
  }

  function aim(questionId: string, text: string) {
    if (boundRef.current === null && composerRef.current.trim()) setParked(joined(parkedRef.current, composerRef.current));
    boundRef.current = questionId;
    setBound(questionId);
    setBox(text);
  }

  function takeTranscript(incoming: readonly DiscoveryUIMessage[]) {
    const own = sentRef.current?.messageId;
    const before = own && (chat.status === "streaming" || !incoming.some((message) => message.id === own)) ? own : null;
    setMessages((current) => mergeTranscript(current, incoming, before));
  }

  function aboutTarget(draft: AboutDraft | null): (AboutFile & AboutDraft) | null {
    const file = filesRef.current.find((item) => item.id === draft?.fileId);
    return draft && file ? { ...draft, fileName: file.name } : null;
  }

  function endEmptyAbout() {
    setAbout((current) => (current?.text.trim() ? current : null));
  }

  function pick(questionId: string, tapped: Draft | null) {
    endEmptyAbout();
    const question = briefRef.current.questions.find((item) => item.id === questionId);
    const draft = question ? tap(question, draftsRef.current[questionId], tapped) : tapped;
    setDrafts((current) => {
      const next = { ...current };
      if (draft === null) delete next[questionId];
      else next[questionId] = draft;
      return next;
    });
    if (oneBox && draft !== null && question) {
      aim(questionId, draftWords(question, draft));
    } else if (boundRef.current === questionId) {
      boundRef.current = null;
      setBound(null);
      setBox("");
    }
  }

  function type(text: string) {
    setBox(text);
    if (oneBox && sending.current && boundRef.current === null) return;
    const question = oneBox
      ? aimedAt(briefRef.current, askNow(), boundRef.current, focusRef.current?.id ?? null)
      : briefRef.current.questions.find((item) => item.id === boundRef.current);
    if (!question) return;
    const questionId = question.id;
    const draft = draftFromReply(question, text, draftsRef.current[questionId]);
    setDrafts((current) => {
      const next = { ...current };
      if (draft === null) delete next[questionId];
      else next[questionId] = draft;
      return next;
    });
    const nextBound = draft === null && !oneBox ? null : questionId;
    boundRef.current = nextBound;
    setBound(nextBound);
  }

  function remember(opener: DiscoveryOpener) {
    openerRef.current = opener;
  }

  function pointAt(questionId: string) {
    endEmptyAbout();
    setShownId(questionId);
    setPanel(null);
    setRestore(null);
    setFocus({ id: questionId, nonce: Date.now() });
    if (!oneBox || boundRef.current === questionId) return;
    const question = briefRef.current.questions.find((item) => item.id === questionId);
    aim(questionId, question ? draftWords(question, draftsRef.current[questionId]) : "");
  }

  function bringBack(questionId: string) {
    shownGeneration.current += 1;
    setPinned((current) => (current.includes(questionId) ? current : [...current, questionId]));
    pointAt(questionId);
  }

  async function tracked<T>(write: Promise<T>): Promise<T> {
    setWrites((count) => count + 1);
    try {
      return await write;
    } finally {
      setWrites((count) => count - 1);
    }
  }

  async function chooseFile(file: File) {
    if (!sampleDataAgreementNeeded) return sendFile(file, false);
    if (FILE_MEDIA_TYPES.some((type) => type === file.type)) {
      setFileNotice(null);
      setHeldFile({ file, agreed: false });
    } else {
      setFileNotice(isSpreadsheet(file) ? TEXT.fileSpreadsheet : TEXT.fileType);
    }
  }

  function agreeToHeldFile(agreed: boolean) {
    setHeldFile((held) => held && { ...held, agreed });
  }

  async function addHeldFile() {
    if (heldFile?.agreed) await sendFile(heldFile.file, true);
  }

  function releaseHeldFile() {
    setFileNotice(null);
    setHeldFile(null);
  }

  async function sendFile(file: File, agreed: boolean) {
    if (adding.current) return;
    adding.current = true;
    setSendingFile(true);
    setFileNotice(null);
    try {
      const result = await tracked(port.addFile(file, { agreed }));
      if (!result.ok) {
        if (result.refusal.kind === "sample-data-agreement-needed") setHeldFile({ file, agreed: false });
        const spreadsheet = result.refusal.kind === "unsupported-file-type" && isSpreadsheet(file);
        setFileNotice(spreadsheet ? TEXT.fileSpreadsheet : result.refusal.reason);
        return;
      }
      setHeldFile(null);
      if (panelRef.current?.kind === "chooser") closePanel();
    } finally {
      adding.current = false;
      setSendingFile(false);
    }
  }

  async function removeFile(fileId: string) {
    if (adding.current) return;
    adding.current = true;
    setFileNotice(null);
    try {
      const result = await tracked(port.removeFile(fileId));
      if (!result.ok) {
        setFileNotice(result.refusal.reason);
        return;
      }
      setAbout((current) => (current?.fileId === fileId ? null : current));
      const at = panelRef.current;
      const onFiles = at?.kind === "files" || (at?.kind === "file" && at.onFiles);
      setPanel(onFiles ? { kind: "files" } : null);
      setRestore({ nonce: Date.now(), opener: "add", onFiles });
    } finally {
      adding.current = false;
    }
  }

  function openFile(fileId: string) {
    if (!filesRef.current.some((item) => item.id === fileId)) return;
    setFileNotice(null);
    const onFiles = panelRef.current?.kind === "files";
    if (!onFiles) remember({ kind: "file", fileId });
    setRestore(null);
    setPanel({ kind: "file", key: fileId, onFiles });
  }

  function closePanel() {
    setFileNotice(null);
    setPanel(null);
    const opener = openerRef.current;
    if (opener) setRestore({ nonce: Date.now(), opener });
  }

  function closeFile() {
    if (panel?.kind !== "file" || !panel.onFiles) return closePanel();
    setFileNotice(null);
    setPanel({ kind: "files" });
    setRestore({ nonce: Date.now(), opener: { kind: "file", fileId: panel.key }, onFiles: true });
  }

  async function refresh() {
    const loaded = await port.load();
    if (!loaded.ok) return null;
    setUsage(loaded.value.usage);
    setBrief((current) => newerBrief(current, loaded.value.brief));
    setConfirmation(loaded.value.confirmation);
    setFiles(loaded.value.files);
    takeTranscript(loaded.value.transcript);
    setSampleDataAgreementNeeded(loaded.value.sampleDataAgreementNeeded);
    return loaded.value;
  }

  async function saveChange(questionId: string) {
    if (savingChange.current || sending.current) return;
    const briefNow = briefRef.current;
    const question = briefNow.questions.find((item) => item.id === questionId);
    if (!question) return;
    const text = answerText(question, draftsRef.current[questionId]);
    if (!text) return;
    savingChange.current = true;
    try {
      const result = await tracked(port.saveBriefEdit({
        sectionId: question.topicId,
        text,
        baseRevision: briefNow.revision,
      }));
      if (!result.ok) {
        setRefusal(result.refusal);
        return;
      }
      briefRef.current = newerBrief(briefRef.current, result.value);
      setBrief((current) => newerBrief(current, result.value));
      settle(questionId);
      setRefusal(null);
    } finally {
      savingChange.current = false;
    }
  }

  function settle(questionId: string) {
    setDrafts((current) => {
      const next = { ...current };
      delete next[questionId];
      return next;
    });
    if (boundRef.current === questionId) {
      boundRef.current = null;
      setBound(null);
      setBox("");
    }
    setReopened((current) => current.filter((id) => id !== questionId));
    setPinned((current) => current.filter((id) => id !== questionId));
  }

  async function arrives(turn: SentTurn, known: DiscoveryState | null): Promise<boolean> {
    let notBefore = turn.sentAt;
    let fate = known ? sendFate(turn, known, notBefore) : "running";
    while (fate === "running") {
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      const state = await refresh();
      if (state) fate = sendFate(turn, state, notBefore);
      notBefore = Date.now();
    }
    return fate === "arrived";
  }

  function unsend(turn: SentTurn) {
    setSent(null);
    if (turn.about && turn.box) {
      const { fileId } = turn.about;
      const current = aboutRef.current;
      const { [fileId]: later = "", ...others } = otherCorrectionsRef.current;
      const text = bothTexts(turn.box.text, current?.fileId === fileId ? current.text : later);
      const otherOpen = !!current?.text.trim() && current.fileId !== fileId;
      setOtherCorrections(otherOpen ? { ...others, [fileId]: text } : others);
      if (!otherOpen) setAbout({ fileId, text });
      return;
    }
    const later = composerRef.current;
    const withSent = (current: Record<string, Draft>) => ({
      ...current,
      ...Object.fromEntries(Object.entries(turn.drafts).map(([id, draft]) => [id, putBack(draft, current[id])])),
    });
    draftsRef.current = withSent(draftsRef.current);
    setDrafts(withSent);
    if (!turn.box) return;
    const { text, bound: boundAtSend } = turn.box;
    const elsewhere = boundRef.current !== null && boundRef.current !== boundAtSend;
    if (elsewhere) {
      if (boundAtSend === null) setParked(joined(text, parkedRef.current));
      return;
    }
    boundRef.current = boundAtSend;
    setBound(boundAtSend);
    if (later === "") setBox(text);
    else type(bothTexts(text, later));
  }

  async function sendTurn(
    turn: SentTurn,
    body: Omit<DiscoveryRequestBody, "organizationId" | "projectId" | "mode" | "expectedCharge">,
  ): Promise<boolean> {
    const place = body.aboutFileId ?? CHAT;
    const expectedCharge = usageRef.current.nextReply === "paid" ? "paid" : "free";
    const before = new Set(messagesRef.current.map((message) => message.id));
    let failure: unknown = null;
    setSent(turn);
    try {
      await chat.sendMessage(sentMessage(turn), { body: { ...body, mode: "answer", expectedCharge } });
      if (chat.status !== "error") {
        setSent(null);
        return true;
      }
      failure = chat.error;
    } catch (error) {
      failure = error;
    }
    const keepOnly = (own: string | null) =>
      setMessages((current) => current.filter((message) => before.has(message.id) || message.id === own || reportedFile(message) !== null));
    const parsed = parseRefusal(failure);
    if (parsed.kind === RESULT_UNKNOWN) {
      keepOnly(turn.messageId);
      if (await arrives(turn, null)) {
        setSent(null);
        return true;
      }
    }
    keepOnly(null);
    const open = aboutRef.current;
    const openThen = open && (place === CHAT || open.text.trim()) ? open.fileId : place;
    unsendRef.current(turn);
    if (parsed.kind === "mode-changed" || parsed.kind === "stale-revision") await refresh();
    if (isAiFailure(parsed.kind)) {
      setRefusal(null);
      setFailures((current) => ({ ...current, [place]: { ...parsed, questionIds: Object.keys(turn.drafts), note: turn.about === null && turn.box !== null && turn.box.bound === null } }));
      setFailedElsewhere({ place, openThen });
    } else setRefusal(parsed);
    return false;
  }

  async function sendAbout(target: AboutFile & AboutDraft) {
    const text = target.text.trim();
    if (text.length === 0 || sendableReply(usageRef.current, fuelPickRef.current) === "unavailable") return;
    const { fileId, fileName } = target;
    sending.current = true;
    setAbout(null);
    setWaiting("brief");
    try {
      const arrived = await sendTurn(
        { messageId: generateId(), sentAt: Date.now(), text, about: { fileId, fileName }, drafts: {}, box: { text: target.text, bound: null }, waiting: "brief" },
        { message: text, answers: [], aboutFileId: fileId },
      );
      if (arrived) setRefusal(null);
    } finally {
      sending.current = false;
      setWaiting(null);
    }
  }

  async function send() {
    if (aboutFile) {
      if (confirmationCurrent(briefRef.current, confirmationRef.current)) return;
      if (savingChange.current || sending.current || chat.status === "submitted" || chat.status === "streaming") return;
      await sendAbout(aboutFile);
      return;
    }
    const target = boundRef.current;
    if (target !== null && reopenedRef.current.includes(target)) {
      await saveChange(target);
      return;
    }
    if (confirmationCurrent(briefRef.current, confirmationRef.current)) return;
    if (sending.current) return;
    if (chat.status === "submitted" || chat.status === "streaming") return;
    const asked = currentQuestions(briefRef.current, askNow());
    const open = asked.filter((question) => !reopenedRef.current.includes(question.id));
    const boundAtSend = boundRef.current;
    const sentComposer = composerRef.current;
    const ready = inReplyBox(asked, reopenedRef.current, boundAtSend, oneBox);
    const confirmed = ready.filter((question) => confirmsUnchanged(briefRef.current, question, draftsRef.current[question.id]));
    for (const question of confirmed) await saveChange(question.id);
    const { answers, note, noteSent } = replyPlan(
      answersFromDrafts(draftsRef.current, ready.filter((question) => !confirmed.includes(question))),
      boundAtSend === null ? sentComposer.trim() : "",
      sendableReply(usageRef.current, fuelPickRef.current),
    );
    const composerSent = boundAtSend === null ? noteSent : answers.some((answer) => answer.questionId === boundAtSend);
    const progressNow = progressOf(briefRef.current);
    if (progressNow.total > 0 && progressNow.agreed === progressNow.total && answers.length === 0) return;
    if (answers.length === 0 && note.length === 0) return;
    const text = [...answers.map((answer) => answer.text), note]
      .filter((item) => item.length > 0)
      .join("\n\n");
    const answeredTopics = new Set(
      answers.flatMap((answer) => open.filter((question) => question.id === answer.questionId).map((question) => question.topicId)),
    );
    const lastTopic = briefRef.current.topics.every(
      (topic) => topic.state.kind !== "open" || answeredTopics.has(topic.id),
    );
    const sentDrafts = Object.fromEntries(
      answers.flatMap((answer) => {
        const draft = draftsRef.current[answer.questionId];
        return draft ? [[answer.questionId, draft] as const] : [];
      }),
    );
    const withoutSent = { ...draftsRef.current };
    for (const id of Object.keys(sentDrafts)) delete withoutSent[id];
    draftsRef.current = withoutSent;
    setDrafts(withoutSent);
    sending.current = true;
    if (composerSent) {
      setBound(null);
      boundRef.current = null;
      composerRef.current = "";
      setBox("");
    }
    const waiting = lastTopic ? "brief" : "next";
    setWaiting(waiting);
    try {
      const turn: SentTurn = {
        messageId: generateId(), sentAt: Date.now(), text, about: null, drafts: sentDrafts,
        box: composerSent ? { text: sentComposer, bound: boundAtSend } : null, waiting,
      };
      if (!(await sendTurn(turn, { message: note, answers }))) return;
      const keptIds = new Set(
        answers
          .filter((answer) => {
            const draft = draftsRef.current[answer.questionId];
            return draft !== undefined && !draftStillMatches(draft, answer);
          })
          .map((answer) => answer.questionId),
      );
      setDrafts((current) => {
        const next = { ...current };
        for (const answer of answers) {
          if (draftStillMatches(next[answer.questionId], answer)) delete next[answer.questionId];
        }
        return next;
      });
      setReopened((current) => current.filter((id) => keptIds.has(id) || !answers.some((answer) => answer.questionId === id)));
      const sentIds = new Set(answers.map((answer) => answer.questionId));
      setPinned((current) => current.filter((id) => !sentIds.has(id)));
      const held = oneBox
        ? open.find((question) => !sentIds.has(question.id) && draftsRef.current[question.id] !== undefined)
        : undefined;
      const heldText = held ? draftWords(held, draftsRef.current[held.id]) : "";
      if (composerSent && composerRef.current === "") {
        const nextBound = held && heldText ? held.id : null;
        boundRef.current = nextBound;
        setBound(nextBound);
        setBox(heldText);
      }
      setShownId(null);
      setRefusal(null);
    } finally {
      sending.current = false;
      setWaiting(null);
    }
  }

  const openFileRecord =
    panel?.kind === "file"
      ? files.find((item) => item.id === panel.key)
      : null;
  const fileView = openFileRecord ? fileReadView(openFileRecord) : null;

  return {
    project: initial.project,
    brief,
    files,
    usage,
    confirmation,
    published,
    heldFile,
    sendingFile,
    messages: shownMessages(messages, files),
    drafts,
    bound: aboutFile ? null : bound,
    answering,
    about: aboutFile,
    ask,
    composerText: aboutFile ? aboutFile.text : composerText,
    canSend,
    charged: aboutFile !== null || (!changing && !savesOnly && !plan.free),
    fuelGate: fuelGateOf(usage, fuelPick),
    chooseFuel(choice) {
      const pick = { day: utcDay(), choice };
      setFuelPick(pick);
      writeFuelPick(noticeKey, pick);
    },
    heldBack: aboutFile ? 0 : plan.held,
    keptOpenFree: !aboutFile && fuelGateOf(usage, fuelPick) !== "open" && !changing && plan.answers.length > 0,
    refusal: notice,
    reopened,
    pinned,
    panel,
    fileView,
    fileNotice,
    highlight,
    focus,
    oneAtATime,
    questionIndex: index,
    assistantCount,
    replying: busy,
    waiting,
    saving: busy || writes > 0,
    unsent,
    waitingCorrections,
    unsentCorrections,
    parkedNote,
    unsentNote: joined(composerText, parkedNote),
    pick,
    writeOwn(questionId) {
      pick(questionId, { kind: "own", text: ownStart(draftsRef.current[questionId]) });
    },
    setComposerText(text) {
      if (aboutFile) setAbout({ fileId: aboutFile.fileId, text });
      else type(text);
    },
    send,
    startAbout(fileId) {
      if (aboutFile?.fileId === fileId) return;
      const { [fileId]: text = "", ...others } = otherCorrections;
      setOtherCorrections(aboutFile ? { ...others, [aboutFile.fileId]: aboutFile.text } : others);
      setAbout({ fileId, text });
    },
    cancelAbout() {
      setAbout(null);
    },
    saveChange,
    cancelChange(questionId) {
      pick(questionId, null);
      setReopened((current) => current.filter((id) => id !== questionId));
      setPinned((current) => current.filter((id) => id !== questionId));
    },
    openPanel(next) {
      remember(next);
      setRestore(null);
      setPanel({ kind: next });
    },
    closePanel,
    closeFile,
    openFiles() {
      remember("files");
      setRestore(null);
      if (!sendingFile) releaseHeldFile();
      setPanel({ kind: "files" });
    },
    openChooser() {
      if (!fileRows(filesRef.current, initial.project.funded).canAdd) return;
      remember("add");
      setRestore(null);
      if (!sendingFile) releaseHeldFile();
      setPanel({ kind: "chooser" });
    },
    chooseFile,
    agreeToHeldFile,
    addHeldFile,
    releaseHeldFile,
    removeFile,
    openFile,
    reopen(questionId) {
      shownGeneration.current += 1;
      const question = briefRef.current.questions.find((item) => item.id === questionId);
      const topic = briefRef.current.topics.find((item) => item.id === question?.topicId);
      const mark = topic?.state.kind === "open" ? setPinned : setReopened;
      mark((current) => (current.includes(questionId) ? current : [...current, questionId]));
      pointAt(questionId);
    },
    async saveSection(sectionId, text) {
      if (sending.current) return TEXT.editDuringReply;
      const result = await tracked(port.saveBriefEdit({ sectionId, text, baseRevision: briefRef.current.revision }));
      if (!result.ok) return result.refusal.reason;
      setBrief((current) => newerBrief(current, result.value));
      const question = briefRef.current.questions.find((item) => item.topicId === sectionId);
      if (question) settle(question.id);
      return null;
    },
    focusQuestion: bringBack,
    viewAnswer(questionId) {
      const opener = panelRef.current ? openerRef.current : null;
      const target = answerTarget(briefRef.current, messagesRef.current, questionId);
      setPanel(null);
      if (target) setHighlight(target);
      if (opener) setRestore({ nonce: Date.now(), opener });
    },
    showOne() {
      setShownId(questions[0]?.id ?? null);
      setOneAtATime(true);
    },
    showTogether() {
      setOneAtATime(false);
    },
    nextQuestion() {
      setShownId(questions[index + 1]?.id ?? shownId);
    },
    previousQuestion() {
      setShownId(questions[index - 1]?.id ?? shownId);
    },
    restore,
  };
}

type SuggestionUse = { topicId: string; title: string; revision: number; base: number; ticks: ReviewTicks };

export type DiscoveryReviewController = {
  project: DiscoveryState["project"];
  brief: BriefSnapshot;
  files: DiscoveryFile[];
  usage: DiscoveryUsage;
  confirmation: Confirmation | null;
  open: ReturnType<typeof openForReview>;
  sections: ReturnType<typeof reviewSections>;
  ticks: ReviewTicks;
  editingId: string | null;
  draft: string;
  editError: string | null;
  finishError: string | null;
  acceptError: Readonly<Record<string, string>>;
  askError: Readonly<Record<string, string>>;
  labelError: Readonly<Record<string, string>>;
  change: { revision: number; title: string } | null;
  gate: { canFinish: boolean; hint: string };
  toTick: readonly string[];
  missingKey: readonly string[];
  lastUse: SuggestionUse | null;
  published: boolean;
  publishError: string | null;
  setReviewed(checked: boolean): void;
  setOpenGaps(checked: boolean): void;
  setData(checked: boolean): void;
  beginEdit(sectionId: string, text: string): void;
  setDraft(text: string): void;
  cancelEdit(): void;
  saveEdit(title: string): Promise<void>;
  accept(topicId: string, title: string): Promise<void>;
  askTopic(topicId: string): Promise<string | null>;
  removeLabel(label: string): Promise<void>;
  finish(): Promise<void>;
  undoUse(): Promise<void>;
  publish(): Promise<boolean>;
};

export function useDiscoveryReview(
  port: DiscoveryPort,
  initial: DiscoveryState,
  draftKey: string | null = null,
): DiscoveryReviewController {
  const [saved] = useState(() => readReviewEdit(draftKey));
  const [brief, setBrief] = useState(initial.brief);
  const [files, setFiles] = useState(initial.files);
  const [usage, setUsage] = useState(initial.usage);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(initial.confirmation);
  const [reviewedRevision, setReviewedRevision] = useState<number | null>(null);
  const [openGapsCount, setOpenGapsCount] = useState<number | null>(null);
  const [dataAck, setDataAck] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(saved?.editingId ?? null);
  const [draft, setDraft] = useState(saved?.draft ?? "");
  const [editBase, setEditBase] = useState(saved?.editBase ?? initial.brief.revision);
  const [editError, setEditError] = useState<string | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [acceptError, setAcceptError] = useState<Record<string, string>>({});
  const [askError, setAskError] = useState<Record<string, string>>({});
  const [labelError, setLabelError] = useState<Record<string, string>>({});
  const [change, setChange] = useState<{ revision: number; title: string } | null>(null);
  const [lastUse, setLastUse] = useState<SuggestionUse | null>(null);
  const [published, setPublished] = useState(initial.published === true);
  const [publishError, setPublishError] = useState<string | null>(null);
  const briefRef = useRef(brief);
  const busyRef = useRef(false);
  briefRef.current = brief;

  useEffect(() => {
    return port.subscribe((change) => {
      const incomingBrief = change.brief;
      if (incomingBrief) setBrief((current) => newerBrief(current, incomingBrief));
      if (change.files) setFiles(change.files);
      if (change.usage) setUsage(change.usage);
      if ("confirmation" in change) setConfirmation(change.confirmation ?? null);
      if (change.published !== undefined) setPublished(change.published);
    });
  }, [port]);

  useEffect(() => {
    writeReviewEdit(draftKey, editingId === null ? null : { editingId, draft, editBase });
  }, [draftKey, editingId, draft, editBase]);

  const open = openForReview(brief);
  const sections = reviewSections(brief);
  const ticks: ReviewTicks = { reviewedRevision, openGapsCount, data: dataAck };
  const reading = files.some((file) => file.status.kind === "reading");
  const dataRequired = dataTierOf(brief) !== 0;
  const missingKey = missingKeyTopics(brief).map((topic) => topic.title);
  const gate = reviewGate({
    revision: brief.revision,
    openCount: open.length,
    ticks,
    editing: editingId !== null,
    reading,
    dataRequired,
    missingKey,
  });
  const toTick = boxesToTick({ revision: brief.revision, openCount: open.length, ticks, dataRequired });
  const use = lastUse?.revision === brief.revision ? lastUse : null;

  function clearAcks() {
    setReviewedRevision(null);
    setOpenGapsCount(null);
    setDataAck(false);
  }

  function hold(): boolean {
    if (busyRef.current) return false;
    busyRef.current = true;
    return true;
  }

  function release() {
    busyRef.current = false;
  }

  return {
    project: initial.project,
    brief,
    files,
    usage,
    confirmation,
    open,
    sections,
    ticks,
    editingId,
    draft,
    editError,
    finishError,
    acceptError,
    askError,
    labelError,
    change,
    gate,
    toTick,
    missingKey,
    lastUse: use,
    published,
    publishError,
    setReviewed(checked) {
      setReviewedRevision(checked ? briefRef.current.revision : null);
    },
    setOpenGaps(checked) {
      setOpenGapsCount(checked ? openForReview(briefRef.current).length : null);
    },
    setData: setDataAck,
    beginEdit(sectionId, text) {
      setEditingId(sectionId);
      setDraft(text);
      setEditBase(briefRef.current.revision);
      setEditError(null);
    },
    setDraft,
    cancelEdit() {
      setEditingId(null);
      setDraft("");
      setEditError(null);
    },
    async saveEdit(title) {
      if (!editingId || !hold()) return;
      try {
        const current = reviewSections(briefRef.current).find((section) => section.id === editingId);
        if (current && current.text === draft) {
          setEditingId(null);
          setDraft("");
          setEditError(null);
          return;
        }
        const result = await port.saveBriefEdit({ sectionId: editingId, text: draft, baseRevision: editBase });
        if (!result.ok) {
          setEditError(result.refusal.reason);
          if (result.refusal.kind === "stale-revision") setEditBase(briefRef.current.revision);
          return;
        }
        setBrief((currentBrief) => newerBrief(currentBrief, result.value));
        setChange({ revision: result.value.revision, title });
        if (briefRef.current.topics.some((topic) => topic.id === editingId)) {
          clearAcks();
          setLastUse(null);
        }
        setEditingId(null);
        setDraft("");
        setEditError(null);
      } catch (error) {
        setEditError(error instanceof Error ? error.message : "The edit did not save.");
      } finally {
        release();
      }
    },
    async askTopic(topicId) {
      if (!hold()) return null;
      try {
        const result = await port.askTopic({ topicId });
        if (!result.ok) {
          setAskError((current) => ({ ...current, [topicId]: result.refusal.reason }));
          return null;
        }
        setAskError((current) => {
          const next = { ...current };
          delete next[topicId];
          return next;
        });
        const nextBrief = newerBrief(briefRef.current, result.value);
        setBrief(nextBrief);
        return result.value.questions.find((question) => question.topicId === topicId)?.id ?? null;
      } catch (error) {
        setAskError((current) => ({
          ...current,
          [topicId]: error instanceof Error ? error.message : "The question did not open.",
        }));
        return null;
      } finally {
        release();
      }
    },
    async accept(topicId, title) {
      if (!hold()) return;
      try {
        const before = briefRef.current;
        const suggestion = before.topics.find((topic) => topic.id === topicId)?.suggestion ?? null;
        const saved = confirmationCurrent(before, confirmation);
        const result =
          saved && suggestion !== null
            ? await port.saveBriefEdit({ sectionId: topicId, text: suggestion, baseRevision: before.revision })
            : await port.acceptSuggestion({ topicId, baseRevision: before.revision });
        if (!result.ok) {
          setAcceptError((current) => ({ ...current, [topicId]: result.refusal.reason }));
          return;
        }
        setAcceptError((current) => {
          const next = { ...current };
          delete next[topicId];
          return next;
        });
        setBrief((currentBrief) => newerBrief(currentBrief, result.value));
        setChange({ revision: result.value.revision, title });
        if (!saved) setLastUse({ topicId, title, revision: result.value.revision, base: before.revision, ticks });
        clearAcks();
      } catch (error) {
        setAcceptError((current) => ({
          ...current,
          [topicId]: error instanceof Error ? error.message : "The suggestion was not accepted.",
        }));
      } finally {
        release();
      }
    },
    async removeLabel(label) {
      if (!hold()) return;
      try {
        const result = await port.removeCauseLabel({ label, baseRevision: briefRef.current.revision });
        if (!result.ok) {
          setLabelError((current) => ({ ...current, [label]: result.refusal.reason }));
          return;
        }
        setLabelError((current) => {
          const next = { ...current };
          delete next[label];
          return next;
        });
        setBrief((currentBrief) => newerBrief(currentBrief, result.value));
        setChange({ revision: result.value.revision, title: TEXT.review.cause });
      } catch (error) {
        setLabelError((current) => ({
          ...current,
          [label]: error instanceof Error ? error.message : "The label was not removed.",
        }));
      } finally {
        release();
      }
    },
    async finish() {
      const latest = briefRef.current;
      const openNow = openForReview(latest);
      const tier = dataTierOf(latest);
      const ready = reviewGate({
        revision: latest.revision,
        openCount: openNow.length,
        ticks: { reviewedRevision, openGapsCount, data: dataAck },
        editing: editingId !== null,
        reading: files.some((file) => file.status.kind === "reading"),
        dataRequired: tier !== 0,
        missingKey: missingKeyTopics(latest).map((topic) => topic.title),
      });
      if (!ready.canFinish || !hold()) return;
      try {
        const result = await port.finish({
          revision: latest.revision,
          acks: {
            reviewed: true,
            openGaps: openNow.length > 0 ? openGapsCount === openNow.length : false,
            data: tier === 0 ? false : dataAck,
          },
        });
        if (!result.ok) {
          setFinishError(result.refusal.reason);
          return;
        }
        setConfirmation(result.value);
        setFinishError(null);
        setLastUse(null);
        setChange(null);
      } catch (error) {
        setFinishError(error instanceof Error ? error.message : "The planning chat did not finish.");
      } finally {
        release();
      }
    },
    async undoUse() {
      if (!use || !hold()) return;
      try {
        const result = await port.undoSuggestion({ topicId: use.topicId, revision: use.revision });
        if (!result.ok) {
          setAcceptError((current) => ({ ...current, [use.topicId]: result.refusal.reason }));
          return;
        }
        setBrief((currentBrief) => newerBrief(currentBrief, result.value));
        setChange(null);
        setLastUse(null);
        setReviewedRevision(use.ticks.reviewedRevision === use.base ? result.value.revision : null);
        setOpenGapsCount(use.ticks.openGapsCount);
        setDataAck(use.ticks.data);
      } finally {
        release();
      }
    },
    async publish() {
      const current = confirmation;
      if (!current || !hold()) return false;
      try {
        const result = await port.publish({ revision: current.revision });
        if (!result.ok) {
          setPublishError(result.refusal.reason);
          return false;
        }
        setPublished(true);
        setPublishError(null);
        return true;
      } finally {
        release();
      }
    },
  };
}
