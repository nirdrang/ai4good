import { edgeHandler, json, markPrdAnswersRead, readJsonBody, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { isRecord, uuidField } from '../_shared/write-routes.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

Deno.serve(edgeHandler('prd-answers-read', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('prd-answers-read accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before marking answers read', 401);
  const body = await readJsonBody(request);
  if (!body.ok) return refusal(body.reason, 400);
  const projectId = uuidField(body.value.projectId);
  if (projectId === null) return refusal('projectId must be a project uuid', 400);
  const raw = body.value.questionIds;
  const questionIds = Array.isArray(raw) && raw.length > 0 && raw.length <= 100 ? raw.map(uuidField) : [null];
  if (questionIds.some((id) => id === null)) return refusal('questionIds must list the uuids of the questions whose answers were shown', 400);
  const marked = await markPrdAnswersRead(caller.id, projectId, questionIds as string[]);
  if (!marked.ok) {
    if (marked.code === '42501') return json({ ok: false, kind: 'refused', reason: marked.message }, 403);
    throw new Error(marked.message);
  }
  return json({ ok: true, read: isRecord(marked.value) && typeof marked.value.read === 'number' ? marked.value.read : 0 }, 200);
}));
