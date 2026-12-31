import type { OrgProfile } from "../../../src/components/org-home/model";
import type { HomeSnapshot, OrgHomePort } from "../../../src/components/org-home/port";
import {
  ORG_HOME_NAME,
  ORG_HOME_PERSON,
  ORG_HOME_PROFILE,
  ORG_HOME_PROJECTS,
} from "./org-home-fixture-data";
import {
  ORG_HOME_GIVEN,
  ORG_HOME_SAVE_MS,
  ORG_HOME_SCENARIOS,
  type OrgHomeGiven,
  type OrgHomePace,
  type OrgHomeScenario,
} from "./org-home-givens";

export function orgHomeSelection(search = location.search): {
  scenario: OrgHomeScenario;
  pace: OrgHomePace;
} {
  const params = new URLSearchParams(search);
  const requested = params.get("scenario");
  const scenario = ORG_HOME_SCENARIOS.find((item) => item === requested) ?? "first-sign-in";
  const pace: OrgHomePace = params.get("pace") === "demo" ? "demo" : "test";
  return { scenario, pace };
}

export function orgHomeFixturePort(scenario: OrgHomeScenario, pace: OrgHomePace): OrgHomePort {
  const given: OrgHomeGiven = ORG_HOME_GIVEN[scenario];
  const vetting = given.vetted ? "founder-vetted" : "not-vetted";
  let signedIn = true;
  let profile: OrgProfile | null = given.profileFinished ? { ...ORG_HOME_PROFILE, vetting } : null;
  let projects = given.withProjects
    ? ORG_HOME_PROJECTS.map((project) =>
        project.stage === "brief-ready"
          ? { ...project, brief: given.brief ?? project.brief }
          : project,
      )
    : [];

  function snapshot(): HomeSnapshot {
    if (!signedIn) return { kind: "signed-out" };
    if (!profile)
      return {
        kind: "needs-profile",
        person: ORG_HOME_PERSON,
        saved: { name: ORG_HOME_NAME, mission: "", country: "", website: "", logo: null },
      };
    return { kind: "ready", person: ORG_HOME_PERSON, profile, projects };
  }

  return {
    load: async () => snapshot(),
    async saveProfile(input) {
      await new Promise((resolve) => setTimeout(resolve, ORG_HOME_SAVE_MS[pace]));
      profile = { ...input, vetting: profile?.vetting ?? vetting };
      return snapshot();
    },
    async discardDraft(projectId) {
      projects = projects.filter(
        (project) => project.id !== projectId || project.stage !== "draft",
      );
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
  };
}
