import { describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { readPublicGithubStats } from '../../../supabase/functions/_shared/github/public-stats.ts';
import { fixtureGithubStatsFor, githubFixtureFetch, PRIVATE_MIX_HANDLE, startGithubFixture } from './github-fixture.ts';

const HANDLES = ['riverside-contributor', 'volunteer-actor-handle', 'vol-0a1b2c3d4e5f60718293', 'a', 'Zed_42'];

describe('the test GitHub', () => {
  it('serves every handle so the parser reads back exactly fixtureGithubStatsFor(handle)', async () => {
    for (const handle of HANDLES) {
      const read = await readPublicGithubStats({ handle, fetch: githubFixtureFetch, token: null, apiBase: 'http://fixture' });
      expect(read, handle).toEqual({ ok: true, stats: fixtureGithubStatsFor(handle) });
    }
  });

  it('answers the same over HTTP, and 404 for any other path', async () => {
    const server = await startGithubFixture(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const read = await readPublicGithubStats({ handle: HANDLES[0], fetch, token: null, apiBase: base });
      expect(read).toEqual({ ok: true, stats: fixtureGithubStatsFor(HANDLES[0]) });
      const mixed = await readPublicGithubStats({ handle: PRIVATE_MIX_HANDLE, fetch, token: null, apiBase: base });
      expect(mixed).toEqual({ ok: true, stats: {
        topLanguages: ['TypeScript', 'Python'], repositoryCount: 4, contributionSummary: '2 public GitHub activities in the last 90 days',
      } });
      for (const path of ['/', '/users', `/users/${HANDLES[0]}/orgs`, '/repos/a/b']) {
        expect((await fetch(`${base}${path}`)).status, path).toBe(404);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
