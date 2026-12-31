import {
  edgeHandler,
  json,
  readNgoCredit,
  refusal,
  requireEnv,
  resolveCaller,
} from "../_shared/edge.ts";

const SUPABASE_URL = requireEnv("SUPABASE_URL");
const ANON_KEY = requireEnv("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY");

Deno.serve(
  edgeHandler("ngo-credit", async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return refusal("ngo-credit accepts POST only", 405);
    const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
    if (!caller) return refusal("authenticate before reading your credit", 401);
    const credit = await readNgoCredit(caller.id);
    if (!credit.ok) throw new Error(credit.message);
    if (credit.value === null)
      return json(
        { ok: false, kind: "not-an-admin", reason: "only an organisation admin reads its credit" },
        403,
      );
    return json({ ok: true, credit: credit.value }, 200);
  }),
);
