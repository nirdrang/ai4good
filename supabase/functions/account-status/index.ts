import { edgeHandler, json, readAccountStatus, readLinkedGithubStats, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

type Github = { handle: string; languages?: string[]; repositories?: number; contributions?: string };

async function githubProfile(github: Github | null, finished: unknown, githubUserId: string | null) {
  if (github === null || github.languages !== undefined || finished !== false) return github;
  if (githubUserId === null) return { handle: github.handle };
  const read = await readLinkedGithubStats(githubUserId);
  if (!read.ok) return { handle: github.handle };
  return {
    handle: github.handle,
    languages: read.stats.topLanguages,
    repositories: read.stats.repositoryCount,
    contributions: read.stats.contributionSummary,
  };
}

Deno.serve(edgeHandler('account-status', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('account-status accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before reading your account', 401);
  const status = await readAccountStatus(caller.id);
  if (!status.ok) throw new Error(status.message);
  if (status.value === null) return refusal('authenticate before reading your account', 401);
  const value = status.value as Record<string, unknown> & { github: Github | null };
  return json({ ok: true, ...value, github: await githubProfile(value.github, value.finished, caller.githubUserId) }, 200);
}));
