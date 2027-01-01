import type { AiFailure } from "../../../supabase/functions/_shared/ai-unavailable";
import type { OpenSession } from "../account/session";

export type Urgency = "urgent" | "soon" | "flexible";
export type ProjectId = string & { readonly __brand: "ProjectId" };
export type Viewer = { name: string; email: string } & (
  | { kind: "member" | "other-ngo"; orgName: string }
  | { kind: "volunteer"; orgName: null; github: string | null }
  | { kind: "no-home"; orgName: null }
);
export type DraftText = { title: string; description: string; urgency: Urgency | null };
export type PostedProject = { id: ProjectId; title: string; description: string; urgency: Urgency };
export type Decline = { when: string; reason: string; nextStep: string };
export type ListedProject = PostedProject & { decline: Decline | null };
export type PublicCard = {
  id: ProjectId;
  title: string;
  description: string;
  urgency: Urgency | null;
  orgName: string;
  state: "intake" | "open";
  posted: string;
  mine: boolean;
};
export type IntakeSnapshot = {
  viewer: Viewer | null;
  draft: DraftText | null;
  projects: ListedProject[];
};
export type IntakeRefusal = {
  kind: "personal-details" | "invalid" | "signed-out" | "unavailable" | AiFailure;
  message: string;
};
export type Result<T> = { ok: true; value: T } | { ok: false; refusal: IntakeRefusal };

export type IntakeEdits = {
  card: { id: ProjectId; text: DraftText } | null;
  draft: DraftText | null;
};

export interface IntakePort {
  readonly session?: OpenSession<IntakeEdits>;
  load(): Promise<Result<IntakeSnapshot>>;
  /** The posted projects as they are now. Safe to run beside any other call. */
  listProjects(): Promise<Result<ListedProject[]>>;
  /** Saves the one draft. A draft whose title and description are both blank is deleted instead. */
  saveDraft(draft: DraftText): Promise<Result<DraftText | null>>;
  discardDraft(): Promise<Result<null>>;
  /** Posts the trimmed draft, makes its intake card public and starts Discovery. Refuses contact details. */
  post(input: {
    title: string;
    description: string;
    urgency: Urgency;
  }): Promise<Result<PostedProject>>;
  /** Rewrites a posted project's public card. No urgency keeps the stored one. Refuses contact details. */
  updateCard(
    id: ProjectId,
    input: { title: string; description: string; urgency?: Urgency },
  ): Promise<Result<PostedProject>>;
  /** Deletes the project, its public card and its planning chat. */
  deleteProject(id: ProjectId): Promise<Result<null>>;
  /** Newest first. */
  publicList(): Promise<Result<PublicCard[]>>;
  /** The AI's first message in the project's Discovery chat. */
  discoveryOpening(projectId: ProjectId): Promise<Result<string>>;
  signOut(): Promise<void>;
}
