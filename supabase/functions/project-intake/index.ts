import { uuidField } from '../_shared/write-routes.ts';
import { edgeHandler, json, readIntakeHome, readJsonBody, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { TENANT_NOT_FOUND } from '../_shared/tenant-reads.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

Deno.serve(edgeHandler('project-intake', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('project-intake accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before reading your projects', 401);
  const body = await readJsonBody(request);
  if (!body.ok) return refusal(body.reason, 400);
  const organizationId = uuidField(body.value.organizationId);
  if (organizationId === null) return refusal('your projects must name the organisation as a uuid', 400);
  const home = await readIntakeHome(caller.id, organizationId);
  if (!home.ok) throw new Error(home.message);
  if (home.value === null) return json(TENANT_NOT_FOUND.body, TENANT_NOT_FOUND.status);
  return json({ ok: true, ...(home.value as Record<string, unknown>) }, 200);
}));
