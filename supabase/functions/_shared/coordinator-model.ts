import type { Called, CoordinatorCall, Talk } from './coordinator.ts';

const MAX_REQUESTS = 6;
const MAX_OUTPUT_TOKENS = 2000;

const INSTRUCTIONS = [
  'You are the project coordinator, the AI agent of one ai4good project. You talk with the volunteer developer assigned to the project.',
  'Code, not you, starts work on the boards: while the volunteer push is on, every unblocked PM requirement is pulled for the volunteer and every unblocked dev item under a pulled requirement is started. You never start, move or merge items yourself.',
  'You may pause or resume the push when the volunteer asks. You raise an ask for a major decision: a merge, a deploy, spending beyond the project credit, a delete, an unanswered product question, a conflict with an earlier ruling, or a message outside the project. Each ask has two to six options and the option you recommend.',
  'Read the boards and the open asks before you answer. Answer the volunteer once, with the reply tool, in plain short sentences.',
].join('\n');

type ToolSpec = { name: string; description: string; parameters: Record<string, unknown> };

const TOOLS: ToolSpec[] = [
  { name: 'read_boards', description: 'Read the PM and dev boards of the project and the push state.', parameters: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'list_asks', description: 'List the open asks that wait on the volunteer.', parameters: { type: 'object', properties: {}, additionalProperties: false } },
  {
    name: 'raise_ask',
    description: 'Ask the volunteer to decide a major decision. Asking the same key twice while open does nothing.',
    parameters: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['merge', 'sign_in', 'product_decision', 'deploy', 'spend', 'delete', 'conflict', 'outside_message'] },
        question: { type: 'string' },
        options: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 6 },
        recommended: { type: 'string' },
        blocks: { type: 'array', items: { type: 'string' } },
        key: { type: 'string' },
      },
      required: ['kind', 'question', 'options', 'recommended', 'blocks', 'key'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_push',
    description: 'Pause or resume the push for the volunteer, only when the volunteer asked for it.',
    parameters: { type: 'object', properties: { action: { type: 'string', enum: ['pause', 'resume'] } }, required: ['action'], additionalProperties: false },
  },
  {
    name: 'reply',
    description: 'Send your one answer to the volunteer. This ends your turn.',
    parameters: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
  },
];

type FunctionCall = { type: 'function_call'; call_id: string; name: string; arguments: string };
type ResponseBody = { id?: unknown; output?: unknown };

function messageText(output: unknown[]): string | null {
  const parts: string[] = [];
  for (const item of output) {
    const message = item as { type?: unknown; content?: unknown };
    if (message?.type !== 'message' || !Array.isArray(message.content)) continue;
    for (const part of message.content as { type?: unknown; text?: unknown }[]) {
      if (part?.type === 'output_text' && typeof part.text === 'string') parts.push(part.text);
    }
  }
  const text = parts.join('\n').trim();
  return text === '' ? null : text;
}

function outcome(called: Called): string {
  return JSON.stringify(called.ok ? called.value : { error: called.message });
}

async function runTool(call: CoordinatorCall, projectId: string, volunteerId: string | null, name: string, input: Record<string, unknown>): Promise<string> {
  switch (name) {
    case 'read_boards': return outcome(await call('coord_board_read', { p_project_id: projectId }));
    case 'list_asks': return outcome(await call('coord_turn_context', { p_project_id: projectId }));
    case 'raise_ask': return outcome(await call('coord_raise_ask', {
      p_project_id: projectId, p_kind: input.kind, p_question: input.question, p_options: input.options,
      p_recommended: input.recommended, p_blocks: input.blocks ?? [], p_dedupe_key: `model:${String(input.key ?? '')}`,
    }));
    case 'set_push':
      if (volunteerId === null) return JSON.stringify({ error: 'the project has no assigned volunteer' });
      return outcome(await call('coord_set_push', { p_account_id: volunteerId, p_project_id: projectId, p_action: input.action }));
    default: return JSON.stringify({ error: `no tool ${name}` });
  }
}

function parseArguments(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

export function coordinatorTalk(settings: { apiKey: string; model: string; fetch: typeof fetch }): Talk {
  const post = async (body: Record<string, unknown>): Promise<ResponseBody> => {
    const response = await settings.fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { authorization: `Bearer ${settings.apiKey}`, 'content-type': 'application/json', 'user-agent': 'ai4good-coordinator/1.0' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (!response.ok) throw new Error(`the provider answered ${response.status}`);
    return await response.json() as ResponseBody;
  };

  return async (projectId, call) => {
    const context = await call('coord_turn_context', { p_project_id: projectId });
    if (!context.ok) throw new Error(`coord_turn_context failed: ${context.message}`);
    const volunteerId = typeof (context.value as { volunteer_id?: unknown }).volunteer_id === 'string'
      ? (context.value as { volunteer_id: string }).volunteer_id : null;
    const tools = TOOLS.map((tool) => ({ type: 'function', name: tool.name, description: tool.description, parameters: tool.parameters, strict: false }));
    let requests = 0;
    let input: unknown[] = [{ role: 'user', content: `The conversation so far and the open asks, as JSON:\n${JSON.stringify(context.value)}` }];
    let previous: string | null = null;
    while (requests < MAX_REQUESTS) {
      requests += 1;
      const answer = await post({
        model: settings.model, instructions: INSTRUCTIONS, input, tools, max_output_tokens: MAX_OUTPUT_TOKENS,
        ...(previous === null ? {} : { previous_response_id: previous }),
      });
      previous = typeof answer.id === 'string' ? answer.id : null;
      const output = Array.isArray(answer.output) ? answer.output : [];
      const calls = output.filter((item): item is FunctionCall =>
        typeof item === 'object' && item !== null && (item as { type?: unknown }).type === 'function_call');
      if (calls.length === 0) return { reply: messageText(output), requests };
      input = [];
      let reply: string | null = null;
      for (const item of calls) {
        if (item.name === 'reply') {
          reply = String(parseArguments(item.arguments).text ?? '');
          continue;
        }
        input.push({ type: 'function_call_output', call_id: item.call_id, output: await runTool(call, projectId, volunteerId, item.name, parseArguments(item.arguments)) });
      }
      if (reply !== null) return { reply, requests };
      if (previous === null) return { reply: null, requests };
    }
    return { reply: null, requests };
  };
}
