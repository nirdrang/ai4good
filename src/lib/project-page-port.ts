import type { ProjectPagePort, ProjectPageSnapshot, Viewer } from "../components/project-page";
import type { ProjectPageSnapshot as Answer } from "../../supabase/functions/_shared/project-page";
import type { ReferenceFile } from "../components/project-page/model";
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
}): ProjectPagePort & { viewer(): Viewer; signedIn(): boolean } {
  let viewer: Viewer = "public";
  let signedIn = false;

  async function post(fn: string, body: Record<string, string>): Promise<Response> {
    const { data } = await getSupabase().auth.getSession();
    const token = data.session?.access_token ?? null;
    return fetch(`${supabaseUrl().replace(/\/$/, "")}/functions/v1/${fn}`, {
      method: "POST",
      headers: {
        apikey: supabasePublishableKey(),
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }

  async function load(): Promise<ProjectPageSnapshot> {
    const response = await post("project-page", {
      organizationId: opts.organizationId,
      projectId: opts.projectId,
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok || !isAnswer(body))
      throw new Error(`project-page answered ${response.status}`);
    const { ok: _ok, ...answer } = body;
    viewer = answer.viewer;
    signedIn = answer.person !== null;
    return fitsTheScreen(answer);
  }

  return {
    viewer: () => viewer,
    signedIn: () => signedIn,
    load,
    async signOut() {
      await getSupabase().auth.signOut();
      return load();
    },
    signIn() {
      opts.onSignIn();
      return new Promise<ProjectPageSnapshot>(() => {});
    },
    async downloadFile(file: ReferenceFile) {
      const response = await post("project-file", { fileId: file.id });
      if (!response.ok) throw new Error(`project-file answered ${response.status}`);
      const { url } = (await response.json()) as { url: string };
      window.location.assign(url);
    },
    notes: {
      file: "Download the file to open it on your device.",
      signIn: "This opens the sign-in page. After you sign in, you come back to this project page.",
    },
  };
}
