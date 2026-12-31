import { requireEnv } from './env.ts';
import { requestBody } from './openai-compatible-request.ts';
import { conversationId } from './openai-responses-request.ts';
import { JsonTextFieldDecoder } from './json-text-decoder.ts';
import type { ModelUsage } from './discovery-metering.ts';
import type { DiscoveryModelAnswer, DiscoveryModelRequest, MessagesPort } from './discovery-turn.ts';

const completionsUrl = (): string => {
  const base = requireEnv('DISCOVERY_BASE_URL').replace(/\/$/, '');
  return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
};

const servedModel = (): string => requireEnv('DISCOVERY_MODEL');

async function post(request: DiscoveryModelRequest, stream: boolean, signal?: AbortSignal): Promise<Response> {
  return fetch(completionsUrl(), {
    method: 'POST',
    headers: {
      authorization: `Bearer ${requireEnv('DISCOVERY_API_KEY')}`,
      'content-type': 'application/json',
      'user-agent': 'ai4good-discovery/1.0',
      'x-opencode-session': await conversationId(request),
    },
    body: JSON.stringify(requestBody(request, stream, servedModel(), Deno.env.get('DISCOVERY_REASONING_EFFORT') || request.effort)),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(120_000)]) : AbortSignal.timeout(120_000),
  });
}

function usageOf(value: unknown, fallbackOutput: number): ModelUsage {
  const usage = value !== null && typeof value === 'object'
    ? value as { prompt_tokens?: unknown; completion_tokens?: unknown; prompt_tokens_details?: { cached_tokens?: unknown } } : {};
  const cached = usage.prompt_tokens_details?.cached_tokens;
  const inputTokens = typeof usage.prompt_tokens === 'number' && Number.isFinite(usage.prompt_tokens) ? usage.prompt_tokens : 0;
  const outputTokens = typeof usage.completion_tokens === 'number' && Number.isFinite(usage.completion_tokens) ? usage.completion_tokens : fallbackOutput;
  return { inputTokens, outputTokens, cachedInputTokens: typeof cached === 'number' && Number.isFinite(cached) ? cached : 0 };
}

const providerError = (error: { message?: unknown }): string => `the provider failed: ${error.message ?? 'no reason given'}`;

function toolFromArguments(name: string, raw: unknown): { name: string; input: unknown } | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  try {
    return { name, input: JSON.parse(raw) };
  } catch {
    return null;
  }
}

function answerFromPayload(payload: unknown, fallbackModel: string): DiscoveryModelAnswer {
  if (payload === null || typeof payload !== 'object') return { ok: false, status: null, reason: 'the provider returned no message' };
  const body = payload as {
    error?: { message?: unknown } | null;
    model?: unknown;
    usage?: unknown;
    choices?: { finish_reason?: unknown; message?: { tool_calls?: { function?: { name?: unknown; arguments?: unknown } }[] } }[];
  };
  if (body.error) return { ok: false, status: null, reason: providerError(body.error) };
  const choice = body.choices?.[0];
  const call = choice?.message?.tool_calls?.[0];
  const name = typeof call?.function?.name === 'string' ? call.function.name : 'reply';
  return {
    ok: true,
    text: '',
    stopReason: typeof choice?.finish_reason === 'string' ? choice.finish_reason : 'stop',
    model: typeof body.model === 'string' ? body.model : fallbackModel,
    usage: usageOf(body.usage, 0),
    toolUse: toolFromArguments(name, call?.function?.arguments),
  };
}

async function createOnce(request: DiscoveryModelRequest): Promise<DiscoveryModelAnswer> {
  try {
    const response = await post(request, false);
    const text = await response.text();
    if (!response.ok) return { ok: false, status: response.status, reason: `the provider answered ${response.status}` };
    return answerFromPayload(JSON.parse(text), request.model);
  } catch (error) {
    return { ok: false, status: null, reason: error instanceof Error ? error.message : String(error) };
  }
}

async function streamOnce(
  request: DiscoveryModelRequest, onDelta: (text: string) => void, signal: AbortSignal,
): Promise<{ answer: DiscoveryModelAnswer; sawArguments: boolean }> {
  const decoder = new JsonTextFieldDecoder('text');
  let argumentsText = '';
  let toolName = 'reply';
  let model = request.model;
  let usage: unknown = null;
  let sawChunk = false;
  let finished = false;
  const failed = (status: number | null, reason: string) => ({ answer: { ok: false as const, status, reason }, sawArguments: argumentsText !== '' });
  try {
    if (signal.aborted) return failed(499, 'the client cancelled before the provider answered');
    const response = await post(request, true, signal);
    if (!response.ok || response.body === null) {
      return failed(response.status, `the provider answered ${response.status}`);
    }
    const reader = response.body.getReader();
    const textDecoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      sawChunk = true;
      buffer += textDecoder.decode(step.value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') finished = true;
        if (data === '' || data === '[DONE]') continue;
        const event = JSON.parse(data) as {
          error?: { message?: unknown } | null;
          model?: unknown;
          usage?: unknown;
          choices?: { finish_reason?: unknown; delta?: { tool_calls?: { function?: { name?: unknown; arguments?: unknown } }[] } }[];
        };
        if (event.error) return failed(null, providerError(event.error));
        if (event.choices?.[0]?.finish_reason === 'error') return failed(null, providerError({}));
        if (event.choices?.[0]?.finish_reason) finished = true;
        if (typeof event.model === 'string') model = event.model;
        if (event.usage) usage = event.usage;
        const call = event.choices?.[0]?.delta?.tool_calls?.[0];
        if (typeof call?.function?.name === 'string' && call.function.name.length > 0) toolName = call.function.name;
        if (typeof call?.function?.arguments === 'string' && (toolName === 'reply' || request.toolChoice?.name === 'reply')) {
          argumentsText += call.function.arguments;
          const decoded = decoder.push(call.function.arguments);
          if (decoded.length > 0) onDelta(decoded);
        }
      }
    }
    if (signal.aborted) {
      return failed(499, sawChunk ? 'the client cancelled the reply' : 'the client cancelled before the provider answered');
    }
    if (!finished) return failed(null, 'the provider stream ended before the reply was finished');
    return {
      answer: {
        ok: true, text: '', stopReason: 'stop', model, usage: usageOf(usage, 0),
        toolUse: toolFromArguments(toolName, argumentsText),
      },
      sawArguments: argumentsText !== '',
    };
  } catch (error) {
    if (signal.aborted) return failed(499, sawChunk ? 'the client cancelled the reply' : 'the client cancelled before the provider answered');
    return failed(null, error instanceof Error ? error.message : String(error));
  }
}

function missedTool(request: DiscoveryModelRequest, answer: DiscoveryModelAnswer): boolean {
  return request.toolChoice !== undefined && answer.ok && answer.toolUse == null;
}

function withEarlierUsage(earlier: DiscoveryModelAnswer, answer: DiscoveryModelAnswer): DiscoveryModelAnswer {
  if (!earlier.ok || !answer.ok) return answer;
  return { ...answer, usage: {
    inputTokens: earlier.usage.inputTokens + answer.usage.inputTokens,
    outputTokens: earlier.usage.outputTokens + answer.usage.outputTokens,
    cachedInputTokens: (earlier.usage.cachedInputTokens ?? 0) + (answer.usage.cachedInputTokens ?? 0),
  }, requestUsage: [earlier.usage, answer.usage] };
}

export function openaiCompatiblePort(): MessagesPort {
  return {
    model: servedModel(),
    create: async (request) => {
      const first = await createOnce(request);
      return missedTool(request, first) ? withEarlierUsage(first, await createOnce(request)) : first;
    },
    stream: async (request, onDelta, signal) => {
      const first = await streamOnce(request, onDelta, signal);
      if (first.sawArguments || signal.aborted || !missedTool(request, first.answer)) return first.answer;
      return withEarlierUsage(first.answer, (await streamOnce(request, onDelta, signal)).answer);
    },
  };
}
