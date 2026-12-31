import { appendFileSync } from "node:fs";
import { createOpenAI } from "@ai-sdk/openai";
import {
  generateText,
  isStepCount,
  tool,
  type LanguageModelUsage,
  type ModelMessage,
  type ToolSet,
} from "ai";
import { z } from "zod";
import { problems, type Files } from "./assemble.ts";

export const MODEL = "gpt-6-luna";
export const EFFORT = (process.env.EFFORT ?? "low") as "low" | "medium";

const RATES = {
  short: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  long: { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite: 0.625 },
};

export type Cost = {
  requests: number;
  input: number;
  cached: number;
  output: number;
  modelMs: number;
  usd: number;
};

function add(cost: Cost, usage: LanguageModelUsage) {
  if (usage.inputTokens === undefined || usage.outputTokens === undefined)
    throw new Error("A model request reported no usage.");
  const read = usage.inputTokenDetails.cacheReadTokens ?? 0;
  const write = usage.inputTokenDetails.cacheWriteTokens ?? 0;
  const rate = usage.inputTokens > 100_000 ? RATES.long : RATES.short;
  cost.requests += 1;
  cost.input += usage.inputTokens;
  cost.cached += read;
  cost.output += usage.outputTokens;
  cost.usd +=
    ((usage.inputTokens - read - write) * rate.input +
      read * rate.cacheRead +
      write * rate.cacheWrite +
      usage.outputTokens * rate.output) /
    1e6;
}

const provider = createOpenAI({ apiKey: process.env.DISCOVERY_API_KEY });

export async function ask(options: {
  system: string;
  messages: ModelMessage[];
  tools: ToolSet;
  steps: number;
  done?: () => boolean;
}) {
  const cost: Cost = { requests: 0, input: 0, cached: 0, output: 0, modelMs: 0, usd: 0 };
  const calls: string[] = [];
  let began = 0;
  const started = performance.now();
  await generateText({
    model: provider.responses(MODEL),
    instructions: options.system,
    messages: options.messages,
    tools: options.tools,
    maxRetries: 0,
    providerOptions: { openai: { reasoningEffort: EFFORT, store: false } },
    stopWhen: [isStepCount(options.steps), () => options.done?.() ?? false],
    onLanguageModelCallStart: () => void (began = performance.now()),
    onLanguageModelCallEnd: () => void (cost.modelMs += performance.now() - began),
    onStepFinish: (step) => {
      add(cost, step.usage);
      calls.push(...step.toolCalls.map((call) => call.toolName));
    },
  });
  return { cost, calls, ms: performance.now() - started };
}

export function fileTools(files: Files, state: { finished: boolean; rejected: string[] }) {
  return {
    write_file: tool({
      description: "Write one whole file under screens/. kit.tsx cannot be changed.",
      inputSchema: z.object({ path: z.string(), content: z.string() }),
      execute: ({ path, content }) => {
        if (!/^screens\/([a-z0-9-]+\.tsx?|flow\.json)$/.test(path) || path === "screens/kit.tsx")
          return `${path} cannot be written.`;
        files[path] = content;
        return "Written.";
      },
    }),
    finish: tool({
      description:
        "Check the screens. If the check passes, the work ends. If not, it returns the problems to repair.",
      inputSchema: z.object({}),
      execute: () => {
        const found = problems(files);
        if (found.length === 0) state.finished = true;
        else state.rejected.push(...found);
        return found.length === 0 ? "The check passed." : found.join("\n");
      },
    }),
  };
}

export function log(path: string, row: Record<string, unknown>) {
  appendFileSync(path, `${JSON.stringify(row)}\n`);
}
