import { edgeHandler, json, readVolunteerProfile, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { isRecord } from '../_shared/write-routes.ts';
import { renderVolunteerProfile } from '../_shared/volunteer-profile.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

Deno.serve(edgeHandler('volunteer-profile', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('volunteer-profile accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before reading your volunteer profile', 401);
  const profile = await readVolunteerProfile(caller.id);
  if (!profile.ok) throw new Error(profile.message);
  if (!isRecord(profile.value)) {
    return json({ ok: false, kind: 'not-a-volunteer', reason: 'only a volunteer with a linked GitHub profile has a volunteer profile' }, 403);
  }
  const options = profile.value.causeOptions;
  return json({
    ok: true,
    ...renderVolunteerProfile(profile.value),
    causeOptions: Array.isArray(options) ? options.filter((label) => typeof label === 'string') : [],
  }, 200);
}));
