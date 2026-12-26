import type { Caller } from './caller.ts';
import type { Called } from './coordinator.ts';
import { coordinatorWorker, edgeHandler, json, readJsonBody, refusal, requireEnv, resolveCaller } from './edge.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function uuidOf(value: unknown): string | null {
  return typeof value === 'string' && UUID.test(value) ? value : null;
}

export function coordinatorRefusal(called: Extract<Called, { ok: false }>): Response {
  const status = called.code === '42501' ? 403 : called.code === '22023' ? 400 : called.code === 'P0002' ? 404 : called.code === '55000' ? 409 : 502;
  return json({ ok: false, kind: status === 502 ? 'refused' : called.details ?? 'refused', reason: called.message }, status);
}

export type CoordinatorWorker = ReturnType<typeof coordinatorWorker>;

export function volunteerRoute(
  name: string,
  handle: (caller: Caller, body: Record<string, unknown>, worker: CoordinatorWorker) => Promise<Response>,
): (request: Request) => Promise<Response> {
  const supabaseUrl = requireEnv('SUPABASE_URL');
  const anonKey = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');
  return edgeHandler(name, async (request) => {
    if (request.method !== 'POST') return refusal(`${name} accepts POST only`, 405);
    const caller = await resolveCaller(request, supabaseUrl, anonKey);
    if (!caller) return refusal(`authenticate before calling ${name}`, 401);
    const body = await readJsonBody(request);
    if (!body.ok) return refusal(body.reason, 400);
    return handle(caller, body.value, coordinatorWorker());
  });
}
