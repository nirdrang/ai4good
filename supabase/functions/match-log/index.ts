import { edgeHandler, json, readMatchLog, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { matchLogAnswer } from '../_shared/match-log.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

Deno.serve(edgeHandler('match-log', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('match-log accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before reading the match log', 401);
  const answer = matchLogAnswer(await readMatchLog(caller.id));
  return json(answer.body, answer.status);
}));
