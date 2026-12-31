import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  decideProjectCredit,
  renderProjectCredit,
} from "../../../supabase/functions/_shared/project-credit.ts";
import type { AccountWriteRouteInput } from "../../../supabase/functions/_shared/write-routes.ts";
import {
  authPost,
  functionPost,
  functionPostRaw,
  sqlClient,
  stackFromEnv,
  STACK_ENV,
  type Stack,
} from "./live-stack.ts";

const live = Boolean(process.env[STACK_ENV.dbUrl]) && "Bun" in globalThis;
const PASSWORD = "correct horse battery staple";
const DOLLAR = 1_000_000;
const ACCOUNT = "11111111-1111-4111-8111-111111111111";
const ORDER = "22222222-2222-4222-8222-222222222222";
const PROJECT = "33333333-3333-4333-8333-333333333333";

type Sql = ReturnType<typeof sqlClient>;
type Ngo = { id: string; bearer: string; org: string };

function decide(body: Record<string, unknown>) {
  const input: AccountWriteRouteInput = {
    caller: { id: ACCOUNT, githubHandle: null, githubUserId: null, emailVerified: true },
    standing: {
      kind: "account",
      accountType: "ngo",
      lifecycle: "active",
      orgRole: null,
      orgExists: false,
      orgSeatAccountId: null,
      subject: null,
    },
    body,
    target: null,
    subject: null,
    ip: null,
  };
  return decideProjectCredit(input);
}

describe("the shipped project credit decision", () => {
  const MOVE = {
    action: "move",
    orderId: ORDER,
    projectId: PROJECT,
    direction: "add",
    cents: 1250,
  };

  it("turns cents into signed micros, and a settle into an order with no project", () => {
    const args = { p_account_id: ACCOUNT, p_order_id: ORDER, p_project_id: PROJECT };
    expect(decide(MOVE)).toEqual({ ok: true, args: { ...args, p_amount_micros: 12_500_000 } });
    expect(decide({ ...MOVE, direction: "back" })).toEqual({
      ok: true,
      args: { ...args, p_amount_micros: -12_500_000 },
    });
    expect(decide({ action: "settle", orderId: ORDER })).toEqual({
      ok: true,
      args: { ...args, p_project_id: null, p_amount_micros: null },
    });
  });

  it("refuses a request that it cannot read exactly", () => {
    const most = Math.floor(Number.MAX_SAFE_INTEGER / 10_000);
    expect(decide({ ...MOVE, cents: most })).toMatchObject({ ok: true });
    for (const body of [
      {},
      { ...MOVE, action: "take" },
      { ...MOVE, note: "extra" },
      { action: "settle", orderId: ORDER, projectId: PROJECT },
      { ...MOVE, orderId: "one" },
      { ...MOVE, projectId: undefined },
      { ...MOVE, direction: "out" },
      ...[0, -1, 1.5, "5", null, NaN, most + 1].map((cents) => ({ ...MOVE, cents })),
    ])
      expect(decide(body), JSON.stringify(body)).toMatchObject({
        ok: false,
        kind: "invalid-request",
        status: 400,
      });
  });

  it("does not answer a missing outcome as a refused move", () => {
    expect(renderProjectCredit({ moved: false, credit: null })).toEqual({
      moved: false,
      credit: null,
    });
    expect(() => renderProjectCredit({ credit: null })).toThrow("outcome");
  });
});

describe.skipIf(!live)("the project credit functions on the local stack", () => {
  let stack: Stack;
  let sql: Sql;

  beforeAll(() => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
  });

  afterAll(async () => {
    await sql?.close();
  });

  async function account(type: "ngo" | "volunteer"): Promise<{ id: string; bearer: string }> {
    const email = `credit-selftest-${crypto.randomUUID()}@example.org`;
    const made = await fetch(`${stack.apiUrl.replace(/\/$/, "")}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: stack.serviceRoleKey,
        Authorization: `Bearer ${stack.serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
    });
    const user = (await made.json()) as { id?: string };
    if (!user.id) throw new Error(`creating ${email} answered ${made.status}`);
    await sql`insert into public.accounts (id, account_type) values (${user.id}::uuid, ${type}::public.account_type)`;
    const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
      email,
      password: PASSWORD,
    });
    return { id: user.id, bearer: String(login.json.access_token) };
  }

  async function grant(ngo: Ngo, micros: number) {
    await sql`insert into public.fuel_ledger_entries (org_id, kind, amount_micros, reason, created_by)
      values (${ngo.org}::uuid, 'platform_credit', ${micros}::bigint, 'pilot credit from ai4good', ${ngo.id}::uuid)`;
  }

  async function ngo(donated: number): Promise<Ngo> {
    const admin = await account("ngo");
    const [org] =
      (await sql`insert into public.organizations (name) values ('Harbor Kitchen') returning id`) as {
        id: string;
      }[];
    await sql`insert into public.org_memberships (org_id, account_id, role)
      values (${org!.id}::uuid, ${admin.id}::uuid, 'admin')`;
    const made = { ...admin, org: org!.id };
    if (donated > 0) await grant(made, donated);
    return made;
  }

  async function project(of: Ngo, name: string, stage = "discovery_in_progress"): Promise<string> {
    const [row] =
      (await sql`insert into public.projects (org_id, name) values (${of.org}::uuid, ${name}) returning id`) as {
        id: string;
      }[];
    await sql`insert into public.need_intakes (project_id, org_id, description, stage, submitted_at)
      values (${row!.id}::uuid, ${of.org}::uuid, 'Schedule the volunteers.', ${stage}::public.need_stage,
        ${stage === "draft" ? null : new Date().toISOString()}::timestamptz)`;
    return row!.id;
  }

  async function allocate(of: Ngo, projectId: string, micros: number) {
    await sql`select public.allocate_project_credit(${of.id}::uuid, ${projectId}::uuid, ${micros}::bigint)`;
  }

  const send = (of: { bearer: string }, body: Record<string, unknown>) =>
    functionPost(stack, "move-project-credit", body, of.bearer);

  const add = (orderId: string, projectId: string, cents: number) => ({
    action: "move",
    orderId,
    projectId,
    direction: "add",
    cents,
  });

  async function moves(projectId: string): Promise<number[]> {
    const rows = (await sql`select amount_micros::text as micros from public.fuel_ledger_entries
      where project_id = ${projectId}::uuid and kind = 'project_allocation' order by created_at`) as {
      micros: string;
    }[];
    return rows.map((row) => Number(row.micros));
  }

  const credit = (donated: number, projectId: string, left: number) => ({
    donatedMicros: donated,
    boughtMicros: 0,
    projects: [{ id: projectId, title: "Rota", leftMicros: left, heldMicros: 0, deleted: false }],
    drafts: [],
  });

  it("moves a repeated order once, one after the other and all at the same time", async () => {
    const admin = await ngo(100 * DOLLAR);
    const rota = await project(admin, "Rota");
    const first = add(crypto.randomUUID(), rota, 1_000);
    const moved = { ok: true, moved: true, credit: credit(90 * DOLLAR, rota, 10 * DOLLAR) };
    expect((await send(admin, first)).json).toEqual(moved);
    expect((await send(admin, first)).json).toEqual(moved);
    expect(await moves(rota)).toEqual([10 * DOLLAR]);

    const second = add(crypto.randomUUID(), rota, 500);
    const answers = await Promise.all(Array.from({ length: 5 }, () => send(admin, second)));
    for (const answer of answers)
      expect(answer.json).toEqual({
        ok: true,
        moved: true,
        credit: credit(85 * DOLLAR, rota, 15 * DOLLAR),
      });
    expect(await moves(rota)).toEqual([10 * DOLLAR, 5 * DOLLAR]);
  });

  it("moves nothing for an order that was settled before its move arrived", async () => {
    const admin = await ngo(100 * DOLLAR);
    const rota = await project(admin, "Rota");
    const orderId = crypto.randomUUID();
    const nothing = { ok: true, moved: false, credit: credit(100 * DOLLAR, rota, 0) };
    expect((await send(admin, { action: "settle", orderId })).json).toEqual(nothing);
    expect((await send(admin, add(orderId, rota, 1_000))).json).toEqual(nothing);
    expect((await send(admin, { action: "settle", orderId })).json).toEqual(nothing);
    expect(await moves(rota)).toEqual([]);
  });

  it("gives a move and a settle that arrive together the same answer", async () => {
    const admin = await ngo(100 * DOLLAR);
    const rota = await project(admin, "Rota");
    let expected = 0;
    for (let round = 0; round < 12; round += 1) {
      const orderId = crypto.randomUUID();
      const move = () => send(admin, add(orderId, rota, 100));
      const settle = () => send(admin, { action: "settle", orderId });
      const [one, other] = await Promise.all(
        round % 2 === 0 ? [move(), settle()] : [settle(), move()],
      );
      expect(one!.status, JSON.stringify(one!.json)).toBe(200);
      expect(other!.json.moved, `round ${round}`).toBe(one!.json.moved);
      if (one!.json.moved === true) expected += 1;
      expect(await moves(rota), `round ${round}`).toHaveLength(expected);
    }
  });

  it("holds a settle until the move that came first ends, then reports that it moved", async () => {
    const admin = await ngo(100 * DOLLAR);
    const rota = await project(admin, "Rota");
    const orderId = crypto.randomUUID();
    const waiting = await sql.begin(async (tx) => {
      await tx`select public.move_project_credit(${admin.id}::uuid, ${orderId}::uuid, ${rota}::uuid, ${DOLLAR}::bigint)`;
      const settled = send(admin, { action: "settle", orderId });
      for (;;) {
        const [row] = (await sql`select count(*)::int as blocked from pg_stat_activity
          where wait_event_type = 'Lock' and query like '%move_project_credit%'`) as {
          blocked: number;
        }[];
        if (row!.blocked > 0) return { settled };
      }
    });
    expect((await waiting.settled).json).toMatchObject({ ok: true, moved: true });
  });

  it("keeps a refused order refused after the amount fits", async () => {
    const admin = await ngo(5 * DOLLAR);
    const rota = await project(admin, "Rota");
    const draft = await project(admin, "Not posted", "draft");
    const refused = [
      add(crypto.randomUUID(), rota, 1_000),
      { ...add(crypto.randomUUID(), rota, 1_000), direction: "back" },
      add(crypto.randomUUID(), draft, 100),
    ];
    for (const body of refused)
      expect((await send(admin, body)).json, JSON.stringify(body)).toMatchObject({
        ok: true,
        moved: false,
        credit: { donatedMicros: 5 * DOLLAR, drafts: ["Not posted"] },
      });
    await grant(admin, 45 * DOLLAR);
    await allocate(admin, rota, 20 * DOLLAR);
    await sql`update public.need_intakes set stage = 'discovery_in_progress', submitted_at = now()
      where project_id = ${draft}::uuid`;
    for (const body of refused)
      expect((await send(admin, body)).json, JSON.stringify(body)).toMatchObject({
        ok: true,
        moved: false,
        credit: { donatedMicros: 30 * DOLLAR },
      });
    expect(await moves(rota)).toEqual([20 * DOLLAR]);
    expect(await moves(draft)).toEqual([]);
  });

  it("does not let another NGO move this credit or learn of its order", async () => {
    const admin = await ngo(100 * DOLLAR);
    const rota = await project(admin, "Rota");
    const other = await ngo(50 * DOLLAR);
    const own = await project(other, "Rota");
    const order = add(crypto.randomUUID(), rota, 1_000);
    expect((await send(admin, order)).json.moved).toBe(true);

    const taken = await send(other, { ...order, direction: "back" });
    expect(taken.status).toBe(409);
    expect(taken.json).toMatchObject({ ok: false, kind: "not-an-admin" });
    expect(taken.json).not.toHaveProperty("credit");
    expect((await send(other, { action: "settle", orderId: order.orderId })).json).toEqual({
      ok: true,
      moved: false,
      credit: credit(50 * DOLLAR, own, 0),
    });
    expect(await moves(rota)).toEqual([10 * DOLLAR]);
    expect((await send(admin, { action: "settle", orderId: order.orderId })).json.moved).toBe(true);
  });

  it("leaves the order open after an error that is not a refusal", async () => {
    const admin = await ngo(10 * DOLLAR);
    const rota = await project(admin, "Rota");
    const orderId = crypto.randomUUID();
    const missing = await send(admin, add(orderId, crypto.randomUUID(), 100));
    expect(missing.status).toBe(409);
    expect(missing.json.kind).toBe("no-such-project");
    expect((await send(admin, add(orderId, rota, 100))).json.moved).toBe(true);
  });

  it("lists a declined or deleted project only while it holds a cent", async () => {
    const admin = await ngo(100 * DOLLAR);
    const names = ["Posted", "Declined", "Deleted", "Declined empty", "Deleted empty"] as const;
    const ids = new Map<string, string>();
    for (const name of names) ids.set(name, await project(admin, name));
    await project(admin, "", "draft");
    const at = (name: (typeof names)[number]) => ids.get(name)!;
    await allocate(admin, at("Declined"), 3 * DOLLAR);
    await allocate(admin, at("Deleted"), 10_000);
    await allocate(admin, at("Deleted empty"), 9_999);
    for (const name of ["Declined", "Declined empty"] as const) {
      const [turn] =
        (await sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day, user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, opened_at)
        values (${at(name)}::uuid, ${admin.org}::uuid, 1, 'open', 'fuel', current_date, 'reply', '{}'::jsonb, 1000, 600000, 0, now()) returning id`) as {
          id: string;
        }[];
      await sql`insert into public.discovery_declines (project_id, org_id, turn_id, cause, reason, reshaping)
        values (${at(name)}::uuid, ${admin.org}::uuid, ${turn!.id}::uuid, 'confidential-codebase', 'Private code.', 'Start smaller.')`;
    }
    for (const name of ["Deleted", "Deleted empty"] as const)
      await sql`update public.projects set deleted_at = now() where id = ${at(name)}::uuid`;

    const read = await functionPost(stack, "ngo-credit", {}, admin.bearer);
    expect(read.status, JSON.stringify(read.json)).toBe(200);
    expect(read.json).toEqual({
      ok: true,
      credit: {
        donatedMicros: 100 * DOLLAR - 3 * DOLLAR - 10_000 - 9_999,
        boughtMicros: 0,
        projects: [
          { id: at("Posted"), title: "Posted", leftMicros: 0, heldMicros: 0, deleted: false },
          {
            id: at("Declined"),
            title: "Declined",
            leftMicros: 3 * DOLLAR,
            heldMicros: 600_000,
            deleted: false,
          },
          { id: at("Deleted"), title: "Deleted", leftMicros: 10_000, heldMicros: 0, deleted: true },
        ],
        drafts: ["Untitled draft"],
      },
    });
  });

  it("refuses credit for a deleted project, says that it is deleted, and moves its credit back", async () => {
    const admin = await ngo(100 * DOLLAR);
    const rota = await project(admin, "Rota");
    await allocate(admin, rota, 10 * DOLLAR);
    await sql`update public.projects set deleted_at = now() where id = ${rota}::uuid`;
    const held = credit(90 * DOLLAR, rota, 10 * DOLLAR);
    expect((await send(admin, add(crypto.randomUUID(), rota, 500))).json).toEqual({
      ok: true,
      moved: false,
      credit: { ...held, projects: [{ ...held.projects[0], deleted: true }] },
    });
    const back = { ...add(crypto.randomUUID(), rota, 1_000), direction: "back" };
    expect((await send(admin, back)).json).toEqual({
      ok: true,
      moved: true,
      credit: { ...held, donatedMicros: 100 * DOLLAR, projects: [] },
    });
  });

  it("answers only a signed-in organisation admin", async () => {
    const volunteer = await account("volunteer");
    expect((await functionPost(stack, "ngo-credit", {}, volunteer.bearer)).status).toBe(403);
    expect((await functionPostRaw(stack, "ngo-credit", {}, null)).status).toBe(401);
    const settle = { action: "settle", orderId: crypto.randomUUID() };
    const refused = await send(volunteer, settle);
    expect(refused.status).toBe(403);
    expect(refused.json.kind).toBe("not-an-ngo-account");
  });
});
