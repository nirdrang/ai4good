import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { REPO_ROOT } from './check.ts';
import { testOpening } from './discovery-topic-plan.ts';
import { authPost, restGet, sqlClient, stackFromEnv, STACK_ENV, type Stack } from './live-stack.ts';

const live = Boolean(process.env[STACK_ENV.dbUrl]) && 'Bun' in globalThis;
const PASSWORD = 'correct horse battery staple';

type Account = { id: string; email: string };
type Project = { id: string; orgId: string; ngo: Account };

describe.skipIf(!live)('the script that reads the confirmed briefs, on the local stack', () => {
  let stack: Stack;
  let sql: ReturnType<typeof sqlClient>;
  let admin: Account;
  let volunteer: Account;
  let waiting: Project;
  let second: Project;
  let expired: Project;
  let declined: Project;
  let invited: Project;
  let assigned: Project;
  let unconfirmed: Project;
  let deleted: Project;
  const tag = crypto.randomUUID().slice(0, 8);

  async function account(type: 'ngo' | 'volunteer' | 'platform_admin', label: string): Promise<Account> {
    const email = `read-briefs-${label}-${tag}@example.org`;
    const made = await fetch(`${stack.apiUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers: { apikey: stack.serviceRoleKey, Authorization: `Bearer ${stack.serviceRoleKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
    });
    const { id } = await made.json() as { id: string };
    await sql`insert into public.accounts (id, account_type) values (${id}::uuid, ${type}::public.account_type)`;
    return { id, email };
  }

  async function revise(project: Project, revision: number, need: string, confirmedAt: string | null) {
    const { document } = testOpening(need);
    document.topics.booking.state = { kind: 'agreed', answer: `Coordinators book the shifts ${tag}`, source: { kind: 'intake' }, answerMessageId: null };
    document.topics.rules.needsReview = true;
    document.usersToday = { text: `Coordinators use a paper sheet ${tag}`, source: { kind: 'intake' } };
    document.successMeasure = { text: `Two hours a week ${tag}\rNo empty shifts`, source: { kind: 'intake' } };
    document.dataTier = { tier: 1, kinds: ['ordinary-pii'], reason: `Names and phones ${tag}`, responsibility: 'ngo' };
    document.fit = { verdict: 'fits', reason: `A small web tool ${tag}` };
    document.causeLabels = ['food security', `kitchens ${tag}`];
    document.fileFacts = [{ text: `Three shifts at most ${tag}`, sectionId: 'rules', source: { kind: 'file', fileId: crypto.randomUUID(), fileName: 'rota.pdf' } }];
    document.topics.measure.state = { kind: 'not-sure', questionId: 'measure', help: '', note: `Ask the board ${tag}` };
    await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      values (${project.id}::uuid, ${revision}, ${JSON.stringify(document)}::text::jsonb, ${project.ngo.id}::uuid)`;
    if (confirmedAt === null) return;
    await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
      values (${project.id}::uuid, ${revision}, ${project.ngo.id}::uuid, 'Maya Levi', ${confirmedAt}::timestamptz, '[]'::jsonb)`;
  }

  async function project(label: string, confirmedAt: string | null): Promise<Project> {
    const ngo = await account('ngo', label);
    const [org] = await sql`insert into public.organizations (name) values (${`${label} org ${tag}`}) returning id` as { id: string }[];
    await sql`insert into public.org_memberships (org_id, account_id, role) values (${org!.id}::uuid, ${ngo.id}::uuid, 'admin')`;
    const [row] = await sql`insert into public.projects (org_id, name) values (${org!.id}::uuid, ${`${label} project ${tag}`}) returning id` as { id: string }[];
    const made = { id: row!.id, orgId: org!.id, ngo };
    await revise(made, 1, `${label} need ${tag}`, confirmedAt);
    return made;
  }

  function read(account: Account, ...args: string[]) {
    return spawnSync('bun', ['scripts/read-briefs.ts', ...args], {
      cwd: REPO_ROOT, encoding: 'utf8', timeout: 60_000,
      env: {
        PATH: process.env.PATH,
        SUPABASE_URL: stack.apiUrl, SUPABASE_ANON_KEY: stack.anonKey, FOUNDER_EMAIL: account.email, FOUNDER_PASSWORD: PASSWORD,
      },
    });
  }

  beforeAll(async () => {
    stack = stackFromEnv();
    sql = sqlClient(stack);
    admin = await account('platform_admin', 'admin');
    volunteer = await account('volunteer', 'volunteer');
    second = await project('second', '2026-01-03T09:00:00Z');
    waiting = await project('waiting', '2026-01-02T10:00:00Z');
    expired = await project('expired', '2026-01-03T09:30:00Z');
    declined = await project('declined', '2026-01-03T09:40:00Z');
    invited = await project('invited', '2026-01-03T10:00:00Z');
    assigned = await project('assigned', '2026-01-04T10:00:00Z');
    unconfirmed = await project('unconfirmed', null);
    deleted = await project('deleted', '2026-01-05T10:00:00Z');
    for (const { id } of [invited, expired, declined]) {
      await sql`insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason)
        values (${id}::uuid, ${volunteer.id}::uuid, 'invited', ${admin.id}::uuid, 'pilot match')`;
    }
    await sql`update public.volunteer_matches set answer_by = now() - interval '1 minute' where project_id = ${expired.id}::uuid`;
    await sql`update public.volunteer_matches set state = 'declined', answered_at = now(), decline_reason = 'skills' where project_id = ${declined.id}::uuid`;
    await sql`update public.projects set assigned_volunteer_id = ${volunteer.id}::uuid where id = ${assigned.id}::uuid`;
    await sql`update public.projects set deleted_at = now() where id = ${deleted.id}::uuid`;
  }, 60_000);

  afterAll(async () => { await sql?.close(); });

  it('lists each confirmed brief for the platform admin, apart from the matched ones', () => {
    const run = read(admin);
    expect(run.status, run.stderr).toBe(0);
    const [open, matched] = run.stdout.split('Already matched');
    expect(open).toContain('No match yet');
    expect(open).toContain(`waiting project ${tag} · waiting org ${tag}`);
    const places = [waiting, second, expired, declined].map(({ id }) => open!.indexOf(id));
    expect(places, 'each unmatched brief is listed').not.toContain(-1);
    expect(places, 'the oldest confirmation comes first').toEqual([...places].sort((a, b) => a - b));
    expect(open).toContain('confirmed by Maya Levi on 2 Jan 2026');
    expect(open).not.toContain(invited.id);
    expect(open).not.toContain(assigned.id);
    expect(matched).toContain(invited.id);
    expect(matched).toContain(assigned.id);
    expect(run.stdout).not.toContain(unconfirmed.id);
    expect(run.stdout).not.toContain(deleted.id);
  });

  it('shows one brief in full', () => {
    const run = read(admin, waiting.id);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain(`The need\nwaiting need ${tag}`);
    expect(run.stdout).toContain(`Who books shifts\nCoordinators book the shifts ${tag}`);
    expect(run.stdout).toContain(`Success measure\nThe NGO is not sure yet. Ask the board ${tag}`);
    expect(run.stdout).toContain('Maintenance owner\nNot decided. Question: Who will look after the tool?');
    expect(run.stdout).toContain('Booking rules (needs another look)');
    expect(run.stdout).toContain(`Coordinators use a paper sheet ${tag}`);
    expect(run.stdout, 'a lone carriage return stays a line break').toContain(`Two hours a week ${tag}\nNo empty shifts`);
    expect(run.stdout).toContain(`Tier 1 (ordinary-pii). Names and phones ${tag}`);
    expect(run.stdout).toContain(`A small web tool ${tag}`);
    expect(run.stdout).toContain(`food security, kitchens ${tag}`);
    expect(run.stdout).toContain(`rota.pdf: Three shifts at most ${tag}`);
    expect(run.stdout).not.toContain('invited need');
  });

  it('shows the confirmed text, and says so, when the NGO changed the brief later', async () => {
    const changed = await project('changed', '2026-01-06T10:00:00Z');
    expect(read(admin, changed.id).stdout).not.toContain('has changed the brief');
    await revise(changed, 2, `later need \u001b[31m${tag}`, null);
    await sql`update public.projects set name = ${`changed\nproject ${tag}`} where id = ${changed.id}::uuid`;
    expect(read(admin).stdout.split(changed.id)[1]!.split('\n\n')[0]).toContain('the NGO has changed the brief since then');
    const before = read(admin, changed.id);
    expect(before.stdout, 'a title stays on one line').toContain(`changed project ${tag} · changed org ${tag}`);
    expect(before.stdout).toContain(`changed need ${tag}`);
    expect(before.stdout).not.toContain('later need');
    expect(before.stdout).toContain('the NGO has changed the brief since then');
    await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
      values (${changed.id}::uuid, 2, ${changed.ngo.id}::uuid, 'Maya Levi', now(), '[]'::jsonb)`;
    const after = read(admin, changed.id);
    expect(after.stdout, 'a terminal control code in the text is removed').toContain(`later need [31m${tag}`);
    expect(after.stdout).not.toContain('has changed the brief');
  });

  it('refuses an NGO and a volunteer, and prints no brief', () => {
    for (const reader of [waiting.ngo, invited.ngo, volunteer]) {
      for (const args of [[], [waiting.id]]) {
        const run = read(reader, ...args);
        expect(run.status).not.toBe(0);
        expect(run.stdout).toBe('');
        expect(run.stderr).toContain('not the platform admin');
      }
    }
  });

  it('gives no foreign brief to an NGO, a volunteer or a visitor who asks the database directly', async () => {
    const path = `/brief_revisions?select=project_id,document&project_id=eq.${waiting.id}`;
    const as = async (who: Account) => {
      const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email: who.email, password: PASSWORD });
      return JSON.parse((await restGet(stack, path, String(login.json.access_token))).text) as unknown[];
    };
    expect(await as(admin)).toHaveLength(1);
    expect(await as(invited.ngo)).toEqual([]);
    expect(await as(volunteer)).toEqual([]);
    const visitor = await restGet(stack, path, null);
    expect(visitor.text).not.toContain('waiting need');
  });
});
