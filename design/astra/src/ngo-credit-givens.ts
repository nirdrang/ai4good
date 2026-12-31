import type { Credit, ProjectCredit } from "../../../src/components/ngo-credit/port";

export const CREDIT_SCENARIOS = [
  "normal",
  "none-donated",
  "none-donated-offline",
  "none-donated-offline-dropped",
  "none-donated-held",
  "held",
  "deleted",
  "deleted-late",
  "deleted-empty-late",
  "none-donated-deleted-late",
  "part-cent",
  "part-cent-held",
  "fails",
  "changed",
  "held-late",
  "lost-applied",
  "lost-dropped",
  "offline",
  "offline-dropped",
  "load-fails",
  "reread-late",
  "reread-fails",
  "reread-deleted",
  "fails-then-changed",
  "fails-then-offline",
  "no-projects",
  "no-credit",
] as const;
export type CreditScenario = (typeof CREDIT_SCENARIOS)[number];

export type FirstMove =
  | "answered"
  | "refused"
  | "other-moves-first"
  | "reply-starts-first"
  | "project-deleted-first"
  | "applied-answer-lost"
  | "lost-before-applied";

export type Reread = "answered" | "late" | "fails" | "changed" | "deleted";

export type CreditGiven = {
  readonly credit: Credit;
  readonly firstMove: FirstMove;
  readonly firstSettleFails: boolean;
  readonly firstReadFails: boolean;
  readonly reread: Reread;
};

export const CREDIT_MOVE_MS = { test: 300, demo: 900 } as const;

const DOLLAR = 1_000_000;

export const HELD_MICROS = 600_000;
const REPLY_COST_MICROS = 12_235;

function sample(input: {
  donated?: number;
  bought?: number;
  scheduling?: Partial<ProjectCredit>;
  mealCounts?: Partial<ProjectCredit>;
}): Credit {
  return {
    donatedMicros: input.donated ?? 180 * DOLLAR,
    boughtMicros: input.bought ?? 0,
    projects: [
      {
        id: "volunteer-scheduling",
        title: "Volunteer scheduling",
        leftMicros: 5 * DOLLAR,
        heldMicros: 0,
        deleted: false,
        ...input.scheduling,
      },
      {
        id: "weekly-meal-counts",
        title: "Weekly meal counts report",
        leftMicros: 0,
        heldMicros: 0,
        deleted: false,
        ...input.mealCounts,
      },
    ],
    drafts: ["Food donation log"],
  };
}

const NONE_DONATED = sample({
  donated: 0,
  scheduling: { leftMicros: 165 * DOLLAR },
  mealCounts: { leftMicros: 20 * DOLLAR },
});

const NORMAL: CreditGiven = {
  credit: sample({}),
  firstMove: "answered",
  firstSettleFails: false,
  firstReadFails: false,
  reread: "answered",
};

export const CREDIT_GIVEN: Readonly<Record<CreditScenario, CreditGiven>> = {
  normal: NORMAL,
  "none-donated": { ...NORMAL, credit: NONE_DONATED },
  "none-donated-offline": {
    ...NORMAL,
    credit: NONE_DONATED,
    firstMove: "applied-answer-lost",
    firstSettleFails: true,
  },
  "none-donated-offline-dropped": {
    ...NORMAL,
    credit: NONE_DONATED,
    firstMove: "lost-before-applied",
    firstSettleFails: true,
  },
  "none-donated-held": {
    ...NORMAL,
    credit: sample({ donated: 0, scheduling: { heldMicros: 5 * DOLLAR } }),
  },
  held: { ...NORMAL, credit: sample({ scheduling: { heldMicros: HELD_MICROS } }) },
  deleted: {
    ...NORMAL,
    credit: sample({ scheduling: { heldMicros: HELD_MICROS, deleted: true } }),
  },
  "deleted-late": {
    ...NORMAL,
    credit: sample({ mealCounts: { leftMicros: 20 * DOLLAR } }),
    firstMove: "project-deleted-first",
  },
  "deleted-empty-late": { ...NORMAL, firstMove: "project-deleted-first" },
  "none-donated-deleted-late": {
    ...NORMAL,
    credit: NONE_DONATED,
    firstMove: "project-deleted-first",
  },
  "part-cent": {
    ...NORMAL,
    credit: sample({ scheduling: { leftMicros: 5 * DOLLAR - REPLY_COST_MICROS } }),
  },
  "part-cent-held": {
    ...NORMAL,
    credit: sample({
      donated: 180 * DOLLAR + 9_999,
      bought: 12_897_765,
      scheduling: { heldMicros: HELD_MICROS + 9_999 },
      mealCounts: { leftMicros: 10_000, heldMicros: 5_000 },
    }),
  },
  fails: { ...NORMAL, firstMove: "refused" },
  changed: { ...NORMAL, firstMove: "other-moves-first" },
  "held-late": { ...NORMAL, firstMove: "reply-starts-first" },
  "lost-applied": { ...NORMAL, firstMove: "applied-answer-lost" },
  "lost-dropped": { ...NORMAL, firstMove: "lost-before-applied" },
  offline: { ...NORMAL, firstMove: "applied-answer-lost", firstSettleFails: true },
  "offline-dropped": { ...NORMAL, firstMove: "lost-before-applied", firstSettleFails: true },
  "load-fails": { ...NORMAL, firstReadFails: true },
  "reread-late": { ...NORMAL, reread: "late" },
  "reread-fails": { ...NORMAL, reread: "fails" },
  "reread-deleted": {
    ...NORMAL,
    credit: sample({ mealCounts: { leftMicros: 20 * DOLLAR } }),
    reread: "deleted",
  },
  "fails-then-changed": { ...NORMAL, firstMove: "refused", reread: "changed" },
  "fails-then-offline": { ...NORMAL, firstMove: "refused", reread: "fails" },
  "no-projects": { ...NORMAL, credit: { ...sample({}), projects: [] } },
  "no-credit": { ...NORMAL, credit: sample({ donated: 0, scheduling: { leftMicros: 0 } }) },
};
