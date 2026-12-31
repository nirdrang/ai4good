import { APICallError } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { chromium } from "playwright-core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { GithubFile, GithubRepo } from "../../../supabase/functions/_shared/github/repo.ts";
import type { PrdTurnDeps } from "../../../supabase/functions/_shared/prd/turn.ts";
import { runScreenWork } from "../../../supabase/functions/_shared/screens/draft.ts";
import {
  previewPage,
  type PreviewInput,
} from "../../../supabase/functions/_shared/screens/page.ts";
import { decideScreensAction } from "../../../supabase/functions/_shared/screens/routes.ts";
import type {
  AccountWriteRouteInput,
  SettleDatabase,
} from "../../../supabase/functions/_shared/write-routes.ts";
import {
  authPost,
  functionPostRaw,
  STACK_ENV,
  sqlClient,
  stackFromEnv,
  type Stack,
} from "./live-stack.ts";
import { creditProject } from "./prd-credit.ts";
import { addScope, madeSha } from "./prd-git.ts";
import { jsonValue, micros, world, type World } from "./prd-money-world.ts";

const live = Boolean(process.env[STACK_ENV.dbUrl]) && "Bun" in globalThis;
const MODEL = "claude-haiku-5-5";
const SETTINGS = { baseURL: "https://model.example/v1", modelId: MODEL, apiKey: "test-key" };

const STORIES = [
  {
    story: "A volunteer books a shift.",
    acceptanceCriteria: ["The open shifts are listed.", "A reminder is sent."],
  },
];
const PLAN = {
  requirements: [{ name: "Booking", stories: ["S1"] }],
  screens: [
    {
      key: "shifts",
      title: "Open shifts",
      requirement: "Booking",
      brief: "A list",
      criteria: ["S1.1"],
      opens: ["details"],
    },
    {
      key: "details",
      title: "One shift",
      requirement: "Booking",
      brief: "One",
      criteria: [],
      opens: [],
    },
  ],
  startKey: "shifts",
  uncovered: [{ criterion: "S1.2", title: "Reminder" }],
  dataSource: `export const shifts = [{ id: "sat", day: "Saturday 9 January" }];`,
};
const SHIFTS = `import { Card, Screen, Text, useNav } from "./kit";
import { shifts } from "./data";
export default function Shifts() {
  const nav = useNav();
  return (
    <Screen el="shifts" title="Open shifts">
      {shifts.map((shift) => (
        <Card el={"shift-" + shift.id} key={shift.id} onTap={() => nav.go("details", { id: shift.id })}>
          <Text el={"day-" + shift.id}>{shift.day}</Text>
        </Card>
      ))}
    </Screen>
  );
}`;
const DETAILS = `import { Screen, Text, useNav } from "./kit";
import { shifts } from "./data";
export default function Details() {
  const { params } = useNav();
  return (
    <Screen el="details" title="One shift">
      <Text el="day">{shifts.find((shift) => shift.id === params.id)?.day}</Text>
    </Screen>
  );
}`;
const BAD = `import { Screen } from "./kit";
export default function Details() {
  return <Screen el="details" title="One shift"><div>Hello</div></Screen>;
}`;

type Reply = string | Error | Promise<string>;
type Script = Record<string, Reply[]>;

function scripted(script: Script) {
  const asked: { unit: string; prompt: string }[] = [];
  const model = new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      const text = JSON.stringify(prompt);
      const unit = /Draw the screen \\"([a-z-]+)\\"/.exec(text)?.[1] ?? "plan";
      const reply = script[unit]?.[asked.filter((one) => one.unit === unit).length];
      asked.push({ unit, prompt: text });
      if (reply === undefined) throw new Error(`no reply is scripted for ${unit}`);
      if (reply instanceof Error) throw reply;
      return {
        content: [{ type: "text", text: await reply }],
        finishReason: { unified: "stop", raw: undefined },
        usage: {
          inputTokens: { total: 1000, noCache: 1000, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 100, text: 100, reasoning: 0 },
        },
        warnings: [],
      };
    },
  });
  return { model, asked };
}

const good = (): Script => ({
  plan: [JSON.stringify(PLAN)],
  shifts: [SHIFTS],
  details: [DETAILS],
});

type Down = { ok: false; kind: "uncertain"; reason: string };
const DOWN: Down = { ok: false, kind: "uncertain", reason: "GitHub is down" };

function repository() {
  const root = madeSha(crypto.randomUUID());
  const commits = new Map<string, { parent: string | null; files: GithubFile[] }>([
    [root, { parent: null, files: [] }],
  ]);
  const repo = {
    main: root,
    down: false,
    beforeAdvance: () => {},
    afterAdvance: null as Down | null,
    line(): string[] {
      const line: string[] = [];
      for (let sha: string | null = repo.main; sha; sha = commits.get(sha)!.parent) line.push(sha);
      return line.reverse();
    },
    push(files: GithubFile[], parent?: string): string {
      const sha = madeSha(crypto.randomUUID());
      commits.set(sha, { parent: parent ?? repo.main, files });
      return sha;
    },
    drawn: (): { sha: string; files: GithubFile[] }[] =>
      repo.line().flatMap((sha: string) => {
        const paths = commits.get(sha)!.files.map((file) => file.path);
        return paths.includes("screens/kit.tsx") ? [{ sha, files: commits.get(sha)!.files }] : [];
      }),
  };
  const github = {
    protection: async () =>
      repo.down ? DOWN : { ok: true, forbidsForcePushes: true, forbidsDeletion: true },
    head: async () => (repo.down ? DOWN : { ok: true, sha: repo.main }),
    writeCommit: async (_repo, parent, files) => ({ ok: true, sha: repo.push(files, parent) }),
    advance: async (_repo, sha) => {
      repo.beforeAdvance();
      if (commits.get(sha)!.parent !== repo.main)
        return { ok: true, result: "rejected", reason: "not a fast forward" };
      repo.main = sha;
      return repo.afterAdvance ?? { ok: true, result: "advanced" };
    },
    commitsSince: async (_repo, from) =>
      repo.line().includes(from)
        ? { ok: true, result: "commits", commits: [] }
        : { ok: true, result: "diverged" },
  } as Partial<GithubRepo> as GithubRepo;
  return { repo, github };
}

describe("the drafting job", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const claim = {
    unit: "draw",
    attempt: 1,
    workId: "work",
    scope: [],
    screen: {
      id: "details",
      key: "details",
      title: "One shift",
      requirement: "",
      brief: "",
      criteria: [],
      opens: [],
    },
    screens: [{ key: "details", title: "One shift", brief: "" }],
    requirements: [],
    dataSource: PLAN.dataSource,
  };

  function database(claims: () => unknown, priced = true, next = "go") {
    const calls: { name: string; args: Record<string, unknown> }[] = [];
    const rpc: SettleDatabase = async (name, args) => {
      calls.push({ name, args });
      if (name === "prd_model_priced") return { ok: true, value: priced };
      if (name === "screen_claim") return { ok: true, value: claims() };
      if (name === "screen_commit_claim") return { ok: true, value: null };
      if (name === "screen_unit_call") return { ok: true, value: next };
      return { ok: true, value: true };
    };
    return { rpc, called: (name: string) => calls.filter((call) => call.name === name) };
  }

  it.each([
    ["no model settings", null, true],
    ["no price for the model", SETTINGS, false],
  ])("claims nothing and logs one line with %s", async (_case, settings, priced) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rpc, called } = database(() => claim, priced);
    await runScreenWork(
      { rpc, settings, model: scripted({}).model, github: repository().github },
      "p",
    );
    expect(called("screen_claim")).toEqual([]);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it("claims nothing new after 100 seconds, and asks for another run", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { model } = scripted({ details: Array.from({ length: 20 }, () => DETAILS) });
    const { rpc, called } = database(() => {
      vi.setSystemTime(Date.now() + 30_000);
      return claim;
    });
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(called("screen_claim")).toHaveLength(4);
    expect(called("screen_draw_save")).toHaveLength(4);
    expect(called("screen_kick")).toEqual([{ name: "screen_kick", args: { p_project: "p" } }]);
  });

  it("stops a unit after 150 seconds", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => timeout(ms / 1000));
    let left = 1;
    const { rpc, called } = database(() => (left-- > 0 ? claim : null));
    const model = new MockLanguageModelV4({
      doGenerate: ({ abortSignal }) =>
        new Promise((_resolve, reject) => {
          abortSignal!.addEventListener("abort", () => reject(abortSignal!.reason));
        }),
    });
    const started = Date.now();
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(Date.now() - started).toBeGreaterThanOrEqual(140);
    expect(called("screen_unit_fail")).toHaveLength(1);
    expect(called("screen_work_settle"), "its cost is not known").toEqual([]);
    expect(called("screen_kick")).toEqual([]);
  });

  it.each(["stop", "credit"])("ends a unit without a request on the word %s", async (next) => {
    let left = 1;
    const { rpc, called } = database(() => (left-- > 0 ? claim : null), true, next);
    const { model, asked } = scripted(good());
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(called("screen_unit_call")).toHaveLength(1);
    expect(asked).toEqual([]);
    expect(called("screen_unit_fail")).toEqual([]);
  });

  it("gives back and logs the first 20 problems of an answer", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    let left = 1;
    const { rpc } = database(() => (left-- > 0 ? claim : null));
    const bad = `${DETAILS}\n${"window;\n".repeat(500)}`;
    const { model, asked } = scripted({ details: [bad, bad, bad, bad] });
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    const problems = (text: string) => text.match(/"window(\\)?" cannot be used here/g);
    expect(problems(asked[1]!.prompt.replaceAll('\\"', '"'))).toHaveLength(20);
    expect(problems(String(log.mock.calls[0]))).toHaveLength(20);
  });

  it("shortens a long problem that it gives back", async () => {
    let left = 1;
    const dataSource = `export const ${"a".repeat(30_000)} = 1;`;
    const { rpc } = database(() => (left-- > 0 ? { ...claim, dataSource } : null));
    const { model, asked } = scripted({ details: [DETAILS, ""] });
    vi.spyOn(console, "error").mockImplementation(() => {});
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(asked[1]!.prompt.length - asked[0]!.prompt.length).toBeLessThan(DETAILS.length + 1500);
  });

  it("asks again for a drawing that imports a name the sample data does not export", async () => {
    let left = 1;
    const { rpc, called } = database(() => (left-- > 0 ? claim : null));
    const wrong = DETAILS.replace("{ shifts }", "{ bookings as shifts }");
    const { model, asked } = scripted({ details: [wrong, DETAILS] });
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(asked[1]!.prompt).toContain("It exports shifts.");
    expect(called("screen_draw_save")).toMatchObject([{ args: { p_source: `${DETAILS}\n` } }]);
  });

  it.each([
    [429, 1],
    [408, 0],
  ])("after an HTTP %i, settles %i requests as free", async (statusCode, settled) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let left = 1;
    const { rpc, called } = database(() => (left-- > 0 ? claim : null));
    const failed = new APICallError({
      message: "no",
      url: "https://model.example",
      requestBodyValues: {},
      statusCode,
    });
    const { model } = scripted({ details: [failed] });
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(called("screen_work_settle")).toHaveLength(settled);
    expect(called("screen_unit_fail")).toHaveLength(1);
  });

  it.each([
    ["draw", claim, "a screen that is not in the list, leave that link out"],
    ["plan", { ...claim, unit: "plan", prd: [] }, "at least one requirement, also when there are"],
  ])("tells the model the rule of a %s", async (_unit, unit, rule) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let left = 1;
    const { rpc } = database(() => (left-- > 0 ? unit : null));
    const { model } = scripted({});
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(JSON.stringify(model.doGenerateCalls[0]!.prompt)).toContain(rule);
  });

  it("asks the model for medium effort", async () => {
    let left = 1;
    const { rpc } = database(() => (left-- > 0 ? claim : null));
    const { model } = scripted(good());
    await runScreenWork({ rpc, settings: SETTINGS, model, github: repository().github }, "p");
    expect(model.doGenerateCalls[0]!.providerOptions).toMatchObject({
      openai: { reasoningEffort: "medium" },
    });
  });
});

describe("the body of screens-action", () => {
  const ACTOR = "11111111-1111-4111-8111-111111111111";
  const PROJECT = "55555555-5555-4555-8555-555555555555";
  const decide = (body: Record<string, unknown>) =>
    decideScreensAction({ caller: { id: ACTOR }, body } as unknown as AccountWriteRouteInput);

  it.each([
    { kind: "add", id: PROJECT, title: "", requirement: "Booking" },
    { kind: "cover", id: PROJECT, criterion: "S1.1" },
    { kind: "remove", screen: PROJECT },
    { kind: "retry", screen: PROJECT },
    { kind: "retry", screen: null },
    { kind: "unskip", criterion: "S1.1" },
    { kind: "confirm-none" },
  ])("takes $kind, with the actor of the session", (action) => {
    expect(decide({ projectId: PROJECT, action })).toEqual({
      ok: true,
      args: { p_actor: ACTOR, p_project: PROJECT, p_action: action },
    });
  });

  it("trims every kind of space around a title", () => {
    const action = {
      kind: "add",
      id: PROJECT,
      title: "\u00a0\tMy shifts\u2003\n",
      requirement: "A",
    };
    expect(decide({ projectId: PROJECT, action })).toMatchObject({
      args: { p_action: { title: "My shifts" } },
    });
  });

  it.each([
    ["no project", { action: { kind: "confirm-none" } }],
    ["no action", { projectId: PROJECT }],
    ["an unknown kind", { projectId: PROJECT, action: { kind: "constructor" } }],
    ["a retry that does not say what", { projectId: PROJECT, action: { kind: "retry" } }],
    ["a screen that is no id", { projectId: PROJECT, action: { kind: "remove", screen: "x" } }],
    [
      "a title that is no text",
      { projectId: PROJECT, action: { kind: "add", id: PROJECT, title: 1 } },
    ],
    ["a field too many", { projectId: PROJECT, action: { kind: "confirm-none", screen: PROJECT } }],
    ["an actor", { projectId: PROJECT, actor: PROJECT, action: { kind: "confirm-none" } }],
  ])("refuses %s", (_case, body) => {
    expect(decide(body)).toMatchObject({ ok: false, kind: "invalid-request", status: 400 });
  });
});

describe.skipIf(!live)("first drafts on the local stack", () => {
  let stack: Stack;
  let sql: ReturnType<typeof sqlClient>;
  let hold: bigint;

  const nameDraftUrl = (from: string, to: string) =>
    sql`select vault.update_secret(id, null, ${to}) from vault.secrets where name = ${from}`;

  beforeAll(async () => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
    const [row] = (await sql`select value::text as value from public.prd_money_config
      where key = 'turn-reservation-usd'`) as { value: string }[];
    hold = micros(row!.value);
    await nameDraftUrl("screen_draft_url", "screen_draft_url_paused");
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(async () => {
    if (stack) await nameDraftUrl("screen_draft_url_paused", "screen_draft_url");
    await sql?.close();
  });

  const rpc: SettleDatabase = async (name, args) => {
    const response = await fetch(`${stack.apiUrl}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: {
        apikey: stack.serviceRoleKey,
        Authorization: `Bearer ${stack.serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    });
    const text = await response.text();
    const value = text === "" ? null : JSON.parse(text);
    return response.ok ? { ok: true, value } : { ok: false, ...value };
  };

  async function read<T>(name: string, args: Record<string, unknown>): Promise<T> {
    const result = await rpc(name, args);
    if (!result.ok) throw new Error(result.message);
    return result.value as T;
  }

  async function closed(credit = 20n * hold): Promise<World> {
    const w = await world(stack, sql);
    if (credit > 0n) await creditProject(stack, sql, w.project, credit);
    await addScope(sql, w.project, STORIES);
    await sql`update public.prd_records set state = 'closed', closed_revision = current_revision
      where project_id = ${w.project}::uuid`;
    return w;
  }

  function run(w: World, script: Script, github = repository().github) {
    const { model, asked } = scripted(script);
    const deps: PrdTurnDeps = { rpc, settings: SETTINGS, model, github };
    return { asked, done: runScreenWork(deps, w.project) };
  }

  const act = (w: World, action: Record<string, unknown>) =>
    read("screens_act", { p_actor: w.dev, p_project: w.project, p_action: action });
  async function held(w: World): Promise<string> {
    const [row] =
      (await sql`select public.project_credit_held_micros(${w.project}::uuid)::text as r`) as {
        r: string;
      }[];
    return row!.r;
  }

  type Screen = {
    id: string;
    key: string;
    state: string;
    revisions: { number: number; createdAt: string; commitSha: string | null }[];
  };
  const screens = (w: World) =>
    read<{
      plan: { state: string };
      requirements: { name: string }[];
      screens: Screen[];
      removed: { id: string; linkedFrom: string[] }[];
    }>("screens_read", {
      p_actor: w.dev,
      p_project: w.project,
    });
  async function states(w: World) {
    const now = await screens(w);
    return {
      plan: now.plan.state,
      ...Object.fromEntries(now.screens.map((s) => [s.key, s.state])),
    };
  }
  const READY = { plan: "ready", shifts: "ready", details: "ready" };
  const preview = (w: World, screen: Screen) =>
    read<PreviewInput>("screen_preview", {
      p_actor: w.dev,
      p_project: w.project,
      p_screen: screen.id,
      p_number: null,
    });

  async function spent(w: World, work = "%"): Promise<bigint> {
    const [row] = (await sql`select coalesce(sum(public.screen_work_spend(id)), 0)::text as usd
      from public.screen_work where project_id = ${w.project}::uuid and request_id like ${work}`) as {
      usd: string;
    }[];
    return micros(row!.usd);
  }

  const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});

  it("makes a clickable flow of a closed PRD, with one commit for each drawing", async () => {
    const w = await closed();
    const { repo, github } = repository();
    await run(w, good(), github).done;
    expect(await states(w)).toEqual(READY);

    const [first, second] = (await screens(w)).screens;
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.setContent(await previewPage(await preview(w, first!)));
      await page.getByText("Saturday 9 January").click();
      await page.getByRole("heading", { name: "One shift" }).waitFor();
      expect(await page.locator('[data-el="day"]').innerText()).toBe("Saturday 9 January");
      await page.getByRole("button", { name: "Back" }).click();
      await page.getByRole("heading", { name: "Open shifts" }).waitFor();
    } finally {
      await browser.close();
    }

    const commits = repo.drawn();
    expect(commits.map((commit) => commit.sha).sort()).toEqual(
      [first!, second!].map((screen) => screen.revisions[0]!.commitSha).sort(),
    );
    const files = new Map(
      commits.flatMap((commit) => commit.files.map((f) => [f.path, f.content])),
    );
    expect([...files.keys()].sort()).toEqual([
      "screens/data.js",
      "screens/details.jsx",
      "screens/flow.json",
      "screens/kit.tsx",
      "screens/shifts.jsx",
    ]);
    expect(files.get("screens/shifts.jsx")).toBe(`${SHIFTS}\n`);
    expect(files.get("screens/data.js")).toBe(PLAN.dataSource);
    expect(JSON.parse(files.get("screens/flow.json")!)).toEqual({
      start: "shifts",
      screens: [
        { id: "shifts", title: "Open shifts", covers: ["S1.1"] },
        { id: "details", title: "One shift", covers: [] },
      ],
    });
  }, 60_000);

  it("commits the code that was checked, and not what the check never read", async () => {
    const w = await closed();
    const { repo, github } = repository();
    const typed = `${DETAILS}\nnamespace Unread { export const a = 1; }\ntype T = unique\nimport("other")`;
    const { done } = run(w, { ...good(), details: [typed] }, github);
    await done;
    expect(await states(w)).toEqual(READY);
    const file = repo
      .drawn()
      .flatMap((commit) => commit.files)
      .find((one) => one.path === "screens/details.jsx")!;
    expect(file.content).toContain("export default function Details()");
    expect(file.content).not.toMatch(/Unread|other|import\(/);
  });

  it("asks again for a plan or a drawing that leaves a screen without a way to it", async () => {
    const w = await closed();
    const [first, second] = PLAN.screens;
    const alone = { ...PLAN, screens: [{ ...first, opens: ["shifts"] }, second] };
    const lost = { ...PLAN, screens: [{ ...first, opens: ["details", "gone"] }, second] };
    const flat = SHIFTS.replace(/ onTap=.*?\)\}/, "");
    const { asked, done } = run(w, {
      ...good(),
      plan: [alone, lost, PLAN].map((plan) => JSON.stringify(plan)),
      shifts: [flat, SHIFTS],
    });
    await done;
    expect(await states(w)).toEqual(READY);
    const prompts = (unit: string) =>
      asked.filter((one) => one.unit === unit).map((one) => one.prompt.replaceAll('\\"', '"'));
    expect(prompts("plan")[1]).toContain('No tap leads from the start screen to "details"');
    expect(prompts("plan")[2]).toContain('"shifts" opens "gone", which is not a screen');
    expect(prompts("shifts")[1]).toContain('Nothing opens the screen "details"');
  });

  it("gives the problems of a refused plan or file back to the model", async () => {
    const w = await closed();
    const unknown = { ...PLAN, uncovered: [...PLAN.uncovered, { criterion: "S9.9", title: "X" }] };
    const forgotten = { ...PLAN, uncovered: [] };
    const { asked, done } = run(w, {
      plan: [JSON.stringify(forgotten), JSON.stringify(unknown), JSON.stringify(PLAN)],
      shifts: [SHIFTS],
      details: [BAD, `\`\`\`tsx\n${DETAILS}\n\`\`\``],
    });
    await done;
    expect(await states(w)).toEqual(READY);
    const plans = asked.filter((one) => one.unit === "plan");
    expect(plans[1]!.prompt).toContain("Criterion S1.2 is on no screen");
    expect(plans[2]!.prompt).toContain("a criterion that the scope does not have");
    expect(asked.filter((one) => one.unit === "details")[1]!.prompt).toContain(
      '<div> is not a part of \\"./kit\\"',
    );
    const shown = await preview(w, (await screens(w)).screens[1]!);
    expect(shown.screens.find((screen) => screen.key === "details")!.source).toBe(`${DETAILS}\n`);
  });

  it("continues after it stopped in the middle of a drawing", async () => {
    quiet();
    const w = await closed();
    let late: (source: string) => void = () => {};
    const stuck = new Promise<string>((resolve) => (late = resolve));
    const stopped = run(w, { ...good(), details: [stuck] });
    await vi.waitFor(async () => {
      expect(await states(w)).toEqual({ ...READY, details: "drafting" });
      expect(stopped.asked).toHaveLength(3);
    });
    const [finished] = (await screens(w)).screens;
    const { id } = finished!;
    const charged = await spent(w, `draw:${id}:%`);
    expect(charged).toBeGreaterThan(0n);

    await sql`update public.screens set lease_until = clock_timestamp() - interval '1 second'
      where project_id = ${w.project}::uuid and lease_until is not null`;
    const next = run(w, { details: [DETAILS] });
    await next.done;
    late(DETAILS.replace("One shift", "Too late"));
    await stopped.done;

    expect(next.asked.map((one) => one.unit)).toEqual(["details"]);
    expect(await states(w)).toEqual(READY);
    const now = (await screens(w)).screens;
    expect(now[0]!.revisions).toMatchObject([
      { number: 1, createdAt: finished!.revisions[0]!.createdAt },
    ]);
    expect(now[1]!.revisions).toHaveLength(1);
    expect((await preview(w, now[1]!)).screens[1]!.source).toBe(`${DETAILS}\n`);
    expect(await spent(w, `draw:${id}:%`)).toBe(charged);
  });

  it("fails one screen after four refused files, and draws only that screen on Retry", async () => {
    quiet();
    const w = await closed();
    const first = run(w, { ...good(), details: [BAD, BAD, BAD, BAD, DETAILS] });
    await first.done;
    expect(await states(w)).toEqual({ ...READY, details: "failed" });
    expect(first.asked.filter((one) => one.unit === "details")).toHaveLength(4);
    const id = (await screens(w)).screens[1]!.id;
    expect(await spent(w, `draw:${id}:%`), "each request is paid once").toBe(
      4n * (await spent(w, "plan:%")),
    );

    await act(w, { kind: "retry", screen: id });
    const again = run(w, { details: [DETAILS] });
    await again.done;
    expect(again.asked.map((one) => one.unit)).toEqual(["details"]);
    expect(await states(w)).toEqual(READY);
  });

  it("charges nothing for a request that the provider refused, and an estimate for a lost one", async () => {
    quiet();
    const w = await closed();
    const refused = new APICallError({
      message: "too many requests",
      url: "https://model.example",
      requestBodyValues: {},
      statusCode: 429,
    });
    await run(w, { ...good(), shifts: [refused], details: [new Error("the connection was lost")] })
      .done;
    expect(await states(w)).toEqual({ plan: "ready", shifts: "failed", details: "failed" });
    const [shifts, details] = (await screens(w)).screens;
    expect(await spent(w, `draw:${shifts!.id}:%`)).toBe(0n);
    expect(await spent(w, `draw:${details!.id}:%`)).toBe(hold);
  });

  it.each(["removed", "deleted"])(
    "asks for no repair after the screen or the project is %s",
    async (how) => {
      const w = await closed();
      let answer: (source: string) => void = () => {};
      const waiting = new Promise<string>((resolve) => (answer = resolve));
      const first = run(w, { ...good(), details: [waiting, BAD, BAD, BAD] });
      await vi.waitFor(async () => {
        expect(await states(w)).toEqual({ ...READY, details: "drafting" });
        expect(first.asked).toHaveLength(3);
      });
      const { id } = (await screens(w)).screens[1]!;
      if (how === "removed") await act(w, { kind: "remove", screen: id });
      else
        await sql`update public.projects set deleted_at = clock_timestamp()
          where id = ${w.project}::uuid`;
      answer(BAD);
      await first.done;
      expect(first.asked).toHaveLength(3);
      expect(await held(w)).toBe("0");
      if (how === "deleted") return;
      await act(w, { kind: "restore", screen: id });
      const again = run(w, { details: [DETAILS] });
      await again.done;
      expect(again.asked).toHaveLength(1);
      expect(await states(w)).toEqual(READY);
    },
  );

  it("names the listed screens that link to a removed one", async () => {
    const w = await closed();
    await run(w, good()).done;
    const [shifts, details] = (await screens(w)).screens;
    await act(w, { kind: "remove", screen: details!.id });
    expect((await screens(w)).removed).toMatchObject([
      { id: details!.id, linkedFrom: [shifts!.id] },
    ]);
  });

  it("takes a plan with a space around the name of a requirement", async () => {
    const w = await closed();
    const spaced = {
      ...PLAN,
      requirements: [{ name: "\u00a0Booking ", stories: ["S1"] }],
      screens: PLAN.screens.map((screen) => ({ ...screen, requirement: " Booking" })),
    };
    await run(w, { ...good(), plan: [JSON.stringify(spaced)] }).done;
    expect(await states(w)).toEqual(READY);
    expect((await screens(w)).requirements).toMatchObject([{ name: "Booking" }]);
  });

  it("waits for credit without a request, and starts when there is credit", async () => {
    const w = await closed(0n);
    const waiting = run(w, good());
    await waiting.done;
    expect(waiting.asked).toEqual([]);
    expect(await states(w)).toEqual({ plan: "credit" });

    await creditProject(stack, sql, w.project, 20n * hold);
    await run(w, good()).done;
    expect(await states(w)).toEqual(READY);
  });

  const endCommitLease = (w: World) =>
    sql`update public.screen_flows set commit_lease_until = clock_timestamp() - interval '1 second'
      where project_id = ${w.project}::uuid`;
  const shas = async (w: World) =>
    (await screens(w)).screens.map((screen) => screen.revisions[0]!.commitSha);

  it("draws while GitHub is down, and commits each drawing once when it is back", async () => {
    const log = quiet();
    const w = await closed();
    const { repo, github } = repository();
    repo.down = true;
    await run(w, good(), github).done;
    expect(await states(w)).toEqual(READY);
    expect(await shas(w)).toEqual([null, null]);
    expect(log.mock.calls).toEqual([[`screen commits of ${w.project}: GitHub is down`]]);

    repo.down = false;
    await endCommitLease(w);
    const later = run(w, {}, github);
    await later.done;
    expect(later.asked).toEqual([]);
    expect(
      repo
        .drawn()
        .map((commit) => commit.sha)
        .sort(),
    ).toEqual((await shas(w)).sort());
    expect(repo.drawn()).toHaveLength(2);
  });

  it("finds a commit that landed without an answer, and does not write it again", async () => {
    quiet();
    const w = await closed();
    const { repo, github } = repository();
    repo.afterAdvance = DOWN;
    await run(w, good(), github).done;
    expect(repo.drawn()).toHaveLength(1);
    expect(await shas(w)).toEqual([null, null]);
    const landed = repo.main;

    repo.afterAdvance = null;
    repo.main = repo.push([{ path: "README.md", content: "x" }]);
    await endCommitLease(w);
    await run(w, {}, github).done;
    expect(repo.drawn()).toHaveLength(2);
    expect(await shas(w)).toContain(landed);
  });

  it("puts a drawing on top of a commit that came in between", async () => {
    const w = await closed();
    const { repo, github } = repository();
    let other = "";
    repo.beforeAdvance = () => {
      if (other === "") repo.main = other = repo.push([{ path: "README.md", content: "x" }]);
    };
    await run(w, good(), github).done;
    expect(repo.line()).toContain(other);
    expect(
      repo
        .drawn()
        .map((commit) => commit.sha)
        .sort(),
    ).toEqual((await shas(w)).sort());
  });

  it("does not commit to a main branch that lost its protection", async () => {
    quiet();
    const w = await closed();
    const { repo, github } = repository();
    github.protection = async () => ({
      ok: true,
      forbidsForcePushes: false,
      forbidsDeletion: true,
    });
    await run(w, good(), github).done;
    expect(await states(w)).toEqual(READY);
    expect(repo.drawn()).toEqual([]);
  });

  it("admits the volunteer, the NGO, a stranger and a signed-out person as it should", async () => {
    const w = await closed();
    await run(w, good()).done;
    const bearer = async (id: string) => {
      const password = "Selftest-password-1";
      await fetch(`${stack.apiUrl}/auth/v1/admin/users/${id}`, {
        method: "PUT",
        headers: {
          apikey: stack.serviceRoleKey,
          Authorization: `Bearer ${stack.serviceRoleKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });
      const [user] = (await sql`select email from auth.users where id = ${id}::uuid`) as {
        email: string;
      }[];
      const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
        email: user!.email,
        password,
      });
      return String(login.json.access_token);
    };
    const [dev, ngo, stranger] = [
      await bearer(w.dev),
      await bearer(w.ngo),
      await bearer(w.stranger),
    ];
    const post = async (name: string, body: unknown, as: string | null) => {
      const { status, text } = await functionPostRaw(stack, name, body, as);
      return { status, body: text.startsWith("{") ? jsonValue(text) : text };
    };
    const project = { projectId: w.project };
    const [first] = (await screens(w)).screens;
    const shown = { ...project, screenId: first!.id };
    const forbidden = { status: 409, body: { ok: false, kind: "forbidden" } };

    expect(await post("screens-read", project, dev)).toMatchObject({
      status: 200,
      body: { role: "dev", coverage: { criteria: [{ id: "S1.2" }] } },
    });
    const partner = await post("screens-read", project, ngo);
    expect(partner).toMatchObject({ status: 200, body: { role: "ngo" } });
    expect(partner.body).not.toHaveProperty("coverage");
    expect(await post("screens-read", project, stranger)).toMatchObject(forbidden);
    expect((await post("screens-read", project, null)).status).toBe(401);
    expect((await post("screens-read", { projectId: "x" }, dev)).status).toBe(400);

    for (const as of [dev, ngo]) {
      const page = await post("screen-preview", { ...shown, revision: 1 }, as);
      expect(page).toMatchObject({
        status: 200,
        body: { html: expect.stringContaining("Saturday 9 January") },
      });
    }
    expect(await post("screen-preview", { ...shown, revision: 2 }, dev)).toMatchObject({
      status: 409,
      body: { kind: "not-ready", reason: "that screen has no drawing to show" },
    });
    expect((await post("screen-preview", { ...shown, revision: 1.5 }, dev)).status).toBe(400);
    expect(await post("screen-preview", shown, stranger)).toMatchObject(forbidden);
    expect((await post("screen-preview", shown, null)).status).toBe(401);

    const skip = { ...project, action: { kind: "skip", criterion: "S1.2" } };
    expect(await post("screens-action", skip, ngo)).toMatchObject({ status: 403 });
    expect(await post("screens-action", skip, stranger)).toMatchObject(forbidden);
    expect((await post("screens-action", skip, null)).status).toBe(401);
    expect(await post("screens-action", skip, dev)).toMatchObject({
      status: 200,
      body: { ok: true, sequence: expect.any(Number) },
    });
    const add = {
      kind: "add",
      id: crypto.randomUUID(),
      title: "Open shifts",
      requirement: "Booking",
    };
    expect(await post("screens-action", { ...project, action: add }, dev)).toMatchObject({
      status: 409,
      body: { ok: false, kind: "name-taken", reason: "a screen in the list has that name" },
    });

    const nobody = { projectId: crypto.randomUUID() };
    expect((await post("screen-draft", nobody, dev)).status).toBe(401);
    expect((await post("screen-draft", nobody, null)).status).toBe(401);
    expect((await post("screen-draft", nobody, stack.serviceRoleKey)).status).toBe(202);
  });
});
