import type {
  DesignScreen,
  ProjectIdentity,
  ReferenceFile,
  Requirement,
} from "../../../src/components/project-page/model";
import type { Person } from "../../../src/components/project-page/port";

export const PROJECT_PAGE_AS_OF = "2026-12-11T10:00:00Z";

export const PROJECT_PAGE_PEOPLE = {
  "ngo-admin": {
    name: "Dana Okonkwo",
    email: "dana@harborkitchen.org.uk",
    role: "Admin, Harbor Community Kitchen",
    account: { kind: "ngo", organisation: "Harbor Community Kitchen" },
  },
  volunteer: {
    name: "Maya Chen",
    email: "maya.chen@example.org",
    role: "Volunteer developer",
    account: { kind: "volunteer" },
  },
  "platform-admin": {
    name: "Sam Reid",
    email: "sam@ai4good.example",
    role: "ai4good team",
    account: { kind: "other" },
  },
  "no-role": {
    name: "Lee Park",
    email: "lee.park@example.org",
    role: "Volunteer developer",
    account: { kind: "volunteer" },
  },
  "other-ngo-admin": {
    name: "Ruth Adeyemi",
    email: "ruth@riversidefoodbank.org.uk",
    role: "Admin, Riverside Food Bank",
    account: { kind: "ngo", organisation: "Riverside Food Bank" },
  },
  "unassigned-volunteer": {
    name: "Tom Becker",
    email: "tom.becker@example.org",
    role: "Volunteer developer",
    account: { kind: "volunteer" },
  },
} as const satisfies Record<string, Person>;

export const PROJECT_PAGE_IDENTITY: Omit<ProjectIdentity, "volunteer" | "repoUrl"> = {
  title: "Volunteer shift scheduling",
  ngo: {
    name: "Harbor Community Kitchen",
    initials: "HC",
    country: "United Kingdom",
    vetted: true,
  },
  size: "Small tool · a few weeks of volunteer time",
  causes: ["Food security", "Homelessness"],
  need: {
    text: "About 60 volunteers cook and serve three evenings a week. Shifts are planned on a paper sheet and in a group chat, so some evenings have too few people and others too many. We want a simple way for volunteers to see open shifts, sign up, and get a reminder the day before.",
    postedAt: "2026-11-24T09:00:00Z",
    urgency: "soon",
  },
};

export const PROJECT_PAGE_VOLUNTEER = {
  name: "Maya Chen",
  github: "mayachen-dev",
  acceptedAt: "2026-12-02T15:00:00Z",
} as const;

export const PROJECT_PAGE_REPO = "https://github.com/ai4good-projects/volunteer-shift-scheduling";

export const PROJECT_PAGE_PRD = {
  topicsAgreed: 4,
  topicsTotal: 9,
  waiting: { count: 2, oldestAskedAt: "2026-12-09T08:30:00Z" },
  lastMoveAt: "2026-12-10T09:00:00Z",
  closedAt: "2026-12-09T16:00:00Z",
} as const;

export const PROJECT_PAGE_SCREENS: readonly DesignScreen[] = [
  {
    title: "Open shifts",
    step: "signed-off",
    remaking: false,
    lastEventAt: "2026-12-09T17:10:00Z",
  },
  {
    title: "Sign up for a shift",
    step: "signed-off",
    remaking: false,
    lastEventAt: "2026-12-09T18:05:00Z",
  },
  {
    title: "Swap a shift",
    step: "looks-right",
    remaking: false,
    lastEventAt: "2026-12-09T20:20:00Z",
  },
  {
    title: "My shifts",
    step: "looks-right",
    remaking: false,
    lastEventAt: "2026-12-10T15:20:00Z",
  },
  { title: "Set up a shift", step: "not-drafted", remaking: false, lastEventAt: null },
  {
    title: "Message a shift",
    step: "drafted",
    remaking: false,
    lastEventAt: "2026-12-09T20:45:00Z",
  },
];

export const PROJECT_PAGE_SCREENS_CHANGED: readonly DesignScreen[] = PROJECT_PAGE_SCREENS.map(
  (screen) =>
    screen.title === "Swap a shift"
      ? { ...screen, step: "drafted", remaking: true, lastEventAt: "2026-12-11T09:30:00Z" }
      : screen,
);

export const PROJECT_PAGE_BUILD_LAST_MOVE = "2026-12-11T08:15:00Z";

export const PROJECT_PAGE_DESIGN = {
  waiting: { count: 1, oldestAskedAt: "2026-12-10T14:00:00Z" },
} as const;

export const PROJECT_PAGE_REQUIREMENTS: readonly Requirement[] = [
  {
    title: "Volunteers see the open shifts for the next four weeks",
    priority: "must",
    status: "done",
  },
  {
    title: "A volunteer signs up for a shift, or cancels, in two taps",
    priority: "must",
    status: "in-progress",
  },
  {
    title: "Each shift shows how many people it still needs",
    priority: "must",
    status: "not-started",
  },
  {
    title: "Volunteers get a reminder the day before their shift",
    priority: "must",
    status: "not-started",
  },
  {
    title: "The kitchen coordinator sets how many people each shift needs",
    priority: "must",
    status: "not-started",
  },
  {
    title: "The coordinator sends a message to everyone on one shift",
    priority: "could",
    status: "not-started",
  },
];

export const PROJECT_PAGE_FILES: readonly ReferenceFile[] = [
  {
    id: "4c0d2a7e-5b1f-4e3a-9c6d-2f8b1e7a0001",
    name: "Current shift rota (sample).pdf",
    type: "PDF",
    sizeBytes: 240 * 1024,
    addedAt: "2026-11-28T11:00:00Z",
    description:
      "One month of the paper rota, names replaced with sample names. Shows the three evening shifts and how many people each had.",
  },
  {
    id: "4c0d2a7e-5b1f-4e3a-9c6d-2f8b1e7a0002",
    name: "Sign-up sheet photo.jpg",
    type: "Picture",
    sizeBytes: Math.round(1.1 * 1024 * 1024),
    addedAt: "2026-11-28T11:05:00Z",
    description:
      "Photo of the sheet on the kitchen wall where volunteers write their names, with the names covered.",
  },
];
