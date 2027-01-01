/** The Givens a screen test may ask for, and how the fixture reports its model calls.
 * The fixture shell builds each Given in memory. No imports: the acceptance tests compile this file. */

const QUESTIONS = {
  priority: "What should improve first?",
  booking: "Who should book volunteers into shifts?",
} as const;

export const SCENARIOS = [
  "first-reply",
  "first-reply-three-files",
  "mid-interview",
  "mid-interview-paid",
  "three-files-unfunded",
  "three-files-funded",
  "finish-open",
  "finish-tier-0",
  "finish-tier-2",
  "daily-empty",
  "confirmed-tier-2",
  "confirmed-tier-1",
  "confirmed-unvetted",
  "plan-started",
  "plan-starting",
  "ai-down-opening",
  "ai-down-review",
  "ai-down-reply",
  "ai-unusable-opening",
  "ai-unusable-review",
  "ai-unusable-reply",
  "reply-cut",
  "load-fails",
  "load-fails-review",
  "not-yours",
  "wrong-link",
] as const;
export type ScreenScenario = (typeof SCENARIOS)[number];

export type Start = "chat" | "review";
export type Pace = "test" | "demo" | "slow";

const INTERVIEW = {
  start: "chat" as Start,
  agreed: [
    { title: "Main priority", question: QUESTIONS.priority, answer: "Less coordination time" },
    { title: "Who books shifts", question: QUESTIONS.booking, answer: "Volunteers book themselves" },
  ],
  notSure: {
    title: "Success measure",
    question: "What weekly scheduling time would count as success?",
  },
  open: [
    {
      title: "Maintenance owner",
      question: "Who will look after the tool?",
      suggested: "Our operations lead",
      other: "Our coordinators",
    },
    {
      title: "Information handled",
      question: "What volunteer information will the tool keep?",
      suggested: "Name and phone only",
      other: "Name, phone and email",
    },
  ],
  next: {
    title: "Booking rules",
    question: "Which booking rules should the tool enforce?",
  },
} as const;

const FINISH_NEED =
  "Harbor Community Kitchen runs three kitchens with 45 volunteers. Scheduling shifts takes the coordinators about four and a half hours a week, by phone and on a spreadsheet. We need a simple way for volunteers to book their own shifts, and for coordinators to book shifts for volunteers who call.";

const FINISH_USERS =
  "Volunteers call or text a coordinator to take a shift. Many are over 60, and some have no smartphone.\nCoordinators keep the rota in a spreadsheet and phone volunteers to fill empty shifts, mostly on Sundays.\nThe operations lead manages access to our other tools.";

const FINISH_OPEN = {
  start: "review" as Start,
  revision: 6,
  need: FINISH_NEED,
  users: FINISH_USERS,
  edit: "Volunteers book shifts themselves, and coordinators still take phone calls.",
  agreed: [
    { title: "Main priority", answer: "Less coordination time" },
    { title: "Who books shifts", answer: "Volunteers book themselves" },
    { title: "Maintenance owner", answer: "Our operations lead" },
    { title: "Information handled", answer: "Name and phone only" },
  ],
  open: [
    {
      title: "Booking rules",
      question: "Which booking rules should the tool enforce?",
      why: "The tool needs limits once volunteers book themselves.",
      suggested: "Weekly shift limit",
    },
    {
      title: "Success measure",
      question: "What weekly scheduling time would count as success?",
      why: "You can use this target to check whether the first version helps.",
      suggested: "Two hours a week",
    },
  ],
  label: "food security",
  files: [
    { name: "volunteer-rota.pdf", facts: ["38 volunteers booked at least one shift.", "Shifts are 4 hours long."] },
  ],
} as const;

const CONFIRMED = {
  start: "review" as Start,
  revision: 6,
  need: FINISH_NEED,
  users: FINISH_USERS,
  success: "Scheduling takes two hours a week, down from four and a half.",
  successRound: 4,
  agreed: [
    { title: "Main priority", answer: "Less coordination time", round: 2 },
    { title: "Who books shifts", answer: "Volunteers book themselves", round: 3 },
    { title: "Maintenance owner", answer: "Our operations lead", round: 5 },
  ],
  open: [
    {
      title: "Information handled",
      why: "This decides which volunteer details the tool keeps, and how carefully they must be protected.",
      importance: "needed" as const,
    },
    {
      title: "Booking rules",
      why: "Without a limit, one volunteer can take every shift.",
      importance: "suggested" as const,
    },
  ],
  files: [
    { name: "volunteer-rota.pdf", facts: ["38 volunteers booked at least one shift.", "Shifts are 4 hours long."] },
  ],
} as const;

export const GIVEN = {
  "first-reply": {
    start: "chat" as Start,
    questions: QUESTIONS,
    suggested: "Less coordination time",
    filePhrase: "files that show how you work today",
    fileKinds: ["rota", "sign-up sheet", "volunteer rules"],
    fileFormat: "as a PDF or a picture",
  },
  "first-reply-three-files": {
    start: "chat" as Start,
    questions: QUESTIONS,
    files: ["volunteer-rota.pdf", "sunday-gaps.pdf", "kitchen-rules.pdf"] as const,
  },
  "mid-interview": INTERVIEW,
  "mid-interview-paid": INTERVIEW,
  "three-files-unfunded": {
    start: "chat" as Start,
    files: ["volunteer-rota.pdf", "sunday-gaps.pdf", "kitchen-rules.pdf"] as const,
    funded: false,
  },
  "three-files-funded": {
    start: "chat" as Start,
    files: ["volunteer-rota.pdf", "sunday-gaps.pdf", "kitchen-rules.pdf"] as const,
    funded: true,
  },
  "finish-open": FINISH_OPEN,
  "finish-tier-0": FINISH_OPEN,
  "finish-tier-2": FINISH_OPEN,
  "daily-empty": { start: "chat" as Start },
  "confirmed-tier-2": {
    ...CONFIRMED,
    tier: 2 as const,
    labels: ["food security", "community meals"] as const,
  },
  "confirmed-tier-1": {
    ...CONFIRMED,
    tier: 1 as const,
    labels: [] as const,
  },
  "confirmed-unvetted": {
    ...CONFIRMED,
    tier: 1 as const,
    labels: [] as const,
  },
  "plan-started": {
    ...CONFIRMED,
    tier: 1 as const,
    labels: [] as const,
  },
  "plan-starting": {
    ...CONFIRMED,
    tier: 1 as const,
    labels: [] as const,
  },
  "ai-down-opening": { start: "chat" as Start },
  "ai-down-review": { start: "review" as Start },
  "ai-down-reply": INTERVIEW,
  "reply-cut": INTERVIEW,
  "ai-unusable-opening": { start: "chat" as Start },
  "ai-unusable-review": { start: "review" as Start },
  "ai-unusable-reply": { ...INTERVIEW, files: ["volunteer-rota.pdf", "sunday-gaps.pdf"] as const },
  "load-fails": { start: "chat" as Start },
  "load-fails-review": { start: "review" as Start },
  "not-yours": { start: "chat" as Start },
  "wrong-link": { start: "chat" as Start },
} as const satisfies Record<ScreenScenario, { start: Start } & Record<string, unknown>>;

export const SAMPLE_PROJECT = { title: "Volunteer scheduling", organizationName: "Harbor Community Kitchen" } as const;

export const SAMPLE_ACCOUNT = { name: "Dana Okonkwo (sample account)", email: "dana@harborkitchen.org.uk" } as const;

/** The fixture calls this, when it exists, once per model call it stands in for.
 * The screen test installs it with exposeFunction. Nothing in src/ calls it. */
export const MODEL_CALL_PROBE = "atFixtureModelCall";
export type ModelCall = "chat-turn" | "file-read";
