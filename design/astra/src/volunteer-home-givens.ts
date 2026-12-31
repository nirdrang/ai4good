import type { AssignedProject, Notice } from "../../../src/components/volunteer-home/model";
import { ACCEPTED_PROJECT, DESIGN_PROJECT, PRD_PROJECT } from "./volunteer-home-fixture-data";

export const VOLUNTEER_HOME_SCENARIOS = [
  "invited",
  "stopped",
  "new",
  "accepted",
  "prd",
  "design",
  "profile",
  "declined",
] as const;
export type VolunteerHomeScenario = (typeof VOLUNTEER_HOME_SCENARIOS)[number];

export type VolunteerHomePace = "test" | "demo";

export type VolunteerHomeGiven = Readonly<{
  invited: boolean;
  project: AssignedProject | null;
  notice: Notice | null;
  startOn: "home" | "profile";
}>;

export const VOLUNTEER_HOME_GIVEN = {
  invited: { invited: true, project: null, notice: null, startOn: "home" },
  stopped: { invited: true, project: null, notice: null, startOn: "home" },
  new: { invited: false, project: null, notice: null, startOn: "home" },
  accepted: { invited: false, project: ACCEPTED_PROJECT, notice: "accepted", startOn: "home" },
  prd: { invited: false, project: PRD_PROJECT, notice: null, startOn: "home" },
  design: { invited: false, project: DESIGN_PROJECT, notice: null, startOn: "home" },
  profile: { invited: false, project: null, notice: null, startOn: "profile" },
  declined: { invited: false, project: null, notice: "declined", startOn: "home" },
} as const satisfies Record<VolunteerHomeScenario, VolunteerHomeGiven>;

export const VOLUNTEER_HOME_SAVE_MS: Readonly<Record<VolunteerHomePace, number>> = {
  test: 300,
  demo: 800,
};
