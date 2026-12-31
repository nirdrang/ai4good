import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STACK_ENV, sqlClient, stackFromEnv, type Stack } from "./live-stack.ts";
import { creditProject } from "./prd-credit.ts";
import {
  micros,
  one,
  record,
  refusal,
  roundedDivide,
  tokenCost,
  world,
  type Rates,
  type Usage,
  type World,
} from "./prd-money-world.ts";

type Sql = ReturnType<typeof sqlClient>;

const live = Boolean(process.env[STACK_ENV.dbUrl]) && "Bun" in globalThis;
const MODEL = "claude-haiku-5-5";
const KINDS = ["first-draft", "volunteer-chat", "ngo-chat"] as const;
const USAGE: Usage = { input: 12_345, output: 678, cacheRead: 3_007, cacheWrite: 409 };

describe.skipIf(!live)("screen work spends project credit on the local stack", () => {
  let stack: Stack;
  let sql: Sql;
  let other: Sql;
  let hold: bigint;
  let feeBps: bigint;
  let rates: Rates;

  beforeAll(async () => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
    other = sqlClient(stack);
    const config = (await sql`select key, value::text as value
      from public.prd_money_config`) as Array<{ key: string; value: string }>;
    const setting = (key: string) => micros(config.find((row) => row.key === key)?.value);
    feeBps = setting("fee-basis-points");
    hold = setting("turn-reservation-usd");
    const rows = (await sql`select rate_card, category, usd::text as usd
      from public.prd_rate_versions
      where model = ${MODEL} and version = (
        select max(version) from public.prd_rate_versions
        where model = ${MODEL} and effective_from <= clock_timestamp()
      )`) as Array<{ rate_card: string; category: string; usd: string }>;
    rates = Object.fromEntries(
      rows.map((row) => [`${row.rate_card}:${row.category}`, micros(row.usd)]),
    );
  });

  afterAll(async () => {
    await sql?.close();
    await other?.close();
  });

  function charge(usage: Usage): bigint {
    const cost = tokenCost(rates, usage);
    return cost + roundedDivide(cost * feeBps, 10_000n * 1_000_000n);
  }

  function usageOverHold(): Usage {
    const output = (hold * 1_000_000n) / rates["up-to-100k:output"] + 1n;
    return { input: 0, output: Number(output), cacheRead: 0, cacheWrite: 0 };
  }

  async function closedProject(credit: bigint): Promise<World> {
    const w = await world(stack, sql);
    await sql`update public.prd_records set state = 'closed', closed_revision = current_revision
      where project_id = ${w.project}::uuid`;
    if (credit > 0n) await creditProject(stack, sql, w.project, credit);
    return w;
  }

  async function balance(project: string, client: Sql = sql): Promise<bigint> {
    const rows = (await client`select public.project_fuel_available_micros(${project}::uuid)::text
      as credit`) as Array<{ credit: string }>;
    return BigInt(rows[0].credit);
  }

  function start(
    project: string,
    request: string,
    kind = "first-draft",
    model = MODEL,
    client: Sql = sql,
  ) {
    return one(
      client`select public.screen_work_start(${project}::uuid, ${kind}, ${request}, ${model}) as r`,
    );
  }

  async function call(work: unknown, event: string, client: Sql = sql): Promise<boolean> {
    const rows =
      (await client`select public.screen_work_call(${String(work)}::uuid, ${event}) as won`) as Array<{
        won: boolean;
      }>;
    return rows[0].won;
  }

  function settle(work: unknown, event: string, usage: Usage, client: Sql = sql) {
    return one(client`select public.screen_work_settle(${String(work)}::uuid, ${event},
      ${JSON.stringify(usage)}::text::jsonb) as r`);
  }

  function end(work: unknown) {
    return one(sql`select public.screen_work_end(${String(work)}::uuid) as r`);
  }

  function move(w: World, amount: bigint) {
    return sql`select public.allocate_project_credit(${w.ngo}::uuid, ${w.project}::uuid, ${String(amount)}::bigint)`;
  }

  async function shownHeld(w: World): Promise<unknown> {
    const shown = await one(sql`select public.ngo_credit(${w.ngo}::uuid) as r`);
    return (shown.projects as Array<{ heldMicros: unknown }>)[0].heldMicros;
  }

  for (const kind of KINDS) {
    it(`holds without a charge, then charges each model request once (${kind})`, async () => {
      const credit = 20n * hold;
      const w = await closedProject(credit);
      const work = await start(w.project, "screen-1", kind);
      expect(work).toEqual({
        workId: work.workId,
        kind,
        state: "open",
        holdMicros: Number(hold),
        spentMicros: 0,
      });
      const first = `${work.workId}:0`;
      expect(await call(work.workId, first)).toBe(true);
      expect(await balance(w.project), "a hold is not a charge").toBe(credit);

      const charged = charge(USAGE);
      expect(charged > 0n && charged < hold, "the request leaves part of the hold").toBe(true);
      const settled = await settle(work.workId, first, USAGE);
      expect(settled).toEqual({ ...work, spentMicros: Number(charged) });
      expect(await balance(w.project)).toBe(credit - charged);

      expect(await settle(work.workId, first, USAGE)).toEqual(settled);
      expect(await settle(work.workId, first, { ...USAGE, output: 99_999 })).toEqual(settled);
      expect(await balance(w.project)).toBe(credit - charged);

      const second: Usage = { input: 1_001, output: 203, cacheRead: 0, cacheWrite: 0 };
      expect(await call(work.workId, `${work.workId}:1`)).toBe(true);
      await settle(work.workId, `${work.workId}:1`, second);
      const total = charged + charge(second);
      expect(await balance(w.project)).toBe(credit - total);

      const ended = { ...work, state: "ended", spentMicros: Number(total) };
      expect(await end(work.workId)).toEqual(ended);
      expect(await end(work.workId)).toEqual(ended);
      expect(await balance(w.project)).toBe(credit - total);
    });
  }

  it("holds once for a repeated start, and returns the same work after it ended", async () => {
    const w = await closedProject(hold);
    const work = await start(w.project, "screen-1");
    expect(await start(w.project, "screen-1")).toEqual(work);
    expect(await refusal(start(w.project, "screen-2"))).toBe("funds");
    const ended = await end(work.workId);
    expect(await start(w.project, "screen-1")).toEqual(ended);
    expect(await start(w.project, "screen-2")).toMatchObject({ state: "open" });
  });

  it("admits one of two simultaneous starts when the credit covers one", async () => {
    const w = await closedProject(2n * hold - 1n);
    let second: Promise<string> | undefined;
    await sql.begin(async (tx) => {
      await start(w.project, "screen-1", "volunteer-chat", MODEL, tx as Sql);
      second = refusal(start(w.project, "screen-2", "ngo-chat", MODEL, other));
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(await second).toBe("funds");
  });

  it("refuses a start with too little credit, and admits it at exactly the hold", async () => {
    const w = await closedProject(hold - 1n);
    expect(await refusal(start(w.project, "screen-1"))).toBe("funds");
    await creditProject(stack, sql, w.project, 1n);
    expect(await start(w.project, "screen-1")).toMatchObject({ state: "open", spentMicros: 0 });
  });

  it("allows a model request once per event, and none after the hold is spent or the work ended", async () => {
    const w = await closedProject(20n * hold);
    const spent = await start(w.project, "screen-1");
    const event = `${spent.workId}:0`;
    expect(await call(spent.workId, event)).toBe(true);
    expect(await call(spent.workId, event)).toBe(false);
    const usage = usageOverHold();
    await settle(spent.workId, event, usage);
    expect(await balance(w.project)).toBe(20n * hold - charge(usage));
    expect(await call(spent.workId, `${spent.workId}:1`)).toBe(false);

    const ended = await start(w.project, "screen-2");
    await end(ended.workId);
    expect(await call(ended.workId, `${ended.workId}:0`)).toBe(false);
  });

  it("allows one model request at a time, so that open requests cannot share one hold", async () => {
    const w = await closedProject(hold);
    const work = await start(w.project, "screen-1");
    const attempts = await Promise.all([
      call(work.workId, `${work.workId}:0`),
      call(work.workId, `${work.workId}:1`, other),
    ]);
    expect(attempts.filter(Boolean)).toHaveLength(1);
    const allowed = `${work.workId}:${attempts.indexOf(true)}`;
    expect(await call(work.workId, `${work.workId}:2`)).toBe(false);
    await settle(work.workId, allowed, USAGE);
    expect(await call(work.workId, `${work.workId}:2`)).toBe(true);
  });

  it("charges gpt-6-luna at the same price as a PRD request, below and above its long-request limit", async () => {
    const w = await closedProject(20n * hold);
    const work = await start(w.project, "screen-1", "first-draft", "gpt-6-luna");
    const withFee = (cost: bigint) =>
      Number(cost + roundedDivide(cost * feeBps, 10_000n * 1_000_000n));
    const usage = (input: number) => ({
      input,
      output: 1_000,
      cacheRead: 40_000,
      cacheWrite: 10_000,
    });
    await call(work.workId, `${work.workId}:0`);
    expect(await settle(work.workId, `${work.workId}:0`, usage(222_000))).toMatchObject({
      spentMicros: withFee(24_350n),
    });
    await call(work.workId, `${work.workId}:1`);
    expect(await settle(work.workId, `${work.workId}:1`, usage(222_001))).toMatchObject({
      spentMicros: withFee(24_350n) + withFee(48_450n),
    });
  });

  it("stops other open work when one request overruns the project credit", async () => {
    const w = await closedProject(2n * hold);
    const first = await start(w.project, "screen-1");
    const second = await start(w.project, "screen-2");
    const usage = { ...usageOverHold(), output: 3 * usageOverHold().output };
    await call(first.workId, `${first.workId}:0`);
    await settle(first.workId, `${first.workId}:0`, usage);
    expect(await balance(w.project)).toBeLessThan(0n);
    expect(await call(second.workId, `${second.workId}:0`)).toBe(false);
    expect(await end(second.workId)).toMatchObject({ state: "ended", spentMicros: 0 });
  });

  it("keeps the funds on the closed PRD adding up to the same total", async () => {
    const credit = 4n * hold;
    const w = await closedProject(credit);
    const funds = async () =>
      record(
        (await one(sql`select public.prd_facts(${w.dev}::uuid, ${w.project}::uuid) as r`)).funds,
      );
    const work = await start(w.project, "screen-1");
    expect(await funds()).toMatchObject({
      allocationMicros: Number(credit),
      settledMicros: 0,
      pendingMicros: Number(hold),
      availableMicros: Number(credit - hold),
    });
    await call(work.workId, `${work.workId}:0`);
    await settle(work.workId, `${work.workId}:0`, USAGE);
    await end(work.workId);
    expect(await funds()).toMatchObject({
      allocationMicros: Number(credit),
      settledMicros: Number(charge(USAGE)),
      pendingMicros: 0,
      availableMicros: Number(credit - charge(USAGE)),
    });
  });

  it("charges the rest of the hold when a request is pending at the end, and ignores a late settle", async () => {
    const w = await closedProject(20n * hold);
    const work = await start(w.project, "screen-1");
    const known = `${work.workId}:0`;
    const lost = `${work.workId}:1`;
    await call(work.workId, known);
    await settle(work.workId, known, USAGE);
    await call(work.workId, lost);
    const ended = await end(work.workId);
    expect(ended).toEqual({ ...work, state: "ended", spentMicros: Number(hold) });
    expect(await balance(w.project)).toBe(19n * hold);
    expect(await settle(work.workId, lost, usageOverHold())).toEqual(ended);
    expect(await end(work.workId)).toEqual(ended);
    expect(await balance(w.project)).toBe(19n * hold);
  });

  it("frees the whole hold when the work ends without a request", async () => {
    const w = await closedProject(hold);
    const work = await start(w.project, "screen-1");
    expect(await end(work.workId)).toEqual({ ...work, state: "ended", spentMicros: 0 });
    expect(await balance(w.project)).toBe(hold);
    expect(await start(w.project, "screen-2")).toMatchObject({ state: "open" });
  });

  it("keeps a screen hold from moving back to the organisation until the work ends", async () => {
    const w = await closedProject(10n * hold);
    const work = await start(w.project, "screen-1");
    expect(await shownHeld(w), "the credit screen shows the hold").toBe(Number(hold));
    expect(await refusal(move(w, -9n * hold - 1n))).toBe("insufficient-project-credit");
    await move(w, -9n * hold);
    expect(await balance(w.project)).toBe(hold);
    await call(work.workId, `${work.workId}:0`);
    await settle(work.workId, `${work.workId}:0`, USAGE);
    expect(await refusal(move(w, -1n)), "the unspent part stays held").toBe(
      "insufficient-project-credit",
    );
    await end(work.workId);
    expect(await shownHeld(w)).toBe(0);
    await move(w, charge(USAGE) - hold);
    expect(await balance(w.project)).toBe(0n);
  });

  it("shows PRD and planning-chat holds as held on the credit screen, and refuses to move them back", async () => {
    const w = await world(stack, sql);
    await creditProject(stack, sql, w.project, 10n * hold);
    const revision = (await sql`select current_revision from public.prd_records
      where project_id = ${w.project}::uuid`) as Array<{ current_revision: unknown }>;
    const turn = await one(sql`select public.prd_turn_reserve(${w.dev}::uuid, ${w.project}::uuid,
      'main', 'prd-1', ${Number(revision[0].current_revision)},
      '{"kind":"text","text":"Hello"}'::jsonb, 'hash-1') as r`);
    expect(await shownHeld(w)).toBe(Number(hold));
    await sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day,
        user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, opened_at)
      values (${w.project}::uuid, ${w.org}::uuid, 1, 'open', 'fuel', current_date,
        'reply', '{}'::jsonb, 1000, ${String(hold)}::bigint, 0, now())`;
    expect(await shownHeld(w)).toBe(2 * Number(hold));
    expect(await refusal(move(w, -8n * hold - 1n))).toBe("insufficient-project-credit");
    await one(sql`select public.prd_turn_ingest(${String(turn.turnId)}::uuid,
      '{"kind":"end","outcome":"rejected"}'::jsonb) as r`);
    expect(await shownHeld(w)).toBe(Number(hold));
  });

  it("adds no fee now, and adds the fee when one is set", async () => {
    const credit = 20n * hold;
    const w = await closedProject(credit);
    expect(feeBps).toBe(0n);
    const cost = tokenCost(rates, USAGE);
    const rolledBack = new Error("roll back the fee setting");
    let left: bigint | undefined;
    const run = sql.begin(async (transaction) => {
      const tx = transaction as Sql;
      await tx`update public.prd_money_config set value = 1000 where key = 'fee-basis-points'`;
      const work = await start(w.project, "screen-1", "first-draft", MODEL, tx);
      await call(work.workId, `${work.workId}:0`, tx);
      await settle(work.workId, `${work.workId}:0`, USAGE, tx);
      left = await balance(w.project, tx);
      throw rolledBack;
    });
    await expect(run).rejects.toBe(rolledBack);
    expect(left).toBe(credit - cost - roundedDivide(cost, 10n));
    expect(await balance(w.project)).toBe(credit);
  });

  it("refuses screen work while the PRD is open", async () => {
    const w = await world(stack, sql);
    await creditProject(stack, sql, w.project, 20n * hold);
    expect(await refusal(start(w.project, "screen-1"))).toBe("prd-open");
  });

  it("refuses a request that names something wrong", async () => {
    const w = await closedProject(20n * hold);
    const invalid = async (run: Promise<unknown>) =>
      expect(await refusal(run)).toBe("invalid-request");
    await invalid(start(w.project, "screen-1", "persona-run"));
    await invalid(start(w.project, " "));
    await invalid(start(w.project, "screen-1", "first-draft", "no-such-model"));
    await invalid(start(crypto.randomUUID(), "screen-1"));

    const work = await start(w.project, "screen-1");
    await invalid(start(w.project, "screen-1", "ngo-chat"));
    await invalid(start(w.project, "screen-1", "first-draft", "gpt-6-luna"));
    await invalid(call(work.workId, " "));
    await invalid(call(crypto.randomUUID(), "event"));
    await invalid(settle(work.workId, `${work.workId}:never-called`, USAGE));

    const second = await start(w.project, "screen-2");
    const event = `${work.workId}:0`;
    await call(work.workId, event);
    await invalid(call(second.workId, event));
    await invalid(settle(second.workId, event, USAGE));
    await invalid(settle(work.workId, event, { ...USAGE, input: -1 }));

    await sql`update public.projects set deleted_at = clock_timestamp() where id = ${w.project}::uuid`;
    await invalid(start(w.project, "screen-3"));
  });
});
