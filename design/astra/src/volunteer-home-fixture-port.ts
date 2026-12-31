import type {
  AssignedProject,
  Invitation,
  Notice,
  Profile,
} from "../../../src/components/volunteer-home/model";
import type { HomeSnapshot, VolunteerHomePort } from "../../../src/components/volunteer-home/port";
import {
  ACCEPTED_PROJECT,
  INVITATION,
  REPO_URL,
  VOLUNTEER,
  VOLUNTEER_PROFILE,
} from "./volunteer-home-fixture-data";
import {
  VOLUNTEER_HOME_GIVEN,
  VOLUNTEER_HOME_SAVE_MS,
  VOLUNTEER_HOME_SCENARIOS,
  type VolunteerHomePace,
  type VolunteerHomeScenario,
} from "./volunteer-home-givens";

export function volunteerHomeSelection(search = location.search): {
  scenario: VolunteerHomeScenario;
  pace: VolunteerHomePace;
} {
  const params = new URLSearchParams(search);
  const requested = params.get("scenario");
  const scenario = VOLUNTEER_HOME_SCENARIOS.find((item) => item === requested) ?? "invited";
  const pace: VolunteerHomePace = params.get("pace") === "demo" ? "demo" : "test";
  return { scenario, pace };
}

export type VolunteerWorld = {
  readonly port: VolunteerHomePort;
  invitation(): Invitation | null;
  project(): AssignedProject | null;
  leftHome(): void;
  accept(): void;
  decline(): void;
  openPrd(): void;
  readAnswers(): void;
  closePrd(): void;
};

export function openVolunteerWorld(
  scenario: VolunteerHomeScenario,
  pace: VolunteerHomePace,
): VolunteerWorld {
  const given = VOLUNTEER_HOME_GIVEN[scenario];
  let signedIn = true;
  let invitation: Invitation | null = given.invited
    ? { ...INVITATION, projectStopped: scenario === "stopped" }
    : null;
  let project: AssignedProject | null = given.project;
  let profile: Profile = VOLUNTEER_PROFILE;
  let notice: Notice | null = given.notice;

  function snapshot(): HomeSnapshot {
    if (!signedIn) return { kind: "signed-out" };
    return { kind: "ready", volunteer: VOLUNTEER, invitation, project, profile, notice };
  }

  const changeProject = (change: (current: AssignedProject) => AssignedProject) => {
    if (project) project = change(project);
  };

  return {
    port: {
      load: async () => snapshot(),
      async saveProfile(input) {
        await new Promise((resolve) => setTimeout(resolve, VOLUNTEER_HOME_SAVE_MS[pace]));
        profile = { ...profile, ...input };
        return snapshot();
      },
      async signOut() {
        signedIn = false;
        return snapshot();
      },
      async signIn() {
        signedIn = true;
        return snapshot();
      },
    },
    invitation: () => invitation,
    project: () => project,
    leftHome() {
      notice = null;
    },
    accept() {
      if (!invitation) return;
      invitation = null;
      project = ACCEPTED_PROJECT;
      notice = "accepted";
    },
    decline() {
      if (!invitation) return;
      invitation = null;
      notice = "declined";
    },
    openPrd: () =>
      changeProject((current) => ({ ...current, repoUrl: current.repoUrl ?? REPO_URL })),
    readAnswers: () =>
      changeProject((current) => ({ ...current, questions: { ...current.questions, unread: 0 } })),
    closePrd() {
      changeProject((current) => ({ ...current, step: "design" }));
      notice = "prd-closed";
    },
  };
}
