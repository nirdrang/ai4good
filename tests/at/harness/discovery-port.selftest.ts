import { afterEach, describe, expect, it, vi } from 'vitest';
import { discoveryPort, discoveryRefusal, filesReading, isDiscoveryState, parseDiscoveryResponse } from '../../../src/lib/discovery-port.ts';
import { AI_UNAVAILABLE } from '../../../supabase/functions/_shared/ai-unavailable.ts';
import type { DiscoveryState } from '../../../src/lib/discovery-stream.ts';

vi.mock('../../../src/lib/supabase', () => ({
  supabaseUrl: () => 'http://localhost:54321',
  supabasePublishableKey: () => 'public-key',
  getSupabase: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'user-token' } } }) } }),
}));

const state: DiscoveryState = {
  project: { title: 'Scheduling', organizationName: 'Kitchen', funded: false },
  brief: { revision: 1, need: { text: 'Scheduling', source: { kind: 'intake' } }, usersToday: null, successMeasure: null,
    topics: [], questions: [], dataTier: null, fit: null, causeLabels: [] },
  transcript: [], files: [], sampleDataAgreementNeeded: false, confirmation: null,
  usage: { dailyLeft: 10, dailyGrant: 10, availableMicros: 0, reservedMicros: 0, allocationMicros: 0,
    settledMicros: 0, holdMicros: 0, nextResetAt: null, nextReply: 'free' },
};

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Discovery response parsing', () => {
  it('reads the complete screen state', () => {
    expect(parseDiscoveryResponse(JSON.stringify({ ok: true, state }), 'state', isDiscoveryState)).toEqual({ ok: true, value: state });
  });
  it.each(['stale-revision', 'file-limit', 'duplicate-file', 'daily-limit', 'finished', 'mode-changed', 'file-reading'])('preserves %s refusals', (kind) => {
    expect(parseDiscoveryResponse(JSON.stringify({ ok: false, kind, reason: 'Blocked' }), 'state', isDiscoveryState))
      .toEqual({ ok: false, refusal: { kind, reason: 'Blocked' } });
  });
  it.each(['<html>Gateway error</html>', '', 'null', '{"ok":true}', '{"ok":true,"state":{}}'])('refuses malformed response %s', (text) => {
    expect(parseDiscoveryResponse(text, 'state', isDiscoveryState).ok).toBe(false);
  });
  it('maps a refusal without a kind', () => {
    expect(discoveryRefusal({ reason: 'Sign in' })).toEqual({ kind: 'refused', reason: 'Sign in' });
  });
  it('unwraps a failed model turn refusal without losing its kind', () => {
    expect(discoveryRefusal({ ok: false, reason: JSON.stringify({ kind: 'invalid-request', reason: 'the reply could not be read' }) }))
      .toEqual({ kind: 'invalid-request', reason: 'the reply could not be read' });
  });
  it('only files being read keep polling', () => {
    expect(filesReading([])).toBe(false);
    for (const status of [{ kind: 'reading', percent: 0 }, { kind: 'ready', facts: 2 }, { kind: 'failed', reason: 'Bad file' }] as const) {
      expect(filesReading([{ id: 'f', name: 'file.pdf', sizeBytes: 4, tookFromIt: null, status }])).toBe(status.kind === 'reading');
    }
  });
});

describe('A first read that fails', () => {
  const opened = (answer: () => Promise<Response>) => {
    vi.stubGlobal('fetch', vi.fn(answer));
    return discoveryPort({ organizationId: 'org', projectId: 'project' }).load();
  };
  const noKind = JSON.stringify({ ok: false, reason: 'No' });
  it.each([401, 500, 502, 503])('is not a refusal when the server answers %i without a kind', async (status) => {
    expect(await opened(async () => new Response(noKind, { status }))).toMatchObject({ ok: false, refusal: { kind: 'request-failed' } });
  });
  it('is not a refusal when the connection fails', async () => {
    expect(await opened(async () => { throw new TypeError('Failed to fetch'); })).toMatchObject({ ok: false, refusal: { kind: 'request-failed' } });
  });
  it('is not a refusal when the first reply ends in a server error', async () => {
    const answers = [new Response(JSON.stringify({ ok: true, brief: null })), new Response(noKind, { status: 502 })];
    expect(await opened(async () => answers.shift()!)).toMatchObject({ ok: false, refusal: { kind: 'request-failed' } });
  });
  it.each([400, 404])('is a refusal when the link or the account is wrong (%i)', async (status) => {
    expect(await opened(async () => new Response(noKind, { status }))).toMatchObject({ ok: false, refusal: { kind: 'refused' } });
  });
});

describe('Discovery polling and writes', () => {
  it('requests the edge stream with the signed-in token and screen answers', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('data: {"type":"finish"}\n\ndata: [DONE]\n\n', { headers: { 'Content-Type': 'text/event-stream' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    const stream = await port.chat.sendMessages({ trigger: 'submit-message', chatId: 'chat', messageId: undefined, abortSignal: undefined, messages: [{ id: 'answer', role: 'user', parts: [{ type: 'text', text: 'Yes' }] }],
      body: { mode: 'answer', answers: [], message: 'Yes', expectedCharge: 'free' } });
    expect(fetcher.mock.calls[0][1].headers).toMatchObject({ accept: 'text/event-stream', authorization: 'Bearer user-token', apikey: 'public-key' });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ organizationId: 'org', projectId: 'project', userMessageId: 'answer', mode: 'answer', message: 'Yes', expectedCharge: 'free' });
    const reader = stream.getReader();
    while (!(await reader.read()).done) {}
  });
  it('reports a reply that ends before its end mark as a broken connection', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('data: {"type":"start","messageId":"reply"}\n\n', { headers: { 'Content-Type': 'text/event-stream' } }))
      .mockResolvedValue(new Response(JSON.stringify({ ok: true, state }))));
    const stream = await discoveryPort({ organizationId: 'org', projectId: 'project' }).chat.sendMessages({ trigger: 'submit-message', chatId: 'chat', messageId: undefined, abortSignal: undefined,
      messages: [{ id: 'answer', role: 'user', parts: [{ type: 'text', text: 'Yes' }] }], body: {} });
    const reader = stream.getReader();
    await expect((async () => { while (!(await reader.read()).done) {} })()).rejects.toBeInstanceOf(TypeError);
  });
  it.each([[502, 'request-failed'], [503, 'turn-in-flight'], [409, 'turn-in-flight']])('turns a refused send with status %i into the kind %s', async (status, kind) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, reason: 'No', ...(status !== 502 ? { kind } : {}) }), { status }))
      .mockResolvedValue(new Response(JSON.stringify({ ok: true, state }))));
    const sent = discoveryPort({ organizationId: 'org', projectId: 'project' }).chat.sendMessages({ trigger: 'submit-message', chatId: 'chat', messageId: undefined, abortSignal: undefined,
      messages: [{ id: 'answer', role: 'user', parts: [{ type: 'text', text: 'Yes' }] }], body: {} });
    await expect(sent).rejects.toThrow(JSON.stringify({ kind, reason: 'No' }));
  });
  it('polls while reading, stops at ready, and stops when the last subscriber leaves', async () => {
    vi.useFakeTimers();
    const reading = { ...state, files: [{ id: 'f', name: 'file.pdf', sizeBytes: 4, tookFromIt: null, status: { kind: 'reading', percent: 0 } }] };
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state: reading })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    await port.load();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const listener = vi.fn();
    const unsubscribe = port.subscribe(listener);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenCalledWith(state);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(fetcher).toHaveBeenCalledTimes(2);
    unsubscribe();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('loads once after a write and sends only the signed-in token and public key', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, brief: state.brief })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    const listener = vi.fn();
    const unsubscribe = port.subscribe(listener);
    await port.askTopic({ topicId: 'owner' });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ organizationId: 'org', projectId: 'project', action: 'ask', topicId: 'owner' });
    expect(fetcher.mock.calls[0][1].headers).toEqual({ Authorization: 'Bearer user-token', apikey: 'public-key', 'Content-Type': 'application/json' });
    expect(listener).toHaveBeenCalledWith(state);
    unsubscribe();
  });
  it('posts publish and undo to the brief route and reads their fields', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, brief: state.brief, published: { revision: 4 } })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, brief: state.brief, published: null })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    expect(await port.publish({ revision: 4 })).toEqual({ ok: true, value: { revision: 4 } });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ organizationId: 'org', projectId: 'project', action: 'publish', revision: 4 });
    expect(await port.undoSuggestion({ topicId: 'owner', revision: 5 })).toEqual({ ok: true, value: state.brief });
    expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual({ organizationId: 'org', projectId: 'project', action: 'undo', topicId: 'owner', revision: 5 });
  });
  it('returns the refusal when publish is refused', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, kind: 'not-confirmed', reason: 'Finish first.' }), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    expect(await port.publish({ revision: 2 })).toEqual({ ok: false, refusal: { kind: 'not-confirmed', reason: 'Finish first.' } });
  });
  it('refreshes a stale revision before returning its refusal', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, kind: 'stale-revision', reason: 'Reload' }), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    const listener = vi.fn();
    const unsubscribe = port.subscribe(listener);
    expect(await port.saveBriefEdit({ sectionId: 'need', text: 'Updated', baseRevision: 1 })).toEqual({ ok: false, refusal: { kind: 'stale-revision', reason: 'Reload' } });
    expect(listener).toHaveBeenCalledWith(state);
    unsubscribe();
  });
  it('gives an open screen the frozen brief when its message is refused', async () => {
    const frozen = { ...state, frozen: { laterChanges: true, planReady: true } };
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, kind: 'discovery-frozen', reason: 'Closed' }), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state: frozen })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    const listener = vi.fn();
    const unsubscribe = port.subscribe(listener);
    await expect(port.chat.sendMessages({ trigger: 'submit-message', chatId: 'chat', messageId: undefined, abortSignal: undefined, messages: [{ id: 'answer', role: 'user', parts: [{ type: 'text', text: 'Yes' }] }],
      body: { mode: 'answer', answers: [], message: 'Yes', expectedCharge: 'free' } })).rejects.toThrow('discovery-frozen');
    await vi.waitFor(() => expect(listener).toHaveBeenCalledWith(frozen));
    unsubscribe();
  });
  it('gives every open screen the frozen brief when one of them loads it', async () => {
    const frozen = { ...state, frozen: { laterChanges: false, planReady: true } };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state: frozen }))));
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    const listener = vi.fn();
    const unsubscribe = port.subscribe(listener);
    await port.load();
    expect(listener).toHaveBeenCalledWith(frozen);
    unsubscribe();
  });
  it('does one free opening and reloads its saved state', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, brief: null })))
      .mockResolvedValueOnce(new Response('data: {"type":"finish"}\n\n'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, state })));
    vi.stubGlobal('fetch', fetcher);
    const port = discoveryPort({ organizationId: 'org', projectId: 'project' });
    const [first, second] = await Promise.all([port.load(), port.load()]);
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toMatchObject({ mode: 'opening', answers: [], expectedCharge: 'free', userMessageId: 'opening-project' });
  });
  it('says that the AI is unavailable when the provider refuses the opening', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, brief: null })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, reason: JSON.stringify(AI_UNAVAILABLE) }), { status: 502 })));
    expect(await discoveryPort({ organizationId: 'org', projectId: 'project' }).load()).toEqual({ ok: false, refusal: AI_UNAVAILABLE });
  });
  it('says that the AI is unavailable as soon as an opening shared with another page has failed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (url: string) => url.endsWith('discovery-message')
      ? new Response(JSON.stringify({ ok: false, kind: 'turn-not-open', reason: 'open' }), { status: 409 })
      : new Response(JSON.stringify({ ok: true, brief: null }))));
    expect(await discoveryPort({ organizationId: 'org', projectId: 'project' }).load()).toEqual({ ok: false, refusal: AI_UNAVAILABLE });
  });
  it('joins an opening that another page has asked for again', async () => {
    const answers = [
      { ok: true, brief: null },
      { ok: false, kind: 'turn-not-open', reason: 'closed' },
      { ok: true, brief: null, conversation: { turns: [{ billing: 'opening', status: 'failed' }, { billing: 'opening', status: 'open' }] } },
      { ok: true },
      { ok: true, state },
    ];
    const fetcher = vi.fn(async (_url: string) => {
      const answer = answers.shift()!;
      return new Response(JSON.stringify(answer), { status: answer.ok ? 200 : 409 });
    });
    vi.stubGlobal('fetch', fetcher);
    expect(await discoveryPort({ organizationId: 'org', projectId: 'project' }).load()).toEqual({ ok: true, value: state });
    expect(fetcher.mock.calls.filter(([url]) => url.endsWith('discovery-message'))).toHaveLength(2);
  });
});
