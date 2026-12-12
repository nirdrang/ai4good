import { expect } from 'vitest';
import { atTest } from './_bind.ts';
import { CapabilityPending } from '../../harness/pending.ts';
import { readPublicGithubStats } from '../../../../supabase/functions/_shared/github/public-stats.ts';

const API = 'https://github.fixture.test';
const HANDLE = 'mira-okafor';
const NOW = new Date('2026-12-12T12:00:00Z');

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 86_400_000).toISOString();
}

const USER = {
  login: HANDLE,
  public_repos: 4,
  total_private_repos: 9,
  owned_private_repos: 9,
  private_gists: 3,
};

const REPOS = [
  { name: 'shelter-api', private: false, visibility: 'public', fork: false, language: 'TypeScript', pushed_at: daysAgo(2) },
  { name: 'shelter-web', private: false, visibility: 'public', fork: false, language: 'TypeScript', pushed_at: daysAgo(20) },
  { name: 'flood-model', private: false, visibility: 'public', fork: false, language: 'Python', pushed_at: daysAgo(40) },
  { name: 'forked-parser', private: false, visibility: 'public', fork: true, language: 'Rust', pushed_at: daysAgo(1) },
  ...['ledger', 'payroll', 'crm', 'billing', 'reports'].map((name, index) => ({
    name: `client-${name}`, private: true, visibility: 'private', fork: false, language: 'Haskell', pushed_at: daysAgo(index),
  })),
  { name: 'client-infra', private: true, visibility: 'internal', fork: false, language: 'Go', pushed_at: daysAgo(3) },
];

const EVENTS = [
  { type: 'PushEvent', public: true, created_at: daysAgo(1) },
  { type: 'PullRequestEvent', public: true, created_at: daysAgo(30) },
  { type: 'PushEvent', public: false, created_at: daysAgo(1) },
  { type: 'PushEvent', public: false, created_at: daysAgo(2) },
  { type: 'IssuesEvent', public: false, created_at: daysAgo(3) },
  { type: 'PushEvent', public: true, created_at: daysAgo(120) },
];

atTest('AT-007.01', 'GitHub profile import is public only', {
  loop: async ({ open }) => {
    await open();
    const requested: string[] = [];
    const fixture = async (url: string) => {
      requested.push(url);
      const path = new URL(url).pathname;
      const body = path === `/users/${HANDLE}` ? USER
        : path === `/users/${HANDLE}/repos` ? REPOS
          : path === `/users/${HANDLE}/events/public` ? EVENTS
            : null;
      return new Response(JSON.stringify(body ?? { message: 'Not Found' }), { status: body === null ? 404 : 200 });
    };

    const read = await readPublicGithubStats({ handle: HANDLE, fetch: fixture, token: null, apiBase: API, now: NOW });

    expect(read, 'the import failed against the fixture account').toMatchObject({ ok: true });
    if (!read.ok) return;
    expect(read.stats.topLanguages, 'a private or forked repository language reached the top languages').toEqual(['TypeScript', 'Python']);
    expect(read.stats.repositoryCount, 'the repository count is not the public-only count').toBe(USER.public_repos);
    expect(read.stats.contributionSummary, 'private or out-of-window activity reached the contribution summary')
      .toBe('2 public GitHub activities in the last 90 days');
    expect(requested.every((url) => url.startsWith(`${API}/users/${HANDLE}`)), 'the import read something other than the public user endpoints')
      .toBe(true);
  },
  default: async ({ open }) => {
    await open();
    throw new CapabilityPending(['vendors.github-public-statistics']);
  },
});
