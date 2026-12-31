import Anthropic from 'npm:@anthropic-ai/sdk@0.115.0';
import { requireEnv } from './env.ts';
import { JsonTextFieldDecoder } from './json-text-decoder.ts';
import type { DiscoveryModelAnswer, DiscoveryModelRequest, MessagesPort } from './discovery-turn.ts';

export const DISCOVERY_CLIENT_MODEL = 'claude-opus-5';
const clientForCall = () => new Anthropic({ apiKey: requireEnv('ANTHROPIC_API_KEY'), maxRetries: 0, timeout: 120_000 });
const systemFor = (request: DiscoveryModelRequest) => request.system.map((block) => ({
  type: 'text' as const, text: block.text,
  ...(block.cached ? { cache_control: { type: 'ephemeral' as const } } : {}),
}));
const servedModel = () => Deno.env.get('DISCOVERY_MODEL') ?? DISCOVERY_CLIENT_MODEL;
const paramsFor = (request: DiscoveryModelRequest) => ({
  model: servedModel(), max_tokens: request.maxTokens, system: systemFor(request),
  messages: request.messages.map((message, index) => index === request.messages.length - 1 && request.images?.length
    ? { role: message.role, content: [
        { type: 'text' as const, text: message.content },
        ...request.images.map((image) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: image.mediaType, data: image.data } })),
      ] }
    : message), tools: [...request.tools],
  ...(request.toolChoice ? { tool_choice: request.toolChoice } : {}),
  ...(servedModel() === DISCOVERY_CLIENT_MODEL ? { output_config: { effort: request.effort } } : {}),
  betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const,
});
const failure = (error: unknown): DiscoveryModelAnswer => ({
  ok: false, status: error instanceof Anthropic.APIError ? error.status ?? null : null,
  reason: error instanceof Error ? error.message : String(error),
});
type UsageFields = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};
function foldedInputTokens(usage: UsageFields, fallback = 0): number {
  if (usage.input_tokens == null && usage.cache_creation_input_tokens == null && usage.cache_read_input_tokens == null) {
    return fallback;
  }
  return (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
}
function answerFrom(message: Anthropic.Beta.Messages.BetaMessage): DiscoveryModelAnswer {
  const tool = message.content.find((block) => block.type === 'tool_use');
  return { ok: true, text: message.content.filter((block) => block.type === 'text').map((block) => block.text).join(''),
    stopReason: message.stop_reason ?? 'end_turn', model: message.model,
    usage: { inputTokens: foldedInputTokens(message.usage), outputTokens: message.usage.output_tokens,
      cachedInputTokens: message.usage.cache_read_input_tokens ?? 0 },
    toolUse: tool ? { name: tool.name, input: tool.input } : null };
}
export function anthropicMessagesPort(): MessagesPort {
  return {
    model: servedModel(),
    create: async (request) => {
      try { return answerFrom(await clientForCall().beta.messages.create(paramsFor(request))); }
      catch (error) { return failure(error); }
    },
    stream: async (request, onDelta, signal) => {
      let text = '';
      let model = request.model;
      let inputTokens = 0;
      let toolName = '';
      const replyText = new JsonTextFieldDecoder('text');
      const cancelledBeforeAnswer = (): DiscoveryModelAnswer => ({
        ok: false, status: 499, reason: 'the client cancelled before the provider answered',
      });
      const observe = (event: Anthropic.Beta.Messages.BetaRawMessageStreamEvent) => {
        if (event.type === 'message_start') {
          model = event.message.model;
          inputTokens = foldedInputTokens(event.message.usage);
        } else if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
          toolName = event.content_block.name;
        } else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          text += event.delta.text;
        } else if (event.type === 'content_block_delta' && event.delta.type === 'input_json_delta' && (toolName === 'reply' || request.toolChoice?.name === 'reply')) {
          const decoded = replyText.push(event.delta.partial_json);
          if (decoded.length > 0) onDelta(decoded);
        }
      };
      try {
        if (signal.aborted) return cancelledBeforeAnswer();
        const client = clientForCall();
        const stream = client.beta.messages.stream(paramsFor(request), { signal: AbortSignal.any([signal, AbortSignal.timeout(120_000)]) });
        stream.on('streamEvent', observe);
        const message = await stream.finalMessage();
        return signal.aborted ? cancelledBeforeAnswer() : answerFrom(message);
      } catch (error) {
        return signal.aborted ? cancelledBeforeAnswer() : failure(error);
      }
    },
  };
}
