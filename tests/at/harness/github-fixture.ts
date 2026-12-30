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
    contributionSummary: `${activityCount(handle)} public GitHub activities in the last 30 days`,
  };
}

type Account = { user: Record<string, unknown>; repos: unknown[]; events: unknown[] };

function derivedAccount(handle: string, now: Date): Account {
  const stats = fixtureGithubStatsFor(handle);
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const self = { id: fixtureGithubIdFor(handle), login: handle };
  return {
    user: { login: handle, public_repos: stats.repositoryCount },
    repos: stats.topLanguages.map((language, index) => ({
      name: `${handle}-${language.toLowerCase()}`,
      owner: self, private: false, visibility: 'public', fork: false, language, pushed_at: ago((index + 1) * DAY_MS),
    })),
    events: Array.from({ length: activityCount(handle) }, (_, index) => ({
      type: 'PushEvent', actor: self, public: true, created_at: ago((index + 1) * HOUR_MS),
    })),
  };
}

function privateMixAccount(now: Date): Account {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();
  const self = { id: fixtureGithubIdFor(PRIVATE_MIX_HANDLE), login: PRIVATE_MIX_HANDLE };
  const source = (name: string, language: string, days: number) => ({
    name, owner: self, private: false, visibility: 'public', fork: false, language, pushed_at: daysAgo(days),
  });
  return {
    user: { login: PRIVATE_MIX_HANDLE, public_repos: 4, total_private_repos: 9, owned_private_repos: 9, private_gists: 3 },
    repos: [
      source('shelter-api', 'TypeScript', 2),
      source('shelter-web', 'TypeScript', 20),
      source('flood-model', 'Python', 40),
      { ...source('forked-parser', 'Rust', 1), fork: true },
      ...['ledger', 'payroll', 'crm', 'billing', 'reports'].map((name, index) => ({
        name: `client-${name}`, owner: self, private: true, visibility: 'private', fork: false, language: 'Haskell', pushed_at: daysAgo(index),
      })),
      { name: 'client-infra', owner: self, private: true, visibility: 'internal', fork: false, language: 'Go', pushed_at: daysAgo(3) },
    ],
    events: [
      { actor: self, type: 'PushEvent', public: true, created_at: daysAgo(1) },
      { actor: self, type: 'PullRequestEvent', public: true, created_at: daysAgo(20) },
      { actor: self, type: 'PushEvent', public: false, created_at: daysAgo(1) },
      { actor: self, type: 'PushEvent', public: false, created_at: daysAgo(2) },
      { actor: self, type: 'IssuesEvent', public: false, created_at: daysAgo(3) },
      { actor: self, type: 'PushEvent', public: true, created_at: daysAgo(45) },
    ],
  };
}

export function fixtureGithubIdFor(handle: string): string {
  const hex = Buffer.from(handle, 'utf8').toString('hex');
  return BigInt(`0x${hex}`).toString();
}

function handleForFixtureId(id: string): string | null {
  if (!/^[1-9][0-9]*$/.test(id)) return null;
  const hex = BigInt(id).toString(16);
  try {
    const handle = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(hex.length % 2 === 0 ? hex : `0${hex}`, 'hex'));
    return fixtureGithubIdFor(handle) === id ? handle : null;
  } catch {
    return null;
  }
}

const NOT_FOUND = { status: 404, body: { message: 'Not Found' } };
const BY_ID = /^\/user\/([^/]+)$/;
const ROUTE = /^\/users\/([^/]+)(\/repos|\/events\/public)?$/;

function accountFor(handle: string, now: Date): Account {
  return handle === PRIVATE_MIX_HANDLE ? privateMixAccount(now) : derivedAccount(handle, now);
}

export function githubFixtureAnswer(url: string, now: Date): { status: number; body: unknown } {
  const { pathname, searchParams } = new URL(url);
  const byId = BY_ID.exec(pathname);
  if (byId !== null) {
    const id = decodeURIComponent(byId[1]);
    const handle = handleForFixtureId(id);
    if (handle === null) return NOT_FOUND;
    return { status: 200, body: { id, ...accountFor(handle, now).user } };
  }
  const match = ROUTE.exec(pathname);
  if (match === null) return NOT_FOUND;
  const account = accountFor(decodeURIComponent(match[1]), now);
  if (match[2] === '/repos') return { status: 200, body: Number(searchParams.get('page') ?? '1') > 1 ? [] : account.repos };
  return { status: 200, body: match[2] === '/events/public' ? account.events : account.user };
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
