import { edgeHandler, json, readJsonBody, readVolunteerInvitation, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { renderVolunteerInvitation } from '../_shared/volunteer-invitation.ts';
import { timeZoneField, uuidField } from '../_shared/write-routes.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

Deno.serve(edgeHandler('volunteer-invitation', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('volunteer-invitation accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before reading your invitation', 401);
  const body = await readJsonBody(request);
  if (!body.ok) return json({ ok: false, kind: 'invalid-request', reason: body.reason }, 400);
  const matchId = uuidField(body.value.matchId);
  if (matchId === null) return json({ ok: false, kind: 'invalid-request', reason: 'name the invitation by its match id (matchId)' }, 400);
  const read = await readVolunteerInvitation(caller.id, matchId, timeZoneField(body.value.timeZone));
  if (!read.ok && read.code === 'P0002') return json({ ok: false, kind: 'no-such-match', reason: 'no such invitation' }, 404);
  if (!read.ok && read.code === '42501') return json({ ok: false, kind: read.details ?? 'refused', reason: read.message }, 403);
  if (!read.ok) throw new Error(read.message);
  return json({ ok: true, ...renderVolunteerInvitation(read.value) }, 200);
}));
