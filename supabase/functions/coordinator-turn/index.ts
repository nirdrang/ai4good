import { runTurn } from '../_shared/coordinator.ts';
import { coordinatorTalk } from '../_shared/coordinator-model.ts';
import { uuidOf } from '../_shared/coordinator-route.ts';
import { coordinatorWorker } from '../_shared/edge.ts';

function talk() {
  const apiKey = Deno.env.get('OPENAI_API_KEY')?.trim();
  const model = Deno.env.get('COORDINATOR_MODEL')?.trim() || Deno.env.get('FILE_READ_MODEL')?.trim();
  return apiKey && model ? coordinatorTalk({ apiKey, model, fetch }) : null;
}

Deno.serve(async (request) => {
  const worker = coordinatorWorker();
  if (request.method !== 'POST' || !worker.admits(request)) return new Response(null, { status: 401 });
  const body = await request.json().catch(() => null) as { projectId?: unknown } | null;
  const projectId = uuidOf(body?.projectId);
  if (projectId === null) return new Response(null, { status: 400 });
  EdgeRuntime.waitUntil(runTurn(projectId, worker.call, talk()).catch((error) => {
    console.error(`coordinator turn for ${projectId} failed: ${error instanceof Error ? error.message : String(error)}`);
  }));
  return new Response(null, { status: 202 });
});
