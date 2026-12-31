import {
  APICallError,
  generateText,
  jsonSchema,
  NoObjectGeneratedError,
  Output,
  type JSONSchema7,
  type ModelMessage,
} from "npm:ai@7.0.102";
import {
  modelPriced,
  prdModel,
  usageOf,
  type PrdModelSettings,
  type PrdTurnDeps,
  type PrdUsage,
} from "../prd/turn.ts";
import { isRecord, type SettleDatabase } from "../write-routes.ts";
import { commitScreens } from "./commit.ts";
import {
  DRAW_RULES,
  drawPrompt,
  PLAN_RULES,
  planPrompt,
  repairPrompt,
  type DrawClaim,
  type PlanClaim,
} from "./prompts.ts";
import { dataProblems, linkedScreens, screenProblems } from "./source.ts";

const WORKERS = 3;
const CLAIM_MS = 100_000;
const UNIT_MS = 150_000;
const MAX_REQUESTS = 4;
const MAX_PROBLEMS = 20;
const MAX_PROBLEM = 500;

type Claim = PlanClaim | DrawClaim;
type Job = {
  database: SettleDatabase;
  model: PrdTurnDeps["model"];
  settings: PrdModelSettings;
  project: string;
};
type Plan = {
  requirements: { name: string }[];
  screens: { key: string; requirement: string; criteria: string[]; opens: string[] }[];
  startKey: string | null;
  uncovered: { criterion: string }[];
  dataSource: string;
};

const text: JSONSchema7 = { type: "string" };
const texts: JSONSchema7 = { type: "array", items: text };
const record = (properties: Record<string, JSONSchema7>): JSONSchema7 => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
const list = (properties: Record<string, JSONSchema7>): JSONSchema7 => ({
  type: "array",
  items: record(properties),
});

const planSchema = jsonSchema<Plan>(
  record({
    requirements: list({ name: text, stories: texts }),
    screens: list({
      key: text,
      title: text,
      requirement: text,
      brief: text,
      criteria: texts,
      opens: texts,
    }),
    startKey: { type: ["string", "null"] },
    uncovered: list({ criterion: text, title: text }),
    dataSource: text,
  }),
);

async function called(
  { database }: Job,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const result = await database(name, args);
  if (!result.ok) throw new Error(`${name}: ${result.message}`);
  return result.value;
}

const unitOf = (job: Job, claim: Claim) => ({
  p_project: job.project,
  p_screen: claim.unit === "plan" ? null : claim.screen.id,
  p_attempt: claim.attempt,
});

async function ask(
  job: Job,
  claim: Claim,
  request: number,
  messages: ModelMessage[],
  abortSignal: AbortSignal,
): Promise<string | null> {
  abortSignal.throwIfAborted();
  const event = { p_work: claim.workId, p_event_id: `${claim.workId}:${request}` };
  const next = await called(job, "screen_unit_call", {
    ...unitOf(job, claim),
    p_event_id: event.p_event_id,
  });
  if (next === "stop" || next === "credit") return null;
  if (next !== "go") throw new Error("the paid work allows no more model requests");
  const settle = async (usage: PrdUsage | null) => {
    if (usage !== null) await called(job, "screen_work_settle", { ...event, p_usage: usage });
  };
  try {
    const result = await generateText({
      model: job.model ?? prdModel(claim.workId, job.settings),
      ...(claim.unit === "plan"
        ? {
            instructions: PLAN_RULES,
            output: Output.object({ schema: planSchema, name: "ScreenPlan" }),
          }
        : { instructions: DRAW_RULES }),
      messages,
      maxRetries: 0,
      abortSignal,
      providerOptions: { openai: { reasoningEffort: "medium", store: false } },
    });
    await settle(usageOf(result.usage));
    return result.text;
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      await settle(error.usage === undefined ? null : usageOf(error.usage));
      return error.text ?? "";
    }
    const status = APICallError.isInstance(error) ? (error.statusCode ?? 0) : 0;
    if (status >= 400 && status < 500 && status !== 408) {
      await settle({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
    }
    throw error;
  }
}

async function saved(job: Job, name: string, args: Record<string, unknown>): Promise<string[]> {
  const result = await job.database(name, args);
  if (result.ok) return [];
  if (result.code?.startsWith("22")) return [result.message];
  throw new Error(`${name}: ${result.message}`);
}

function planOf(answer: string): Plan | null {
  try {
    const plan: unknown = JSON.parse(answer);
    return isRecord(plan) &&
      Array.isArray(plan.requirements) &&
      plan.requirements.every((one) => isRecord(one) && typeof one.name === "string") &&
      Array.isArray(plan.screens) &&
      plan.screens.every(
        (screen) =>
          isRecord(screen) &&
          typeof screen.requirement === "string" &&
          Array.isArray(screen.criteria) &&
          Array.isArray(screen.opens),
      ) &&
      Array.isArray(plan.uncovered) &&
      plan.uncovered.every(isRecord) &&
      typeof plan.dataSource === "string"
      ? (plan as Plan)
      : null;
  } catch {
    return null;
  }
}

function unreached({ screens, startKey }: Plan): string[] {
  const reached = new Set([startKey]);
  for (const key of reached)
    for (const next of screens.find((screen) => screen.key === key)?.opens ?? []) reached.add(next);
  return screens.map((screen) => screen.key).filter((key) => !reached.has(key));
}

async function savePlan(job: Job, claim: PlanClaim, answer: string): Promise<string[]> {
  const plan = planOf(answer);
  if (plan === null) return ["The answer is not the plan as one JSON object."];
  const named = new Set([
    ...plan.screens.flatMap((screen) => screen.criteria),
    ...plan.uncovered.map((one) => one.criterion),
  ]);
  const forgotten = claim.scope
    .flatMap((story) => story.criteria)
    .filter((criterion) => !named.has(criterion.id));
  const problems = [
    ...dataProblems(plan.dataSource).map((problem) => `dataSource: ${problem}`),
    ...forgotten.map(({ id }) => `Criterion ${id} is on no screen and not in uncovered.`),
    ...(plan.screens.length > 0 && !plan.screens.some((screen) => screen.key === plan.startKey)
      ? ["startKey is not the key of a screen."]
      : unreached(plan).map(
          (key) =>
            `No tap leads from the start screen to "${key}". Name it in opens and in the brief.`,
        )),
    ...plan.screens.flatMap(({ key, opens }) =>
      opens
        .filter((to) => !plan.screens.some((screen) => screen.key === to))
        .map((to) => `Screen "${key}" opens "${to}", which is not a screen.`),
    ),
  ];
  if (problems.length > 0) return problems;
  return saved(job, "screen_plan_save", {
    p_project: job.project,
    p_attempt: claim.attempt,
    p_plan: {
      ...plan,
      requirements: plan.requirements.map((one) => ({ ...one, name: one.name.trim() })),
      screens: plan.screens.map((one) => ({ ...one, requirement: one.requirement.trim() })),
    },
  });
}

async function saveDraw(job: Job, claim: DrawClaim, answer: string): Promise<string[]> {
  const source = answer.trim().replace(/^```\w*\n([\s\S]*?)\n?```$/, "$1") + "\n";
  const problems = screenProblems(
    source,
    claim.screens.map((screen) => screen.key),
    claim.dataSource,
    claim.screen.opens,
  );
  if (problems.length > 0) return problems;
  return saved(job, "screen_draw_save", {
    p_screen: claim.screen.id,
    p_attempt: claim.attempt,
    p_source: source,
    p_links: linkedScreens(source),
  });
}

async function runUnit(job: Job, claim: Claim): Promise<void> {
  const abortSignal = AbortSignal.timeout(UNIT_MS);
  try {
    const messages = claim.unit === "plan" ? planPrompt(claim, new Date()) : drawPrompt(claim);
    let problems: string[] = [];
    for (let request = 0; request < MAX_REQUESTS; request += 1) {
      const answer = await ask(job, claim, request, messages, abortSignal);
      if (answer === null) return;
      problems =
        claim.unit === "plan"
          ? await savePlan(job, claim, answer)
          : await saveDraw(job, claim, answer);
      problems = problems
        .slice(0, MAX_PROBLEMS)
        .map((one) => one.slice(0, MAX_PROBLEM).replace(/\p{Cs}$/u, ""));
      if (problems.length === 0) return;
      messages.push(...repairPrompt(answer, problems));
    }
    throw new Error(`the last answer was refused: ${problems.join(" ")}`);
  } catch (error) {
    const unit = claim.unit === "plan" ? "plan" : claim.screen.key;
    console.error(
      `screen work ${unit} of ${job.project}: ${error instanceof Error ? error.message : String(error)}`,
    );
    await job.database("screen_unit_fail", unitOf(job, claim));
  }
}

async function claimUnit(job: Job): Promise<Claim | null> {
  const claimed = await job.database("screen_claim", {
    p_project: job.project,
    p_model: job.settings.modelId,
  });
  if (claimed.ok) return claimed.value as Claim | null;
  console.error(`screen work of ${job.project}: ${claimed.message}`);
  return null;
}

async function drawUnits(job: Job): Promise<boolean> {
  const stopAt = Date.now() + CLAIM_MS;
  const running = new Set<Promise<void>>();
  let more = true;
  while (true) {
    while (more && running.size < WORKERS && Date.now() < stopAt) {
      const claim = await claimUnit(job);
      if (claim === null) {
        more = false;
        break;
      }
      const unit: Promise<void> = runUnit(job, claim)
        .catch((error: unknown) => console.error(`screen work of ${job.project}: ${String(error)}`))
        .finally(() => running.delete(unit));
      running.add(unit);
    }
    if (running.size === 0) return more;
    await Promise.race(running);
    more = true;
  }
}

export async function runScreenWork(deps: PrdTurnDeps, project: string): Promise<void> {
  const { rpc: database, model } = deps;
  let outOfTime = false;
  if (deps.settings !== null && (await modelPriced(database, deps.settings.modelId))) {
    outOfTime = await drawUnits({ database, model, settings: deps.settings, project });
  } else {
    console.error(`screen work of ${project}: the PRD model is not set up or has no price`);
  }
  await commitScreens(deps, project);
  if (outOfTime) await database("screen_kick", { p_project: project });
}
