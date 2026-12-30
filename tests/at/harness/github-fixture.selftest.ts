import { describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { readPublicGithubStats } from '../../../supabase/functions/_shared/github/public-stats.ts';
import {
  fixtureGithubIdFor,
  fixtureGithubStatsFor,
  githubFixtureAnswer,
  githubFixtureFetch,
  PRIVATE_MIX_HANDLE,
  startGithubFixture,
} from './github-fixture.ts';

const HANDLES = ['riverside-contributor', 'volunteer-actor-handle', 'vol-0a1b2c3d4e5f60718293', 'a', 'Zed_42'];

describe('the test GitHub', () => {
  it('gives every handle a distinct decimal id that decodes back to the handle', () => {
    const ids = HANDLES.map(fixtureGithubIdFor);
    expect(new Set(ids).size).toBe(HANDLES.length);
    for (const [index, id] of ids.entries()) {
      expect(id, HANDLES[index]).toMatch(/^[1-9][0-9]*$/);
      expect(githubFixtureAnswer(`http://fixture/user/${id}`, new Date()).body, HANDLES[index])
        .toMatchObject({ id, login: HANDLES[index] });
    }
  });

  it('serves every handle by its id so the parser reads back exactly fixtureGithubStatsFor(handle)', async () => {
    for (const handle of HANDLES) {
      const read = await readPublicGithubStats({ userId: fixtureGithubIdFor(handle), fetch: githubFixtureFetch, token: null, apiBase: 'http://fixture' });
      expect(read, handle).toEqual({ ok: true, stats: fixtureGithubStatsFor(handle) });
    }
  });

  it('answers an empty repository list past the first page', () => {
    for (const handle of [HANDLES[0], PRIVATE_MIX_HANDLE]) {
      const first = githubFixtureAnswer(`http://fixture/users/${handle}/repos?per_page=100&page=1`, new Date()).body;
      expect((first as unknown[]).length, handle).toBeGreaterThan(0);
      expect(githubFixtureAnswer(`http://fixture/users/${handle}/repos?per_page=100&page=2`, new Date()).body, handle).toEqual([]);
    }
  });

  it('answers the same over HTTP, and 404 for any other path or an id that is not a fixture id', async () => {
    const server = await startGithubFixture(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const read = await readPublicGithubStats({ userId: fixtureGithubIdFor(HANDLES[0]), fetch, token: null, apiBase: base });
      expect(read).toEqual({ ok: true, stats: fixtureGithubStatsFor(HANDLES[0]) });
      const mixed = await readPublicGithubStats({ userId: fixtureGithubIdFor(PRIVATE_MIX_HANDLE), fetch, token: null, apiBase: base });
      expect(mixed).toEqual({ ok: true, stats: {
        topLanguages: ['TypeScript', 'Python'], repositoryCount: 4, contributionSummary: '2 public GitHub activities in the last 30 days',
      } });
      for (const path of ['/', '/users', `/users/${HANDLES[0]}/orgs`, '/repos/a/b', '/user', '/user/0', '/user/042', '/user/abc', '/user/255', `/user/${HANDLES[0]}`]) {
        expect((await fetch(`${base}${path}`)).status, path).toBe(404);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
