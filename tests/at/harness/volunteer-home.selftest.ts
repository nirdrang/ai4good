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

async function home(sql: Sql, volunteerId: string, zone = "UTC"): Promise<Record<string, any>> {
  const [row] = (await sql`select public.volunteer_home(${volunteerId}::uuid, ${zone}) as home`) as {
    home: Record<string, any>;
  }[];
  return row!.home;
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

  it("shows the open invitation on a live project when a newer one is on a deleted project", async () => {
    const maya = await volunteer(stack, sql);
    const admin = await account(stack, sql, "platform_admin");
    const kept = await project(stack, sql, "Live project");
    const gone = await project(stack, sql, "Deleted project");
    await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason, created_at)
      values (${kept.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'first match', now() - interval '1 hour')`;
    await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason)
      values (${gone.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'second match')`;
    await sql`update public.projects set deleted_at = now() where id = ${gone.id}::uuid`;
    expect((await home(sql, maya.id)).invitation?.projectId).toBe(kept.id);
  });

  it("says the PRD closed when the close is recent, whatever the age of the closed revision", async () => {
    const maya = await volunteer(stack, sql);
    const mine = await project(stack, sql, "Closed PRD project");
    await sql`update public.projects set assigned_volunteer_id = ${maya.id}::uuid where id = ${mine.id}::uuid`;
    await sql`insert into public.prd_records (project_id, discovery_revision, state, current_revision, snapshot_sequence, repo_name, repo_url)
      values (${mine.id}::uuid, 1, 'open', 1, 0, 'closed-prd', 'https://github.com/example/closed-prd')`;
    await sql`insert into public.prd_revisions (project_id, revision, discovery_revision, manifest, commit_sha, created_at)
      values (${mine.id}::uuid, 1, 1, '{}'::jsonb, ${"0".repeat(40)}, now() - interval '3 days')`;
    await sql`insert into public.prd_closes (project_id, revision, manifest, commit_sha, actor_id, closed_anyway)
      values (${mine.id}::uuid, 1, '{}'::jsonb, ${"0".repeat(40)}, ${maya.id}::uuid, false)`;
    await sql`update public.prd_records set state = 'closed', closed_revision = 1 where project_id = ${mine.id}::uuid`;
    const read = await home(sql, maya.id);
    expect(read.project?.step).toBe("design");
    expect(read.notice).toBe("prd-closed");
  });
});
