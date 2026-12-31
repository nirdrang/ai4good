import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STACK_ENV, sqlClient, stackFromEnv, type Stack } from "./live-stack.ts";
import { creditProject, platformAdmin } from "./prd-credit.ts";
import { openWithoutGithub } from "./prd-git.ts";

type Sql = ReturnType<typeof sqlClient>;

const live = Boolean(process.env[STACK_ENV.dbUrl]) && "Bun" in globalThis;
const SERVICE_MODEL = "claude-haiku-5-5";

type World = { dev: string; ngo: string; stranger: string; org: string; project: string };
type Usage = { input: number; output: number; cacheRead: number; cacheWrite: number };
type Rates = Record<string, bigint>;

function jsonValue(value: unknown): unknown {
  return typeof value === "string" ? JSON.parse(value) : value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  const parsed = jsonValue(value);
  if (!isRecord(parsed)) throw new Error("expected a record");
  return parsed;
}

function whole(value: unknown): number {
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "number") return value;
  if (typeof value === "string" && /^-?\d+$/.test(value)) return Number(value);
  throw new Error(`expected a whole number, got ${JSON.stringify(value)}`);
}

function micros(text: unknown): bigint {
  const match = /^(-?)(\d+)(?:\.(\d{1,6}))?$/.exec(String(text));
  if (!match) throw new Error(`expected a decimal amount, got ${JSON.stringify(text)}`);
  const value = BigInt(match[2]) * 1_000_000n + BigInt((match[3] ?? "").padEnd(6, "0"));
  return match[1] === "-" ? -value : value;
}

function roundedDivide(numerator: bigint, denominator: bigint): bigint {
  return (numerator * 2n + denominator) / (denominator * 2n);
}

async function refusal(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error) {
    return String((error as { detail?: unknown }).detail);
  }
  throw new Error("expected a refusal");
}

async function one(query: Promise<unknown>): Promise<Record<string, unknown>> {
  const rows = (await query) as Array<{ r: unknown }>;
  return record(rows[0].r);
}

async function account(stack: Stack, sql: Sql, kind: "volunteer" | "ngo", name: string) {
  const created = await fetch(`${stack.apiUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: stack.serviceRoleKey,
      Authorization: `Bearer ${stack.serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: `${crypto.randomUUID()}@example.com`, email_confirm: true }),
  });
  if (created.status >= 400) throw new Error(`provisioning answered ${created.status}`);
  const id = String(((await created.json()) as { id?: string }).id ?? "");
  await sql`insert into public.accounts (id, account_type)
    values (${id}::uuid, ${kind}::public.account_type)`;
  await sql`insert into public.acknowledgments
    (account_id, kind, text_version, signer_name, signer_title, authority_attestation)
    values (${id}::uuid, 'platform_tos_and_promise', 'tos-1', ${name}, 'Coordinator', 'I may act')`;
  return id;
}

async function world(stack: Stack, sql: Sql): Promise<World> {
  const dev = await account(stack, sql, "volunteer", "Priya Shah");
  const ngo = await account(stack, sql, "ngo", "Maya Levi");
  const stranger = await account(stack, sql, "volunteer", "Someone Else");
  const orgs = (await sql`insert into public.organizations (name)
    values ('Harbor Community Kitchen') returning id`) as Array<{ id: string }>;
  const org = String(orgs[0].id);
  await sql`insert into public.org_memberships (org_id, account_id, role)
    values (${org}::uuid, ${ngo}::uuid, 'admin')`;
  const projects = (await sql`insert into public.projects (org_id, name, assigned_volunteer_id)
    values (${org}::uuid, 'Volunteer scheduling', ${dev}::uuid) returning id`) as Array<{
    id: string;
  }>;
  const project = String(projects[0].id);
  const brief = {
    schemaVersion: 1,
    need: { text: "Schedule volunteers", source: { kind: "intake" } },
    usersToday: null,
    successMeasure: null,
    topicOrder: ["booking"],
    topics: {
      booking: {
        id: "booking",
        title: "Who books shifts",
        required: true,
        state: {
          kind: "agreed",
          answer: "Volunteers book themselves.",
          source: { kind: "chat", round: 1 },
        },
      },
    },
    dependsOn: {},
  };
  await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
    values (${project}::uuid, 1, ${JSON.stringify(brief)}::text::jsonb, ${ngo}::uuid)`;
  await sql`insert into public.discovery_confirmations
    (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
    values (${project}::uuid, 1, ${ngo}::uuid, 'Maya Levi', clock_timestamp(), '[]'::jsonb)`;
  await openWithoutGithub(sql, dev, org, project);
  return { dev, ngo, stranger, org, project };
}

describe.skipIf(!live)("PRD money on the local stack", () => {
  let stack: Stack;
  let sql: Sql;
  let hold: bigint;
  let feeBps: bigint;

  beforeAll(async () => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
    const config = (await sql`select key, value::text as value, placeholder
      from public.prd_money_config order by key`) as Array<{
      key: string;
      value: string;
      placeholder: boolean;
    }>;
    expect(config.map((row) => row.key)).toEqual(["fee-basis-points", "turn-reservation-usd"]);
    expect(config[0]).toMatchObject({ value: "0.000000", placeholder: false });
    expect(config[1].placeholder).toBe(true);
    feeBps = micros(config[0].value);
    hold = micros(config[1].value);
    expect(hold > 0n).toBe(true);
  });

  afterAll(async () => {
    await sql?.close();
  });

  function credit(project: string, amount: bigint) {
    return creditProject(stack, sql, project, amount);
  }

  async function projectCredit(project: string): Promise<bigint> {
    const rows = (await sql`select public.project_fuel_available_micros(${project}::uuid)::text as credit`) as Array<{
      credit: string;
    }>;
    return BigInt(rows[0].credit);
  }

  function move(w: World, amount: bigint) {
    return sql`select public.allocate_project_credit(${w.ngo}::uuid, ${w.project}::uuid, ${String(amount)}::bigint)`;
  }

  async function revision(project: string): Promise<number> {
    const rows = (await sql`select current_revision from public.prd_records
      where project_id = ${project}::uuid`) as Array<{ current_revision: unknown }>;
    return whole(rows[0].current_revision);
  }

  async function sequence(project: string): Promise<number> {
    const rows = (await sql`select snapshot_sequence from public.prd_records
      where project_id = ${project}::uuid`) as Array<{ snapshot_sequence: unknown }>;
    return whole(rows[0].snapshot_sequence);
  }

  async function reserveIn(w: World, actor: string, key: string, text = "Hello"): Promise<string> {
    const request = crypto.randomUUID();
    const body = await one(sql`select public.prd_turn_reserve(
      ${actor}::uuid, ${w.project}::uuid, ${key}, ${request}, ${await revision(w.project)},
      ${JSON.stringify({ kind: "text", text })}::text::jsonb, ${`hash-${request}`}
    ) as r`);
    return String(body.turnId);
  }

  function reserveRefusal(w: World, actor: string, key: string): Promise<string> {
    const request = crypto.randomUUID();
    return revision(w.project).then((rev) =>
      refusal(sql`select public.prd_turn_reserve(
        ${actor}::uuid, ${w.project}::uuid, ${key}, ${request}, ${rev},
        ${JSON.stringify({ kind: "text", text: "Refused" })}::text::jsonb, ${`hash-${request}`}
      ) as r`),
    );
  }

  function ingest(turn: string, event: Record<string, unknown>) {
    return one(sql`select public.prd_turn_ingest(${turn}::uuid,
      ${JSON.stringify(event)}::text::jsonb) as r`);
  }

  function modelEnd(session: string, eventId: string, usage: Usage | null) {
    return { kind: "model-end", sessionId: session, eventId, usage };
  }

  async function funds(w: World, actor = w.dev): Promise<Record<string, unknown>> {
    const facts = await one(sql`select public.prd_facts(${actor}::uuid, ${w.project}::uuid) as r`);
    return record(facts.funds);
  }

  async function mainSend(w: World, actor = w.dev): Promise<Record<string, unknown>> {
    const facts = await one(sql`select public.prd_facts(${actor}::uuid, ${w.project}::uuid) as r`);
    const chats = jsonValue(facts.chats) as Array<Record<string, unknown>>;
    const main = chats.find((chat) => chat.key === "main");
    if (!main) throw new Error("the facts have no main chat");
    return record(main.send);
  }

  function ledger(w: World, turn: string | null) {
    return one(sql`select public.prd_ledger(${w.project}::uuid, ${turn}::uuid) as r`);
  }

  async function entries(turn: string, component: string): Promise<bigint[]> {
    const rows = (await sql`select amount::text as amount from public.prd_ledger_entries
      where turn_id = ${turn}::uuid and component = ${component}
      order by created_at, id`) as Array<{ amount: string }>;
    return rows.map((row) => micros(row.amount));
  }

  async function entryCount(project: string): Promise<number> {
    const rows = (await sql`select count(*)::int as n from public.prd_ledger_entries
      where project_id = ${project}::uuid`) as Array<{ n: unknown }>;
    return whole(rows[0].n);
  }

  async function rates(turn: string): Promise<Rates> {
    const rows = (await sql`select v.rate_card, v.category, v.usd::text as usd
      from public.prd_reservations r
      join public.prd_rate_versions v on v.model = r.model and v.version = r.rate_version
      where r.turn_id = ${turn}::uuid`) as Array<{
      rate_card: string;
      category: string;
      usd: string;
    }>;
    const out: Rates = {};
    for (const row of rows) out[`${row.rate_card}:${row.category}`] = micros(row.usd);
    return out;
  }

  function cardOf(usage: Usage): "up-to-100k" | "over-100k" {
    return usage.input + usage.cacheRead + usage.cacheWrite <= 100_000 ? "up-to-100k" : "over-100k";
  }

  function tokenCost(table: Rates, usage: Usage): bigint {
    const card = cardOf(usage);
    const scaled =
      BigInt(usage.input) * table[`${card}:input`] +
      BigInt(usage.output) * table[`${card}:output`] +
      BigInt(usage.cacheRead) * table[`${card}:cache-read`] +
      BigInt(usage.cacheWrite) * table[`${card}:cache-write`];
    return roundedDivide(scaled, 1_000_000n);
  }

  function feeOf(cost: bigint): bigint {
    return roundedDivide(cost * feeBps, 10_000n * 1_000_000n);
  }

  it("admits only one dispatcher and preserves its grant on a duplicate claim", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    const claims = await Promise.all([
      sql`select public.prd_turn_claim(${turn}::uuid) as won`,
      sql`select public.prd_turn_claim(${turn}::uuid) as won`,
    ]);
    expect((claims as Array<Array<{ won: boolean }>>).map(rows => rows[0].won).sort()).toEqual([false, true]);
    const grants = await sql`select public.prd_grant_issue(${turn}::uuid, 'reply', 900) as id` as Array<{ id: string }>;
    const duplicate = await sql`select public.prd_turn_claim(${turn}::uuid) as won` as Array<{ won: boolean }>;
    expect(duplicate[0].won).toBe(false);
    const kept = await sql`select revoked from public.prd_grants where id = ${grants[0].id}::uuid` as Array<{ revoked: boolean }>;
    expect(kept[0].revoked).toBe(false);
  });

  for (const missing of ["no model-end", "no usage", "partly priced", "lost later model-end", "uncertain"]) {
    it(`charges the reservation estimate and releases the hold for ${missing}`, async () => {
      const w = await world(stack, sql);
      await credit(w.project, 1_000_000n);
      const turn = await reserveIn(w, w.dev, "main");
      await sql`select public.prd_turn_claim(${turn}::uuid)`;
      if (missing === "partly priced" || missing === "lost later model-end") {
        await ingest(turn, modelEnd("partial", `${turn}:0`, { input: 1000, output: 10, cacheRead: 0, cacheWrite: 0 }));
      }
      if (missing === "lost later model-end" || missing === "no model-end" || missing === "uncertain") {
        await ingest(turn, { kind: "model-start", eventId: `${turn}:1` });
      } else {
        await ingest(turn, modelEnd("unknown", `${turn}:1`, null));
      }
      const priced = BigInt(whole((await ledger(w, turn)).deductedMicros));
      const outcome = missing === "uncertain" ? "uncertain" : "answered";
      const ended = await ingest(turn, { kind: "end", outcome });
      expect(ended).toMatchObject({ released: true, releasedMicros: 0, pendingEvents: 0 });
      expect(await entries(turn, "adjustment")).toEqual([hold - priced]);
      expect(await ledger(w, turn)).toMatchObject({ deductedMicros: Number(hold), heldMicros: 0, pending: [] });
      expect(await funds(w)).toMatchObject({ settledMicros: Number(hold), pendingMicros: 0, availableMicros: Number(1_000_000n - hold) });
      const before = await entryCount(w.project);
      const balance = await funds(w);
      const next = await reserveIn(w, w.dev, "topic:booking");
      const afterNext = await funds(w);
      await ingest(turn, modelEnd("late", `${turn}:1`, { input: 9_000_000, output: 3_000_000, cacheRead: 0, cacheWrite: 0 }));
      await ingest(turn, { kind: "end", outcome });
      expect(await entryCount(w.project)).toBe(before);
      expect(await funds(w)).toEqual(afterNext);
      expect(balance.availableMicros).toBe(Number(1_000_000n - hold));
      await ingest(next, { kind: "end", outcome: "rejected" });
    });
  }

  for (const outcome of ["answered", "uncertain"]) {
    it(`releases the whole hold for a claimed turn that never started the model (${outcome})`, async () => {
      const w = await world(stack, sql);
      await credit(w.project, 1_000_000n);
      const turn = await reserveIn(w, w.dev, "main");
      await sql`select public.prd_turn_claim(${turn}::uuid)`;
      expect(await ingest(turn, { kind: "end", outcome })).toMatchObject({
        released: true, releasedMicros: Number(hold), pendingEvents: 0,
      });
      expect(await entries(turn, "adjustment")).toEqual([]);
      expect(await funds(w)).toMatchObject({ settledMicros: 0, pendingMicros: 0, availableMicros: 1_000_000 });
    });
  }

  it("refuses a removed developer's replay before returning the admitted turn", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const rev = await revision(w.project);
    const reserve = () => sql`select public.prd_turn_reserve(${w.dev}::uuid, ${w.project}::uuid,
      'main', 'removed-replay', ${rev}, '{"kind":"text","text":"Hello"}'::jsonb, 'same') as r`;
    await reserve();
    await sql`update public.projects set assigned_volunteer_id = null where id = ${w.project}::uuid`;
    expect(await refusal(reserve())).toBe("forbidden");
  });

  it("rechecks a catch-up deadline under the lock and estimates an expired run", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    await sql`update public.prd_turns set created_at = clock_timestamp() - interval '20 minutes'
      where id = ${turn}::uuid`;
    await sql`select public.prd_turn_claim(${turn}::uuid)`;
    await ingest(turn, { kind: "model-start", eventId: `${turn}:0` });
    const event = { kind: "end", outcome: "answered", deadlineSeconds: 960 };
    expect(await ingest(turn, event)).toMatchObject({ state: "admitted", released: false });
    expect(await funds(w)).toMatchObject({ settledMicros: 0, pendingMicros: Number(hold) });
    await sql`update public.prd_turns set dispatched_at = clock_timestamp() - interval '20 minutes'
      where id = ${turn}::uuid`;
    await sql`select public.prd_grant_issue(${turn}::uuid, 'reply', 900)`;
    expect(await ingest(turn, event)).toMatchObject({ state: "admitted", released: false });
    await sql`update public.prd_grants set created_at = clock_timestamp() - interval '20 minutes',
      expires_at = clock_timestamp() - interval '5 minutes' where turn_id = ${turn}::uuid`;
    expect(await ingest(turn, event)).toMatchObject({ state: "answered", released: true, releasedMicros: 0 });
    expect(await funds(w)).toMatchObject({ settledMicros: Number(hold), pendingMicros: 0 });
  });

  it("releases the remainder when an uncertain run has priced every call", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    await sql`select public.prd_turn_claim(${turn}::uuid)`;
    await ingest(turn, { kind: "model-start", eventId: `${turn}:0` });
    await ingest(turn, modelEnd("known", `${turn}:0`, { input: 1000, output: 10, cacheRead: 0, cacheWrite: 0 }));
    const spent = whole((await ledger(w, turn)).deductedMicros);
    expect(await ingest(turn, { kind: "end", outcome: "uncertain" })).toMatchObject({
      released: true, releasedMicros: Number(hold) - spent, pendingEvents: 0,
    });
    expect(await entries(turn, "adjustment")).toEqual([]);
    expect(await funds(w)).toMatchObject({ pendingMicros: 0, settledMicros: spent });
  });

  it("refuses an unfunded reply, credits funds, holds a reply, and releases it when the turn ends", async () => {
    const w = await world(stack, sql);
    const empty = await funds(w);
    expect(empty).toMatchObject({
      allocationMicros: 0,
      settledMicros: 0,
      pendingMicros: 0,
      replyHoldMicros: Number(hold),
      availableMicros: 0,
      band: "red",
      replyFunded: false,
    });
    expect(await mainSend(w)).toEqual({ allowed: false, block: "funds", reason: "funds" });
    expect(await reserveRefusal(w, w.dev, "main")).toBe("funds");

    const before = await sequence(w.project);
    await credit(w.project, 1_000_000n);
    expect(await sequence(w.project)).toBe(before + 1);
    expect(await funds(w)).toEqual({
      allocationMicros: 1_000_000,
      settledMicros: 0,
      pendingMicros: 0,
      replyHoldMicros: Number(hold),
      availableMicros: 1_000_000,
      overrunMicros: 0,
      band: "green",
      replyFunded: 1_000_000n >= hold,
    });
    expect(await mainSend(w)).toEqual({ allowed: true, reason: null });

    const turn = await reserveIn(w, w.dev, "main");
    const reservation =
      (await sql`select amount::text as amount, model, fee_basis_points::text as fee
      from public.prd_reservations where turn_id = ${turn}::uuid`) as Array<{
        amount: string;
        model: string;
        fee: string;
      }>;
    expect(micros(reservation[0].amount)).toBe(hold);
    expect(reservation[0].model).toBe(SERVICE_MODEL);
    expect(micros(reservation[0].fee)).toBe(feeBps);
    expect(await funds(w)).toMatchObject({
      pendingMicros: Number(hold),
      availableMicros: Number(1_000_000n - hold),
    });
    expect(await ledger(w, turn)).toMatchObject({ heldMicros: Number(hold), deductedMicros: 0 });

    const ended = await ingest(turn, { kind: "end", outcome: "answered" });
    expect(ended).toMatchObject({
      turnId: turn,
      state: "answered",
      released: true,
      releasedMicros: Number(hold),
      pendingEvents: 0,
    });
    expect(await ingest(turn, { kind: "end", outcome: "answered" })).toEqual(ended);
    expect(await refusal(ingest(turn, { kind: "end", outcome: "rejected" }))).toBe("stale");
    expect(await entries(turn, "release")).toEqual([hold]);
    expect(await funds(w)).toMatchObject({ pendingMicros: 0, availableMicros: 1_000_000 });
  });

  it("refuses the reply hold on a project with no project credit, even when the organisation holds credit", async () => {
    const w = await world(stack, sql);
    const admin = await platformAdmin(stack, sql);
    await sql`select public.grant_platform_credit(${admin}::uuid, ${w.org}::uuid, 10000000::bigint, 'selftest funds')`;
    expect(await projectCredit(w.project)).toBe(0n);
    expect(await funds(w)).toMatchObject({ allocationMicros: 0, availableMicros: 0, replyFunded: false });
    expect(await reserveRefusal(w, w.dev, "main")).toBe("funds");
  });

  it("lowers the project credit by exactly the settled provider cost and fee of a reply", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 10_000_000n);
    const before = await projectCredit(w.project);
    expect(before).toBe(10_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    const table = await rates(turn);
    expect(await projectCredit(w.project), "a hold is not a charge").toBe(before);
    const usage: Usage = { input: 4_321, output: 765, cacheRead: 0, cacheWrite: 0 };
    const cost = tokenCost(table, usage);
    await ingest(turn, modelEnd("sesn_credit", `${turn}:0`, usage));
    await ingest(turn, { kind: "end", outcome: "answered" });
    const charged = cost + feeOf(cost);
    expect(await projectCredit(w.project)).toBe(before - charged);
    expect(await funds(w)).toMatchObject({
      allocationMicros: Number(before),
      settledMicros: Number(charged),
      availableMicros: Number(before - charged),
    });
  });

  it("refuses moving credit back out of a project when it would cut into an unreleased reply hold", async () => {
    const w = await world(stack, sql);
    const amount = 10n * hold;
    await credit(w.project, amount);
    const turn = await reserveIn(w, w.dev, "main");
    expect(await refusal(move(w, hold - amount - 1n))).toBe("insufficient-project-credit");
    await move(w, hold - amount);
    expect(await projectCredit(w.project)).toBe(hold);
    expect(await funds(w)).toMatchObject({ pendingMicros: Number(hold), availableMicros: 0 });
    expect(await refusal(move(w, -1n))).toBe("insufficient-project-credit");
    await ingest(turn, { kind: "end", outcome: "rejected" });
    await move(w, -hold);
    expect(await projectCredit(w.project)).toBe(0n);
  });

  it("settles several model requests in one turn once each, with the fee apart and six decimals kept", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 10_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    const table = await rates(turn);
    const first: Usage = { input: 12_345, output: 678, cacheRead: 0, cacheWrite: 0 };
    const second: Usage = { input: 1_001, output: 203, cacheRead: 3_007, cacheWrite: 409 };
    const firstCost = tokenCost(table, first);
    const secondCost = tokenCost(table, second);
    expect(firstCost % 10_000n, "the cost is not a whole number of cents").not.toBe(0n);

    const settled = await ingest(turn, modelEnd("sesn_many", "evt_1", first));
    expect(settled).toEqual({
      turnId: turn,
      kind: "model-end",
      eventId: "evt_1",
      state: "settled",
      rateCard: "up-to-100k",
      providerMicros: Number(firstCost),
      feeMicros: Number(feeOf(firstCost)),
      overrunMicros: 0,
    });
    const count = await entryCount(w.project);
    const quiet = await sequence(w.project);
    expect(await ingest(turn, modelEnd("sesn_many", "evt_1", first))).toEqual(settled);
    expect(
      await ingest(turn, modelEnd("sesn_many", "evt_1", { ...first, output: 99_999 })),
    ).toEqual(settled);
    expect(await entryCount(w.project)).toBe(count);
    expect(await sequence(w.project)).toBe(quiet);

    await ingest(turn, modelEnd("sesn_many", "evt_2", second));
    expect(await entries(turn, "provider")).toEqual([firstCost, secondCost]);
    expect(await entries(turn, "fee")).toEqual([feeOf(firstCost), feeOf(secondCost)]);
    const readback = await ledger(w, turn);
    const providerSum = firstCost + secondCost;
    const feeSum = feeOf(firstCost) + feeOf(secondCost);
    expect(readback).toMatchObject({
      providerMicros: Number(providerSum),
      tokenMicros: Number(providerSum),
      feeMicros: Number(feeSum),
      deductedMicros: Number(providerSum + feeSum),
      tokens: {
        input: first.input + second.input,
        output: first.output + second.output,
        cacheRead: first.cacheRead + second.cacheRead,
        cacheWrite: first.cacheWrite + second.cacheWrite,
      },
      pending: [],
    });
    expect(await funds(w)).toMatchObject({ settledMicros: Number(providerSum + feeSum) });
    const project = await ledger(w, null);
    expect(project).toMatchObject({ deductedMicros: Number(providerSum + feeSum) });

    const other = await world(stack, sql);
    await credit(other.project, 1_000_000n);
    const otherTurn = await reserveIn(other, other.dev, "main");
    expect(await refusal(ingest(otherTurn, modelEnd("sesn_many", "evt_1", first)))).toBe(
      "invalid-request",
    );
    expect(await ingest(turn, modelEnd("sesn_other", "evt_3", first))).toMatchObject({
      eventId: "evt_3",
      state: "settled",
      providerMicros: Number(firstCost),
    });
    expect(await refusal(ingest(turn, { kind: "model-end", sessionId: "sesn_many" }))).toBe(
      "invalid-request",
    );
    expect(
      await refusal(ingest(turn, modelEnd("sesn_many", "evt_4", { ...first, input: -1 }))),
    ).toBe("invalid-request");
    expect(await refusal(ingest(turn, { kind: "nonsense" }))).toBe("invalid-request");
    expect(await refusal(ledger(w, otherTurn))).toBe("invalid-request");
  });

  it("switches to the long-prompt rate card above 100,000 prompt tokens", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 10_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    const table = await rates(turn);
    const atLimit: Usage = { input: 90_000, output: 10, cacheRead: 9_000, cacheWrite: 1_000 };
    const overLimit: Usage = { input: 90_001, output: 10, cacheRead: 9_000, cacheWrite: 1_000 };
    const short = await ingest(turn, modelEnd("sesn_card", "evt_at", atLimit));
    const long = await ingest(turn, modelEnd("sesn_card", "evt_over", overLimit));
    expect(short).toMatchObject({
      rateCard: "up-to-100k",
      providerMicros: Number(tokenCost(table, atLimit)),
    });
    expect(long).toMatchObject({
      rateCard: "over-100k",
      providerMicros: Number(tokenCost(table, overLimit)),
    });
    expect(table["over-100k:input"] > table["up-to-100k:input"]).toBe(true);
    const cards = (await sql`select rate_card from public.prd_ledger_entries
      where turn_id = ${turn}::uuid and component = 'provider' order by created_at, id`) as Array<{
      rate_card: string;
    }>;
    expect(cards.map((row) => row.rate_card)).toEqual(["up-to-100k", "over-100k"]);
  });

  it("prices gpt-6-luna at OpenAI's rates below, at and above 272,000 prompt tokens, and a turn reserved on the old rates keeps them", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 10_000_000n);
    const reserveLuna = async (key: string): Promise<string> => {
      const request = crypto.randomUUID();
      const reserved = await one(sql`select public.prd_turn_reserve(
        ${w.dev}::uuid, ${w.project}::uuid, ${key}, ${request}, ${await revision(w.project)},
        ${JSON.stringify({ kind: "text", text: "A long PRD" })}::text::jsonb,
        ${`hash-${request}`}, 'gpt-6-luna'
      ) as r`);
      return String(reserved.turnId);
    };
    const prompt = (input: number): Usage => ({ input, output: 1_000, cacheRead: 40_000, cacheWrite: 10_000 });
    const turn = await reserveLuna("main");
    expect(await ingest(turn, modelEnd("sesn_luna", "evt_luna_below", prompt(150_000)))).toMatchObject({
      rateCard: "up-to-272k",
      providerMicros: 17_150,
    });
    expect(await ingest(turn, modelEnd("sesn_luna", "evt_luna_at", prompt(222_000)))).toMatchObject({
      rateCard: "up-to-272k",
      providerMicros: 24_350,
    });
    expect(await ingest(turn, modelEnd("sesn_luna", "evt_luna_above", prompt(222_001)))).toMatchObject({
      rateCard: "over-272k",
      providerMicros: 48_450,
    });

    const open = await reserveLuna("topic:booking");
    await sql`update public.prd_reservations set rate_version = 1 where turn_id = ${open}::uuid`;
    expect(await ingest(open, modelEnd("sesn_luna", "evt_luna_old", prompt(150_000)))).toMatchObject({
      rateCard: "over-100k",
      providerMicros: 85_750,
    });
  });

  it("keeps missing usage pending during the run, then estimates it at end and ignores late usage", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    await sql`select public.prd_turn_claim(${turn}::uuid)`;
    const before = await entryCount(w.project);
    const pending = await ingest(turn, modelEnd("sesn_gap", "evt_gap", null));
    expect(pending).toMatchObject({
      state: "pending",
      providerMicros: 0,
      feeMicros: 0,
      rateCard: null,
    });
    expect(await entryCount(w.project)).toBe(before);
    expect(
      await ingest(turn, { kind: "model-end", sessionId: "sesn_gap", eventId: "evt_gap" }),
    ).toEqual(pending);
    expect((await ledger(w, turn)).pending).toEqual([{ turnId: turn, eventId: "evt_gap" }]);

    const ended = await ingest(turn, { kind: "end", outcome: "answered" });
    expect(ended).toMatchObject({ state: "answered", released: true, pendingEvents: 0 });
    expect(await funds(w)).toMatchObject({ pendingMicros: 0, settledMicros: Number(hold) });
    const balance = await funds(w);

    const usage: Usage = { input: 2_000, output: 300, cacheRead: 0, cacheWrite: 0 };
    const filled = await ingest(turn, modelEnd("sesn_gap", "evt_gap", usage));
    expect(filled).toMatchObject({ state: "estimated", providerMicros: 0 });
    expect(await ingest(turn, modelEnd("sesn_gap", "evt_gap", usage))).toEqual(filled);
    expect(await ingest(turn, modelEnd("sesn_gap", "evt_gap", null))).toEqual(filled);
    expect(await entries(turn, "provider")).toEqual([]);
    expect(await entries(turn, "fee")).toEqual([]);
    expect(await entries(turn, "adjustment")).toEqual([hold]);
    expect(await entries(turn, "release")).toEqual([0n]);
    expect((await ledger(w, turn)).pending).toEqual([]);
    expect(await funds(w)).toEqual(balance);
  });

  it("prices a turn with a second model's rate, not the Haiku seed", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 10_000_000n);
    const model = "selftest-model";
    await sql`insert into public.prd_rate_versions
      (model, version, effective_from, rate_card, category, usd)
      values
        (${model}, 1, clock_timestamp(), 'up-to-100k', 'input', 3.000000),
        (${model}, 1, clock_timestamp(), 'up-to-100k', 'output', 9.000000),
        (${model}, 1, clock_timestamp(), 'up-to-100k', 'cache-read', 1.000000),
        (${model}, 1, clock_timestamp(), 'up-to-100k', 'cache-write', 2.000000),
        (${model}, 1, clock_timestamp(), 'over-100k', 'input', 4.000000),
        (${model}, 1, clock_timestamp(), 'over-100k', 'output', 12.000000),
        (${model}, 1, clock_timestamp(), 'over-100k', 'cache-read', 1.500000),
        (${model}, 1, clock_timestamp(), 'over-100k', 'cache-write', 3.000000)`;
    const request = crypto.randomUUID();
    const reserved = await one(sql`select public.prd_turn_reserve(
      ${w.dev}::uuid, ${w.project}::uuid, 'main', ${request}, ${await revision(w.project)},
      ${JSON.stringify({ kind: "text", text: "Price the other model" })}::text::jsonb,
      ${`hash-${request}`}, ${model}
    ) as r`);
    const turn = String(reserved.turnId);
    const table = await rates(turn);
    const haikuTurn = await reserveIn(w, w.dev, "topic:booking");
    const haiku = await rates(haikuTurn);
    expect(table["up-to-100k:output"]).toBe(9_000_000n);
    expect(haiku["up-to-100k:output"]).not.toBe(table["up-to-100k:output"]);
    const usage: Usage = { input: 100, output: 40, cacheRead: 0, cacheWrite: 0 };
    const cost = tokenCost(table, usage);
    expect(cost).not.toBe(tokenCost(haiku, usage));
    expect(await ingest(turn, modelEnd("ignored", "evt_other_model", usage))).toMatchObject({
      providerMicros: Number(cost),
      feeMicros: Number(feeOf(cost)),
      rateCard: "up-to-100k",
    });
    const pinned = (await sql`select model, rate_version::int as version
      from public.prd_reservations where turn_id = ${turn}::uuid`) as Array<{
      model: string;
      version: number;
    }>;
    expect(pinned[0]).toEqual({ model, version: 1 });
  });

  it("releases the whole hold for undispatched turns, including an uncertain one", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const rejected = await reserveIn(w, w.dev, "main");
    expect(await ingest(rejected, { kind: "end", outcome: "rejected" })).toMatchObject({
      state: "rejected",
      released: true,
      releasedMicros: Number(hold),
    });
    expect(await funds(w)).toMatchObject({ pendingMicros: 0, settledMicros: 0 });

    const uncertain = await reserveIn(w, w.dev, "topic:booking");
    const unsure = await ingest(uncertain, { kind: "end", outcome: "uncertain" });
    expect(unsure).toMatchObject({ state: "uncertain", released: true, releasedMicros: Number(hold) });
    expect(await ingest(uncertain, { kind: "end", outcome: "uncertain" })).toEqual(unsure);
    expect(await funds(w)).toMatchObject({ pendingMicros: 0, settledMicros: 0 });
    expect(await reserveRefusal(w, w.dev, "topic:booking")).toBe("busy");
    expect(await entries(uncertain, "release")).toEqual([hold]);
    expect(await ingest(uncertain, { kind: "end", outcome: "answered" })).toMatchObject({
      state: "answered",
      released: true,
    });
    expect(await funds(w)).toMatchObject({ pendingMicros: 0 });
  });

  it("shows an overrun as an adjustment, lets funds go below zero, and refuses the next admission", async () => {
    const w = await world(stack, sql);
    await credit(w.project, hold);
    const turn = await reserveIn(w, w.dev, "main");
    const table = await rates(turn);
    const output = Number((3n * hold * 1_000_000n) / table["up-to-100k:output"] + 1n);
    const usage: Usage = { input: 10, output, cacheRead: 0, cacheWrite: 0 };
    const cost = tokenCost(table, usage);
    const spent = cost + feeOf(cost);
    expect(spent > hold).toBe(true);
    const settled = await ingest(turn, modelEnd("sesn_over", "evt_big", usage));
    expect(settled).toMatchObject({ overrunMicros: Number(spent - hold) });
    expect(await entries(turn, "adjustment")).toEqual([spent - hold]);
    expect(await ledger(w, turn)).toMatchObject({
      overrunMicros: Number(spent - hold),
      deductedMicros: Number(spent),
      heldMicros: 0,
    });
    await ingest(turn, { kind: "end", outcome: "answered" });
    expect(await entries(turn, "release")).toEqual([0n]);
    const after = await funds(w);
    expect(after).toMatchObject({
      allocationMicros: Number(hold),
      settledMicros: Number(spent),
      availableMicros: Number(hold - spent),
      overrunMicros: Number(spent - hold),
      band: "red",
      replyFunded: false,
    });
    expect(whole(after.availableMicros) < 0).toBe(true);
    expect(await reserveRefusal(w, w.dev, "main")).toBe("funds");
    await credit(w.project, spent);
    expect(await reserveIn(w, w.dev, "main")).toEqual(expect.any(String));
  });

  it("colors the band from settled spend only, at 79.999, 80, 95 and 95.001 percent", async () => {
    const unit = 100_000n;
    const allocation = ((21n * hold + unit - 1n) / unit) * unit;
    const cases = [
      { thousandths: 79_999n, band: "green" },
      { thousandths: 80_000n, band: "yellow" },
      { thousandths: 95_000n, band: "yellow" },
      { thousandths: 95_001n, band: "red" },
    ];
    for (const item of cases) {
      const w = await world(stack, sql);
      await credit(w.project, allocation);
      const turn = await reserveIn(w, w.dev, "main");
      const table = await rates(turn);
      const target = (allocation * item.thousandths) / 100_000n;
      const divisor = 10_000n * 1_000_000n + feeBps;
      expect(target * 10_000n * 1_000_000n % divisor, "the fee divides the target").toBe(0n);
      const cost = (target * 10_000n * 1_000_000n) / divisor;
      expect(cost + feeOf(cost)).toBe(target);
      const outputRate = table["up-to-100k:output"];
      expect(cost * 1_000_000n % outputRate, "the output rate divides the provider cost").toBe(0n);
      const usage: Usage = {
        input: 0,
        output: Number(cost * 1_000_000n / outputRate),
        cacheRead: 0,
        cacheWrite: 0,
      };
      expect(tokenCost(table, usage)).toBe(cost);
      await ingest(turn, modelEnd(`sesn_band_${item.thousandths}`, `${turn}:0`, usage));
      await ingest(turn, { kind: "end", outcome: "answered" });
      const settled = await funds(w);
      expect(settled, `${item.thousandths}`).toMatchObject({
        allocationMicros: Number(allocation),
        settledMicros: Number(target),
        pendingMicros: 0,
        band: item.band,
      });
      expect(settled.replyFunded, "red alone still allows a funded reply").toBe(true);

      const held = await reserveIn(w, w.dev, "main");
      await ingest(held, modelEnd(`sesn_band_${item.thousandths}`, `${held}:0`, null));
      const waiting = await funds(w);
      expect(waiting.pendingMicros).toBe(Number(hold));
      expect(waiting.band, "pending spend never changes the band").toBe(item.band);
    }
  });

  it("keeps role, closed and busy refusals ahead of funds, and a top-up clears none of them", async () => {
    const w = await world(stack, sql);
    expect(await reserveRefusal(w, w.ngo, "main")).toBe("forbidden");
    expect(await reserveRefusal(w, w.stranger, "main")).toBe("forbidden");
    expect(await mainSend(w, w.ngo)).toMatchObject({ allowed: false, block: "role" });
    await credit(w.project, 1_000_000n);
    expect(await reserveRefusal(w, w.ngo, "main")).toBe("forbidden");
    expect(await mainSend(w, w.ngo)).toMatchObject({ allowed: false, block: "role" });

    await reserveIn(w, w.dev, "main");
    expect(await reserveRefusal(w, w.dev, "main")).toBe("busy");
    await credit(w.project, 1_000_000n);
    expect(await reserveRefusal(w, w.dev, "main")).toBe("busy");
    expect(await mainSend(w)).toMatchObject({ allowed: false, block: "busy" });

    const closed = await world(stack, sql);
    // Test-only write. Close is not built yet; this freezes the record the way close will.
    await sql`update public.prd_records set closed_revision = current_revision
      where project_id = ${closed.project}::uuid`;
    expect(await reserveRefusal(closed, closed.dev, "main")).toBe("closed");
    expect(await mainSend(closed)).toMatchObject({ allowed: false, block: "closed" });
    await credit(closed.project, 1_000_000n);
    expect(await reserveRefusal(closed, closed.dev, "main")).toBe("closed");
    expect(await mainSend(closed)).toMatchObject({ allowed: false, block: "closed" });
  });

  it("never refuses repeated funded turns by count", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 10_000_000n);
    for (let index = 0; index < 15; index += 1) {
      const turn = await reserveIn(w, w.dev, "main", `Reply ${index}`);
      await ingest(
        turn,
        modelEnd("sesn_count", `${turn}:0`, {
          input: 500,
          output: 50,
          cacheRead: 0,
          cacheWrite: 0,
        }),
      );
      await ingest(turn, { kind: "end", outcome: "answered" });
    }
    const turns = (await sql`select count(*)::int as n from public.prd_turns
      where project_id = ${w.project}::uuid and state = 'answered'`) as Array<{ n: unknown }>;
    expect(whole(turns[0].n)).toBe(15);
    expect(await mainSend(w)).toEqual({ allowed: true, reason: null });
  });

  it("records the provider settings of a turn once, for the model it was priced for", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const turn = await reserveIn(w, w.dev, "main");
    const settings = { effort: "medium", maxTokens: 4096 };
    const recorded = await one(sql`select public.prd_turn_settings_record(${turn}::uuid,
      ${SERVICE_MODEL}, ${JSON.stringify(settings)}::text::jsonb) as r`);
    expect(recorded).toEqual({ turnId: turn, model: SERVICE_MODEL, settings });
    expect(
      await one(sql`select public.prd_turn_settings_record(${turn}::uuid,
        ${SERVICE_MODEL}, ${JSON.stringify(settings)}::text::jsonb) as r`),
    ).toEqual(recorded);
    expect(
      await refusal(sql`select public.prd_turn_settings_record(${turn}::uuid,
        ${SERVICE_MODEL}, ${JSON.stringify({ effort: "high" })}::text::jsonb) as r`),
    ).toBe("invalid-request");
    const other = await reserveIn(w, w.dev, "topic:booking");
    expect(
      await refusal(sql`select public.prd_turn_settings_record(${other}::uuid,
        'claude-opus-5', ${JSON.stringify(settings)}::text::jsonb) as r`),
    ).toBe("invalid-request");
  });

  async function scalar(query: Promise<unknown>): Promise<unknown> {
    const rows = (await query) as Array<{ r: unknown }>;
    return rows[0].r;
  }

  function openTurn(w: World, key: string) {
    return one(sql`select public.prd_turn_open(${w.project}::uuid, ${key}) as r`);
  }

  it("reads the open turn for a chat and clears it when the turn ends", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const turn = await reserveIn(w, w.dev, "main", "Who books shifts?");

    const fresh = await openTurn(w, "main");
    expect(typeof fresh.chatId).toBe("string");
    expect(record(fresh.turn)).toMatchObject({
      id: turn,
      kind: "reply",
      state: "admitted",
      parts: [{ type: "text", text: "Who books shifts?" }],
      modelRequests: 0,
      reservationMicros: Number(hold),
      spentMicros: 0,
    });
    expect(typeof record(fresh.turn).messageId).toBe("string");
    expect(Number(record(fresh.turn).ageSeconds)).toBeGreaterThanOrEqual(0);
    expect(await refusal(openTurn(w, "topic:nope"))).toBe("invalid-request");

    const usage = { input: 100, output: 10, cacheRead: 0, cacheWrite: 0 };
    expect(await ingest(turn, modelEnd("sesn_a", "sevt_e1", usage))).toMatchObject({
      state: "settled",
    });
    expect(record((await openTurn(w, "main")).turn).modelRequests).toBe(1);

    await ingest(turn, { kind: "end", outcome: "answered" });
    expect((await openTurn(w, "main")).turn).toBeNull();

    const next = await reserveIn(w, w.dev, "main", "And who cancels?");
    expect(record((await openTurn(w, "main")).turn).id).toBe(next);
    expect((await openTurn(w, "topic:booking")).turn).toBeNull();
  });

  it("lists the chats whose turn is uncertain or past its deadline", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const main = await reserveIn(w, w.dev, "main");
    const topic = await reserveIn(w, w.dev, "topic:booking");
    const overdue = (seconds: number) =>
      scalar(sql`select public.prd_turns_overdue(${w.project}::uuid, ${seconds}) as r`).then(
        jsonValue,
      );
    expect(await overdue(600)).toEqual([]);
    expect(await overdue(0)).toEqual(["main", "topic:booking"]);
    await ingest(topic, { kind: "end", outcome: "uncertain" });
    expect(await overdue(600)).toEqual(["topic:booking"]);
    await ingest(main, { kind: "end", outcome: "answered" });
    await ingest(topic, { kind: "end", outcome: "answered" });
    expect(await overdue(0)).toEqual([]);
  });

  it("writes no ledger entry for reading, drafting, or opening questions", async () => {
    const w = await world(stack, sql);
    await credit(w.project, 1_000_000n);
    const before = await entryCount(w.project);
    const quiet = await funds(w);
    await sql`select public.prd_snapshot(${w.dev}::uuid, ${w.project}::uuid, null)`;
    await sql`select public.prd_snapshot(${w.ngo}::uuid, ${w.project}::uuid, null)`;
    await sql`select public.prd_save_draft(${w.dev}::uuid, ${w.project}::uuid, 'main', 'typed')`;
    await sql`select public.prd_facts(${w.ngo}::uuid, ${w.project}::uuid)`;
    expect(await entryCount(w.project)).toBe(before);
    expect(await funds(w)).toEqual(quiet);
    const reservations = (await sql`select count(*)::int as n from public.prd_reservations
      where project_id = ${w.project}::uuid`) as Array<{ n: unknown }>;
    expect(whole(reservations[0].n)).toBe(0);
  });
});
