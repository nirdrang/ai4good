import type {
  DraftText,
  IntakePort,
  IntakeRefusal,
  PostedProject,
  ProjectId,
  PublicCard,
  Result,
  Viewer,
} from "@/components/project-intake";
import {
  fieldCheck,
  formProblems,
  hasProblems,
  isBlank,
  reviewNotice,
} from "@/components/project-intake/model";
import type { StartView } from "@/components/project-intake/use-intake";
import { AI_ANSWER_UNUSABLE, AI_UNAVAILABLE } from "../../../supabase/functions/_shared/ai-unavailable";

export const INTAKE_SCENARIOS = [
  "intake-empty",
  "intake-filled",
  "intake-posted",
  "intake-declined",
  "intake-late-decline",
  "intake-slow-read",
  "intake-ai-down",
  "intake-ai-unusable",
  "intake-signed-out",
] as const;
export type IntakeScenario = (typeof INTAKE_SCENARIOS)[number];
type Pace = "test" | "demo";

const DELAY_MS: Record<Pace, { save: number; post: number; opening: number }> = {
  test: { save: 300, post: 1500, opening: 300 },
  demo: { save: 800, post: 1100, opening: 900 },
};

const DANA = {
  kind: "member",
  name: "Dana Okonkwo",
  email: "dana@harborkitchen.org.uk",
  orgName: "Harbor Community Kitchen",
} satisfies Viewer;

const SAMPLE = {
  title: "Volunteer scheduling",
  description:
    "We serve hot meals three evenings a week with about 60 volunteers. Shifts are booked in a WhatsApp group and on a paper sheet in the kitchen, so some evenings have eight helpers and others have one. Our coordinator spends every Sunday evening phoning people to fill the gaps. We want volunteers to see the open shifts and sign up themselves, and we want to see who is coming each evening.",
};

const DECLINE = {
  when: "Declined 28 December",
  reason: "The shift tool needs a developer to keep it running for years.",
  nextStep: "A simple sign-up form that your staff can change themselves.",
};

const OTHER_CARDS: PublicCard[] = [
  {
    id: "northside-pickup-routes" as ProjectId,
    title: "Donation pickup routes",
    description:
      "Drivers collect surplus food from 14 shops. Routes are planned on a whiteboard each morning.",
    urgency: null,
    orgName: "Northside Food Rescue",
    state: "open",
    posted: "Posted 3 days ago",
    mine: false,
  },
  {
    id: "riverside-tutor-matching" as ProjectId,
    title: "Matching tutors to pupils",
    description:
      "About 40 volunteer tutors and 90 pupils are matched by hand in a spreadsheet each term.",
    urgency: "soon",
    orgName: "Riverside Reading Club",
    state: "intake",
    posted: "Posted 6 days ago",
    mine: false,
  },
];

export function intakeSelection(search = location.search): {
  scenario: IntakeScenario;
  pace: Pace;
} {
  const params = new URLSearchParams(search);
  const requested = params.get("scenario");
  const scenario = INTAKE_SCENARIOS.find((item) => item === requested) ?? "intake-empty";
  return { scenario, pace: params.get("pace") === "demo" ? "demo" : "test" };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const refuse = <T>(kind: IntakeRefusal["kind"], message: string): Result<T> => ({
  ok: false,
  refusal: { kind, message },
});
const SIGNED_OUT = "Sign in to continue.";

export type IntakeFixture = {
  port: IntakePort;
  start: StartView;
  signIn(): void;
  titleOf(id: ProjectId): string;
};

export function openIntakeFixture(scenario: IntakeScenario, pace: Pace): IntakeFixture {
  const delay = DELAY_MS[pace];
  let viewer: Viewer | null = scenario === "intake-signed-out" ? null : DANA;
  let draft: DraftText | null =
    scenario === "intake-filled" ? { ...SAMPLE, urgency: "soon" } : null;
  const projects: PostedProject[] =
    scenario === "intake-posted" ||
    scenario === "intake-declined" ||
    scenario === "intake-late-decline" ||
    scenario === "intake-slow-read" ||
    scenario === "intake-ai-down" ||
    scenario === "intake-ai-unusable"
      ? [{ id: "harbor-volunteer-scheduling" as ProjectId, ...SAMPLE, urgency: "soon" }]
      : [];

  let declinedId = scenario === "intake-declined" ? projects[0].id : null;
  let posts = projects.length;
  let stalled = false;
  const listed = () =>
    projects.map((project) => ({
      ...project,
      decline: project.id === declinedId ? DECLINE : null,
    }));
  const port: IntakePort = {
    async load() {
      return ok({ viewer, draft, projects: listed() });
    },
    async listProjects() {
      if (stalled) return new Promise(() => undefined);
      if (scenario === "intake-late-decline") await wait(delay.post);
      return ok(listed());
    },
    async saveDraft(next) {
      await wait(delay.save);
      if (!viewer) return refuse("signed-out", SIGNED_OUT);
      draft = isBlank(next) ? null : { ...next };
      return ok(draft);
    },
    async discardDraft() {
      if (!viewer) return refuse("signed-out", SIGNED_OUT);
      draft = null;
      return ok(null);
    },
    async post(input) {
      await wait(delay.post);
      if (!viewer) return refuse("signed-out", SIGNED_OUT);
      if (hasProblems(formProblems(input)))
        return refuse("invalid", "The title, description and urgency are all needed.");
      const notice = reviewNotice(fieldCheck(input.title), fieldCheck(input.description));
      if (notice?.kind === "block")
        return refuse("personal-details", `Remove ${notice.what} before you post`);
      const slug = input.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40);
      const project: PostedProject = {
        id: `harbor-${slug}-${(posts += 1)}` as ProjectId,
        ...input,
      };
      projects.push(project);
      draft = null;
      return ok(project);
    },
    async updateCard(id, input) {
      await wait(delay.post);
      if (!viewer) return refuse("signed-out", SIGNED_OUT);
      const at = projects.findIndex((item) => item.id === id);
      if (at < 0) return refuse("unavailable", "This project is not available.");
      stalled = scenario === "intake-slow-read";
      if (scenario === "intake-late-decline") declinedId = id;
      const next = { ...projects[at], ...input };
      if (hasProblems(formProblems(next)))
        return refuse("invalid", "The title, description and urgency are all needed.");
      const notice = reviewNotice(fieldCheck(next.title), fieldCheck(next.description));
      if (notice?.kind === "block")
        return refuse("personal-details", `Remove ${notice.what} before you save`);
      projects[at] = next;
      return ok(projects[at]);
    },
    async deleteProject(id) {
      await wait(delay.post);
      if (!viewer) return refuse("signed-out", SIGNED_OUT);
      const at = projects.findIndex((item) => item.id === id);
      if (at < 0) return refuse("unavailable", "This project is not available.");
      projects.splice(at, 1);
      return ok(null);
    },
    async publicList() {
      const own: PublicCard[] = projects
        .filter((project) => project.id !== declinedId)
        .reverse()
        .map((project) => ({
          ...project,
          orgName: DANA.orgName,
          state: "intake",
          posted: "Posted today",
          mine: viewer !== null,
        }));
      return ok([...own, ...OTHER_CARDS]);
    },
    async discoveryOpening(projectId) {
      await wait(delay.opening);
      const project = projects.find((item) => item.id === projectId);
      if (!viewer) return refuse("signed-out", SIGNED_OUT);
      if (!project) return refuse("unavailable", "This project is not available.");
      if (scenario === "intake-ai-down") return refuse("ai-unavailable", AI_UNAVAILABLE.reason);
      if (scenario === "intake-ai-unusable") return refuse("ai-answer-unusable", AI_ANSWER_UNUSABLE.reason);
      stalled = scenario === "intake-slow-read";
      if (scenario === "intake-late-decline") {
        declinedId = projectId;
        return ok(DECLINE.reason);
      }
      const firstName = viewer.name.split(" ")[0];
      return ok(
        `Hi ${firstName}. I have read your request about “${project.title}”.\n\nLet’s start with what matters most. Which part should the new tool make easier first?`,
      );
    },
    async signOut() {
      viewer = null;
    },
  };

  return {
    port,
    start: viewer ? "home" : "list",
    signIn() {
      viewer = DANA;
    },
    titleOf: (id) => projects.find((project) => project.id === id)?.title ?? "",
  };
}
