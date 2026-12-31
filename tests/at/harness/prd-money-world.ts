import { sqlClient, type Stack } from "./live-stack.ts";
import { openWithoutGithub } from "./prd-git.ts";

type Sql = ReturnType<typeof sqlClient>;

export type World = { dev: string; ngo: string; stranger: string; org: string; project: string };
export type Usage = { input: number; output: number; cacheRead: number; cacheWrite: number };
export type Rates = Record<string, bigint>;

export function jsonValue(value: unknown): unknown {
  return typeof value === "string" ? JSON.parse(value) : value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function record(value: unknown): Record<string, unknown> {
  const parsed = jsonValue(value);
  if (!isRecord(parsed)) throw new Error("expected a record");
  return parsed;
}

export function whole(value: unknown): number {
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "number") return value;
  if (typeof value === "string" && /^-?\d+$/.test(value)) return Number(value);
  throw new Error(`expected a whole number, got ${JSON.stringify(value)}`);
}

export function micros(text: unknown): bigint {
  const match = /^(-?)(\d+)(?:\.(\d{1,6}))?$/.exec(String(text));
  if (!match) throw new Error(`expected a decimal amount, got ${JSON.stringify(text)}`);
  const value = BigInt(match[2]) * 1_000_000n + BigInt((match[3] ?? "").padEnd(6, "0"));
  return match[1] === "-" ? -value : value;
}

export function roundedDivide(numerator: bigint, denominator: bigint): bigint {
  return (numerator * 2n + denominator) / (denominator * 2n);
}

export async function refusal(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error) {
    return String((error as { detail?: unknown }).detail);
  }
  throw new Error("expected a refusal");
}

export async function one(query: Promise<unknown>): Promise<Record<string, unknown>> {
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

export async function world(stack: Stack, sql: Sql): Promise<World> {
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

function cardOf(usage: Usage): "up-to-100k" | "over-100k" {
  return usage.input + usage.cacheRead + usage.cacheWrite <= 100_000 ? "up-to-100k" : "over-100k";
}

export function tokenCost(table: Rates, usage: Usage): bigint {
  const card = cardOf(usage);
  const scaled =
    BigInt(usage.input) * table[`${card}:input`] +
    BigInt(usage.output) * table[`${card}:output`] +
    BigInt(usage.cacheRead) * table[`${card}:cache-read`] +
    BigInt(usage.cacheWrite) * table[`${card}:cache-write`];
  return roundedDivide(scaled, 1_000_000n);
}
