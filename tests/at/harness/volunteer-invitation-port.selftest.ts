import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../src/lib/supabase", () => ({
  getSupabase: () => ({
    auth: { getSession: async () => ({ data: { session: { access_token: "token" } } }) },
  }),
  supabaseUrl: () => "http://stack.invalid",
  supabasePublishableKey: () => "publishable",
}));

import { volunteerInvitationPort } from "../../../src/lib/volunteer-invitation-port.ts";

function refusing(kind: string) {
  const called: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    const name = url.split("/").pop()!;
    called.push(name);
    if (name === "answer-match")
      return new Response(JSON.stringify({ ok: false, kind }), { status: 409 });
    return new Response(
      JSON.stringify({
        ok: true,
        invitation: { projectTitle: "Rota", projectStopped: false },
        terms: { version: "1" },
        match: { kind: "invited", terms: { kind: "never" } },
      }),
      { status: 200 },
    );
  });
  return called;
}

async function accept() {
  const port = volunteerInvitationPort({ matchId: "match", onSignIn: () => {} });
  await port.load();
  return port.accept({ agreedTermsVersion: 1 });
}

describe("the real volunteer invitation port", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("answers an accept of a stopped project from the refusal, without another read", async () => {
    const called = refusing("project-stopped");
    expect(await accept()).toMatchObject({
      kind: "ready",
      invitation: { projectStopped: true },
      match: { kind: "invited" },
    });
    expect(called).toEqual(["volunteer-invitation", "answer-match"]);
  });

  it("fails an accept that is refused while the invitation is still open", async () => {
    refusing("terms-required");
    await expect(accept()).rejects.toThrow("terms-required");
  });
});
