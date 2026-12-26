import { coordinatorRefusal, uuidOf, volunteerRoute } from '../_shared/coordinator-route.ts';
import { json, refusal } from '../_shared/edge.ts';

const ACTIONS = new Set(['on', 'pause', 'resume']);

Deno.serve(volunteerRoute('coordinator-push', async (caller, body, worker) => {
  const projectId = uuidOf(body.projectId);
  if (projectId === null) return refusal('name the project by id (projectId)', 400);
  if (typeof body.action !== 'string' || !ACTIONS.has(body.action)) return refusal('the action is on, pause or resume', 400);
  const outcome = await worker.call('coord_set_push', { p_account_id: caller.id, p_project_id: projectId, p_action: body.action });
  if (!outcome.ok) return coordinatorRefusal(outcome);
  const push = outcome.value as { push_id: string; state: string; changed: boolean };
  if (push.changed) EdgeRuntime.waitUntil(worker.kick(projectId));
  return json({ ok: true, push: { id: push.push_id, state: push.state }, changed: push.changed }, 200);
}));
