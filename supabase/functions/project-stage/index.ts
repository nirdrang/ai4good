import { coordinatorRefusal, uuidOf } from '../_shared/coordinator-route.ts';
import { holdsUnstorableText } from '../_shared/write-routes.ts';
import { edgeHandler, json, moveBuildStage, readJsonBody, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');
const STAGES = new Set(['building', 'ngo_trial', 'online', 'complete']);

Deno.serve(edgeHandler('project-stage', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('project-stage accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before calling project-stage', 401);
  const body = await readJsonBody(request);
  if (!body.ok) return refusal(body.reason, 400);
  if (holdsUnstorableText(body.value)) {
    return json({ ok: false, kind: 'invalid-request', reason: 'the request text contains a NUL character or a broken character, which cannot be stored' }, 400);
  }
  const projectId = uuidOf(body.value.projectId);
  if (projectId === null) return refusal('name the project by id (projectId)', 400);
  const to = body.value.to;
  if (typeof to !== 'string' || !STAGES.has(to)) return refusal('the stage is building, ngo_trial, online or complete', 400);
  const note = body.value.note;
  if (note !== undefined && note !== null && typeof note !== 'string') return refusal('a note is text', 400);
  const moved = await moveBuildStage(caller.id, projectId, to, note ?? null);
  if (!moved.ok) return coordinatorRefusal(moved);
  const answer = moved.value as { stage: string; from: string | null; actor: string; movedAt: string };
  return json({ ok: true, stage: answer.stage, from: answer.from, actor: answer.actor, movedAt: answer.movedAt }, 200);
}));
