import { coordinatorRefusal, uuidOf, volunteerRoute } from '../_shared/coordinator-route.ts';
import { json, refusal } from '../_shared/edge.ts';

Deno.serve(volunteerRoute('coordinator-message', async (caller, body, worker) => {
  const projectId = uuidOf(body.projectId);
  if (projectId === null) return refusal('name the project by id (projectId)', 400);
  if (body.text !== undefined) {
    if (typeof body.text !== 'string') return refusal('the message text is a string', 400);
    const posted = await worker.call('coord_post_message', { p_account_id: caller.id, p_project_id: projectId, p_body: body.text });
    if (!posted.ok) return coordinatorRefusal(posted);
    EdgeRuntime.waitUntil(worker.kick(projectId));
  }
  const chat = await worker.call('coord_chat', { p_account_id: caller.id, p_project_id: projectId });
  if (!chat.ok) return coordinatorRefusal(chat);
  return json({ ok: true, ...(chat.value as Record<string, unknown>) }, 200);
}));
