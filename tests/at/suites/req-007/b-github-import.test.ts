import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { fixtureGithubIdFor, githubFixtureFetch, PRIVATE_MIX_HANDLE } from '../../harness/github-fixture.ts';
import { authPost, followLink, functionPost, sqlClient, stackFromEnv, verifyLinksFor } from '../../harness/live-stack.ts';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { readPublicGithubStats } from '../../../../supabase/functions/_shared/github/public-stats.ts';
import { PASSWORD } from './_match.ts';

const API = 'https://github.fixture.test';
const PUBLIC_ONLY = {
  topLanguages: ['TypeScript', 'Python'],
  repositoryCount: 4,
  contributionSummary: '2 public GitHub activities in the last 30 days',
};

atTest('AT-007.01', 'GitHub profile import is public only', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    const requested: string[] = [];
    const githubId = fixtureGithubIdFor(PRIVATE_MIX_HANDLE);
    const read = await readPublicGithubStats({
      userId: githubId,
      fetch: (url) => { requested.push(url); return githubFixtureFetch(url); },
      token: null,
      apiBase: API,
    });

    expect(read, 'the import failed against the fixture account').toMatchObject({ ok: true });
    if (!read.ok) return;
    expect(read.stats, 'private, forked or out-of-window data reached the import').toEqual(PUBLIC_ONLY);
    expect(requested[0], 'the import did not look the user up by their GitHub id first').toBe(`${API}/user/${githubId}`);
    expect(requested.slice(1).every((url) => url.startsWith(`${API}/users/${PRIVATE_MIX_HANDLE}`)), 'the import read something other than the public user endpoints')
      .toBe(true);
  },
  integration: async ({ open }) => {
    const { w } = await open();
    const stack = stackFromEnv();
    const email = w.email('github-import');
    const signup = await authPost(stack, '/auth/v1/signup', { email, password: PASSWORD });
    expect(signup.status, JSON.stringify(signup.json)).toBeLessThan(400);
    const link = (await verifyLinksFor(stack, email, 'signup'))[0];
    expect(link, `no confirmation email for ${email}`).toBeDefined();
    expect((await followLink(link!)).status).toBeLessThan(400);
    const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password: PASSWORD });
    const token = String(login.json.access_token ?? '');
    expect(token, 'the confirmed volunteer could not sign in').not.toBe('');
    const accountId = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).sub as string;

    const sql = sqlClient(stack);
    try {
      await sql`insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
        values (${crypto.randomUUID()}::uuid, ${fixtureGithubIdFor(PRIVATE_MIX_HANDLE)}, ${accountId}::uuid,
          ${JSON.stringify({ sub: fixtureGithubIdFor(PRIVATE_MIX_HANDLE), user_name: PRIVATE_MIX_HANDLE, provider_id: fixtureGithubIdFor(PRIVATE_MIX_HANDLE) })}::text::jsonb,
          'github', now(), now(), now())`;
      const completion = await functionPost(stack, 'complete-signup', {
        accountType: 'volunteer',
        acknowledgmentTextVersion: 'tos-2026-01+promise-2026-01',
        signerName: 'Mira Okafor',
        signerTitle: 'Volunteer',
        authorityAttestation: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement,
      }, token, '203.0.113.7');
      expect(completion, JSON.stringify(completion.json)).toMatchObject({ status: 200, json: { ok: true } });

      const rows = await sql`select github_handle, top_languages, repository_count, contribution_summary
        from public.volunteer_profiles where account_id = ${accountId}::uuid` as {
        github_handle: string; top_languages: string[]; repository_count: number; contribution_summary: string;
      }[];
      expect(rows.length, 'the linked completion stored no volunteer profile').toBe(1);
      expect({
        handle: rows[0].github_handle,
        topLanguages: rows[0].top_languages,
        repositoryCount: Number(rows[0].repository_count),
        contributionSummary: rows[0].contribution_summary,
      }, 'private, forked or out-of-window data reached the stored profile').toEqual({ handle: PRIVATE_MIX_HANDLE, ...PUBLIC_ONLY });
    } finally {
      await sql.close();
    }
  },
  default: async () => { throw new AtPending('AT-007.01', 'sut-missing', 'The drill stack has not been configured.'); },
});
