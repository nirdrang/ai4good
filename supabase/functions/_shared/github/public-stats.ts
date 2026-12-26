import { classify, type GithubFailure, type GithubFetch } from "./app.ts";

export type PublicGithubStats = {
  topLanguages: string[];
  repositoryCount: number;
  contributionSummary: string;
};

export type PublicGithubStatsResult = { ok: true; stats: PublicGithubStats } | GithubFailure;

const TOP_LANGUAGES = 3;
const ACTIVITY_DAYS = 30;
const DAY_MS = 86_400_000;
const PAGE = 100;
const MAX_REPOSITORY_PAGES = 10;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(reason: string): GithubFailure {
  return { ok: false, kind: "invalid", reason };
}

function publicRepository(repo: unknown): { language: string; pushedAt: number } | null {
  if (
    !isRecord(repo) ||
    repo.private !== false ||
    (repo.visibility !== undefined && repo.visibility !== "public") ||
    repo.fork !== false
  )
    return null;
  if (typeof repo.language !== "string" || repo.language.trim() === "") return null;
  const pushedAt = typeof repo.pushed_at === "string" ? Date.parse(repo.pushed_at) : Number.NaN;
  return { language: repo.language.trim(), pushedAt: Number.isNaN(pushedAt) ? 0 : pushedAt };
}

function topLanguages(repos: unknown[]): string[] {
  const tally = new Map<string, { repos: number; latest: number }>();
  for (const repo of repos) {
    const found = publicRepository(repo);
    if (found === null) continue;
    const entry = tally.get(found.language) ?? { repos: 0, latest: 0 };
    tally.set(found.language, {
      repos: entry.repos + 1,
      latest: Math.max(entry.latest, found.pushedAt),
    });
  }
  return [...tally.entries()]
    .sort(([a, x], [b, y]) => y.repos - x.repos || y.latest - x.latest || a.localeCompare(b))
    .slice(0, TOP_LANGUAGES)
    .map(([language]) => language);
}

function contributionSummary(events: unknown[], now: Date): string {
  const since = now.getTime() - ACTIVITY_DAYS * DAY_MS;
  const count = events.filter((event) => {
    if (!isRecord(event) || event.public !== true || typeof event.created_at !== "string")
      return false;
    const at = Date.parse(event.created_at);
    return at >= since && at <= now.getTime();
  }).length;
  const window = `in the last ${ACTIVITY_DAYS} days`;
  if (count === 0) return `No public GitHub activity ${window}`;
  if (count === 1) return `1 public GitHub activity ${window}`;
  if (count >= PAGE) return `${PAGE} or more public GitHub activities ${window}`;
  return `${count} public GitHub activities ${window}`;
}

function publicRepositoryCount(user: unknown): number | null {
  if (!isRecord(user) || !Number.isInteger(user.public_repos) || (user.public_repos as number) < 0)
    return null;
  return user.public_repos as number;
}

const NO_REPOSITORY_COUNT = invalid("GitHub did not return a public repository count for the user");
const NO_REPOSITORY_LIST = invalid("GitHub did not return a repository list");

export function summarizePublicGithub(input: {
  user: unknown;
  repos: unknown;
  events: unknown;
  now: Date;
}): PublicGithubStatsResult {
  const { user, repos, events, now } = input;
  const repositoryCount = publicRepositoryCount(user);
  if (repositoryCount === null) return NO_REPOSITORY_COUNT;
  if (!Array.isArray(repos)) return NO_REPOSITORY_LIST;
  if (!Array.isArray(events)) return invalid("GitHub did not return an event list");
  return {
    ok: true,
    stats: {
      topLanguages: topLanguages(repos),
      repositoryCount,
      contributionSummary: contributionSummary(events, now),
    },
  };
}

function ownedBy(item: unknown, field: "owner" | "actor", userId: string): boolean {
  if (!isRecord(item) || !isRecord(item[field])) return false;
  const id = item[field].id;
  return (typeof id === "number" || typeof id === "string") && String(id) === userId;
}

function changedHands(reason: string): GithubFailure {
  return { ok: false, kind: "uncertain", reason };
}

async function getJson(
  fetchImpl: GithubFetch,
  url: string,
  token: string | null,
): Promise<{ ok: true; value: unknown } | GithubFailure> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "ai4good-volunteer-profile",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    return {
      ok: false,
      kind: "uncertain",
      reason: `the GitHub request failed: ${error instanceof Error ? error.name : "unknown"}`,
    };
  }
  let value: unknown = null;
  try {
    const text = await response.text();
    value = text.trim() === "" ? null : JSON.parse(text);
  } catch {
    if (response.ok)
      return {
        ok: false,
        kind: "uncertain",
        reason: `GitHub returned ${response.status} with a body that is not JSON`,
      };
  }
  if (!response.ok) return classify(response.status, value, response.headers);
  return { ok: true, value };
}

export async function readPublicGithubStats(input: {
  userId: string;
  fetch: GithubFetch;
  token: string | null;
  apiBase: string;
  now?: Date;
}): Promise<PublicGithubStatsResult> {
  const base = input.apiBase.replace(/\/+$/, "");
  const profile = await getJson(
    input.fetch,
    `${base}/user/${encodeURIComponent(input.userId)}`,
    input.token,
  );
  if (!profile.ok) return profile;
  const login = isRecord(profile.value) ? profile.value.login : undefined;
  if (typeof login !== "string" || login.trim() === "")
    return invalid("GitHub did not return a login for the user");
  const repositoryCount = publicRepositoryCount(profile.value);
  if (repositoryCount === null) return NO_REPOSITORY_COUNT;

  const user = `${base}/users/${encodeURIComponent(login)}`;
  const pageCount = Math.min(MAX_REPOSITORY_PAGES, Math.max(1, Math.ceil(repositoryCount / PAGE)));
  const [pages, events] = await Promise.all([
    Promise.all(
      Array.from({ length: pageCount }, (_, index) =>
        getJson(
          input.fetch,
          `${user}/repos?type=owner&sort=pushed&per_page=${PAGE}&page=${index + 1}`,
          input.token,
        ),
      ),
    ),
    getJson(input.fetch, `${user}/events/public?per_page=${PAGE}`, input.token),
  ]);
  const repos: unknown[] = [];
  for (const page of pages) {
    if (!page.ok) return page;
    if (!Array.isArray(page.value)) return NO_REPOSITORY_LIST;
    repos.push(...page.value);
  }
  if (!events.ok) return events;
  if (!repos.every((repo) => ownedBy(repo, "owner", input.userId)))
    return changedHands(
      "GitHub listed a repository that another account owns; the login may have changed hands",
    );
  if (
    Array.isArray(events.value) &&
    !events.value.every((event) => ownedBy(event, "actor", input.userId))
  )
    return changedHands(
      "GitHub listed an event that another account made; the login may have changed hands",
    );
  return summarizePublicGithub({
    user: profile.value,
    repos,
    events: events.value,
    now: input.now ?? new Date(),
  });
}
