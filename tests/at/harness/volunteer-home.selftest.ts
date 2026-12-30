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

async function local(sql: Sql, matchId: string, zone: string) {
  const [row] = (await sql`select to_char(answer_by at time zone ${zone}, 'YYYY-MM-DD HH24:MI:SS') as cutoff,
      public.volunteer_invitation(volunteer_id, id, null)->'match'->>'answer_by_date' as invitation
    from public.volunteer_matches where id = ${matchId}::uuid`) as { cutoff: string; invitation: string }[];
  return row!;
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

  it("keeps the answer-by date of a match through a time zone change and moves the cutoff to 23:59 there", async () => {
    const maya = await volunteer(stack, sql, "Pacific/Honolulu");
    const admin = await account(stack, sql, "platform_admin");
    const open = await project(stack, sql, "Open invitation");
    const answered = await project(stack, sql, "Answered invitation");
    const [invited] = (await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason, created_at)
      values (${open.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'pilot match', now() - interval '1 day')
      returning id, to_char(created_at at time zone 'Pacific/Honolulu', 'YYYY-MM-DD') as matched`) as {
      id: string;
      matched: string;
    }[];
    const [consented] = (await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason, created_at)
      values (${answered.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'pilot match', now() - interval '2 days')
      returning id`) as { id: string }[];
    await sql`update public.volunteer_matches set state = 'consented', answered_at = now() where id = ${consented!.id}::uuid`;
    const [{ due }] = (await sql`select to_char(${invited!.matched}::date + 7, 'YYYY-MM-DD') as due`) as { due: string }[];
    const [{ before }] = (await sql`select answer_by::text as before from public.volunteer_matches where id = ${consented!.id}::uuid`) as {
      before: string;
    }[];

    expect(await local(sql, invited!.id, "Pacific/Honolulu")).toEqual({ cutoff: `${due} 23:59:59`, invitation: due });
    expect((await home(sql, maya.id, "Pacific/Honolulu")).invitation?.answerBy).toBe(due);

    expect((await home(sql, maya.id, "Asia/Tokyo")).invitation?.answerBy).toBe(due);
    expect(await local(sql, invited!.id, "Asia/Tokyo")).toEqual({ cutoff: `${due} 23:59:59`, invitation: due });
    const [{ after }] = (await sql`select answer_by::text as after from public.volunteer_matches where id = ${consented!.id}::uuid`) as {
      after: string;
    }[];
    expect(after, "an answered match keeps its cutoff").toBe(before);
  });

  it("sets the answer-by date only of the invitation a read shows", async () => {
    const maya = await volunteer(stack, sql);
    const admin = await account(stack, sql, "platform_admin");
    const older = await project(stack, sql, "Older invitation");
    const newer = await project(stack, sql, "Newer invitation");
    const [hidden] = (await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason, created_at)
      values (${older.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'first match', now() - interval '1 hour')
      returning id`) as { id: string }[];
    await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason)
      values (${newer.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'second match')`;
    await sql`update public.volunteer_matches set answer_by_set_at = null where volunteer_id = ${maya.id}::uuid`;
    expect((await home(sql, maya.id)).invitation?.projectId).toBe(newer.id);
    const [row] = (await sql`select answer_by_set_at from public.volunteer_matches where id = ${hidden!.id}::uuid`) as {
      answer_by_set_at: Date | null;
    }[];
    expect(row!.answer_by_set_at, "the older invitation is still unread").toBeNull();
  });

  it("expires an invitation at once when a zone change moves its cutoff into the past", async () => {
    const maya = await volunteer(stack, sql, "Etc/GMT+12");
    const admin = await account(stack, sql, "platform_admin");
    const open = await project(stack, sql, "Moved cutoff");
    const [match] = (await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason)
      values (${open.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'pilot match')
      returning id`) as { id: string }[];
    await sql`update public.volunteer_matches
      set answer_by_date = ((now() - interval '10 hours') at time zone 'UTC')::date,
          answer_by = (((now() - interval '10 hours') at time zone 'UTC')::date + time '23:59:59') at time zone 'Etc/GMT+12',
          answer_by_set_at = now()
      where id = ${match!.id}::uuid`;
    expect((await home(sql, maya.id, "Etc/GMT-14")).invitation).toBeNull();
    const [row] = (await sql`select state from public.volunteer_matches where id = ${match!.id}::uuid`) as { state: string }[];
    expect(row!.state).toBe("expired");
  });

  it("names the stored answer-by date in the match log when an invitation lapses after a zone change", async () => {
    const maya = await volunteer(stack, sql, "Pacific/Honolulu");
    const admin = await account(stack, sql, "platform_admin");
    const lapsed = await project(stack, sql, "Lapsed invitation");
    const [match] = (await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason, created_at)
      values (${lapsed.id}::uuid, ${maya.id}::uuid, 'invited', ${admin.id}::uuid, 'pilot match', '2001-01-01 20:00:00+00')
      returning id`) as { id: string }[];
    expect((await home(sql, maya.id, "Asia/Tokyo")).invitation).toBeNull();
    const [row] = (await sql`select m.state, e.reason,
        public.volunteer_invitation(m.volunteer_id, m.id, null)->'match'->>'answer_by_date' as invitation
      from public.volunteer_matches m
      join public.volunteer_match_events e on e.match_id = m.id and e.kind = 'expired'
      where m.id = ${match!.id}::uuid`) as { state: string; reason: string; invitation: string }[];
    expect(row).toEqual({ state: "expired", reason: "no answer by 2001-01-08", invitation: "2001-01-08" });
  });
});
