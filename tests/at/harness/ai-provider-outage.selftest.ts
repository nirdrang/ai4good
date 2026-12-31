import { afterEach, describe, expect, it, vi } from 'vitest';
import { anthropicMessagesPort } from '../../../supabase/functions/_shared/anthropic-messages.ts';
import { openaiCompatiblePort } from '../../../supabase/functions/_shared/openai-compatible-messages.ts';
import { openaiResponsesPort } from '../../../supabase/functions/_shared/openai-responses-messages.ts';
import type { DiscoveryModelRequest, MessagesPort } from '../../../supabase/functions/_shared/discovery-turn.ts';

const ENV: Record<string, string> = { DISCOVERY_BASE_URL: 'https://provider.test/v1', DISCOVERY_MODEL: 'm', DISCOVERY_API_KEY: 'k', ANTHROPIC_API_KEY: 'k' };
const REQUEST: DiscoveryModelRequest = { model: 'm', maxTokens: 10, effort: 'low', system: [], messages: [{ role: 'user', content: 'x' }],
  tools: [], toolChoice: { type: 'tool', name: 'reply' } };
const PORTS: Record<string, () => MessagesPort> = {
  responses: () => openaiResponsesPort({ url: () => 'https://provider.test/v1/responses', apiKey: () => 'k', model: 'm' }),
  compatible: openaiCompatiblePort,
  anthropic: anthropicMessagesPort,
};
const ERROR = { code: 'server_error', message: 'Upstream overloaded' };
const call = (raw: string) => ({ choices: [{ index: 0, delta: { tool_calls: [{ index: 0, function: { name: 'reply', arguments: raw } }] } }] });
const sse = (...events: unknown[]) => events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');
const stream = (port: MessagesPort, signal = new AbortController().signal) => port.stream(REQUEST, () => {}, signal);

function provider(answer: (init: RequestInit) => Promise<Response>) {
  vi.stubGlobal('Deno', { env: { get: (name: string) => ENV[name] } });
  vi.stubGlobal('fetch', vi.fn((_url: unknown, init: RequestInit) => answer(init)));
}
const silent = (init: RequestInit) => new Promise<Response>((_, reject) => {
  init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('an outage that the provider reports after a 200', () => {
  it.each([['responses', { status: 'failed', error: ERROR, output: [] }], ['compatible', { error: ERROR }]])('%s: a failed body is a failure', async (name, body) => {
    provider(async () => new Response(JSON.stringify(body)));
    expect(await PORTS[name]!().create(REQUEST)).toMatchObject({ ok: false, reason: expect.stringContaining('Upstream overloaded') });
  });
  it.each([
    ['responses', 'a failed event', sse({ type: 'response.failed', response: { status: 'failed', error: ERROR } })],
    ['responses', 'a failed event with a usable tool call', sse({ type: 'response.failed', response: { error: ERROR, output: [{ type: 'function_call', name: 'reply', arguments: '{"text":"Thanks."}' }] } })],
    ['responses', 'a cut reply', sse({ type: 'response.function_call_arguments.delta', delta: '{"text":"Tha' })],
    ['compatible', 'an error event', sse({ error: ERROR })],
    ['compatible', 'an error after the whole tool call', sse(call('{"text":"Thanks."}'), { error: ERROR })],
    ['compatible', 'an error as the finish reason', sse(call('{"text":"Thanks."}'), { choices: [{ index: 0, finish_reason: 'error', delta: {} }] })],
    ['compatible', 'a cut reply', sse(call('{"text":"Tha'))],
    ['compatible', 'a cut after the whole tool call', sse(call('{"text":"Thanks."}'))],
  ])('%s: %s is a failure', async (name, _what, text) => {
    provider(async () => new Response(text));
    expect(await stream(PORTS[name]!())).toMatchObject({ ok: false, status: null });
  });
});

describe('a provider that never answers', () => {
  it.each(Object.keys(PORTS))('%s: a streamed reply stops at the time limit', async (name) => {
    const limit = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal);
    provider(silent);
    const answer = stream(PORTS[name]!());
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    limit.abort(new DOMException('The signal timed out', 'TimeoutError'));
    expect(await answer).toMatchObject({ ok: false, status: null });
    expect(timeout).toHaveBeenCalledWith(120_000);
  });
  it.each(Object.keys(PORTS))('%s: a reply that the client cancels is still a cancel', async (name) => {
    provider(silent);
    const client = new AbortController();
    const answer = stream(PORTS[name]!(), client.signal);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    client.abort();
    expect(await answer).toMatchObject({ ok: false, status: 499 });
  });
});
