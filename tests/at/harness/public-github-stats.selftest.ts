import { describe, expect, it } from "vitest";
import {
  readPublicGithubStats,
  summarizePublicGithub,
} from "../../../supabase/functions/_shared/github/public-stats.ts";

const NOW = new Date("2026-12-12T12:00:00Z");

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 86_400_000).toISOString();
}

function repo(language: string | null, pushedDaysAgo: number, extra: Record<string, unknown> = {}) {
  return { private: false, fork: false, language, pushed_at: daysAgo(pushedDaysAgo), ...extra };
}

function event(createdDaysAgo: number) {
  return { public: true, created_at: daysAgo(createdDaysAgo) };
}

describe("summarizePublicGithub", () => {
  it("gives no languages to an account with no public source repositories", () => {
    const summary = summarizePublicGithub({
      user: { public_repos: 1 },
      repos: [
        repo("Haskell", 1, { private: true }),
        repo("Rust", 1, { fork: true }),
        repo("Go", 1, { visibility: "private" }),
        repo("Elixir", 1, { visibility: "internal" }),
        repo(null, 1),
      ],
      events: [
        { created_at: daysAgo(1) },
        { public: false, created_at: daysAgo(1) },
        { public: true, created_at: daysAgo(31) },
      ],
      now: NOW,
    });
    expect(summary).toEqual({
      ok: true,
      stats: {
        topLanguages: [],
        repositoryCount: 1,
        contributionSummary: "No public GitHub activity in the last 30 days",
      },
    });
  });

  it("ranks by repository count, then by the most recent push, and keeps three", () => {
    const summary = summarizePublicGithub({
      user: { public_repos: 6 },
      repos: [
        repo("Go", 50),
        repo("Ruby", 5),
        repo("Python", 9),
        repo("Python", 70),
        repo("C", 60),
        repo("Go", 80),
      ],
      events: [event(1)],
      now: NOW,
    });
    expect(summary.ok && summary.stats.topLanguages).toEqual(["Python", "Go", "Ruby"]);
    expect(summary.ok && summary.stats.contributionSummary).toBe(
      "1 public GitHub activity in the last 30 days",
    );
  });

  it("says a full page of recent events is a floor, not a count", () => {
    const summary = summarizePublicGithub({
      user: { public_repos: 0 },
      repos: [],
      events: Array.from({ length: 100 }, () => event(1)),
      now: NOW,
    });
    expect(summary.ok && summary.stats.contributionSummary).toBe(
      "100 or more public GitHub activities in the last 30 days",
    );
  });

  it("refuses a user answer with no public repository count", () => {
    expect(summarizePublicGithub({ user: {}, repos: [], events: [], now: NOW })).toMatchObject({
      ok: false,
      kind: "invalid",
    });
  });
});

describe("readPublicGithubStats", () => {
  const answers = (status: number, body: unknown, headers: Record<string, string> = {}) => {
    const seen: { url: string; init?: RequestInit }[] = [];
    const fetch = async (url: string, init?: RequestInit) => {
      seen.push({ url, init });
      const value = url.includes("/repos") || url.includes("/events") ? [] : body;
      return new Response(JSON.stringify(value), { status, headers });
    };
    return { seen, fetch };
  };

  it("answers not-found for an unknown handle", async () => {
    const { fetch } = answers(404, { message: "Not Found" });
    const read = await readPublicGithubStats({
      handle: "nobody",
      fetch,
      token: null,
      apiBase: "http://127.0.0.1:9",
    });
    expect(read).toMatchObject({ ok: false, kind: "not-found" });
  });

  it("answers rate-limited when GitHub says the limit is spent", async () => {
    const { fetch } = answers(
      403,
      { message: "API rate limit exceeded" },
      { "x-ratelimit-remaining": "0" },
    );
    const read = await readPublicGithubStats({
      handle: "busy",
      fetch,
      token: null,
      apiBase: "http://127.0.0.1:9",
    });
    expect(read).toMatchObject({ ok: false, kind: "rate-limited" });
  });

  it("answers uncertain when the network fails", async () => {
    const fetch = async () => {
      throw new TypeError("connection refused");
    };
    const read = await readPublicGithubStats({
      handle: "offline",
      fetch,
      token: null,
      apiBase: "http://127.0.0.1:9",
    });
    expect(read).toMatchObject({ ok: false, kind: "uncertain" });
  });

  it("sends the bearer token only when it has one, to the configured base", async () => {
    const anonymous = answers(200, { public_repos: 0 });
    await readPublicGithubStats({
      handle: "a b",
      fetch: anonymous.fetch,
      token: null,
      apiBase: "http://127.0.0.1:9/",
    });
    expect(anonymous.seen.map((call) => call.url)).toEqual([
      "http://127.0.0.1:9/users/a%20b",
      "http://127.0.0.1:9/users/a%20b/repos?type=owner&sort=pushed&per_page=100",
      "http://127.0.0.1:9/users/a%20b/events/public?per_page=100",
    ]);
    expect(
      anonymous.seen.every(
        (call) => !("Authorization" in (call.init?.headers as Record<string, string>)),
      ),
    ).toBe(true);

    const authed = answers(200, { public_repos: 0 });
    await readPublicGithubStats({
      handle: "a",
      fetch: authed.fetch,
      token: "t0ken",
      apiBase: "http://127.0.0.1:9",
    });
    expect(
      authed.seen.every(
        (call) => (call.init?.headers as Record<string, string>).Authorization === "Bearer t0ken",
      ),
    ).toBe(true);
  });
});
