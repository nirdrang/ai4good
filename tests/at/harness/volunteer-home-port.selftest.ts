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
import {
  draftFromProfile,
  profileInput,
  validateDraft,
  type ProfileInput,
} from "../../../src/components/volunteer-home/model.ts";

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

  it("saves the causes the editor does not show along with the ones it does", async () => {
    const sent = answering({
      "volunteer-home": {
        status: 200,
        body: { ...HOME, profile: { ...HOME.profile, causes: ["food security", "mental health"] } },
      },
      "set-volunteer-profile": { status: 200, body: { ok: true } },
    });
    const port = volunteerHomePort({ onSignIn: () => {} });
    await port.load();
    await port.saveProfile({ ...INPUT, causes: ["food", "housing"] });
    expect(sent["set-volunteer-profile"]).toMatchObject({
      causes: ["food security", "housing", "mental health"],
    });
  });

  it("shows the server's reason when it refuses the profile", async () => {
    answering({
      "volunteer-home": { status: 200, body: HOME },
      "set-volunteer-profile": {
        status: 400,
        body: {
          ok: false,
          kind: "invalid-request",
          reason: "the skills are refused: name at most 20 skills",
        },
      },
    });
    const port = volunteerHomePort({ onSignIn: () => {} });
    await port.load();
    const refused = await port.saveProfile(INPUT).catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(ProfileNotSaved);
    expect((refused as ProfileNotSaved).reason).toBe(
      "the skills are refused: name at most 20 skills",
    );
  });

  it("holds the editor to the profile function's limits and keeps a long bio whole", () => {
    const draft = draftFromProfile({
      github: HOME.profile.github,
      skills: Array.from({ length: 21 }, (_, n) => `Skill ${n}`),
      causes: [],
      hours: 4,
      bio: "b".repeat(600),
    });
    expect(validateDraft(draft)).toEqual([{ field: "skills", message: "Keep to 20 skills." }]);
    const fewer = { ...draft, skills: draft.skills.slice(0, 20) };
    expect(validateDraft(fewer)).toEqual([]);
    expect(profileInput(fewer)?.bio).toHaveLength(600);
  });
});
