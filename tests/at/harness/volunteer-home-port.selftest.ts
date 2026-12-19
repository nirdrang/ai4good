import { afterEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ token: null as string | null }));

vi.mock("../../../src/lib/supabase", () => ({
  getSupabase: () => ({
    auth: {
      getSession: async () => ({
        data: { session: session.token === null ? null : { access_token: session.token } },
      }),
    },
  }),
  supabaseUrl: () => "http://stack.invalid",
  supabasePublishableKey: () => "publishable",
}));

import { volunteerHomePort } from "../../../src/lib/volunteer-home-port.ts";
import { ProfileNotSaved } from "../../../src/components/volunteer-home/port.ts";
import { initialState, reduce } from "../../../src/components/volunteer-home/navigation.ts";
import type { ProfileInput } from "../../../src/components/volunteer-home/model.ts";

const HOME = {
  ok: true,
  volunteer: {
    name: "Maya Chen",
    email: "maya@example.org",
    github: { login: "maya", url: "https://github.com/maya" },
  },
  invitation: null,
  project: null,
  profile: {
    github: {
      publicRepos: 1,
      recentActivity: "1 public GitHub activity in the last 30 days",
      topLanguages: [],
    },
    skills: ["Go"],
    causes: ["food security"],
    hours: 4,
    bio: "",
  },
  notice: null,
};

const INPUT: ProfileInput = { skills: ["Go"], causes: ["food"], hours: 4, bio: "my unsaved bio" };

function answering(answers: Record<string, { status: number; body: unknown }>) {
  const sent: Record<string, unknown> = {};
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const name = url.split("/").pop()!;
    sent[name] = JSON.parse(String(init.body));
    const answer = answers[name] ?? { status: 500, body: {} };
    return new Response(JSON.stringify(answer.body), { status: answer.status });
  });
  return sent;
}

describe("the real volunteer home port", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    session.token = "token";
  });

  it("keeps the unsaved edits and says why when the session ended before Save", async () => {
    session.token = "token";
    answering({ "volunteer-home": { status: 200, body: HOME } });
    const port = volunteerHomePort({ onSignIn: () => {} });
    let state = reduce(initialState, {
      type: "loaded",
      snapshot: await port.load(),
      page: "profile",
      focusHeading: false,
    });
    state = reduce(state, { type: "draft", patch: { bio: INPUT.bio } });
    state = reduce(state, { type: "save-started", draft: state.form!.draft, duplicate: null });
    session.token = null;
    const saved = await port.saveProfile(INPUT).then(
      (snapshot) => reduce(state, { type: "saved", snapshot }),
      (error) =>
        reduce(state, {
          type: "save-failed",
          reason: error instanceof ProfileNotSaved ? error.reason : null,
        }),
    );
    expect(saved.page).toBe("profile");
    expect(saved.form?.draft.bio).toBe("my unsaved bio");
    expect(saved.form?.failed).toContain("signed out");
  });
});
