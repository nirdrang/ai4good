import type {
  DraftText,
  IntakePort,
  IntakeRefusal,
  ListedProject,
  PostedProject,
  ProjectId,
  PublicCard,
  Result,
  Urgency,
  Viewer,
} from "../components/project-intake/port";
import { isBlank } from "../components/project-intake/model";
import { AI_UNAVAILABLE } from "../../supabase/functions/_shared/ai-unavailable.ts";
import { discoveryRefusal } from "./discovery-port";
import { onDay } from "./on-day";
import { openSession, signOutHere } from "./open-session";
import { getSupabase, supabasePublishableKey, supabaseUrl } from "./supabase";

type Answer = { status: number; body: Record<string, unknown> };

const SIGNED_OUT = "Sign in to continue.";
const UNAVAILABLE = "This is not available right now. Try again in a minute.";
const URGENCIES: readonly Urgency[] = ["urgent", "soon", "flexible"];
const DAY_MS = 86_400_000;

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function urgency(value: unknown): Urgency | null {
  return URGENCIES.find((item) => item === value) ?? null;
}

function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

function refuse<T>(kind: IntakeRefusal["kind"], message: string): Result<T> {
  return { ok: false, refusal: { kind, message } };
}

const INVALID = new Map([
  ["invalid-name", "Add a project title."],
  ["missing-description", "Add a problem description."],
  ["invalid-request", "Check the title, description and urgency, then try again."],
]);

const UNAVAILABLE_BECAUSE = new Map([
  ["draft-exists", "Your organisation already has a draft. Reload the page to continue it."],
  ["need-changed", "This request changed while it was saving. Try again."],
  ["no-such-need", "This request no longer exists. Reload the page."],
  ["no-such-project", "This request no longer exists. Reload the page."],
  ["not-a-member", "You are not a member of this organisation."],
  ["not-an-admin", "Only an admin of your organisation can do this."],
  ["email-unverified", "Verify your email address first."],
  ["platform-acknowledgment-missing", "Accept the platform terms first."],
  ["account-deactivated", "This account is deactivated."],
]);

function failed<T>(answer: Answer): Result<T> {
  if (answer.status === 401) return refuse("signed-out", SIGNED_OUT);
  const kind = text(answer.body.kind);
  if (kind === "personal-details")
    return refuse("personal-details", text(answer.body.reason) || UNAVAILABLE);
  const invalid = INVALID.get(kind);
  if (invalid !== undefined) return refuse("invalid", invalid);
  return refuse("unavailable", UNAVAILABLE_BECAUSE.get(kind) ?? UNAVAILABLE);
}

function succeeded(answer: Answer): boolean {
  return answer.status === 200 && answer.body.ok === true;
}

function posted(at: string): string {
  const day = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((day(new Date()) - day(new Date(at))) / DAY_MS);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  return `Posted ${days} days ago`;
}

function postedProject(value: unknown): PostedProject | null {
  if (!record(value) || typeof value.id !== "string" || typeof value.title !== "string")
    return null;
  return {
    id: value.id as ProjectId,
    title: value.title,
    description: text(value.description),
    urgency: urgency(value.urgency) ?? "flexible",
  };
}

function listedProject(value: unknown): ListedProject | null {
  const project = postedProject(value);
  if (project === null || !record(value)) return null;
  const { decline } = value;
  return {
    ...project,
    decline: record(decline)
      ? {
          when: `Declined ${onDay(decline.declinedAt)}`,
          reason: text(decline.reason),
          nextStep: text(decline.nextStep),
        }
      : null,
  };
}

function listedProjects(value: unknown): ListedProject[] {
  return (Array.isArray(value) ? value : [])
    .map(listedProject)
    .filter((project): project is ListedProject => project !== null);
}

function publicCard(value: unknown): PublicCard | null {
  if (!record(value) || typeof value.id !== "string" || typeof value.title !== "string")
    return null;
  return {
    id: value.id as ProjectId,
    title: value.title,
    description: text(value.description),
    urgency: urgency(value.urgency),
    orgName: text(value.orgName),
    state: value.state === "open" ? "open" : "intake",
    posted: posted(text(value.postedAt)),
    mine: value.mine === true,
  };
}

function firstAssistantText(state: unknown): string {
  if (!record(state) || !Array.isArray(state.transcript)) return "";
  for (const message of state.transcript) {
    if (!record(message) || message.role !== "assistant" || !Array.isArray(message.parts)) continue;
    const parts = message.parts
      .filter(
        (part): part is { type: "text"; text: string } =>
          record(part) && part.type === "text" && typeof part.text === "string",
      )
      .map((part) => part.text);
    if (parts.length > 0) return parts.join("");
  }
  return "";
}

function nonMember(status: Record<string, unknown>): Viewer {
  const email = text(status.email);
  const person = { name: text(status.name) || email, email };
  const finished = status.finished === true;
  if (finished && status.type === "volunteer")
    return {
      ...person,
      kind: "volunteer",
      orgName: null,
      github: record(status.github) ? text(status.github.handle) || null : null,
    };
  if (finished && status.type === "ngo" && typeof status.organizationName === "string")
    return { ...person, kind: "other-ngo", orgName: status.organizationName };
  return { ...person, kind: "no-home", orgName: null };
}

export function intakePort(scope: { organizationId: string }): IntakePort {
  const url = (name: string) => `${supabaseUrl().replace(/\/$/, "")}/functions/v1/${name}`;
  const openings = new Map<ProjectId, Promise<{ aiUnavailable: boolean }>>();
  let draftId: ProjectId | null = null;

  async function accessToken(): Promise<string | null> {
    const { data } = await getSupabase().auth.getSession();
    return data.session?.access_token ?? null;
  }

  async function call(
    name: string,
    body: Record<string, unknown>,
    anonymous = false,
  ): Promise<Answer> {
    const token = await accessToken();
    if (token === null && !anonymous) return { status: 401, body: {} };
    try {
      const response = await fetch(url(name), {
        method: "POST",
        headers: {
          apikey: supabasePublishableKey(),
          "Content-Type": "application/json",
          ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify(body),
      });
      const raw = await response.text();
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = null;
      }
      return { status: response.status, body: record(parsed) ? parsed : {} };
    } catch {
      return { status: 0, body: {} };
    }
  }

  const need = (action: string, body: Record<string, unknown>) =>
    call("project-need", { organizationId: scope.organizationId, action, ...body });

  function startOpening(projectId: ProjectId): Promise<{ aiUnavailable: boolean }> {
    const running = openings.get(projectId);
    if (running) return running;
    const opening = (async () => {
      const token = await accessToken();
      if (token === null) return { aiUnavailable: false };
      try {
        const response = await fetch(url("discovery-message"), {
          method: "POST",
          headers: {
            apikey: supabasePublishableKey(),
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            organizationId: scope.organizationId,
            projectId,
            mode: "opening",
            message: "",
            answers: [],
            expectedCharge: "free",
            userMessageId: `opening-${projectId}`,
          }),
        });
        const output = await response.text();
        if (response.ok) return { aiUnavailable: false };
        const { kind } = discoveryRefusal(JSON.parse(output));
        return { aiUnavailable: kind === AI_UNAVAILABLE.kind || kind === "turn-not-open" };
      } catch {
        return { aiUnavailable: false };
      }
    })().finally(() => openings.delete(projectId));
    openings.set(projectId, opening);
    return opening;
  }

  async function startDraft(fields: DraftText): Promise<Answer> {
    const started = await need("start", fields);
    if (started.body.kind !== "draft-exists") return started;
    const home = await call("project-intake", { organizationId: scope.organizationId });
    const existing = succeeded(home) && record(home.body.draft) ? text(home.body.draft.projectId) : "";
    if (existing === "") return started;
    return need("save", { projectId: existing, patch: fields });
  }

  async function saveDraft(draft: DraftText): Promise<Result<DraftText | null>> {
    if (isBlank(draft)) {
      if (draftId !== null) {
        const answer = await need("discard", { projectId: draftId });
        if (!succeeded(answer)) return failed(answer);
        draftId = null;
      }
      return ok(null);
    }
    const fields = { title: draft.title, description: draft.description, urgency: draft.urgency };
    const answer =
      draftId === null
        ? await startDraft(fields)
        : await need("save", { projectId: draftId, patch: fields });
    if (!succeeded(answer) || !record(answer.body.need)) return failed(answer);
    draftId = text(answer.body.need.projectId) as ProjectId;
    return ok(draft);
  }

  return {
    session: openSession(`intake:${scope.organizationId}`),
    async load() {
      if ((await accessToken()) === null) return ok({ viewer: null, draft: null, projects: [] });
      const answer = await call("project-intake", { organizationId: scope.organizationId });
      if (answer.status === 401) return ok({ viewer: null, draft: null, projects: [] });
      if (answer.status === 404) {
        const status = await call("account-status", {});
        if (status.status === 401) return ok({ viewer: null, draft: null, projects: [] });
        if (!succeeded(status)) return failed(status);
        return ok({ viewer: nonMember(status.body), draft: null, projects: [] });
      }
      if (!succeeded(answer) || !record(answer.body.viewer)) return failed(answer);
      const { viewer, draft } = answer.body;
      draftId =
        record(draft) && typeof draft.projectId === "string"
          ? (draft.projectId as ProjectId)
          : null;
      return ok({
        viewer: {
          kind: "member",
          name: text(viewer.name),
          email: text(viewer.email),
          orgName: text(viewer.orgName),
        },
        draft: record(draft)
          ? {
              title: text(draft.title),
              description: text(draft.description),
              urgency: urgency(draft.urgency),
            }
          : null,
        projects: listedProjects(answer.body.projects),
      });
    },
    async listProjects() {
      const answer = await call("project-intake", { organizationId: scope.organizationId });
      return succeeded(answer) ? ok(listedProjects(answer.body.projects)) : failed(answer);
    },
    saveDraft,
    async discardDraft() {
      if (draftId === null) return ok(null);
      const answer = await need("discard", { projectId: draftId });
      if (!succeeded(answer)) return failed(answer);
      draftId = null;
      return ok(null);
    },
    async post(input) {
      for (let attempt = 1; ; attempt++) {
        const saved = await saveDraft(input);
        if (!saved.ok) return saved;
        if (draftId === null)
          return refuse("invalid", "The title, description and urgency are all needed.");
        const projectId = draftId;
        const answer = await need("submit", { projectId });
        if (answer.body.kind === "need-changed" && attempt === 1) continue;
        if (!succeeded(answer)) return failed(answer);
        draftId = null;
        void startOpening(projectId);
        return ok({ id: projectId, ...input });
      }
    },
    async updateCard(id, input) {
      const answer = await need("save", { projectId: id, patch: input });
      if (!succeeded(answer) || !record(answer.body.need)) return failed(answer);
      const saved = answer.body.need;
      return ok({
        id,
        title: text(saved.title),
        description: text(saved.description),
        urgency: urgency(saved.urgency) ?? input.urgency ?? "flexible",
      });
    },
    async deleteProject(id) {
      const answer = await need("delete", { projectId: id });
      return succeeded(answer) ? ok(null) : failed(answer);
    },
    async publicList() {
      const answer = await call("public-projects", {}, true);
      if (!succeeded(answer)) return failed(answer);
      return ok(
        (Array.isArray(answer.body.cards) ? answer.body.cards : [])
          .map(publicCard)
          .filter((card): card is PublicCard => card !== null),
      );
    },
    async discoveryOpening(projectId) {
      const read = () =>
        call("discovery-conversation", { organizationId: scope.organizationId, projectId });
      let opened = await openings.get(projectId);
      let answer = await read();
      if (succeeded(answer) && answer.body.brief === null && !opened?.aiUnavailable) {
        opened = await startOpening(projectId);
        answer = await read();
      }
      if (!succeeded(answer)) return failed(answer);
      if (answer.body.brief === null && opened?.aiUnavailable) return refuse("ai-unavailable", AI_UNAVAILABLE.reason);
      const opening = firstAssistantText(answer.body.state);
      return opening
        ? ok(opening)
        : refuse("unavailable", "The planning chat did not open. Reload to try again.");
    },
    async signOut() {
      await signOutHere();
      draftId = null;
    },
  };
}
