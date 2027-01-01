import type { UIMessage } from "ai";

export type SuggestedAnswer = { id: string; label: string; answer: string };

export type Importance = "needed" | "suggested" | "later";

export type DiscoveryUsage = {
  dailyLeft: number;
  dailyGrant: number;
  availableMicros: number;
  reservedMicros: number;
  /** This gate's paid allocation, and what it has settled, for the paid gauge. */
  allocationMicros: number;
  settledMicros: number;
  /** The hold one paid reply reserves. */
  holdMicros: number;
  /** The next UTC daily reset as an ISO instant, or null when the reset is unknown. */
  nextResetAt: string | null;
  nextReply: "free" | "paid" | "unavailable";
  spentTodayMicros?: number;
};

export type BriefSource =
  | { kind: "intake" }
  | { kind: "chat"; round: number }
  | { kind: "accepted-suggestion" }
  | { kind: "edit"; revision: number }
  | { kind: "file"; fileId: string; fileName: string };

export type BriefQuestion = {
  id: string;
  topicId: string;
  text: string;
  reason: string;
  options: SuggestedAnswer[];
  /** Exactly one option is Suggested. */
  suggestedId: string;
  importance: Importance;
  recommendation: string;
  uncertaintyHelp: string;
  askedInRound: number;
  files?: QuestionFile[];
};

export type QuestionFile = { fileId: string; fileName: string };

export type BriefTopic = {
  id: string;
  title: string;
  required: boolean;
  key: boolean;
  importance: Importance;
  /** Present from the start, so a review at zero coverage can show it. */
  why: string;
  suggestion: string | null;
  /** The question text shown as Coming next before it is asked. */
  plannedQuestion: string;
  state:
    | { kind: "open" }
    | { kind: "not-sure"; questionId: string; help: string; note?: string }
    | { kind: "agreed"; answer: string; source: BriefSource; answerMessageId: string | null };
  /** An earlier answer this topic depends on changed. The old answer stays visible. */
  needsReview?: boolean;
  reviewBecause?: string;
};

export type BriefSnapshot = {
  revision: number;
  need: { text: string; source: BriefSource };
  usersToday: { text: string; source: BriefSource } | null;
  successMeasure: { text: string; source: BriefSource } | null;
  topics: BriefTopic[];
  questions: BriefQuestion[];
  dataTier: { tier: 0 | 1 | 2; reason: string } | null;
  fit: { verdict: "fits" | "declined"; reason: string } | null;
  /** Zero to three. The NGO may remove one, never type one. */
  causeLabels: string[];
};

export type FileStatus =
  | { kind: "reading"; percent: number }
  | { kind: "ready"; facts: number }
  | { kind: "failed"; reason: string };

export type DiscoveryFile = {
  id: string;
  name: string;
  sizeBytes: number;
  status: FileStatus;
  tookFromIt: string | null;
};

export type Confirmation = {
  revision: number;
  approver: string;
  at: string;
  acceptedGaps: { topicId: string; title: string; importance: Importance; reason: string }[];
};

export type AboutFile = { fileId: string; fileName: string };

export type DiscoveryDataTypes = {
  /** A question the AI asks next, with its reason and suggested answers. One part per question. */
  question: {
    id: string;
    topicId: string;
    text: string;
    reason: string;
    suggestions: SuggestedAnswer[];
    suggestedId: string;
    importance: Importance;
    /** The approach the AI suggests, with its reason. The NGO still makes the decision. */
    recommendation: string;
    /** How the NGO can find the missing fact when the answer is "not sure". */
    uncertaintyHelp: string;
    files?: QuestionFile[];
  };
  /** The brief topics this reply saved from the NGO's answers. */
  filed: { topics: { id: string; title: string }[] };
  /** What this reply cost. */
  charge: { kind: "none" } | { kind: "free" } | { kind: "paid"; usageMicros: number; feeMicros: number };
  /** What the AI took from a file when its read ended. The only part of its message. */
  "file-report": AboutFile & { facts: string[] };
  "about-file": AboutFile;
  /** How this reply changed what the AI took from the file. `kept` counts the facts that did not change. */
  "file-corrected": AboutFile & { changed: string[]; removed: string[]; kept: number };
  /** Every required topic is agreed; the AI has stopped asking. */
  ready: { agreed: number; total: number };
  /** Usage after this reply. Sent transient: it updates the usage card, not the transcript. */
  usage: DiscoveryUsage;
  /** The brief after this reply. Sent transient: state, not transcript. */
  brief: BriefSnapshot;
};

export type DiscoveryUIMessage = UIMessage<never, DiscoveryDataTypes>;

export type DiscoveryState = {
  project: { title: string; organizationName: string; funded: boolean };
  transcript: DiscoveryUIMessage[];
  brief: BriefSnapshot;
  files: DiscoveryFile[];
  sampleDataAgreementNeeded: boolean;
  usage: DiscoveryUsage;
  confirmation: Confirmation | null;
  published?: boolean;
  publishedBrief?: BriefSnapshot;
  frozen?: { laterChanges: boolean; planReady: boolean } | null;
  /** The newest chat turn. The transcript holds its message only after the reply completed. */
  lastTurn?: { messageId: string; running: boolean } | null;
};

/** One structured answer. `choice` is a suggestion id, "custom", or "uncertain". */
export type DiscoveryAnswer = {
  questionId: string;
  choice: string;
  text: string;
  certain: boolean;
};

/** The request body beside the NGO's message. The charge is the mode the Send button showed. */
export type DiscoveryRequestBody = {
  organizationId: string;
  projectId: string;
  message: string;
  mode: "answer";
  expectedCharge: "free" | "paid";
  answers: DiscoveryAnswer[];
  /** Set when the message adds to or corrects what the AI took from this file. `answers` is then empty. */
  aboutFileId?: string;
};

/** A refusal arrives as an error whose message is this JSON, as the send route answers today. */
export type DiscoveryRefusal = { kind: string; reason: string };
