import {
  edgeHandler,
  json,
  readJsonBody,
  readScreens,
  refusal,
  requireEnv,
  resolveCaller,
  rpcRefusal,
} from "../_shared/edge.ts";
import { uuidField } from "../_shared/write-routes.ts";

const SUPABASE_URL = requireEnv("SUPABASE_URL");
const ANON_KEY = requireEnv("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY");

Deno.serve(
  edgeHandler("screens-read", async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return refusal("screens-read accepts POST only", 405);
    const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
    if (!caller) return refusal("authenticate before calling screens-read", 401);
    const body = await readJsonBody(request);
    if (!body.ok) return refusal(body.reason, 400);
    const projectId = uuidField(body.value.projectId);
    if (projectId === null) return refusal("screens-read names the project as a uuid", 400);
    const outcome = await readScreens(caller.id, projectId);
    return outcome.ok ? json(outcome.value, 200) : rpcRefusal(outcome);
  }),
);
