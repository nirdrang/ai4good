import { linearActorId, linearChange, linearSignatureMatches, linearTimestampFresh } from '../_shared/coordinator.ts';
import { coordinatorRefusal, uuidOf } from '../_shared/coordinator-route.ts';
import { coordinatorWorker, edgeHandler, json, refusal } from '../_shared/edge.ts';

Deno.serve(edgeHandler('coordinator-linear-hook', async (request) => {
  if (request.method !== 'POST') return refusal('coordinator-linear-hook accepts POST only', 405);
  const secret = Deno.env.get('LINEAR_WEBHOOK_SECRET')?.trim() ?? '';
  if (secret === '') return refusal('LINEAR_WEBHOOK_SECRET is missing', 503);
  const projectId = uuidOf(new URL(request.url).searchParams.get('project'));
  if (projectId === null) return refusal('the hook URL names the project (?project=)', 400);
  const body = new Uint8Array(await request.arrayBuffer());
  if (!await linearSignatureMatches(secret, body, request.headers.get('linear-signature'))) return refusal('the webhook signature does not match', 401);
  let payload: unknown;
  try {
    payload = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return refusal('a Linear delivery is JSON', 400);
  }
  if (!linearTimestampFresh(payload, Date.now())) return refusal('the webhook timestamp is outside the accepted window', 401);
  const ownActor = Deno.env.get('LINEAR_APP_ACTOR_ID')?.trim();
  if (ownActor && linearActorId(payload) === ownActor) return json({ ok: true, queued: false }, 200);
  const delivery = request.headers.get('linear-delivery')?.trim() ?? '';
  if (delivery === '') return refusal('the delivery has no Linear-Delivery id', 400);
  const change = linearChange(payload);
  if (change === null) return json({ ok: true, queued: false }, 200);
  const worker = coordinatorWorker();
  const applied = await worker.call('coord_board_apply', { p_project_id: projectId, p_delivery: delivery, p_change: change });
  if (!applied.ok) return coordinatorRefusal(applied);
  const queued = (applied.value as { queued: boolean }).queued;
  if (queued) EdgeRuntime.waitUntil(worker.kick(projectId));
  return json({ ok: true, queued }, 200);
}));
