import type { MemoryLine, ThreadStatus } from "../../../../src/components/coordinator/port";

export type Who = "AI" | "Priya" | "Maya";

export type ThreadLine = {
  readonly who: Who;
  readonly text: string;
  readonly out?: string;
  readonly own?: true;
};

export type BaseThread = {
  readonly id: string;
  readonly title: string;
  readonly item: string;
  readonly pm: string;
  readonly goal: string;
  readonly used: number;
  readonly budget: number;
  readonly byCoordinator?: boolean;
  readonly pr?: number;
};

export type AskState = "open" | "answered" | "used" | "withdrawn";

export type Ask = {
  readonly id: string;
  readonly tid: string;
  readonly ago: string;
  readonly blocks: string;
  readonly q: string;
  readonly opts: readonly string[];
  readonly rec: number;
  readonly pick: number | null;
  readonly note: string;
  readonly own?: string;
  readonly state: AskState;
  readonly answerText?: string;
  readonly before?: {
    readonly pick: number | null;
    readonly note: string;
    readonly own?: string;
  } | null;
};

export type ChatKind = "me" | "ai" | "maya" | "aiMaya" | "event" | "mem";

export type ChatLine = { readonly k: ChatKind; readonly text: string };

export type Suggestion = {
  readonly id: string;
  readonly title: string;
  readonly state: "open" | "accepted" | "dismissed";
  readonly by?: "Maya";
  readonly tid?: string;
};

export type PendKind = "ask" | "sug" | "pause" | "all" | "note" | "chg" | "dec" | "send" | "review";

export type Pend = {
  readonly where: string;
  readonly kind: PendKind;
  readonly q?: string;
  readonly title?: string;
  readonly lab?: string;
  readonly was?: ThreadStatus;
  readonly dec?: string;
  readonly msg?: { readonly kind: "remind" | "tell"; readonly ref: string; readonly words: string };
};

export type EventTag = "start" | "move" | "ask" | "file" | "check";

export type LogEvent = readonly [EventTag, string, string, string | null];

export type PushLogRow = readonly [string, EventTag, string, string, string | null];

export type Handoff = "auto" | "ask" | "off";

export type MayaKind = "remind" | "post" | "invite" | "accept" | "tell";

export type MayaMsg = {
  readonly id: string;
  readonly kind: MayaKind;
  readonly ref: string;
  readonly asked: string;
  readonly exception: boolean;
  readonly sent: string | null;
};

export type ServerState = {
  readonly status: Readonly<Record<string, ThreadStatus>>;
  readonly decision: string;
  readonly paused: Readonly<Record<string, boolean>>;
  readonly chat: readonly ChatLine[];
  readonly extra: readonly BaseThread[];
  readonly tlog: Readonly<Record<string, readonly ThreadLine[]>>;
  readonly asks: readonly Ask[];
  readonly handoff: Handoff;
  readonly rules: readonly MemoryLine[];
  readonly facts: readonly MemoryLine[];
  readonly suggestions: readonly Suggestion[];
  readonly step: Readonly<Record<string, number>>;
  readonly outbox: readonly MayaMsg[];
  readonly mayaAsks: readonly { readonly tid: string; readonly text: string }[];
  readonly mayaAskDone: Readonly<Record<number, "added">>;
  readonly pend: Pend | null;
  readonly mayaOk: string | null;
  readonly mayaOffer: { readonly kind: "question" | "request"; readonly text: string } | null;
  readonly log: readonly LogEvent[];
  readonly pushLog: readonly PushLogRow[];
  readonly fresh: boolean;
};

export type Scenario = "away" | "push";

export const PROJECT = {
  organization: "Harbor Community Kitchen",
  name: "Volunteer scheduling",
  volunteer: "Priya",
  ngo: "Maya",
} as const;

export const BASE: Readonly<Record<string, BaseThread>> = {
  t1: {
    id: "t1",
    title: "Shift sign-up form",
    item: "D-4",
    pm: "R-1 Volunteers sign up for shifts",
    goal: "A volunteer picks open shifts and signs up in under a minute.",
    used: 1.84,
    budget: 3,
  },
  t2: {
    id: "t2",
    title: "Reminder emails",
    item: "D-6",
    pm: "R-2 Reminders before a shift",
    goal: "Each volunteer gets an email 24 hours before a shift.",
    used: 0.92,
    budget: 3,
  },
  t3: {
    id: "t3",
    title: "Who is coming page",
    item: "D-8",
    pm: "R-3 Coordinator sees who is coming",
    goal: "The kitchen coordinator sees each shift and who signed up.",
    used: 2.1,
    budget: 2.5,
    pr: 12,
  },
  t4: {
    id: "t4",
    title: "Shift roles",
    item: "D-5",
    pm: "R-1 Volunteers sign up for shifts",
    goal: "Volunteers sign up for a role, not only a time.",
    used: 0.4,
    budget: 2,
  },
  t5: {
    id: "t5",
    title: "Google sign-in",
    item: "D-2",
    pm: "R-4 Sign in",
    goal: "Volunteers sign in with Google.",
    used: 1.2,
    budget: 2,
    pr: 9,
  },
};

export const HOURS_EXPORT: BaseThread = {
  id: "t6",
  title: "Hours export",
  item: "D-9",
  pm: "R-5 Export hours for grant reports",
  goal: "The kitchen coordinator downloads volunteer hours as a spreadsheet for grant reports.",
  used: 0,
  budget: 2,
  byCoordinator: true,
};

export const STEPS: Readonly<Record<string, readonly string[]>> = {
  t1: [
    "Read the requirement and acceptance checks",
    "Build the shift list",
    "Handle overlapping shifts",
    "Open a pull request",
  ],
  t2: [
    "Pick the email sender",
    "Write the email text",
    "Schedule sends 24 hours ahead",
    "Test with sample shifts",
    "Open a pull request",
  ],
  t3: ["Shift list by day", "Names per shift", "Open a pull request", "Priya reviews and merges"],
  t4: [
    "Read the requirement",
    "Ask Maya how roles work",
    "Add roles to sign-up",
    "Open a pull request",
  ],
  t5: ["Google sign-in", "Pull request merged"],
};

export const DEFAULT_STEPS = [
  "Read the board item and its checks",
  "Build it",
  "Open a pull request",
];

export const DONE_STEPS: Readonly<Record<string, number>> = { t1: 2, t2: 2, t3: 3, t4: 1, t5: 2 };

export const THREAD_LOGS: Readonly<Record<string, readonly string[]>> = {
  t1: [
    "Dec 10 20:16 · Read requirement R-1 and its 6 acceptance checks. Plan: shift list, sign-up button, overlap rule, pull request.",
    "Dec 10 21:02 · ✓ Shift list built from the sample shifts, with tests for empty days.",
    "Today 06:40 · I found two shifts that overlap for the same volunteer. The requirement does not say what to do, so I paused and asked your coordinator.",
  ],
  t2: [
    "Dec 10 21:52 · Started after Google sign-in merged. Read requirement R-2.",
    "Dec 11 22:10 · ✓ Emails go through the platform sender, written in plain words.",
    "Today 05:30 · ✓ Step 2 done: email text approved by the tests. Now scheduling the send 24 hours before each shift.",
  ],
  t3: [
    "Dec 10 20:17 · Read requirement R-3. The kitchen coordinator needs each shift with names.",
    "Dec 11 17:05 · ✓ The page lists each shift by day with who signed up. Checked on a phone screen too.",
    "Yesterday 18:02 · ✓ Opened pull request #12 with a preview. 4 of 4 checks green. Ready for your review.",
  ],
  t4: [
    "The requirement does not say whether volunteers pick a role. Only Maya knows how the kitchen works.",
    'Priya posted this to Maya: "When a volunteer signs up, do they pick a role (cook, driver, server), or does the coordinator assign it later?" I wait for her answer. Nothing is spent while I wait.',
  ],
  t5: ["Google sign-in works and the pull request is merged."],
};

export const NGO_THREAD_LOGS: Readonly<Record<string, readonly string[]>> = {
  t2: [
    "Dec 10 21:52 · I started on the reminder emails.",
    "Dec 11 22:10 · ✓ Emails go out in plain words, in the kitchen’s name.",
    "Today 05:30 · ✓ The email text is ready. Now I set each email to go out 24 hours before its shift.",
  ],
};

export const PREVIEWS: Readonly<Record<string, readonly [string, string]>> = {
  t1: ["Paused: two shifts overlap for one volunteer. Your call.", "06:40"],
  t2: ["Finished step 2 of 5. Now scheduling the sends.", "1h"],
  t3: ["Pull request #12 is ready with a preview.", "yest"],
  t4: ["Asked Maya how roles are picked at sign-up.", "2d"],
  t5: ["Merged. Volunteers sign in with Google.", "Dec 10"],
  t6: ["Started during your push. Reading the board item.", "06:12"],
};

export const PREVIEW_SEEDED: Readonly<Record<string, number>> = { t2: 2, t6: 1 };

export const OUTPUTS: Readonly<Record<string, readonly string[]>> = {
  t3: ["Pull request #12: Who is coming page", "Preview of the page"],
  t5: ["Pull request #9 (merged)"],
};

export const OUTPUT_COUNT: Readonly<Record<string, number>> = { t3: 2, t5: 1 };

export const ASK_DRAFT =
  "If a volunteer signs up for two shifts that overlap in time, should we stop them, warn them, or let it through?";

export const ASK_DRAFT_CHOICES = ["Stop them", "Warn them, then let them choose", "Let it through"];

export const DECISION = {
  q: "Two shifts overlap for the same volunteer. What should the sign-up form do?",
  why: "volunteers often sign up for back-to-back shifts by mistake, but some really do two roles. A warning keeps both cases working.",
  options: [
    ["Block the second sign-up", "Uses a few credits. Some real two-role volunteers get stuck."],
    ["Warn, then let the volunteer choose", "Uses a few credits. Handles both cases."],
    ["Allow it with no warning", "No extra credits. Mistakes reach the kitchen coordinator."],
  ] as const,
};

export const CREDITS = { total: 40, settled: 11.42, maxUsed: 4.96 };

export function initialState(scenario: Scenario): ServerState {
  const away: ServerState = {
    status: { t1: "you", t2: "working", t3: "review", t4: "ngo", t5: "done", t6: "working" },
    decision: "",
    paused: {},
    chat: [],
    extra: [HOURS_EXPORT],
    tlog: {
      t2: [
        {
          who: "Maya",
          text: "Could the reminder also go by WhatsApp? Many of our volunteers do not read email.",
        },
        {
          who: "AI",
          text: "Good point, Maya. Email is in the plan now. WhatsApp needs a paid messaging service, so I have asked Priya whether to add it as a new item.",
        },
      ],
      t6: [
        {
          who: "AI",
          text: "Started by your coordinator at 06:12 during your push: you accepted R-5 yesterday, I filed D-9 under it, and nothing blocks it. Reading the item and its checks now.",
        },
      ],
    },
    asks: [
      {
        id: "a1",
        tid: "t4",
        ago: "2 days ago",
        blocks: "choosing roles at sign-up",
        q: "When a volunteer signs up, do they pick a role (cook, driver, server), or does the coordinator assign it later?",
        opts: [
          "They pick a role when they sign up",
          "The coordinator assigns roles later",
          "Both: they pick, and the coordinator can change it",
        ],
        rec: 2,
        pick: null,
        note: "",
        state: "open",
      },
    ],
    handoff: "auto",
    rules: [
      { text: "Give every item and pull request a short name I can read", when: "Dec 3" },
      { text: "Bring every thread question with your suggestion", when: "Dec 3" },
      { text: "Never message Maya after 20:00", when: "Dec 11" },
    ],
    facts: [
      {
        when: "Dec 10",
        text: 'Maya decided volunteers sign in with Google only (her words: "no passwords please").',
      },
      { when: "Dec 10", text: "Pull request #9, Google sign-in, merged." },
      { when: "Dec 12", text: "Pull request #12, who is coming page, waits for your review." },
      {
        when: "Dec 12",
        text: "Sample shifts come from the kitchen paper rota (inferred from Maya file, not confirmed).",
      },
    ],
    suggestions: [],
    step: {},
    outbox: [
      { id: "m1", kind: "invite", ref: "t2", asked: "Dec 11", exception: false, sent: "Dec 11" },
    ],
    mayaAsks: [{ tid: "t2", text: "Could the reminder also go by WhatsApp?" }],
    mayaAskDone: {},
    pend: null,
    mayaOk: null,
    mayaOffer: null,
    log: [],
    pushLog: [],
    fresh: false,
  };
  if (scenario === "away") return away;
  const status = Object.fromEntries(Object.entries(away.status).filter(([id]) => id !== "t6"));
  const tlog = Object.fromEntries(Object.entries(away.tlog).filter(([id]) => id !== "t6"));
  return { ...away, fresh: true, handoff: "off", extra: [], status, tlog, pushLog: [] };
}
