import { afterEach, expect, it, vi } from 'vitest';
import { intakePort } from '../../../src/lib/intake-port.ts';
import type { ProjectId } from '../../../src/components/project-intake/port.ts';
import { AI_ANSWER_UNUSABLE, AI_UNAVAILABLE } from '../../../supabase/functions/_shared/ai-unavailable.ts';

vi.mock('../../../src/lib/supabase', () => ({
  supabaseUrl: () => 'http://localhost:54321', supabasePublishableKey: () => 'public-key',
  getSupabase: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'user-token' } } }) } }),
}));
afterEach(() => { vi.unstubAllGlobals(); });

it.each([
  ['the provider fails', { ok: false, reason: JSON.stringify(AI_UNAVAILABLE) }, 502, 'ai-unavailable'],
  ['the AI answer cannot be used', { ok: false, reason: JSON.stringify(AI_ANSWER_UNUSABLE) }, 502, 'ai-answer-unusable'],
  ['another page shared the failed opening', { ok: false, kind: 'turn-not-open', reason: 'closed' }, 409, 'ai-unavailable'],
  ['the caller may not open it', { ok: false, reason: 'no such thing is visible to this caller' }, 404, 'unavailable'],
])('an opening refused because %s gives the matching refusal', async (_why, body, status, kind) => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('discovery-message')
    ? new Response(JSON.stringify(body), { status }) : new Response(JSON.stringify({ ok: true, brief: null }))));
  expect(await intakePort({ organizationId: 'org' }).discoveryOpening('project' as ProjectId)).toMatchObject({ ok: false, refusal: { kind } });
});
