import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STACK_ENV, sqlClient, stackFromEnv, type Stack } from "./live-stack.ts";
import { creditProject } from "./prd-credit.ts";
import { addScope, madeSha } from "./prd-git.ts";
import { jsonValue, micros, one, refusal, world, type World } from "./prd-money-world.ts";

type Sql = ReturnType<typeof sqlClient>;
type Named = { id: string; text: string };
type Screen = {
  id: string;
  key: string;
  title: string;
  requirement: string;
  criteria: Named[];
  origin: string;
  state: string;
  revisions: Array<{ number: number; maker: string; createdAt: string; commitSha: string | null }>;
};
type Read = {
  role: string;
  sequence: number;
  plan: { state: string } | null;
  requirements: unknown[];
  screens: Screen[];
  removed: Array<{ id: string; title: string; criteria: Named[]; linkedFrom: string[] }>;
  coverage: {
    criteria: Array<Named & { removedScreenId: string | null; suggestedTitle: string }>;
    skipped: Named[];
    screensWithoutCriterion: string[];
  } | null;
  noScreensConfirmed: boolean;
};
type Claim = {
  unit: "plan" | "draw";
  attempt: number;
  workId: string;
  scope: unknown;
  prd: Array<{ key: string; title: string; document: unknown }>;
  screen: { id: string; key: string; title: string; brief: string; criteria: string[] };
  screens: unknown[];
  requirements: unknown[];
  dataSource: string;
};
type Commit = {
  token: string;
  revisionId: string;
  number: number;
  repo: string;
  key: string;
  source: string;
  dataSource: string;
  writtenSha: string | null;
  flow: { start: string; screens: Array<{ id: string; title: string; covers: string[] }> };
};
type Preview = {
  start: string;
  screens: Array<{ key: string; title: string; source: string }>;
  missing: Record<string, string>;
  dataSource: string;
};

const live = Boolean(process.env[STACK_ENV.dbUrl]) && "Bun" in globalThis;
const MODEL = "claude-haiku-5-5";
const STORIES = [
  {
    story: "A volunteer books a shift.",
    acceptanceCriteria: ["The open shifts are listed.", "A booked shift is confirmed."],
  },
  { story: "A coordinator sees who comes.", acceptanceCriteria: ["Each shift lists its people."] },
];
const SCOPE = [
  {
    id: "S1",
    story: STORIES[0].story,
    criteria: [
      { id: "S1.1", text: STORIES[0].acceptanceCriteria[0] },
      { id: "S1.2", text: STORIES[0].acceptanceCriteria[1] },
    ],
  },
  {
    id: "S2",
    story: STORIES[1].story,
    criteria: [{ id: "S2.1", text: STORIES[1].acceptanceCriteria[0] }],
  },
];
const PLAN = {
  requirements: [
    { name: "Booking", stories: ["S1"] },
    { name: "Rota", stories: ["S2"] },
  ],
  dataSource: "export const shifts = [];",
  startKey: "shifts",
  screens: [
    {
      key: "shifts",
      title: "Open shifts",
      requirement: "Booking",
      brief: "A list",
      criteria: ["S1.1"],
    },
    {
      key: "rota",
      title: "Rota",
      requirement: "Rota",
      brief: "People by shift",
      criteria: ["S2.1"],
    },
  ],
  uncovered: [{ criterion: "S1.2", title: "Shift booked" }],
};

describe.skipIf(!live)("screens and first drafts on the local stack", () => {
  let stack: Stack;
  let sql: Sql;
  let other: Sql;
  let hold: bigint;

  beforeAll(async () => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
    other = sqlClient(stack);
    const rows = (await sql`select value::text as value from public.prd_money_config
      where key = 'turn-reservation-usd'`) as Array<{ value: string }>;
    hold = micros(rows[0].value);
    await nameDraftUrl(sql, "screen_draft_url", "screen_draft_url_paused");
  });

  afterAll(async () => {
    if (sql) await nameDraftUrl(sql, "screen_draft_url_paused", "screen_draft_url");
    await sql?.close();
    await other?.close();
  });

  async function nameDraftUrl(client: Sql, from: string, to: string) {
    await client`select vault.update_secret(id, null, ${to}) from vault.secrets where name = ${from}`;
  }

  async function closedProject(
    credit = 20n * hold,
    stories: typeof STORIES | null = STORIES,
  ): Promise<World> {
    const w = await world(stack, sql);
    if (credit > 0n) await creditProject(stack, sql, w.project, credit);
    if (stories) await addScope(sql, w.project, stories);
    await close(w);
    return w;
  }

  function close(w: World, client: Sql = sql) {
    return client`update public.prd_records set state = 'closed', closed_revision = current_revision
      where project_id = ${w.project}::uuid`;
  }

  async function value<T>(query: Promise<unknown>): Promise<T> {
    const rows = (await query) as Array<{ r: unknown }>;
    return rows[0].r as T;
  }

  async function json<T>(query: Promise<unknown>): Promise<T> {
    return jsonValue(await value(query)) as T;
  }

  function claim(w: World, client: Sql = sql): Promise<Claim | null> {
    return json(client`select public.screen_claim(${w.project}::uuid, ${MODEL}) as r`);
  }

  async function claimed(w: World): Promise<Claim> {
    const unit = await claim(w);
    if (!unit) throw new Error("expected a unit of work");
    return unit;
  }

  function savePlan(w: World, attempt: number, plan: unknown = PLAN): Promise<boolean> {
    return value(sql`select public.screen_plan_save(${w.project}::uuid, ${attempt},
      ${JSON.stringify(plan)}::text::jsonb) as r`);
  }

  function saveDraw(
    unit: Claim,
    source = `source of ${unit.screen.key}`,
    links: string[] = [],
  ): Promise<boolean> {
    return value(sql`select public.screen_draw_save(${unit.screen.id}::uuid, ${unit.attempt}, ${source},
      array(select jsonb_array_elements_text(${JSON.stringify(links)}::text::jsonb))) as r`);
  }

  function call(w: World, unit: Claim, request = 0): Promise<string> {
    return value(sql`select public.screen_unit_call(${w.project}::uuid,
      ${unit.unit === "plan" ? null : unit.screen.id}::uuid, ${unit.attempt},
      ${`${unit.workId}:${request}`}) as r`);
  }

  function settle(unit: Claim, output: number, request = 0) {
    return sql`select public.screen_work_settle(${unit.workId}::uuid, ${`${unit.workId}:${request}`},
      ${JSON.stringify({ input: 0, output, cacheRead: 0, cacheWrite: 0 })}::text::jsonb)`;
  }

  function fail(w: World, unit: Claim): Promise<boolean> {
    return value(sql`select public.screen_unit_fail(${w.project}::uuid,
      ${unit.unit === "plan" ? null : unit.screen.id}::uuid, ${unit.attempt}) as r`);
  }

  async function planned(credit?: bigint, plan: unknown = PLAN): Promise<World> {
    const w = await closedProject(credit);
    expect(await savePlan(w, (await claimed(w)).attempt, plan)).toBe(true);
    return w;
  }

  async function drawAll(w: World) {
    for (let unit = await claim(w); unit; unit = await claim(w)) {
      expect(await saveDraw(unit)).toBe(true);
    }
  }

  async function drawn(): Promise<World> {
    const w = await planned();
    await drawAll(w);
    return w;
  }

  async function charge(unit: Claim) {
    const event = `${unit.workId}:0`;
    await sql`select public.screen_work_call(${unit.workId}::uuid, ${event})`;
    await sql`select public.screen_work_settle(${unit.workId}::uuid, ${event},
      '{"input":12345,"output":678,"cacheRead":0,"cacheWrite":0}'::jsonb)`;
  }

  function spent(w: World): Promise<string> {
    return value(sql`select public.screen_project_spend(${w.project}::uuid)::text as r`);
  }

  function held(w: World): Promise<string> {
    return value(sql`select public.project_credit_held_micros(${w.project}::uuid)::text as r`);
  }

  async function atOnce<T>(run: (client: Sql) => Promise<T>): Promise<[T, T]> {
    let second: Promise<T> | undefined;
    const first = await sql.begin(async (tx) => {
      const result = await run(tx as Sql);
      second = run(other);
      await new Promise((resolve) => setTimeout(resolve, 300));
      return result;
    });
    return [first as T, (await second) as T];
  }

  async function interrupt(w: World) {
    await sql`update public.screen_flows set lease_until = clock_timestamp() - interval '1 second'
      where project_id = ${w.project}::uuid and lease_until is not null`;
    await sql`update public.screens set lease_until = clock_timestamp() - interval '1 second'
      where project_id = ${w.project}::uuid and lease_until is not null`;
  }

  function read(w: World, actor = w.dev): Promise<Read> {
    return json(sql`select public.screens_read(${actor}::uuid, ${w.project}::uuid) as r`);
  }

  async function states(w: World) {
    const now = await read(w);
    return [now.plan?.state, ...now.screens.map((screen) => screen.state)];
  }

  function act(w: World, action: Record<string, unknown>, actor = w.dev, client: Sql = sql) {
    return one(client`select public.screens_act(${actor}::uuid, ${w.project}::uuid,
      ${JSON.stringify(action)}::text::jsonb) as r`);
  }

  function preview(w: World, screen: string, number: number | null = null, actor = w.dev) {
    return json<Preview>(sql`select public.screen_preview(${actor}::uuid, ${w.project}::uuid,
      ${screen}::uuid, ${number}::integer) as r`);
  }

  function claimCommit(w: World, client: Sql = sql): Promise<Commit | null> {
    return json(client`select public.screen_commit_claim(${w.project}::uuid) as r`);
  }

  function written(commit: Commit, sha: string, token = commit.token): Promise<boolean> {
    return value(sql`select public.screen_commit_written(${commit.revisionId}::uuid,
      ${token}::uuid, ${sha}) as r`);
  }

  function landed(commit: Commit, sha: string, token = commit.token): Promise<boolean> {
    return value(sql`select public.screen_commit_landed(${commit.revisionId}::uuid,
      ${token}::uuid, ${sha}) as r`);
  }

  async function kicks(w: World, run: (tx: Sql) => Promise<unknown>): Promise<number> {
    const rolledBack = new Error("roll back the kicks");
    let count = 0;
    const running = sql.begin(async (transaction) => {
      const tx = transaction as Sql;
      await nameDraftUrl(tx, "screen_draft_url_paused", "screen_draft_url");
      await run(tx);
      count = await value(tx`select count(*)::integer as r from net.http_request_queue
        where url like '%/screen-draft'
          and convert_from(body, 'UTF8')::jsonb = jsonb_build_object('projectId', ${w.project}::text)`);
      throw rolledBack;
    });
    await expect(running).rejects.toBe(rolledBack);
    return count;
  }

  const sweep = (tx: Sql) => tx`select public.screen_sweep()`;

  it("starts the plan when the PRD closes, and then draws each screen of the plan once", async () => {
    const w = await closedProject();
    expect(await read(w)).toMatchObject({
      plan: { state: "drafting" },
      requirements: [],
      screens: [],
      removed: [],
      coverage: null,
      noScreensConfirmed: false,
    });
    const plan = await claimed(w);
    expect(plan).toMatchObject({ unit: "plan", attempt: 1, scope: SCOPE });
    expect(plan.prd.map(({ key, title }) => ({ key, title }))).toContainEqual({
      key: "booking",
      title: "Who books shifts",
    });
    expect(await claim(w), "the screens wait for the plan").toBeNull();
    expect(await savePlan(w, 1)).toBe(true);
    expect(await held(w)).toBe("0");

    const first = await claimed(w);
    const listed = PLAN.screens.map(({ key, title, brief }) => ({ key, title, brief }));
    expect(first).toMatchObject({
      unit: "draw",
      attempt: 1,
      scope: SCOPE,
      screen: PLAN.screens[0],
      screens: listed,
      requirements: PLAN.requirements,
      dataSource: PLAN.dataSource,
    });
    expect(await saveDraw(first)).toBe(true);
    const second = await claimed(w);
    expect(second.screen).toMatchObject(PLAN.screens[1]);
    expect(await saveDraw(second)).toBe(true);
    expect(await claim(w)).toBeNull();
    expect(await held(w)).toBe("0");

    const now = await read(w);
    expect(now.plan).toEqual({ state: "ready" });
    expect(now.requirements).toEqual(PLAN.requirements);
    expect(now.screens).toEqual([
      {
        id: first.screen.id,
        key: "shifts",
        title: "Open shifts",
        requirement: "Booking",
        criteria: [SCOPE[0].criteria[0]],
        origin: "plan",
        state: "ready",
        revisions: [{ number: 1, maker: "ai", createdAt: expect.any(String), commitSha: null }],
      },
      expect.objectContaining({ key: "rota", state: "ready" }),
    ]);
  });

  it("gives an empty scope when the technical scope is not written", async () => {
    const w = await closedProject(20n * hold, null);
    expect(await claimed(w)).toMatchObject({ unit: "plan", scope: [] });
  });

  it("gives two workers two screens, and one screen to one worker only", async () => {
    const w = await planned();
    const units = await atOnce((client) => claim(w, client));
    expect(units.map((unit) => unit?.screen.key)).toEqual(["shifts", "rota"]);
    expect(await claim(w)).toBeNull();
  });

  it("changes nothing for a repeated, late or invented save", async () => {
    const w = await closedProject();
    const plan = await claimed(w);
    expect(await savePlan(w, plan.attempt + 1)).toBe(false);
    expect(await savePlan(w, plan.attempt)).toBe(true);
    expect(await savePlan(w, plan.attempt)).toBe(false);
    const late = await claimed(w);
    await interrupt(w);
    const current = await claimed(w);
    expect(current.screen.key).toBe(late.screen.key);
    const before = await read(w);
    expect(await saveDraw(late, "late")).toBe(false);
    expect(await fail(w, late)).toBe(false);
    expect(await read(w)).toEqual(before);
    expect(await saveDraw(current, "current")).toBe(true);
    const after = await read(w);
    expect(await saveDraw(current, "again")).toBe(false);
    expect(await fail(w, current)).toBe(false);
    expect(await read(w)).toEqual(after);
    expect((await preview(w, current.screen.id)).screens[0].source).toBe("current");
  });

  it("refuses a plan that does not fit the scope, and keeps the attempt open", async () => {
    const w = await closedProject();
    const { attempt } = await claimed(w);
    const wrong = (change: Record<string, unknown>) =>
      refusal(savePlan(w, attempt, { ...PLAN, ...change }));
    const screen = (change: Record<string, unknown>) =>
      wrong({ screens: [PLAN.screens[0], { ...PLAN.screens[1], ...change }] });
    expect(await screen({ criteria: ["S9.1"] })).toBe("criterion-unknown");
    expect(await wrong({ uncovered: [{ criterion: "S1.3", title: "No" }] })).toBe(
      "criterion-unknown",
    );
    expect(await screen({ requirement: "Payments" })).toBe("requirement-unknown");
    expect(await screen({ title: " open SHIFTS " })).toBe("name-taken");
    for (const key of ["shifts", "kit", "data", "flow", "Rota", "2-rota"]) {
      expect(await screen({ key }), key).toBe("invalid-request");
    }
    const twice = { name: "Rota", stories: [] };
    expect(await wrong({ requirements: [...PLAN.requirements, twice] })).toBe("invalid-request");
    await expect(savePlan(w, attempt, { ...PLAN, requirements: [] })).rejects.toThrow(
      "at least one requirement",
    );
    expect(await wrong({ requirements: [PLAN.requirements[0]] }), "a story has no home").toBe(
      "invalid-request",
    );
    expect(await read(w)).toMatchObject({ plan: { state: "drafting" }, screens: [] });
    expect(await savePlan(w, attempt)).toBe(true);
  });

  it("draws an interrupted screen again, and leaves the finished screen and its charge alone", async () => {
    const w = await planned();
    const finished = await claimed(w);
    await charge(finished);
    await saveDraw(finished);
    const before = (await read(w)).screens[0];
    const paid = await spent(w);
    expect(micros(paid)).toBeGreaterThan(0n);

    const lost = await claimed(w);
    expect(await claim(w), "the lease is live").toBeNull();
    await interrupt(w);
    const again = await claimed(w);
    expect(again.screen).toEqual(lost.screen);
    expect(again.attempt).toBe(lost.attempt + 1);
    expect(again.workId).not.toBe(lost.workId);
    expect(await held(w), "the lost try holds nothing").toBe(String(hold));
    await saveDraw(again);
    expect(await claim(w)).toBeNull();
    expect((await read(w)).screens[0]).toEqual(before);
    expect(await spent(w)).toBe(paid);
    const works = await value(sql`select count(*)::integer as r from public.screen_work
      where project_id = ${w.project}::uuid and request_id like ${`draw:${finished.screen.id}:%`}`);
    expect(works).toBe(1);
  });

  it("fails a unit after three interrupted tries, and draws only that screen on retry", async () => {
    const w = await planned();
    await saveDraw(await claimed(w));
    for (let round = 0; round < 3; round += 1) {
      expect((await claimed(w)).screen.key).toBe("rota");
      await interrupt(w);
    }
    expect(await claim(w)).toBeNull();
    expect(await states(w)).toEqual(["ready", "ready", "failed"]);
    expect(await held(w)).toBe("0");

    const [ready, failed] = (await read(w)).screens;
    const { sequence } = await act(w, { kind: "retry", screen: ready.id });
    expect(await states(w)).toEqual(["ready", "ready", "failed"]);
    expect(await act(w, { kind: "retry", screen: failed.id })).toEqual({
      sequence: Number(sequence) + 1,
    });
    expect(await act(w, { kind: "retry", screen: failed.id })).toEqual({
      sequence: Number(sequence) + 1,
    });
    await claimed(w);
    await interrupt(w);
    const again = await claimed(w);
    expect(again.screen.key).toBe("rota");
    expect(await fail(w, again)).toBe(true);
    expect(await states(w)).toEqual(["ready", "ready", "failed"]);
    expect(await claim(w)).toBeNull();
  });

  it("does not let an expired worker fail the screen, also after a retry", async () => {
    const w = await planned();
    await saveDraw(await claimed(w));
    let lost = await claimed(w);
    for (let round = 1; round <= 3; round += 1) {
      await interrupt(w);
      await sql`select public.screen_reap(${w.project}::uuid)`;
      if (round === 3) await act(w, { kind: "retry", screen: lost.screen.id });
      expect(await fail(w, lost)).toBe(false);
      expect(await states(w)).toEqual(["ready", "ready", "drafting"]);
      const next = await claimed(w);
      expect(next.attempt).toBe(lost.attempt + 1);
      lost = next;
    }
  });

  it("asks a drawing to open only the screens that are still in the list", async () => {
    const [first, second] = PLAN.screens;
    const w = await planned(undefined, {
      ...PLAN,
      screens: [{ ...first, opens: [second!.key] }, second],
    });
    const drawing = await claimed(w);
    expect(drawing.screen).toMatchObject({ opens: [second!.key] });
    await act(w, { kind: "remove", screen: (await read(w)).screens[1].id });
    await interrupt(w);
    expect((await claimed(w)).screen).toMatchObject({ opens: [] });
  });

  it("tries a failed plan again when the volunteer asks", async () => {
    const w = await closedProject();
    expect(await fail(w, await claimed(w))).toBe(true);
    expect(await claim(w)).toBeNull();
    await act(w, { kind: "confirm-none" });
    expect((await read(w)).noScreensConfirmed).toBe(true);
    await act(w, { kind: "retry", screen: null });
    expect((await read(w)).noScreensConfirmed).toBe(false);
    expect(await refusal(act(w, { kind: "confirm-none" }))).toBe("not-ready");
    const again = await claimed(w);
    expect(again).toMatchObject({ unit: "plan", attempt: 2 });
    expect(await savePlan(w, 2)).toBe(true);
  });

  it("waits without credit, and continues once when credit arrives", async () => {
    const w = await closedProject(0n);
    expect(await claim(w)).toBeNull();
    expect(await states(w)).toEqual(["credit"]);
    expect(await kicks(w, sweep), "nothing to do without credit").toBe(0);
    for (let round = 0; round < 4; round += 1) await claim(w);
    expect(await states(w), "waiting is not a try").toEqual(["credit"]);

    await creditProject(stack, sql, w.project, hold);
    expect(await kicks(w, sweep)).toBe(1);
    const plan = await claimed(w);
    expect(await states(w)).toEqual(["drafting"]);
    await charge(plan);
    await savePlan(w, plan.attempt);
    expect(await claim(w)).toBeNull();
    expect(await states(w), "every screen waits").toEqual(["ready", "credit", "credit"]);
    const paid = await spent(w);

    await creditProject(stack, sql, w.project, hold);
    await drawAll(w);
    expect(await states(w)).toEqual(["ready", "ready", "ready"]);
    expect(await spent(w)).toBe(paid);
  });

  it("keeps a screen in drafting while another drawing holds the last credit", async () => {
    const w = await planned(hold);
    const first = await claimed(w);
    expect(await claim(w)).toBeNull();
    expect(await states(w)).toEqual(["ready", "drafting", "drafting"]);
    await saveDraw(first);
    expect((await claimed(w)).screen.key).toBe("rota");
  });

  it("gives a project three units at a time", async () => {
    const screens = ["one", "two", "three", "four"].map((key) => ({
      ...PLAN.screens[0],
      key,
      title: key,
    }));
    const w = await planned(undefined, { ...PLAN, screens, startKey: "one" });
    const units = [await claimed(w), await claimed(w), await claimed(w)];
    expect(await claim(w)).toBeNull();
    await saveDraw(units[1]!);
    expect((await claimed(w)).screen.key).toBe("four");
  });

  it("goes on with the current attempt only, and stops for a removed screen", async () => {
    const w = await planned();
    const lost = await claimed(w);
    expect(await call(w, lost)).toBe("go");
    await interrupt(w);
    await sql`select public.screen_reap(${w.project}::uuid)`;
    expect(await call(w, lost, 1), "nobody has the screen").toBe("stop");
    const current = await claimed(w);
    expect(await call(w, lost, 1)).toBe("stop");
    expect(await call(w, current)).toBe("go");
    await settle(current, 10);

    const { id } = current.screen;
    await act(w, { kind: "remove", screen: id });
    expect(await call(w, current, 1)).toBe("stop");
    expect(await held(w)).toBe("0");
    await act(w, { kind: "restore", screen: id });
    expect(await states(w)).toEqual(["ready", "drafting", "drafting"]);
    expect((await claimed(w)).screen.id).toBe(id);
  });

  it("stops the plan of a deleted project", async () => {
    const w = await closedProject();
    const plan = await claimed(w);
    await sql`update public.projects set deleted_at = clock_timestamp() where id = ${w.project}::uuid`;
    expect(await call(w, plan)).toBe("stop");
    expect(await held(w)).toBe("0");
  });

  it("puts a drawing back to waiting when the credit is gone, and fails it when only its hold is", async () => {
    const w = await planned(3n * hold);
    const [costly, waiting] = [await claimed(w), await claimed(w)];
    expect(await call(w, costly)).toBe("go");
    expect(await call(w, waiting)).toBe("go");
    await settle(waiting, 10);
    await settle(costly, 10_000);
    for (let request = 1; (await call(w, costly, request)) === "go"; request += 1) {
      await settle(costly, 10_000, request);
    }
    expect(await call(w, costly, 99), "there is other credit").toBe("spent");
    expect(await call(w, waiting, 1)).toBe("go");
    await settle(waiting, 600_000, 1);
    expect(await call(w, costly, 99)).toBe("credit");
    expect(await call(w, waiting, 2)).toBe("credit");
    expect(await states(w)).toEqual(["ready", "credit", "credit"]);
    expect(await held(w)).toBe("0");
    expect(await claim(w)).toBeNull();
    await creditProject(stack, sql, w.project, 100n * hold);
    expect((await claimed(w)).screen.id).toBe(costly.screen.id);
  });

  it("names the listed screens whose latest drawing links to a removed one", async () => {
    const w = await planned();
    const shifts = await claimed(w);
    await saveDraw(shifts, "first", ["rota", "gone"]);
    const rota = await claimed(w);
    await saveDraw(rota, "second", ["shifts", "rota"]);
    const links = async () => (await read(w)).removed.map(({ id, linkedFrom }) => [id, linkedFrom]);
    await act(w, { kind: "remove", screen: rota.screen.id });
    await act(w, { kind: "skip", criterion: "S2.1" });
    expect(await links()).toEqual([[rota.screen.id, [shifts.screen.id]]]);
    await sql`insert into public.screen_revisions (screen_id, number, source, links, maker)
      values (${shifts.screen.id}::uuid, 2, 'third', '{}', 'ai')`;
    expect(await links()).toEqual([[rota.screen.id, []]]);
    await act(w, { kind: "remove", screen: shifts.screen.id });
    expect(await links()).toEqual([
      [shifts.screen.id, []],
      [rota.screen.id, []],
    ]);
  });

  it("puts a skipped criterion back in the check when its screen is removed again", async () => {
    const w = await drawn();
    const { id } = (await read(w)).screens[1];
    await act(w, { kind: "remove", screen: id });
    await act(w, { kind: "skip", criterion: "S2.1" });
    await act(w, { kind: "skip", criterion: "S1.2" });
    await act(w, { kind: "remove", screen: id });
    expect((await read(w)).coverage?.skipped, "a repeat").toHaveLength(2);
    await act(w, { kind: "restore", screen: id });
    await act(w, { kind: "remove", screen: id });
    expect((await read(w)).coverage).toMatchObject({
      criteria: [{ id: "S2.1" }],
      skipped: [{ id: "S1.2" }],
    });
  });

  it("never reads old state under a new sequence", async () => {
    const w = await planned(undefined, { ...PLAN, screens: [], startKey: null });
    const before = await read(w, w.ngo);
    let reading: Promise<Read> | undefined;
    await sql.begin(async (transaction) => {
      const tx = transaction as Sql;
      await tx`lock table public.screens in access exclusive mode`;
      reading = json(other`select public.screens_read(${w.ngo}::uuid, ${w.project}::uuid) as r`);
      reading.catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 500));
      await act(w, { kind: "confirm-none" }, w.dev, tx);
    });
    const now = await read(w, w.ngo);
    expect(now).toMatchObject({ sequence: before.sequence + 1, noScreensConfirmed: true });
    expect((await reading!).sequence).toBe(before.sequence);
  });

  it("closes the PRD when the address of the worker is wrong", async () => {
    const w = await world(stack, sql);
    const rolledBack = new Error("roll back the address");
    const closing = sql.begin(async (transaction) => {
      const tx = transaction as Sql;
      await tx`select vault.update_secret(id, 'not a url', 'screen_draft_url')
        from vault.secrets where name = 'screen_draft_url_paused'`;
      await close(w, tx);
      const state = await value(tx`select state as r from public.screen_flows
        where project_id = ${w.project}::uuid`);
      expect(state).toBe("drafting");
      throw rolledBack;
    });
    await expect(closing).rejects.toBe(rolledBack);
  });

  it("frees an expired hold and keeps a retry when the address of the worker is wrong", async () => {
    const w = await planned();
    const [failed, lost] = [await claimed(w), await claimed(w)];
    expect(await fail(w, failed)).toBe(true);
    await interrupt(w);
    expect(await held(w)).toBe(String(hold));
    const rolledBack = new Error("roll back the address");
    const working = sql.begin(async (transaction) => {
      const tx = transaction as Sql;
      await tx`select vault.update_secret(id, 'not a url', 'screen_draft_url')
        from vault.secrets where name = 'screen_draft_url_paused'`;
      await sweep(tx);
      await act(w, { kind: "retry", screen: failed.screen.id }, w.dev, tx);
      const rows = (await tx`select id, state, lease_until from public.screens
        where project_id = ${w.project}::uuid order by ordinal`) as object[];
      expect([...rows]).toMatchObject([
        { id: failed.screen.id, state: "drafting", lease_until: null },
        { id: lost.screen.id, state: "drafting", lease_until: null },
      ]);
      const left = await value(
        tx`select public.project_credit_held_micros(${w.project}::uuid)::text as r`,
      );
      expect(left).toBe("0");
      throw rolledBack;
    });
    await expect(working).rejects.toBe(rolledBack);
  });

  it("names the criteria without a screen, through cover, skip, remove and restore", async () => {
    const w = await planned();
    expect((await read(w)).coverage, "not before every screen is drawn").toBeNull();
    await drawAll(w);
    const missing = async () => (await read(w)).coverage?.criteria.map(({ id }) => id);
    const [shifts, rota] = (await read(w)).screens;
    const booked = {
      ...SCOPE[0].criteria[1],
      removedScreenId: null,
      suggestedTitle: "Shift booked",
    };
    expect((await read(w)).coverage).toEqual({
      criteria: [booked],
      skipped: [],
      screensWithoutCriterion: [],
    });

    await act(w, { kind: "skip", criterion: "S1.2" });
    expect((await read(w)).coverage).toMatchObject({
      criteria: [],
      skipped: [SCOPE[0].criteria[1]],
    });
    await act(w, { kind: "unskip", criterion: "S1.2" });
    expect(await missing()).toEqual(["S1.2"]);

    await act(w, { kind: "remove", screen: rota.id });
    expect(await read(w)).toMatchObject({
      removed: [{ id: rota.id, title: "Rota", criteria: SCOPE[1].criteria }],
      coverage: {
        criteria: [
          booked,
          {
            ...SCOPE[1].criteria[0],
            removedScreenId: rota.id,
            suggestedTitle: SCOPE[1].criteria[0].text,
          },
        ],
      },
    });
    await act(w, { kind: "restore", screen: rota.id });
    expect(await missing()).toEqual(["S1.2"]);
    expect(await claim(w), "a restored drawing is not drawn again").toBeNull();

    const id = crypto.randomUUID();
    await act(w, { kind: "cover", id, criterion: "S1.2" });
    const added = (await read(w)).screens[2];
    expect(added).toMatchObject({
      id,
      key: "shift-booked",
      title: "Shift booked",
      requirement: "Booking",
      criteria: [SCOPE[0].criteria[1]],
      origin: "volunteer",
      state: "drafting",
    });
    expect((await claimed(w)).screen).toMatchObject({ id, criteria: ["S1.2"] });
    expect((await read(w)).screens[0]).toEqual(shifts);
  });

  it("covers a criterion with the screen that has its name, and draws nothing", async () => {
    const w = await drawn();
    await act(w, {
      kind: "add",
      id: crypto.randomUUID(),
      title: "shift BOOKED",
      requirement: "Rota",
    });
    await drawAll(w);
    const added = (await read(w)).screens[2];
    expect((await read(w)).coverage?.screensWithoutCriterion).toEqual([added.id]);
    const cover = { kind: "cover", id: crypto.randomUUID(), criterion: "S1.2" };
    const first = await act(w, cover);
    expect(await act(w, cover), "a repeat changes nothing").toEqual(first);
    const now = await read(w);
    expect(now.screens).toHaveLength(3);
    expect(now.screens[2].criteria).toEqual([SCOPE[0].criteria[1]]);
    expect(now.coverage).toEqual({ criteria: [], skipped: [], screensWithoutCriterion: [] });
    expect(await claim(w)).toBeNull();
  });

  it("adds a screen by name once, with a key that no screen ever used", async () => {
    const w = await drawn();
    const add = (title: string, requirement = "Booking", id: string = crypto.randomUUID()) =>
      act(w, { kind: "add", id, title, requirement });
    for (const title of ["  ", "\u200b", "\u00a0", "?!"]) {
      expect(await refusal(add(title)), JSON.stringify(title)).toBe("name-missing");
    }
    expect(await refusal(add("x".repeat(81)))).toBe("name-long");
    expect(await refusal(add(" open SHIFTS "))).toBe("name-taken");
    expect(await refusal(add("Payments", "Money"))).toBe("requirement-unknown");

    const id = crypto.randomUUID();
    const first = await add("  Kit ", "Booking", id);
    expect(await add("  Kit ", "Booking", id)).toEqual(first);
    await act(w, { kind: "remove", screen: id });
    await add("Kit");
    expect(await refusal(act(w, { kind: "restore", screen: id }))).toBe("name-taken");
    await add("משמרות");
    await add("לוח");
    await add("2 rooms");
    expect((await read(w)).screens.map(({ key, title }) => [key, title]).slice(2)).toEqual([
      ["kit-3", "Kit"],
      ["screen", "משמרות"],
      ["screen-2", "לוח"],
      ["screen-2-rooms", "2 rooms"],
    ]);
    const elsewhere = await drawn();
    expect(
      await refusal(act(elsewhere, { kind: "add", id, title: "Other", requirement: "Rota" })),
    ).toBe("invalid-request");
  });

  it("frees the hold of a removed screen, and keeps a drawing that arrives after the removal", async () => {
    const w = await planned();
    const [first, second] = [await claimed(w), await claimed(w)];
    await act(w, { kind: "remove", screen: first.screen.id });
    await act(w, { kind: "remove", screen: second.screen.id });
    expect(await saveDraw(first)).toBe(true);
    await interrupt(w);
    expect(await claim(w)).toBeNull();
    expect(await held(w)).toBe("0");
    const removed = { kind: "remove", screen: first.screen.id };
    expect(await act(w, removed)).toEqual(await act(w, removed));
    const restore = { kind: "restore", screen: first.screen.id };
    expect(await act(w, restore)).toEqual(await act(w, restore));
    expect((await read(w)).screens).toMatchObject([{ state: "ready", revisions: [{ number: 1 }] }]);
    await act(w, { kind: "restore", screen: second.screen.id });
    expect((await claimed(w)).screen.id).toBe(second.screen.id);
  });

  it("lets the volunteer confirm that an empty list needs no screen", async () => {
    const w = await planned(undefined, { ...PLAN, screens: [], startKey: null });
    expect((await read(w)).coverage?.criteria).toHaveLength(3);
    const confirmed = await act(w, { kind: "confirm-none" });
    expect(await act(w, { kind: "confirm-none" })).toEqual(confirmed);
    expect((await read(w)).noScreensConfirmed).toBe(true);
    const id = crypto.randomUUID();
    await act(w, { kind: "add", id, title: "Rota", requirement: "Rota" });
    expect((await read(w)).noScreensConfirmed).toBe(false);
    expect(await refusal(act(w, { kind: "confirm-none" }))).toBe("has-screens");
    await act(w, { kind: "remove", screen: id });
    await act(w, { kind: "confirm-none" });
    await act(w, { kind: "restore", screen: id });
    expect((await read(w)).noScreensConfirmed).toBe(false);
  });

  it("commits one revision at a time, under a token", async () => {
    const w = await drawn();
    const claims = await atOnce((client) => claimCommit(w, client));
    expect(claims[1]).toBeNull();
    const first = claims[0] as Commit;
    const flowOf = (...screens: typeof PLAN.screens) =>
      screens.map(({ key, title, criteria }) => ({ id: key, title, covers: criteria }));
    expect(first).toMatchObject({
      number: 1,
      repo: expect.stringContaining("volunteer-scheduling-"),
      key: "shifts",
      title: "Open shifts",
      source: "source of shifts",
      dataSource: PLAN.dataSource,
      writtenSha: null,
      flow: { start: "shifts", screens: flowOf(PLAN.screens[0]) },
    });
    const sha = madeSha(`${w.project}:1`);
    const stranger = crypto.randomUUID();
    expect(await written(first, sha, stranger)).toBe(false);
    expect(await landed(first, sha, stranger)).toBe(false);
    expect(await written(first, sha)).toBe(true);

    await sql`update public.screen_flows set commit_lease_until = clock_timestamp()
      where project_id = ${w.project}::uuid`;
    const again = (await claimCommit(w)) as Commit;
    expect(again).toMatchObject({ revisionId: first.revisionId, writtenSha: sha });
    expect(await landed(first, sha), "the first worker lost its token").toBe(false);
    expect((await read(w)).screens[0].revisions[0].commitSha).toBeNull();
    const { sequence } = await read(w);
    expect(await landed(again, sha)).toBe(true);
    expect(await landed(again, sha)).toBe(true);
    expect(await landed(again, madeSha("other"))).toBe(false);
    expect(await written(again, madeSha("other"))).toBe(false);
    const now = await read(w);
    expect(now.sequence).toBe(sequence + 1);
    expect(now.screens[0].revisions[0].commitSha).toBe(sha);

    const second = (await claimCommit(w)) as Commit;
    expect(second).toMatchObject({
      key: "rota",
      flow: { start: "shifts", screens: flowOf(...PLAN.screens) },
    });
    await act(w, { kind: "remove", screen: now.screens[0].id });
    await act(w, { kind: "remove", screen: now.screens[1].id });
    await sql`update public.screen_flows set commit_lease_until = clock_timestamp()
      where project_id = ${w.project}::uuid`;
    expect(await claimCommit(w), "a removed screen is not committed").toBeNull();
  });

  it("never changes the content of a revision", async () => {
    const w = await drawn();
    const { id } = (await read(w)).screens[0];
    await expect(
      sql`update public.screen_revisions set source = 'other' where screen_id = ${id}::uuid`,
    ).rejects.toThrow("cannot be changed");
    await expect(
      sql`delete from public.screen_revisions where screen_id = ${id}::uuid`,
    ).rejects.toThrow("cannot be changed");
  });

  it("shows the asked screen with the latest drawing of the others", async () => {
    const w = await planned();
    const first = await claimed(w);
    await saveDraw(first);
    const { screens } = await read(w);
    const shifts = { key: "shifts", title: "Open shifts", source: "source of shifts" };
    expect(await preview(w, first.screen.id, null, w.ngo)).toEqual({
      start: "shifts",
      screens: [shifts],
      missing: { rota: "drafting" },
      dataSource: PLAN.dataSource,
    });
    expect(await refusal(preview(w, screens[1].id))).toBe("not-ready");
    expect(await refusal(preview(w, first.screen.id, 2))).toBe("not-ready");
    await drawAll(w);
    await sql`insert into public.screen_revisions (screen_id, number, source, links, maker)
      values (${first.screen.id}::uuid, 2, 'second', '{}', 'ai')`;
    const rota = { key: "rota", title: "Rota", source: "source of rota" };
    expect((await preview(w, first.screen.id, 1)).screens).toEqual([shifts, rota]);
    expect(await preview(w, screens[1].id, 1)).toMatchObject({
      start: "rota",
      screens: [{ ...shifts, source: "second" }, rota],
    });
    await act(w, { kind: "remove", screen: first.screen.id });
    expect(await preview(w, screens[1].id)).toMatchObject({
      screens: [rota],
      missing: { shifts: "removed" },
    });
    expect(await refusal(preview(w, first.screen.id))).toBe("not-ready");
  });

  it("gives the NGO the drawings only, and a stranger nothing", async () => {
    const w = await drawn();
    const { sequence, screens } = await read(w);
    await act(w, { kind: "remove", screen: screens[1].id });
    expect(await read(w, w.ngo)).toEqual({
      role: "ngo",
      sequence: sequence + 1,
      plan: { state: "ready" },
      screens: [
        {
          id: screens[0].id,
          key: "shifts",
          title: "Open shifts",
          state: "ready",
          revisions: [{ number: 1, createdAt: screens[0].revisions[0].createdAt }],
        },
      ],
      noScreensConfirmed: false,
    });
    const skip = { kind: "skip", criterion: "S1.2" };
    expect(await refusal(act(w, skip, w.ngo))).toBe("forbidden");
    expect(await refusal(act(w, skip, w.stranger))).toBe("forbidden");
    expect(await refusal(read(w, w.stranger))).toBe("forbidden");
    expect(await refusal(preview(w, screens[0].id, null, w.stranger))).toBe("forbidden");
    await sql`update public.accounts set lifecycle = 'deactivated' where id = ${w.dev}::uuid`;
    expect(await refusal(act(w, skip))).toBe("account-deactivated");
  });

  it("gives empty lists and takes no change while the PRD is open", async () => {
    const w = await world(stack, sql);
    expect(await read(w)).toEqual({
      role: "dev",
      sequence: expect.any(Number),
      plan: null,
      requirements: [],
      screens: [],
      removed: [],
      coverage: null,
      noScreensConfirmed: false,
    });
    expect(await claim(w)).toBeNull();
    expect(await refusal(act(w, { kind: "confirm-none" }))).toBe("invalid-request");
  });

  it("refuses an action that names something wrong", async () => {
    const w = await drawn();
    const elsewhere = (await read(await drawn())).screens[0].id;
    for (const kind of ["remove", "restore", "retry"]) {
      expect(await refusal(act(w, { kind, screen: elsewhere })), kind).toBe("invalid-request");
      const screen = crypto.randomUUID();
      expect(await refusal(act(w, { kind, screen })), kind).toBe("invalid-request");
    }
    expect(await refusal(act(w, { kind: "sign-off" }))).toBe("invalid-request");
    expect(await refusal(act(w, { kind: "skip", criterion: "S9.9" }))).toBe("criterion-unknown");
  });

  it("raises the sequence by one for each change that a person sees, and not for a repeat", async () => {
    const w = await closedProject();
    let last = (await read(w)).sequence;
    const rises = async (by: number, label: string) => {
      const { sequence } = await read(w);
      expect(sequence - last, label).toBe(by);
      last = sequence;
    };
    const plan = await claimed(w);
    await rises(0, "claim");
    await savePlan(w, plan.attempt);
    await rises(1, "plan");
    await saveDraw(await claimed(w));
    await rises(1, "draw");
    await fail(w, await claimed(w));
    await rises(1, "fail");
    const [shifts, rota] = (await read(w)).screens;
    const id = crypto.randomUUID();
    for (const action of [
      { kind: "retry", screen: rota.id },
      { kind: "skip", criterion: "S1.2" },
      { kind: "unskip", criterion: "S1.2" },
      { kind: "remove", screen: shifts.id },
      { kind: "restore", screen: shifts.id },
      { kind: "add", id, title: "Help", requirement: "Rota" },
      { kind: "cover", id: crypto.randomUUID(), criterion: "S1.2" },
    ]) {
      await act(w, action);
      await rises(1, action.kind);
      await act(w, action);
      await rises(0, `${action.kind} again`);
    }
  });

  it("asks for a worker at the close, after a change with work, and in the sweep", async () => {
    const open = await world(stack, sql);
    expect(await kicks(open, (tx) => close(open, tx))).toBe(1);

    const w = await planned();
    const first = await claimed(w);
    const second = await claimed(w);
    expect(await kicks(w, sweep), "both screens are being drawn").toBe(0);
    await interrupt(w);
    expect(await kicks(w, sweep)).toBe(1);
    await saveDraw(first);
    await saveDraw(second);
    expect(await kicks(w, sweep), "the drawings are not committed").toBe(1);
    const skip = { kind: "skip", criterion: "S1.2" };
    expect(await kicks(w, (tx) => act(w, skip, w.dev, tx))).toBe(1);
    await claimCommit(w);
    expect(await kicks(w, sweep), "a commit is running").toBe(0);
    expect(await kicks(w, (tx) => act(w, skip, w.dev, tx))).toBe(0);
    await sql`update public.screen_flows set commit_lease_until = clock_timestamp()
      where project_id = ${w.project}::uuid`;
    expect(await kicks(w, sweep)).toBe(1);
  });

  it("stops for a deleted project, and frees what an interrupted drawing held", async () => {
    const w = await planned();
    const unit = await claimed(w);
    await sql`update public.projects set deleted_at = clock_timestamp() where id = ${w.project}::uuid`;
    expect(await claim(w)).toBeNull();
    expect(await claimCommit(w)).toBeNull();
    const remove = { kind: "remove", screen: unit.screen.id };
    expect(await refusal(act(w, remove))).toBe("forbidden");
    await interrupt(w);
    expect(await kicks(w, sweep)).toBe(0);
    await sql`select public.screen_sweep()`;
    expect(await held(w)).toBe("0");
  });
});
