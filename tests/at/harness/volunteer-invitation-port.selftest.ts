import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../src/lib/supabase", () => ({
  getSupabase: () => ({
    auth: { getSession: async () => ({ data: { session: { access_token: "token" } } }) },
  }),
  supabaseUrl: () => "http://stack.invalid",
  supabasePublishableKey: () => "publishable",
}));

import { volunteerInvitationPort } from "../../../src/lib/volunteer-invitation-port.ts";

function answering(opts: { kind: string; projectStopped: boolean }) {
  const called: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    const name = url.split("/").pop()!;
    called.push(name);
    if (name === "answer-match")
      return new Response(JSON.stringify({ ok: false, kind: opts.kind }), { status: 409 });
    return new Response(
      JSON.stringify({
        ok: true,
        invitation: { projectTitle: "Rota", projectStopped: opts.projectStopped },
        terms: { version: "1" },
        match: { kind: "invited", terms: { kind: "never" } },
      }),
      { status: 200 },
    );
  });
  return called;
}

const accept = () =>
  volunteerInvitationPort({ matchId: "match", onSignIn: () => {} }).accept({
    agreedTermsVersion: 1,
  });

describe("the real volunteer invitation port", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("answers an accept of a stopped project with the page it read after the refusal", async () => {
    const called = answering({ kind: "project-stopped", projectStopped: true });
    expect(await accept()).toMatchObject({
      kind: "ready",
      invitation: { projectStopped: true },
      match: { kind: "invited" },
    });
    expect(called).toEqual(["answer-match", "volunteer-invitation"]);
  });

  it("fails an accept that is refused while the invitation is still open", async () => {
    answering({ kind: "terms-required", projectStopped: false });
    await expect(accept()).rejects.toThrow("terms-required");
  });
});
