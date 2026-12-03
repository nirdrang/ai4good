/** The Givens the Create organization and home screen tests may ask for. No imports: the acceptance tests compile this file. */

export const ORG_HOME_SCENARIOS = [
  "first-sign-in",
  "home-empty",
  "home-projects",
  "home-vetted",
] as const;
export type OrgHomeScenario = (typeof ORG_HOME_SCENARIOS)[number];

export type OrgHomePace = "test" | "demo";

export type OrgHomeGiven = Readonly<{
  profileFinished: boolean;
  withProjects: boolean;
  vetted: boolean;
}>;

export const ORG_HOME_GIVEN = {
  "first-sign-in": { profileFinished: false, withProjects: false, vetted: false },
  "home-empty": { profileFinished: true, withProjects: false, vetted: false },
  "home-projects": { profileFinished: true, withProjects: true, vetted: false },
  "home-vetted": { profileFinished: true, withProjects: true, vetted: true },
} as const satisfies Record<OrgHomeScenario, OrgHomeGiven>;

export const ORG_HOME_SAVE_MS: Readonly<Record<OrgHomePace, number>> = { test: 600, demo: 900 };
