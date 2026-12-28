import { coordinatorRefusal, uuidOf, volunteerRoute } from '../_shared/coordinator-route.ts';
import { json, refusal } from '../_shared/edge.ts';

Deno.serve(volunteerRoute('coordinator-ask-answer', async (caller, body, worker) => {
  const askId = uuidOf(body.askId);
  if (askId === null) return refusal('name the ask by id (askId)', 400);
  if (typeof body.answer !== 'string') return refusal('the answer is one of the ask options', 400);
  const outcome = await worker.call('coord_answer_ask', { p_account_id: caller.id, p_ask_id: askId, p_answer: body.answer });
  if (!outcome.ok) return coordinatorRefusal(outcome);
  const answered = outcome.value as { ask_id: string; project_id: string; answer: string; changed: boolean };
  if (answered.changed) EdgeRuntime.waitUntil(worker.kick(answered.project_id));
  return json({ ok: true, askId: answered.ask_id, answer: answered.answer, changed: answered.changed }, 200);
}));
