import { edgeHandler, json, readAccountStatus, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { stubGithubStatsFor } from '../_shared/github.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

type Github = { handle: string; languages?: string[]; repositories?: number };

function githubProfile(github: Github | null) {
  if (github === null) return null;
  const stats = stubGithubStatsFor(github.handle);
  return {
    handle: github.handle,
    languages: github.languages ?? stats.topLanguages,
    repositories: github.repositories ?? stats.repositoryCount,
    contributions: 0,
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
  return json({ ok: true, ...value, github: githubProfile(value.github) }, 200);
}));
