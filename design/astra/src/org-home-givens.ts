import type { BriefProgress, VolunteerWork } from "../../../src/components/org-home/model";

export const ORG_HOME_SCENARIOS = [
  "first-sign-in",
  "home-empty",
  "home-projects",
  "home-vetted",
  "home-published",
  "home-published-changed",
  "home-matched",
  "home-matched-handle",
  "home-matched-unpublished",
  "home-matched-changed",
  "home-requirements",
  "home-requirements-waiting",
  "home-requirements-unnamed",
  "home-screens",
] as const;
export type OrgHomeScenario = (typeof ORG_HOME_SCENARIOS)[number];

export type OrgHomePace = "test" | "demo";

export type OrgHomeMatch = Readonly<{ volunteer: string | null; work: VolunteerWork }>;

export type OrgHomeGiven = Readonly<{
  profileFinished: boolean;
  withProjects: boolean;
  vetted: boolean;
  brief?: BriefProgress;
  publishedBriefChanged?: boolean;
  match?: OrgHomeMatch;
  matchedUnpublished?: boolean;
  volunteerNameBlank?: boolean;
  secondMatch?: OrgHomeMatch;
}>;

const VETTED_WITH_PROJECTS = { profileFinished: true, withProjects: true, vetted: true } as const;
const MAYA = "Maya Lindqvist";

export const ORG_HOME_GIVEN = {
  "first-sign-in": { profileFinished: false, withProjects: false, vetted: false },
  "home-empty": { profileFinished: true, withProjects: false, vetted: false },
  "home-projects": { profileFinished: true, withProjects: true, vetted: false },
  "home-vetted": {
    ...VETTED_WITH_PROJECTS,
    secondMatch: { volunteer: MAYA, work: { kind: "screens" } },
  },
  "home-published": { profileFinished: true, withProjects: true, vetted: true, brief: "published" },
  "home-published-changed": { ...VETTED_WITH_PROJECTS, publishedBriefChanged: true },
  "home-matched": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: MAYA, work: { kind: "not-started" } },
  },
  "home-matched-handle": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: "meal-helper", work: { kind: "not-started" } },
    volunteerNameBlank: true,
  },
  "home-matched-unpublished": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: MAYA, work: { kind: "not-started" } },
    matchedUnpublished: true,
  },
  "home-matched-changed": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: MAYA, work: { kind: "brief-changed" } },
  },
  "home-requirements": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: MAYA, work: { kind: "writing", waiting: 0 } },
  },
  "home-requirements-waiting": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: MAYA, work: { kind: "writing", waiting: 2 } },
    secondMatch: { volunteer: MAYA, work: { kind: "screens" } },
  },
  "home-requirements-unnamed": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: null, work: { kind: "writing", waiting: 1 } },
  },
  "home-screens": {
    ...VETTED_WITH_PROJECTS,
    match: { volunteer: MAYA, work: { kind: "screens" } },
  },
} as const satisfies Record<OrgHomeScenario, OrgHomeGiven>;

export const ORG_HOME_SAVE_MS: Readonly<Record<OrgHomePace, number>> = { test: 600, demo: 900 };
