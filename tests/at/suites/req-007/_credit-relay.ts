import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { HELD_MICROS, type CreditGiven } from "../../../../design/astra/src/ngo-credit-givens.ts";
import type { CreditSeed } from "./_credit-seed.ts";

const DOLLAR = 1_000_000;
const PAUSE_MS = 300;
const QUIET_MS = 300;
const MORE_THAN_ANY_CENTS = 100_000_000;
const NOT_PASSED_ON = ["connection", "content-encoding", "content-length", "transfer-encoding"];

type Round = {
  readonly given: CreditGiven;
  readonly seed: CreditSeed;
  readonly stepped: boolean;
};
type Call = { readonly path: string; readonly init: RequestInit };
type Body = Record<string, unknown>;

export type CreditRelay = {
  readonly url: string;
  begin(round: Round): void;
  answer(): Promise<void>;
  end(): void;
  close(): Promise<void>;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk as Uint8Array));
  return Buffer.concat(chunks);
}

function headersOf(request: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers))
    if (typeof value === "string" && !["host", "accept-encoding", ...NOT_PASSED_ON].includes(name))
      headers.set(name, value);
  return headers;
}

export async function startCreditRelay(stackUrl: string): Promise<CreditRelay> {
  let play: ReturnType<typeof playRound> | null = null;
  let step = 0;
  let held: { due: number; release: () => void }[] = [];
  let busy = 0;
  let lastChange = Date.now();

  function count(change: 1 | -1) {
    busy += change;
    lastChange = Date.now();
  }

  async function quiet() {
    const from = Date.now();
    while (busy > 0 || Date.now() - Math.max(from, lastChange) < QUIET_MS) await wait(20);
  }

  async function forward({ path, init }: Call): Promise<Response> {
    return fetch(`${stackUrl}${path}`, init);
  }

  async function send(response: ServerResponse, answer: Response, body?: string) {
    const headers = Object.fromEntries(
      [...answer.headers].filter(([name]) => !NOT_PASSED_ON.includes(name)),
    );
    const bytes = body ?? Buffer.from(await answer.arrayBuffer());
    response.writeHead(answer.status, headers);
    await new Promise<void>((resolve) => response.end(bytes, () => resolve()));
  }

  async function cut(response: ServerResponse) {
    response.writeHead(200, {
      "access-control-allow-origin": "*",
      "content-type": "application/json",
      "content-length": "1000",
    });
    await new Promise<void>((resolve) => response.write("{", () => resolve()));
    response.socket?.destroy();
  }

  function playRound({ given, seed, stepped }: Round) {
    const sampleIds = new Map([...seed.projectIds].map(([sample, real]) => [real, sample]));
    let { firstMove, firstSettleFails, firstReadFails } = given;
    let reads = 0;
    let late: Call | null = null;

    async function pause(steps = 1) {
      count(-1);
      if (stepped) await new Promise<void>((release) => held.push({ due: step + steps, release }));
      else await wait(steps * PAUSE_MS);
      count(1);
    }

    async function sendCredit(response: ServerResponse, answer: Response) {
      const body = (await answer.json()) as Body & {
        credit?: { boughtMicros: number; projects: { id: string }[] } | null;
      };
      if (body.credit) {
        body.credit.boughtMicros = given.credit.boughtMicros;
        for (const project of body.credit.projects)
          project.id = sampleIds.get(project.id) ?? project.id;
      }
      await send(response, answer, JSON.stringify(body));
    }

    const otherAdds = () => seed.allocate(seed.projectIds.get("weekly-meal-counts")!, 172 * DOLLAR);
    const otherDeletes = () => seed.deleteProject(seed.projectIds.get("weekly-meal-counts")!);

    async function read(response: ServerResponse, call: Call) {
      if (firstReadFails) {
        firstReadFails = false;
        return cut(response);
      }
      reads += 1;
      const fault = reads === 2 ? given.reread : "answered";
      if (fault === "changed") await otherAdds();
      if (fault === "deleted") await otherDeletes();
      const answer = await forward(call);
      if (reads > 1 && given.reread !== "answered") await pause(fault === "late" ? 2 : 1);
      return fault === "fails" ? cut(response) : sendCredit(response, answer);
    }

    async function move(response: ServerResponse, call: Call, order: Body) {
      const fault = firstMove;
      firstMove = "answered";
      const projectId = seed.projectIds.get(String(order.projectId)) ?? String(order.projectId);
      const cents = fault === "refused" ? MORE_THAN_ANY_CENTS : order.cents;
      const real: Call = {
        ...call,
        init: { ...call.init, body: JSON.stringify({ ...order, projectId, cents }) },
      };
      await pause();
      if (fault === "lost-before-applied") {
        late = real;
        return cut(response);
      }
      if (late) {
        const arrives = late;
        late = null;
        await (await forward(arrives)).arrayBuffer();
      }
      if (fault === "other-moves-first")
        await (order.direction === "add" ? otherAdds() : seed.allocate(projectId, -2 * DOLLAR));
      if (fault === "reply-starts-first") await seed.openReply(projectId, HELD_MICROS);
      if (fault === "project-deleted-first") await otherDeletes();
      const answer = await forward(real);
      return fault === "applied-answer-lost" ? cut(response) : sendCredit(response, answer);
    }

    async function settle(response: ServerResponse, call: Call) {
      await pause();
      if (firstSettleFails) {
        firstSettleFails = false;
        return cut(response);
      }
      return sendCredit(response, await forward(call));
    }

    return { read, move, settle };
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const bytes = await readBody(request);
    const call: Call = {
      path: request.url ?? "/",
      init: {
        method: request.method,
        headers: headersOf(request),
        redirect: "manual",
        ...(bytes.length > 0 ? { body: bytes.toString("utf8") } : {}),
      },
    };
    if (play && request.method === "POST") {
      if (call.path === "/functions/v1/ngo-credit") return play.read(response, call);
      if (call.path === "/functions/v1/move-project-credit") {
        const order = JSON.parse(bytes.toString("utf8")) as Body;
        return order.action === "move"
          ? play.move(response, call, order)
          : play.settle(response, call);
      }
    }
    return send(response, await forward(call));
  }

  const server = createServer((request, response) => {
    count(1);
    handle(request, response)
      .catch((error: unknown) => {
        console.error(`credit relay: ${request.method} ${request.url}: ${String(error)}`);
        response.destroy();
      })
      .finally(() => count(-1));
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    begin(round) {
      step = 0;
      held = [];
      play = playRound(round);
    },
    async answer() {
      await quiet();
      step += 1;
      const due = held.filter((request) => request.due <= step);
      held = held.filter((request) => request.due > step);
      for (const request of due) request.release();
      await quiet();
    },
    end() {
      held = [];
      play = null;
    },
    async close() {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    },
  };
}
