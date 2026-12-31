import type { OrgProfile, ProjectSummary } from "../../../src/components/org-home/model";
import type { HomeSnapshot, OrgHomePort } from "../../../src/components/org-home/port";
import {
  ORG_HOME_NAME,
  ORG_HOME_PERSON,
  ORG_HOME_PROFILE,
  ORG_HOME_PROJECTS,
  ORG_HOME_SECOND_MATCHED,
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

const POSTED = "Public card posted 1 November";

function projectsOf(given: OrgHomeGiven): ProjectSummary[] {
  if (!given.withProjects) return [];
  const projects = ORG_HOME_PROJECTS.map((project): ProjectSummary => {
    if (project.stage !== "brief-ready") return project;
    const { id, title, when } = project;
    if (given.match)
      return {
        id,
        title,
        when: given.match.work.kind === "brief-changed" ? POSTED : when,
        stage: "matched",
        briefPublished: !given.matchedUnpublished,
        ...given.match,
      };
    if (given.publishedBriefChanged)
      return {
        id,
        title,
        when: POSTED,
        stage: "discovery",
        waitingQuestions: 0,
        publishedBriefChanged: true,
      };
    return { ...project, brief: given.brief ?? project.brief };
  });
  return given.secondMatch
    ? [
        {
          ...ORG_HOME_SECOND_MATCHED,
          stage: "matched",
          briefPublished: true,
          ...given.secondMatch,
        },
        ...projects,
      ]
    : projects;
}

export function orgHomeFixturePort(scenario: OrgHomeScenario, pace: OrgHomePace): OrgHomePort {
  const given: OrgHomeGiven = ORG_HOME_GIVEN[scenario];
  const vetting = given.vetted ? "founder-vetted" : "not-vetted";
  let signedIn = true;
  let profile: OrgProfile | null = given.profileFinished ? { ...ORG_HOME_PROFILE, vetting } : null;
  let projects = projectsOf(given);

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
