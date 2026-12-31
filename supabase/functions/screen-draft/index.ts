import { prdRelay, serviceWorker } from "../_shared/edge.ts";
import { runScreenWork } from "../_shared/screens/draft.ts";
import { uuidField } from "../_shared/write-routes.ts";

const relay = prdRelay();
const worker = serviceWorker();

Deno.serve(async (request) => {
  if (request.method !== "POST" || !worker.admits(request)) {
    return new Response(null, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { projectId?: unknown } | null;
  const projectId = uuidField(body?.projectId);
  if (projectId === null) return new Response(null, { status: 400 });
  EdgeRuntime.waitUntil(
    runScreenWork(relay, projectId).catch((error: unknown) => {
      console.error(
        `screen work of ${projectId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }),
  );
  return new Response(null, { status: 202 });
});
