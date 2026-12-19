import { edgeHandler, json, readJsonBody, readVolunteerHome, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { isRecord } from '../_shared/write-routes.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

Deno.serve(edgeHandler('volunteer-home', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('volunteer-home accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before reading your volunteer home', 401);
  const body = await readJsonBody(request);
  if (!body.ok) return refusal(body.reason, 400);
  const zone = body.value.timeZone;
  const home = await readVolunteerHome(caller.id, typeof zone === 'string' && zone.length <= 64 ? zone : null);
  if (!home.ok && home.code === '42501') return json({ ok: false, kind: home.details ?? 'refused', reason: home.message }, 403);
  if (!home.ok) throw new Error(home.message);
  if (!isRecord(home.value)) {
    return json({ ok: false, kind: 'not-a-volunteer', reason: 'only a volunteer with a linked GitHub profile has a volunteer home' }, 403);
  }
  return json({ ok: true, ...home.value }, 200);
}));
