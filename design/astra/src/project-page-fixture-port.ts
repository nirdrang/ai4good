import type {
  ProjectPageView,
  ReferenceFile,
  Viewer,
  Workspaces,
} from "../../../src/components/project-page/model";
import type {
  ProjectPagePort,
  ProjectPageSnapshot,
} from "../../../src/components/project-page/port";
import { saveBlob } from "../../../src/lib/save-blob";
import {
  PROJECT_PAGE_AS_OF,
  PROJECT_PAGE_DESIGN,
  PROJECT_PAGE_FILES,
  PROJECT_PAGE_IDENTITY,
  PROJECT_PAGE_PEOPLE,
  PROJECT_PAGE_PRD,
  PROJECT_PAGE_REPO,
  PROJECT_PAGE_REQUIREMENTS,
  PROJECT_PAGE_VOLUNTEER,
} from "./project-page-fixture-data";
import {
  PROJECT_PAGE_GIVEN,
  PROJECT_PAGE_SCENARIOS,
  type ProjectPageGiven,
  type ProjectPageScenario,
  type ProjectPageWho,
} from "./project-page-givens";

export function projectPageSelection(search = location.search): ProjectPageScenario {
  const requested = new URLSearchParams(search).get("scenario");
  return PROJECT_PAGE_SCENARIOS.find((item) => item === requested) ?? "ngo-prd";
}

function workspaces(role: Workspaces["role"], given: ProjectPageGiven): Workspaces {
  const prd = PROJECT_PAGE_PRD;
  const design = PROJECT_PAGE_DESIGN;
  return {
    role,
    adminName: "Dana",
    prd:
      given.stage === "looking"
        ? { state: "not-started" }
        : given.stage === "prd"
          ? {
              state: "open",
              topicsAgreed: prd.topicsAgreed,
              topicsTotal: prd.topicsTotal,
              waiting: given.waiting ? prd.waiting : null,
            }
          : { state: "closed", closedAt: prd.closedAt },
    design:
      given.stage === "design"
        ? {
            state: "open",
            screensSignedOff: design.screensSignedOff,
            screensTotal: design.screensTotal,
            waiting: given.waiting ? design.waiting : null,
          }
        : { state: "locked" },
  };
}

function viewerOf(who: ProjectPageWho): Viewer {
  if (who === "no-role" || who === "other-ngo-admin") return "public";
  return who === "unassigned-volunteer" ? "volunteer" : who;
}

export function projectPageView(given: ProjectPageGiven, who: ProjectPageWho): ProjectPageView {
  const matched = given.stage !== "looking";
  return {
    project: {
      ...PROJECT_PAGE_IDENTITY,
      volunteer: matched ? PROJECT_PAGE_VOLUNTEER : null,
      repoUrl: matched ? PROJECT_PAGE_REPO : null,
    },
    stage: given.stage,
    requirements: given.stage === "design" ? PROJECT_PAGE_REQUIREMENTS : null,
    files: PROJECT_PAGE_FILES,
    canOpenFiles:
      who === "ngo-admin" || (who === "volunteer" && matched) || who === "platform-admin",
    workspaces:
      who === "ngo-admin" || (who === "volunteer" && matched) ? workspaces(who, given) : null,
  };
}

export function projectPageFixturePort(scenario: ProjectPageScenario): ProjectPagePort {
  const given = PROJECT_PAGE_GIVEN[scenario];
  let who: ProjectPageWho = given.who;
  let signedIn = who !== "public";

  function snapshot(): ProjectPageSnapshot {
    const current: ProjectPageWho = signedIn ? who : "public";
    return {
      viewer: viewerOf(current),
      person: current === "public" ? null : PROJECT_PAGE_PEOPLE[current],
      asOf: PROJECT_PAGE_AS_OF,
      page: projectPageView(given, current),
    };
  }

  return {
    load: async () => snapshot(),
    async signOut() {
      signedIn = false;
      return snapshot();
    },
    async signIn() {
      if (who === "public") who = "ngo-admin";
      signedIn = true;
      return snapshot();
    },
    async downloadFile(file: ReferenceFile) {
      const text = `This is a sample. In the app, this downloads ${file.name}.\n`;
      saveBlob(new Blob([text], { type: "text/plain" }), `${file.name} (sample).txt`);
    },
    notes: {
      file: "In this sample, Download saves a short text note in place of the real file.",
      signIn: "This opens the sign-in page. In this sample, the first button signs you in.",
    },
  };
}
