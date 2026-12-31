export type Viewer = "volunteer" | "ngo";

export type ThreadId = string;

export type View =
  | "chat"
  | "threads"
  | "thread"
  | "overview"
  | "questions"
  | "memory"
  | "credits"
  | "pm"
  | "dev"
  | "ngoHome";

export type ThreadStatus = "you" | "ngo" | "answered" | "working" | "review" | "done" | "stopped";

export type ThreadState = ThreadStatus | "paused";

export type PushState = "on" | "paused" | "off";

export type Place = "chat" | ThreadId;

export type Speaker = "volunteer" | "ngo" | "coordinator";

export type LogTag = "start" | "move" | "ask" | "file" | "check";

export type Tone = "progress" | "waiting" | "coordinator" | "muted";

export type CreditLevel = "green" | "yellow" | "red";

export type MemoryList = "facts" | "rules";

export type MemoryLine = { readonly text: string; readonly when: string };

export type Command =
  | { readonly type: "push"; readonly on: boolean; readonly from: "header" | "card" | "memory" }
  | { readonly type: "running-threads"; readonly action: "pause" | "resume" }
  | { readonly type: "everything"; readonly action: "pause" | "resume" }
  | { readonly type: "thread-pause"; readonly tid: ThreadId; readonly paused: boolean }
  | { readonly type: "stop"; readonly tid: ThreadId }
  | { readonly type: "merge"; readonly tid: ThreadId }
  | { readonly type: "decide"; readonly option: string }
  | { readonly type: "use-answer"; readonly tid: ThreadId }
  | {
      readonly type: "say";
      readonly place: Place;
      readonly text: string;
      readonly about?: string;
      readonly confirming?: "stop" | "merge";
    }
  | { readonly type: "check"; readonly answer: "yes" | "no"; readonly choice?: string }
  | { readonly type: "pull"; readonly item: string; readonly title: string }
  | { readonly type: "invite"; readonly tid: ThreadId }
  | { readonly type: "ask-ngo"; readonly text: string }
  | { readonly type: "remind" }
  | { readonly type: "mark-read"; readonly askId: string }
  | { readonly type: "add-idea"; readonly index: number }
  | { readonly type: "suggestion"; readonly id: string; readonly action: "accept" | "dismiss" }
  | { readonly type: "memory-add"; readonly text: string }
  | {
      readonly type: "memory-edit";
      readonly list: MemoryList;
      readonly index: number;
      readonly text: string;
    }
  | { readonly type: "memory-remove"; readonly list: MemoryList; readonly index: number }
  | {
      readonly type: "memory-restore";
      readonly list: MemoryList;
      readonly index: number;
      readonly line: MemoryLine;
    }
  | {
      readonly type: "ngo-answer";
      readonly askId: string;
      readonly pick: number;
      readonly words: string;
    }
  | { readonly type: "ngo-change"; readonly askId: string }
  | { readonly type: "ngo-keep"; readonly askId: string };

export type Destination = {
  readonly view: View;
  readonly tid?: ThreadId;
  readonly focus?: "ask" | "merge";
  readonly highlight?: readonly string[];
  readonly about?: string;
};

export type Action =
  | { readonly kind: "command"; readonly command: Command }
  | { readonly kind: "open"; readonly to: Destination };

export type ThreadRef = { readonly id: ThreadId; readonly title: string };

export type Step = { readonly label: string; readonly state: "done" | "now" | "wait" | "todo" };

export type Message = {
  readonly from: Speaker;
  readonly text: string;
  readonly when?: string;
};

export type PullRequest = {
  readonly number: number;
  readonly state: "open" | "merged";
  readonly checks?: string;
};

export type Thread = {
  readonly id: ThreadId;
  readonly title: string;
  readonly item: string;
  readonly requirement: string;
  readonly goal: string;
  readonly status: ThreadStatus;
  readonly paused: boolean;
  readonly state: ThreadState;
  readonly group: ThreadState;
  readonly statusLabel: string;
  readonly steps: readonly Step[];
  readonly doneSteps: number;
  readonly pr: PullRequest | null;
  readonly outputs: readonly string[];
  readonly outputCount: number;
  readonly messages: readonly Message[];
  readonly preview: { readonly text: string; readonly when: string };
  readonly needsVolunteer: boolean;
  readonly byCoordinator: boolean;
  readonly invited: boolean;
  readonly crumb: string;
  readonly brief: {
    readonly title: string;
    readonly when: string;
    readonly rows: readonly { readonly label: string; readonly text: string }[];
  };
  readonly origin: string;
  readonly outputsTitle: string;
  readonly canControl: boolean;
  readonly canStopInReview: boolean;
  readonly canInvite: boolean;
  readonly canMerge: boolean;
  readonly canSteer: boolean;
  readonly endedText: string | null;
  readonly ngoAnswer: { readonly question: string; readonly answer: string } | null;
  readonly showDecision: boolean;
  readonly searchText: string;
};

export type Decision = {
  readonly tid: ThreadId;
  readonly question: string;
  readonly why: string;
  readonly open: boolean;
  readonly result: string;
  readonly options: readonly {
    readonly label: string;
    readonly cost: string;
    readonly recommended: boolean;
  }[];
  readonly draft: string;
  readonly draftChoices: readonly string[];
};

export type LogRow = {
  readonly time: string;
  readonly tag: LogTag;
  readonly label: string;
  readonly text: string;
  readonly thread: ThreadRef | null;
};

export type Push = {
  readonly state: PushState;
  readonly running: readonly ThreadRef[];
  readonly pausedByHand: readonly ThreadRef[];
  readonly rows: readonly LogRow[];
  readonly next: string;
  readonly all: { readonly label: string; readonly action: "pause" | "resume" } | null;
};

export type PlanItem = {
  readonly key: string;
  readonly title: string;
  readonly sub: string;
  readonly cta: string | null;
  readonly primary: boolean;
  readonly action: Action | null;
  readonly done: boolean;
};

export type Plan = {
  readonly items: readonly PlanItem[];
  readonly pushLine: string;
  readonly creditsLine: string;
};

export type RichPart =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "thread"; readonly tid: ThreadId; readonly label: string }
  | { readonly kind: "memory" }
  | { readonly kind: "questions" };

export type ChatEntry =
  | { readonly kind: "day"; readonly text: string }
  | { readonly kind: "event"; readonly text: string }
  | { readonly kind: "message"; readonly from: Speaker; readonly parts: readonly RichPart[] }
  | {
      readonly kind: "thread";
      readonly tid: ThreadId;
      readonly title: string;
      readonly statusLabel: string;
      readonly state: ThreadState;
      readonly text: string;
    }
  | { readonly kind: "actions" }
  | { readonly kind: "decision" };

export type ChatAction = {
  readonly key: "remind" | "pull" | "review";
  readonly label: string;
  readonly action: Action;
  readonly disabled: boolean;
};

export type Chat = {
  readonly welcome: readonly RichPart[];
  readonly history: readonly ChatEntry[];
  readonly feed: readonly ChatEntry[];
  readonly actions: readonly ChatAction[];
};

export type TypedCheck = {
  readonly place: Place;
  readonly text: string;
  readonly yesLabel: string;
  readonly choices: readonly string[];
};

export type Delivery = { readonly audience: string; readonly when: string };

export type Outgoing = Delivery & { readonly words: string };

export type Outbox = {
  readonly remind: Outgoing | null;
  readonly post: Delivery | null;
  readonly invite: Readonly<Record<ThreadId, Outgoing>>;
  readonly accept: Readonly<Record<string, Outgoing>>;
};

export type OverviewGroup = {
  readonly key: "you" | "ngo" | "working" | "paused" | "review" | "ended";
  readonly label: string;
  readonly items: readonly {
    readonly tid: ThreadId;
    readonly title: string;
    readonly sub: string;
  }[];
};

export type QuestionRow = {
  readonly key: string;
  readonly thread: ThreadRef | null;
  readonly meta: string;
  readonly question: string;
  readonly answer: string | null;
  readonly note: string | null;
  readonly act: { readonly label: string; readonly action: Action } | null;
  readonly suggestion: string | null;
  readonly chatTopic: string;
};

export type QuestionGroup = {
  readonly key: "you" | "ngo" | "settled";
  readonly label: string;
  readonly rows: readonly QuestionRow[];
};

export type Memory = {
  readonly facts: readonly MemoryLine[];
  readonly rules: readonly MemoryLine[];
  readonly pushNote: string;
  readonly handoff: readonly {
    readonly key: "auto" | "ask";
    readonly label: string;
    readonly on: boolean;
  }[];
  readonly openAsks: readonly string[];
};

export type Credits = {
  readonly level: CreditLevel;
  readonly leftPercent: number;
  readonly label: string;
  readonly sub: string;
  readonly whoWarned: string;
  readonly rows: readonly {
    readonly title: string;
    readonly state: string;
    readonly share: string;
    readonly action: Action | null;
  }[];
};

export type BoardCard = {
  readonly id: string;
  readonly tag: string;
  readonly title: string;
  readonly sub: string;
  readonly note: { readonly text: string; readonly tone: Tone } | null;
  readonly link: { readonly label: string; readonly tone: Tone; readonly action: Action } | null;
  readonly pull: Command | null;
  readonly suggestion: { readonly id: string; readonly open: boolean } | null;
};

export type Board = {
  readonly title: string;
  readonly sub: string;
  readonly columns: readonly { readonly label: string; readonly cards: readonly BoardCard[] }[];
};

export type NgoAsk = {
  readonly id: string;
  readonly tid: ThreadId;
  readonly ago: string;
  readonly blocks: string;
  readonly question: string;
  readonly options: readonly string[];
  readonly recommended: number;
  readonly pick: number | null;
  readonly note: string;
  readonly own: string;
  readonly reminded: boolean;
  readonly changing: boolean;
  readonly canOpenThread: boolean;
  readonly chatTopic: string;
};

export type NgoSent = {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly used: boolean;
};

export type Progress = {
  readonly percent: number;
  readonly doneSteps: number;
  readonly totalSteps: number;
  readonly requests: number;
  readonly parts: number;
  readonly widths: { readonly done: number; readonly building: number; readonly waiting: number };
  readonly counts: {
    readonly done: number;
    readonly building: number;
    readonly waiting: number;
    readonly notStarted: number;
  };
  readonly questionsForNgo: number;
  readonly questionsForVolunteer: number;
  readonly setOn: string;
  readonly lastWeekLabel: string;
  readonly lastWeek: number;
  readonly thisWeek: number;
  readonly paceLine: string;
};

export type Ngo = {
  readonly asks: readonly NgoAsk[];
  readonly sent: readonly NgoSent[];
  readonly invites: readonly ThreadRef[];
  readonly weekly: readonly string[];
  readonly progress: Progress;
};

export type Badges = {
  readonly chat: number;
  readonly overview: number;
  readonly questions: number;
  readonly ngoHome: number;
};

export type Effect = {
  readonly open?: Destination;
  readonly confirm?: "stop" | "merge" | null;
  readonly askDraft?: boolean;
};

export type CoordinatorWorld = {
  readonly viewer: Viewer;
  readonly project: {
    readonly organization: string;
    readonly name: string;
    readonly volunteer: string;
    readonly ngo: string;
  };
  readonly fresh: boolean;
  readonly push: Push;
  readonly plan: Plan;
  readonly decision: Decision;
  readonly threads: readonly Thread[];
  readonly chat: Chat;
  readonly check: TypedCheck | null;
  readonly outbox: Outbox;
  readonly overview: readonly OverviewGroup[];
  readonly questions: readonly QuestionGroup[];
  readonly memory: Memory;
  readonly credits: Credits;
  readonly pm: Board;
  readonly dev: Board;
  readonly ngo: Ngo;
  readonly badges: Badges;
  readonly effect: Effect | null;
};

export type CoordinatorPort = {
  load(viewer: Viewer): Promise<CoordinatorWorld>;
  act(viewer: Viewer, command: Command): Promise<CoordinatorWorld>;
};
