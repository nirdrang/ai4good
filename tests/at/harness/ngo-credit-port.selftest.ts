import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ token: null as string | null }));

vi.mock("../../../src/lib/supabase", () => ({
  getSupabase: () => ({
    auth: {
      getSession: async () => ({
        data: { session: session.token === null ? null : { access_token: session.token } },
      }),
    },
  }),
  supabaseUrl: () => "http://stack.invalid",
  supabasePublishableKey: () => "publishable",
}));

import { ngoCreditPort } from "../../../src/lib/ngo-credit-port.ts";
import type { MoveOrder } from "../../../src/components/ngo-credit/port.ts";

const CREDIT = {
  donatedMicros: 180_000_000,
  boughtMicros: 0,
  projects: [{ id: "one", title: "Rota", leftMicros: -12_235, heldMicros: 600_000, deleted: true }],
  drafts: ["Food donation log"],
};
const ORDER: MoveOrder = { id: "order", projectId: "one", direction: "back", cents: 1_250 };

function answering(status: number, body: string) {
  const sent: { url: string; headers: Headers; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    sent.push({ url, headers: new Headers(init.headers), body: JSON.parse(String(init.body)) });
    return new Response(body, { status });
  });
  return sent;
}

const CALLS = {
  read: () => ngoCreditPort.read(),
  move: () => ngoCreditPort.move(ORDER),
  settle: () => ngoCreditPort.settle("order"),
};

describe("the real credit port", () => {
  beforeEach(() => {
    session.token = "token";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the credit as the signed-in account", async () => {
    const sent = answering(200, JSON.stringify({ ok: true, credit: CREDIT }));
    expect(await ngoCreditPort.read()).toEqual(CREDIT);
    expect(sent[0]!.url).toBe("http://stack.invalid/functions/v1/ngo-credit");
    expect(sent[0]!.headers.get("authorization")).toBe("Bearer token");
  });

  it("sends a move and a settle under the order's id", async () => {
    const sent = answering(200, JSON.stringify({ ok: true, moved: false, credit: CREDIT }));
    expect(await ngoCreditPort.move(ORDER)).toEqual({ moved: false, credit: CREDIT });
    expect(await ngoCreditPort.settle("order")).toEqual({ moved: false, credit: CREDIT });
    expect(sent.map(({ url, body }) => [url, body])).toEqual([
      [
        "http://stack.invalid/functions/v1/move-project-credit",
        { action: "move", orderId: "order", projectId: "one", direction: "back", cents: 1_250 },
      ],
      [
        "http://stack.invalid/functions/v1/move-project-credit",
        { action: "settle", orderId: "order" },
      ],
    ]);
  });

  it("rejects each answer that it cannot trust, so that the screen settles the order", async () => {
    const whole = { ok: true, moved: true, credit: CREDIT };
    const broken = [
      [502, JSON.stringify(whole)],
      [409, JSON.stringify({ ok: false, kind: "not-an-admin" })],
      [200, JSON.stringify(whole).slice(0, 40)],
      [200, "null"],
      [200, JSON.stringify({ ...whole, ok: false })],
      [200, JSON.stringify({ ...whole, credit: null })],
      [200, JSON.stringify({ ...whole, credit: { ...CREDIT, donatedMicros: "180" } })],
      [200, JSON.stringify({ ...whole, credit: { ...CREDIT, projects: [{ id: "one" }] } })],
      [200, JSON.stringify({ ...whole, credit: { ...CREDIT, drafts: undefined } })],
      [
        200,
        JSON.stringify({
          ...whole,
          credit: { ...CREDIT, projects: [{ ...CREDIT.projects[0], deleted: undefined }] },
        }),
      ],
    ] as const;
    for (const [status, body] of broken) {
      answering(status, body);
      for (const [name, call] of Object.entries(CALLS))
        await expect(call(), `${name}: ${status} ${body}`).rejects.toThrow();
    }
    answering(200, JSON.stringify({ ok: true, credit: CREDIT }));
    await expect(CALLS.move(), "no outcome").rejects.toThrow("moved");
  });

  it("rejects without a request when nobody is signed in", async () => {
    session.token = null;
    const sent = answering(200, JSON.stringify({ ok: true, moved: true, credit: CREDIT }));
    for (const call of Object.values(CALLS)) await expect(call()).rejects.toThrow("sign in");
    expect(sent).toEqual([]);
  });
});
