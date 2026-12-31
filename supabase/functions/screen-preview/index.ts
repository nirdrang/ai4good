import {
  edgeHandler,
  json,
  readJsonBody,
  readScreenPreview,
  refusal,
  requireEnv,
  resolveCaller,
  rpcRefusal,
} from "../_shared/edge.ts";
import { previewPage, type PreviewInput } from "../_shared/screens/page.ts";
import { integerField, uuidField } from "../_shared/write-routes.ts";

const SUPABASE_URL = requireEnv("SUPABASE_URL");
const ANON_KEY = requireEnv("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY");

Deno.serve(
  edgeHandler("screen-preview", async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return refusal("screen-preview accepts POST only", 405);
    const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
    if (!caller) return refusal("authenticate before calling screen-preview", 401);
    const body = await readJsonBody(request);
    if (!body.ok) return refusal(body.reason, 400);
    const projectId = uuidField(body.value.projectId);
    const screenId = uuidField(body.value.screenId);
    const revision = body.value.revision ?? null;
    const number = integerField(revision);
    if (
      projectId === null ||
      screenId === null ||
      (revision !== null && (number === null || number < 1 || number > 2_147_483_647))
    ) {
      return refusal("screen-preview names the project, the screen, and a whole revision", 400);
    }
    const outcome = await readScreenPreview(caller.id, projectId, screenId, number);
    if (!outcome.ok) return rpcRefusal(outcome);
    return json({ html: await previewPage(outcome.value as PreviewInput) }, 200);
  }),
);
