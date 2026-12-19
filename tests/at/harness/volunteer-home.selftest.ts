import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authPost, functionPost, sqlClient, stackFromEnv, STACK_ENV, type Stack } from "./live-stack.ts";

const live = Boolean(process.env[STACK_ENV.dbUrl]) && "Bun" in globalThis;
const PASSWORD = "correct horse battery staple";

type Sql = ReturnType<typeof sqlClient>;
type Volunteer = { id: string; bearer: string };

function tag(): string {
  return crypto.randomUUID().slice(0, 8);
}

async function account(stack: Stack, sql: Sql, type: "volunteer" | "platform_admin" | "ngo") {
  const email = `home-selftest-${type}-${tag()}@example.org`;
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
  return { id: user.id, email };
}

async function volunteer(stack: Stack, sql: Sql, zone = "UTC"): Promise<Volunteer> {
  const { id, email } = await account(stack, sql, "volunteer");
  await sql`insert into public.volunteer_profiles (account_id, github_handle, top_languages, repository_count, contribution_summary, time_zone)
    values (${id}::uuid, ${`selftest-${tag()}`}, '{}', 1, '1 public GitHub activity in the last 30 days', ${zone})`;
  const login = await authPost(stack, "/auth/v1/token?grant_type=password", { email, password: PASSWORD });
  return { id, bearer: String(login.json.access_token) };
}

async function project(stack: Stack, sql: Sql, name: string): Promise<{ id: string; ngo: string }> {
  const ngo = await account(stack, sql, "ngo");
  const [org] = (await sql`insert into public.organizations (name) values (${`${name} org`}) returning id`) as {
    id: string;
  }[];
  const [row] = (await sql`insert into public.projects (org_id, name) values (${org!.id}::uuid, ${name}) returning id`) as {
    id: string;
  }[];
  await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
    values (${row!.id}::uuid, 1, '{}'::jsonb, ${ngo.id}::uuid)`;
  await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
    values (${row!.id}::uuid, 1, ${ngo.id}::uuid, 'NGO admin', now(), '[]'::jsonb)`;
  return { id: row!.id, ngo: ngo.id };
}

describe.skipIf(!live)("the volunteer home functions on the local stack", () => {
  let stack: Stack;
  let sql: Sql;

  beforeAll(() => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
  });

  afterAll(async () => {
    await sql?.close();
  });

  it("refuses a deactivated volunteer with 403, like the other volunteer functions", async () => {
    const maya = await volunteer(stack, sql);
    await sql`update public.accounts set lifecycle = 'deactivated' where id = ${maya.id}::uuid`;
    const home = await functionPost(stack, "volunteer-home", {}, maya.bearer);
    expect(home.status, JSON.stringify(home.json)).toBe(403);
    expect(home.json).toMatchObject({ ok: false, kind: "account-deactivated" });
  });
});
