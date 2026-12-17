import type { ProjectPagePort, ProjectPageSnapshot, Viewer } from "../components/project-page";
import type { ProjectPageSnapshot as Answer } from "../../supabase/functions/_shared/project-page";
import { getSupabase, supabasePublishableKey, supabaseUrl } from "./supabase";

const fitsTheScreen = (answer: Answer): ProjectPageSnapshot => answer;

function isAnswer(value: unknown): value is Answer & { ok: true } {
  if (value === null || typeof value !== "object") return false;
  const body = value as Record<string, unknown>;
  return (
    body.ok === true &&
    typeof body.viewer === "string" &&
    typeof body.asOf === "string" &&
    body.page !== null &&
    typeof body.page === "object"
  );
}

export function projectPagePort(opts: {
  organizationId: string;
  projectId: string;
  onSignIn: () => void;
}): ProjectPagePort & { viewer(): Viewer } {
  let viewer: Viewer = "public";

  async function load(): Promise<ProjectPageSnapshot> {
    const { data } = await getSupabase().auth.getSession();
    const token = data.session?.access_token ?? null;
    const response = await fetch(`${supabaseUrl().replace(/\/$/, "")}/functions/v1/project-page`, {
      method: "POST",
      headers: {
        apikey: supabasePublishableKey(),
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ organizationId: opts.organizationId, projectId: opts.projectId }),
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok || !isAnswer(body))
      throw new Error(`project-page answered ${response.status}`);
    const { ok: _ok, ...answer } = body;
    viewer = answer.viewer;
    return fitsTheScreen(answer);
  }

  return {
    viewer: () => viewer,
    load,
    async signOut() {
      await getSupabase().auth.signOut();
      return load();
    },
    signIn() {
      opts.onSignIn();
      return new Promise<ProjectPageSnapshot>(() => {});
    },
  };
}
