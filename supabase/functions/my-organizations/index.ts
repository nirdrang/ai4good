import { edgeHandler, json, readMyOrganizations, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');
const SIGNED_OUT = 'authenticate before reading your organisations';

Deno.serve(edgeHandler('my-organizations', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('my-organizations accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal(SIGNED_OUT, 401);
  const mine = await readMyOrganizations(caller.id);
  if (!mine.ok) throw new Error(mine.message);
  if (mine.value === null) return refusal(SIGNED_OUT, 401);
  return json({ ok: true, ...(mine.value as Record<string, unknown>) }, 200);
}));
