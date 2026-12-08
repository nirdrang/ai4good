import type {
  DraftText,
  IntakePort,
  IntakeRefusal,
  PostedProject,
  ProjectId,
  PublicCard,
  Result,
  Urgency,
} from "../components/project-intake";
import { isBlank } from "../components/project-intake/model";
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

function failed<T>(answer: Answer): Result<T> {
  if (answer.status === 401) return refuse("signed-out", SIGNED_OUT);
  const reason = text(answer.body.reason) || UNAVAILABLE;
  const kind = answer.body.kind;
  if (kind === "personal-details") return refuse("personal-details", reason);
  if (kind === "invalid-request" || kind === "invalid-name" || kind === "missing-description")
    return refuse("invalid", reason);
  return refuse("unavailable", reason);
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

export function intakePort(scope: { organizationId: string }): IntakePort {
  const url = (name: string) => `${supabaseUrl().replace(/\/$/, "")}/functions/v1/${name}`;
  const openings = new Map<ProjectId, Promise<void>>();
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

  function startOpening(projectId: ProjectId): Promise<void> {
    const running = openings.get(projectId);
    if (running) return running;
    const opening = (async () => {
      const token = await accessToken();
      if (token === null) return;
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
        await response.text();
      } catch {
        return;
      }
    })().finally(() => openings.delete(projectId));
    openings.set(projectId, opening);
    return opening;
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
    const hasTitle = draft.title.trim() !== "";
    if (draftId === null) {
      if (!hasTitle) return refuse("invalid", "Add a project title to save the draft.");
      const answer = await need("start", {
        title: draft.title,
        description: draft.description,
        urgency: draft.urgency,
      });
      if (!succeeded(answer) || !record(answer.body.need)) return failed(answer);
      draftId = text(answer.body.need.projectId) as ProjectId;
      return ok(draft);
    }
    const answer = await need("save", {
      projectId: draftId,
      patch: {
        ...(hasTitle ? { title: draft.title } : {}),
        description: draft.description,
        urgency: draft.urgency,
      },
    });
    return succeeded(answer) ? ok(draft) : failed(answer);
  }

  return {
    async load() {
      if ((await accessToken()) === null) return ok({ viewer: null, draft: null, projects: [] });
      const answer = await call("project-intake", { organizationId: scope.organizationId });
      if (answer.status === 401) return ok({ viewer: null, draft: null, projects: [] });
      if (!succeeded(answer) || !record(answer.body.viewer)) return failed(answer);
      const { viewer, draft } = answer.body;
      draftId =
        record(draft) && typeof draft.projectId === "string"
          ? (draft.projectId as ProjectId)
          : null;
      return ok({
        viewer: {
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
        projects: (Array.isArray(answer.body.projects) ? answer.body.projects : [])
          .map(postedProject)
          .filter((project): project is PostedProject => project !== null),
      });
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
      const saved = await saveDraft(input);
      if (!saved.ok) return saved;
      if (draftId === null)
        return refuse("invalid", "The title, description and urgency are all needed.");
      const projectId = draftId;
      const answer = await need("submit", { projectId });
      if (!succeeded(answer)) return failed(answer);
      draftId = null;
      void startOpening(projectId);
      return ok({ id: projectId, ...input });
    },
    async updateCard(id, input) {
      const answer = await need("save", { projectId: id, patch: input });
      if (!succeeded(answer) || !record(answer.body.need)) return failed(answer);
      const saved = answer.body.need;
      return ok({
        id,
        title: text(saved.title),
        description: text(saved.description),
        urgency: urgency(saved.urgency) ?? input.urgency,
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
      await openings.get(projectId);
      let answer = await read();
      if (succeeded(answer) && answer.body.brief === null) {
        await startOpening(projectId);
        answer = await read();
      }
      if (!succeeded(answer)) return failed(answer);
      const opening = firstAssistantText(answer.body.state);
      return opening
        ? ok(opening)
        : refuse("unavailable", "The planning chat did not open. Reload to try again.");
    },
    async signOut() {
      await getSupabase().auth.signOut();
      draftId = null;
    },
  };
}
