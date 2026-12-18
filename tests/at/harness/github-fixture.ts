import { createServer, type Server } from 'node:http';
import type { PublicGithubStats } from '../../../supabase/functions/_shared/github/public-stats.ts';

export const GITHUB_FIXTURE_PORT = 44331;
export const PRIVATE_MIX_HANDLE = 'mira-okafor';

const LANGUAGE_POOL = ['TypeScript', 'Python', 'Go', 'Rust', 'Ruby', 'Java', 'Elixir', 'C'] as const;
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

function handleFingerprint(handle: string): number {
  let hash = 2166136261;
  for (let index = 0; index < handle.length; index += 1) {
    hash ^= handle.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function activityCount(handle: string): number {
  return 2 + (handleFingerprint(handle) % 5);
}

export function fixtureGithubStatsFor(handle: string): PublicGithubStats {
  const fingerprint = handleFingerprint(handle);
  const languageCount = 1 + (fingerprint % 3);
  const firstLanguage = fingerprint % LANGUAGE_POOL.length;
  const topLanguages: string[] = [];
  for (let offset = 0; offset < languageCount; offset += 1) {
    topLanguages.push(LANGUAGE_POOL[(firstLanguage + offset) % LANGUAGE_POOL.length]);
  }
  return {
    topLanguages,
    repositoryCount: 1 + (fingerprint % 240),
    contributionSummary: `${activityCount(handle)} public GitHub activities in the last 90 days`,
  };
}

type Account = { user: unknown; repos: unknown[]; events: unknown[] };

function derivedAccount(handle: string, now: Date): Account {
  const stats = fixtureGithubStatsFor(handle);
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  return {
    user: { login: handle, public_repos: stats.repositoryCount },
    repos: stats.topLanguages.map((language, index) => ({
      name: `${handle}-${language.toLowerCase()}`,
      private: false, visibility: 'public', fork: false, language, pushed_at: ago((index + 1) * DAY_MS),
    })),
    events: Array.from({ length: activityCount(handle) }, (_, index) => ({
      type: 'PushEvent', public: true, created_at: ago((index + 1) * HOUR_MS),
    })),
  };
}

function privateMixAccount(now: Date): Account {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();
  const source = (name: string, language: string, days: number) => ({
    name, private: false, visibility: 'public', fork: false, language, pushed_at: daysAgo(days),
  });
  return {
    user: { login: PRIVATE_MIX_HANDLE, public_repos: 4, total_private_repos: 9, owned_private_repos: 9, private_gists: 3 },
    repos: [
      source('shelter-api', 'TypeScript', 2),
      source('shelter-web', 'TypeScript', 20),
      source('flood-model', 'Python', 40),
      { ...source('forked-parser', 'Rust', 1), fork: true },
      ...['ledger', 'payroll', 'crm', 'billing', 'reports'].map((name, index) => ({
        name: `client-${name}`, private: true, visibility: 'private', fork: false, language: 'Haskell', pushed_at: daysAgo(index),
      })),
      { name: 'client-infra', private: true, visibility: 'internal', fork: false, language: 'Go', pushed_at: daysAgo(3) },
    ],
    events: [
      { type: 'PushEvent', public: true, created_at: daysAgo(1) },
      { type: 'PullRequestEvent', public: true, created_at: daysAgo(30) },
      { type: 'PushEvent', public: false, created_at: daysAgo(1) },
      { type: 'PushEvent', public: false, created_at: daysAgo(2) },
      { type: 'IssuesEvent', public: false, created_at: daysAgo(3) },
      { type: 'PushEvent', public: true, created_at: daysAgo(120) },
    ],
  };
}

const ROUTE = /^\/users\/([^/]+)(\/repos|\/events\/public)?$/;

export function githubFixtureAnswer(url: string, now: Date): { status: number; body: unknown } {
  const match = ROUTE.exec(new URL(url).pathname);
  if (match === null) return { status: 404, body: { message: 'Not Found' } };
  const handle = decodeURIComponent(match[1]);
  const account = handle === PRIVATE_MIX_HANDLE ? privateMixAccount(now) : derivedAccount(handle, now);
  const body = match[2] === '/repos' ? account.repos : match[2] === '/events/public' ? account.events : account.user;
  return { status: 200, body };
}

export async function githubFixtureFetch(url: string): Promise<Response> {
  const answer = githubFixtureAnswer(url, new Date());
  return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'content-type': 'application/json' } });
}

export function startGithubFixture(port = GITHUB_FIXTURE_PORT): Promise<Server> {
  const server = createServer((request, response) => {
    const answer = request.method === 'GET'
      ? githubFixtureAnswer(`http://fixture${request.url ?? '/'}`, new Date())
      : { status: 405, body: { message: 'Method Not Allowed' } };
    response.writeHead(answer.status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(answer.body));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => resolve(server));
  });
}

export default async function setup(): Promise<(() => Promise<void>) | void> {
  if (process.env.AT_TIER !== 'integration') return;
  const server = await startGithubFixture();
  return () => new Promise<void>((resolve) => server.close(() => resolve()));
}

if (import.meta.main) await startGithubFixture();
