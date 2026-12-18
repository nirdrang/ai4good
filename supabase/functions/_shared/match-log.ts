export type MatchLogRead =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly message: string; readonly details: string | null; readonly code: string | null };

export type MatchLogAnswer = { readonly status: number; readonly body: Record<string, unknown> };

export function matchLogAnswer(read: MatchLogRead): MatchLogAnswer {
  if (read.ok) return { status: 200, body: { ok: true, events: read.value } };
  if (read.code === '42501') return { status: 403, body: { ok: false, kind: read.details ?? 'refused', reason: read.message } };
  throw new Error(read.message);
}
