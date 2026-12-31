import type { Credit, CreditPort, MoveAnswer, ProjectCredit } from "../components/ngo-credit/port";
import { getSupabase, supabasePublishableKey, supabaseUrl } from "./supabase";

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function malformed(field: string): never {
  throw new Error(`the credit answer has no valid ${field}`);
}

function micros(value: unknown, field: string): number {
  return typeof value === "number" && Number.isSafeInteger(value) ? value : malformed(field);
}

function text(value: unknown, field: string): string {
  return typeof value === "string" ? value : malformed(field);
}

function flag(value: unknown, field: string): boolean {
  return typeof value === "boolean" ? value : malformed(field);
}

function list<T>(value: unknown, field: string, item: (value: unknown) => T): readonly T[] {
  return Array.isArray(value) ? value.map(item) : malformed(field);
}

function project(value: unknown): ProjectCredit {
  if (!record(value)) return malformed("project");
  return {
    id: text(value.id, "project id"),
    title: text(value.title, "project title"),
    leftMicros: micros(value.leftMicros, "leftMicros"),
    heldMicros: micros(value.heldMicros, "heldMicros"),
    deleted: flag(value.deleted, "deleted"),
  };
}

function creditOf({ credit }: Record<string, unknown>): Credit {
  if (!record(credit)) return malformed("credit");
  return {
    donatedMicros: micros(credit.donatedMicros, "donatedMicros"),
    boughtMicros: micros(credit.boughtMicros, "boughtMicros"),
    projects: list(credit.projects, "projects", project),
    drafts: list(credit.drafts, "drafts", (title) => text(title, "draft")),
  };
}

async function post(name: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (token === undefined) throw new Error("sign in to see your credit");
  const response = await fetch(`${supabaseUrl().replace(/\/$/, "")}/functions/v1/${name}`, {
    method: "POST",
    headers: {
      apikey: supabasePublishableKey(),
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const answer: unknown = await response.json();
  if (response.status !== 200 || !record(answer) || answer.ok !== true)
    throw new Error(`${name} answered ${response.status}`);
  return answer;
}

async function order(body: Record<string, unknown>): Promise<MoveAnswer> {
  const answer = await post("move-project-credit", body);
  return { moved: flag(answer.moved, "moved"), credit: creditOf(answer) };
}

export const ngoCreditPort: CreditPort = {
  read: async () => creditOf(await post("ngo-credit", {})),
  move: ({ id, projectId, direction, cents }) =>
    order({ action: "move", orderId: id, projectId, direction, cents }),
  settle: (orderId) => order({ action: "settle", orderId }),
};
