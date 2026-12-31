import type { BriefProgress } from "../../../src/components/org-home/model";

export const ORG_HOME_SCENARIOS = [
  "first-sign-in",
  "home-empty",
  "home-projects",
  "home-vetted",
  "home-published",
  "home-matched",
] as const;
export type OrgHomeScenario = (typeof ORG_HOME_SCENARIOS)[number];

export type OrgHomePace = "test" | "demo";

export type OrgHomeGiven = Readonly<{
  profileFinished: boolean;
  withProjects: boolean;
  vetted: boolean;
  brief?: BriefProgress;
}>;

export const ORG_HOME_GIVEN = {
  "first-sign-in": { profileFinished: false, withProjects: false, vetted: false },
  "home-empty": { profileFinished: true, withProjects: false, vetted: false },
  "home-projects": { profileFinished: true, withProjects: true, vetted: false },
  "home-vetted": { profileFinished: true, withProjects: true, vetted: true },
  "home-published": { profileFinished: true, withProjects: true, vetted: true, brief: "published" },
  "home-matched": { profileFinished: true, withProjects: true, vetted: true, brief: "matched" },
} as const satisfies Record<OrgHomeScenario, OrgHomeGiven>;

export const ORG_HOME_SAVE_MS: Readonly<Record<OrgHomePace, number>> = { test: 600, demo: 900 };
