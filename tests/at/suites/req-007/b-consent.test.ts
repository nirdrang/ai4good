import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { functionPost, restGet, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { assignedVolunteer, bearer, declineRequest, seedProject } from './_match.ts';
import type { AccountType } from '../../../../supabase/functions/_shared/accounts.ts';
import { decideMatchAnswer, VOLUNTEER_TERMS_VERSION, type MatchAnswerArgs } from '../../../../supabase/functions/_shared/volunteer-answer.ts';
import {
  writePipeline,
  type AccountWriteRouteInput,
  type WriteRouteSpec,
} from '../../../../supabase/functions/_shared/write-routes.ts';
import type { NeedsSut } from '../req-003/_contract.ts';

const VOLUNTEER = '7c2d9e41-8a3b-4c5d-8e6f-1a2b3c4d5e6f';
const MATCH = '5e4d3c2b-1a09-4f8e-9d7c-6b5a49382716';
const IP = '203.0.113.7';
const SPEC: WriteRouteSpec<MatchAnswerArgs, AccountWriteRouteInput> = { name: 'answer-match', decide: decideMatchAnswer };

function decide(body: Record<string, unknown>, callerType: AccountType = 'volunteer') {
  return writePipeline(SPEC, {
    caller: { id: VOLUNTEER, githubHandle: null, githubUserId: null, emailVerified: true },
    standing: { kind: 'account', accountType: callerType, lifecycle: 'active', orgRole: null, orgExists: false, orgSeatAccountId: null, subject: null },
    body, target: null, subject: null, ip: IP,
  });
}

type Names = { volunteer: string; firstName: string; project: string };
const SLOTS: Names = { volunteer: '%1$s', firstName: '%2$s', project: '%3$s' };

const wait = ({ firstName }: Names) =>
  `Nothing to do now. Next, ${firstName} writes the requirements, the list of what the tool must do.\n\nIf ${firstName} has a question for you, it waits on your project page in ai4good. You get no email about it, so look there from time to time.`;
const finishChat = ({ firstName }: Names) =>
  `Next: finish the planning chat again, from Your projects in ai4good. You changed your brief. Finish before ${firstName} starts the requirements, or your change is left out of them.`;

function consentMessage(brief: 'finished' | 'changed', names = SLOTS) {
  const { volunteer, project } = names;
  const nextStep = (brief === 'finished' ? wait : finishChat)(names);
  return {
    payload: { volunteer, project, nextStep, brief },
    copy: {
      subject: `A volunteer accepted your project: ${project}`,
      body: `${volunteer}, a volunteer developer, accepted your project "${project}".\n\n${nextStep}`,
    },
  };
}

function acceptArgs(agreed: string | null) {
  return {
    p_account_id: VOLUNTEER, p_match_id: MATCH, p_answer: 'accept', p_terms_version: VOLUNTEER_TERMS_VERSION,
    p_agreed_terms_version: agreed, p_decline_reason: null, p_decline_note: null, p_ip: IP,
    p_notice: { channels: ['email', 'inapp'], briefFinished: consentMessage('finished'), briefChanged: consentMessage('changed') },
  };
}

type Actors = Awaited<ReturnType<typeof actors>>;

async function actors(stack: Stack, sut: { needs: NeedsSut; organizations: { provisionPlatformAdmin(email: string): Promise<unknown> } }, w: { email(tag: string): string }) {
  const adminEmail = w.email('admin');
  await sut.organizations.provisionPlatformAdmin(adminEmail);
  return { adminBearer: await bearer(stack, adminEmail) };
}

async function volunteer(stack: Stack, needs: NeedsSut, email: string) {
  const session = await needs.provisionVolunteer(email);
  return { accountId: session.accountId, bearer: await bearer(stack, email) };
}

async function invite(stack: Stack, who: Actors, projectId: string, volunteerId: string): Promise<string> {
  const made = await functionPost(stack, 'match-volunteer', { projectId, volunteerId, reason: 'pilot match by the founder' }, who.adminBearer);
  if (made.status !== 200) throw new Error(`match-volunteer answered ${made.status}: ${JSON.stringify(made.json)}`);
  return String(made.json.matchId);
}

function answer(stack: Stack, volunteerBearer: string, body: Record<string, unknown>) {
  return functionPost(stack, 'answer-match', body, volunteerBearer, IP);
}

async function termsRows(stack: Stack, accountId: string) {
  const sql = sqlClient(stack);
  try {
    return await sql`select text_version, host(ip) as ip, acknowledged_at from public.acknowledgments
      where account_id = ${accountId}::uuid and kind = 'volunteer_terms' order by acknowledged_at` as
      { text_version: string; ip: string | null; acknowledged_at: Date }[];
  } finally { await sql.close(); }
}

async function githubName(stack: Stack, accountId: string) {
  const sql = sqlClient(stack);
  try {
    const rows = await sql`select github_handle from public.volunteer_profiles where account_id = ${accountId}::uuid` as { github_handle: string }[];
    return rows[0]!.github_handle;
  } finally { await sql.close(); }
}

async function noticesTo(stack: Stack, accountId: string) {
  const sql = sqlClient(stack);
  try {
    return [...await sql`select d.channel, d.event, d.role, d.recipient_address as address, d.payload, d.subject, d.body, e.actor_account_id as actor
      from public.notification_deliveries d join public.notification_events e on e.id = d.event_id
      where d.recipient_id = ${accountId}::uuid order by d.created_at, d.channel` as Record<string, unknown>[]];
  } finally { await sql.close(); }
}

function consentNotices(
  { ngo, projectId }: { ngo: { accountId: string; email: string; organizationId: string }; projectId: string },
  volunteerId: string, message: ReturnType<typeof consentMessage>,
) {
  const payload = { ...message.payload, organizationId: ngo.organizationId, projectId };
  return ['email', 'inapp'].map((channel) => ({
    channel, event: 'match.consented', role: 'ngo', address: ngo.email, actor: volunteerId, payload, ...message.copy,
  }));
}

async function matchRow(stack: Stack, matchId: string) {
  const sql = sqlClient(stack);
  try {
    const rows = await sql`select state, answered_at, decline_reason, decline_note from public.volunteer_matches where id = ${matchId}::uuid` as
      { state: string; answered_at: Date | null; decline_reason: string | null; decline_note: string | null }[];
    return rows[0]!;
  } finally { await sql.close(); }
}

atTest('AT-007.11', 'nothing is granted before consent', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(decide({ matchId: MATCH, answer: 'accept' })).toEqual({ ok: true, args: acceptArgs(null) });
    expect(decide({ matchId: MATCH, answer: 'accept' }, 'ngo')).toMatchObject({ ok: false, status: 403 });
    expect(decide({ matchId: MATCH, answer: 'accept' }, 'platform_admin')).toMatchObject({ ok: false, status: 403 });
    for (const body of [
      {},
      { matchId: 'not-a-uuid', answer: 'accept' },
      { matchId: MATCH, answer: 'maybe' },
      { matchId: MATCH },
      { matchId: MATCH, answer: 'accept', reason: 'skills' },
      { matchId: MATCH, answer: 'accept', agreedTermsVersion: 1 },
      { matchId: MATCH, answer: 'accept', volunteerId: VOLUNTEER },
    ]) {
      expect(decide(body), JSON.stringify(body)).toMatchObject({ ok: false, kind: 'invalid-request', status: 400 });
    }
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const who = await actors(stack, sut, w);
    const { ngo, projectId } = await seedProject(stack, sut.needs, w.email('ngo'), true);
    const vol = await volunteer(stack, sut.needs, w.email('volunteer'));
    const sql = sqlClient(stack);
    let fileId: string;
    try {
      const rows = await sql`insert into public.discovery_files (id, project_id, name, media_type, size_bytes, content_hash, status, created_by)
        values (gen_random_uuid(), ${projectId}::uuid, 'rota.pdf', 'application/pdf', 10, repeat('a', 64), 'read', ${ngo.accountId}::uuid)
        returning id` as { id: string }[];
      fileId = rows[0]!.id;
    } finally { await sql.close(); }
    const matchId = await invite(stack, who, projectId, vol.accountId);

    const projectRow = () => restGet(stack, `/projects?id=eq.${projectId}&select=id`, vol.bearer);
    const fileRows = () => restGet(stack, `/discovery_files?project_id=eq.${projectId}&select=id`, vol.bearer);
    expect(JSON.parse((await projectRow()).text)).toEqual([]);
    expect(JSON.parse((await fileRows()).text)).toEqual([]);
    expect((await functionPost(stack, 'project-file', { fileId }, vol.bearer)).status).toBe(404);
    const opened = await functionPost(stack, 'prd-open', { organizationId: ngo.organizationId, projectId }, vol.bearer);
    expect(opened.json.ok, JSON.stringify(opened.json)).toBe(false);
    expect(await termsRows(stack, vol.accountId)).toHaveLength(0);
    expect(await assignedVolunteer(stack, projectId)).toBeNull();

    const accepted = await answer(stack, vol.bearer, { matchId, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION });
    expect(accepted, JSON.stringify(accepted.json)).toMatchObject({ status: 200, json: { ok: true, state: 'consented' } });
    expect(JSON.parse((await projectRow()).text)).toEqual([{ id: projectId }]);
    expect(JSON.parse((await fileRows()).text)).toEqual([{ id: fileId }]);
  },
  default: async () => { throw new AtPending('AT-007.11', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.12', 'first consent fires the first-project disclaimer', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(decide({ matchId: MATCH, answer: 'accept' })).toEqual({ ok: true, args: acceptArgs(null) });
    expect(decide({ matchId: MATCH, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION })).toEqual({
      ok: true, args: acceptArgs(VOLUNTEER_TERMS_VERSION),
    });
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const who = await actors(stack, sut, w);
    const { projectId, ngo } = await seedProject(stack, sut.needs, w.email('ngo'), true);
    const vol = await volunteer(stack, sut.needs, w.email('volunteer'));
    const matchId = await invite(stack, who, projectId, vol.accountId);

    const refused = await answer(stack, vol.bearer, { matchId, answer: 'accept' });
    expect(refused).toMatchObject({ status: 409, json: { ok: false, kind: 'terms-required' } });
    expect((await matchRow(stack, matchId)).state).toBe('invited');
    expect(await termsRows(stack, vol.accountId)).toHaveLength(0);
    expect(await assignedVolunteer(stack, projectId)).toBeNull();
    expect(await noticesTo(stack, ngo.accountId), 'a refused accept told the NGO').toEqual([]);

    const accepted = await answer(stack, vol.bearer, { matchId, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION });
    expect(accepted, JSON.stringify(accepted.json)).toMatchObject({
      status: 200, json: { ok: true, matchId, projectId, state: 'consented', termsSigned: true, changed: true },
    });
    const terms = await termsRows(stack, vol.accountId);
    expect(terms).toHaveLength(1);
    expect(terms[0]).toMatchObject({ text_version: VOLUNTEER_TERMS_VERSION, ip: IP });
    const row = await matchRow(stack, matchId);
    expect(row.state).toBe('consented');
    expect(terms[0]!.acknowledged_at.getTime()).toBeLessThanOrEqual(row.answered_at!.getTime());
    expect(await assignedVolunteer(stack, projectId)).toBe(vol.accountId);

    expect((await answer(stack, vol.bearer, { matchId, answer: 'accept' })).json).toMatchObject({ ok: true, state: 'consented', changed: false });
    const handle = await githubName(stack, vol.accountId);
    expect(await noticesTo(stack, ngo.accountId), 'the accept and its repeat did not tell the NGO exactly once').toEqual(
      consentNotices({ ngo, projectId }, vol.accountId, consentMessage('finished', { volunteer: handle, firstName: handle, project: 'Kitchen volunteer rota' })),
    );
  },
  default: async () => { throw new AtPending('AT-007.12', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.56', 'an accept tells the NGO once, with its real next step', { timeoutMs: { integration: 240_000 } }, {
  loop: async ({ open }) => {
    await open();
    const accepted = decide({ matchId: MATCH, answer: 'accept' });
    expect(accepted.ok && accepted.args.p_notice).toEqual(acceptArgs(null).p_notice);
    const declined = decide({ matchId: MATCH, answer: 'decline', reason: 'skills' });
    expect(declined.ok && declined.args.p_notice).toBeNull();
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const who = await actors(stack, sut, w);
    const vol = await volunteer(stack, sut.needs, w.email('volunteer'));
    const names = { volunteer: 'Sam %3$s {project} Okoye', firstName: 'Sam', project: 'The "A\\B" rota %1$s 100%' };
    const sql = sqlClient(stack);
    const project = async (tag: string) => {
      const seeded = await seedProject(stack, sut.needs, w.email(tag), true);
      await sql`update public.projects set name = ${names.project} where id = ${seeded.projectId}::uuid`;
      return { ...seeded, matchId: await invite(stack, who, seeded.projectId, vol.accountId) };
    };
    const revise = (projectId: string, revision: number) => sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      select project_id, ${revision}::bigint, document, created_by from public.brief_revisions where project_id = ${projectId}::uuid and revision = 1`;
    const accept = (matchId: string) => answer(stack, vol.bearer, { matchId, answer: 'accept' });
    try {
      await sql`insert into public.acknowledgments (account_id, kind, ip, text_version, signer_name)
        values (${vol.accountId}::uuid, 'volunteer_terms', null, ${VOLUNTEER_TERMS_VERSION}, ${names.volunteer})`;

      const raced = await project('ngo-raced');
      let waiting: ReturnType<typeof accept>[] = [];
      await sql.begin(async (hold) => {
        await hold`select 1 from public.volunteer_matches where id = ${raced.matchId}::uuid for update`;
        waiting = Array.from({ length: 4 }, () => accept(raced.matchId));
        await expect.poll(async () => {
          const [locks] = await hold`select count(distinct pid)::int as blocked from pg_locks where not granted` as { blocked: number }[];
          return locks!.blocked;
        }, { timeout: 20_000 }).toBe(4);
      });
      const answers = await Promise.all(waiting);
      expect(answers.map(({ status, json }) => [status, json.changed]).sort()).toEqual([[200, false], [200, false], [200, false], [200, true]]);
      expect(await noticesTo(stack, raced.ngo.accountId), 'simultaneous accepts did not tell the NGO exactly once').toEqual(
        consentNotices(raced, vol.accountId, consentMessage('finished', names)),
      );

      const changed = await project('ngo-changed');
      await revise(changed.projectId, 2);
      expect((await accept(changed.matchId)).json).toMatchObject({ ok: true, changed: true });
      expect(await noticesTo(stack, changed.ngo.accountId), 'an NGO with a changed brief is not told to finish the chat').toEqual(
        consentNotices(changed, vol.accountId, consentMessage('changed', names)),
      );

      const refinished = await project('ngo-refinished');
      await revise(refinished.projectId, 2);
      await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
        values (${refinished.projectId}::uuid, 2, ${refinished.ngo.accountId}::uuid, 'Maya Levi', clock_timestamp(), '[]'::jsonb)`;
      expect((await accept(refinished.matchId)).json).toMatchObject({ ok: true, changed: true });
      expect(await noticesTo(stack, refinished.ngo.accountId), 'an NGO that finished again is told to finish').toEqual(
        consentNotices(refinished, vol.accountId, consentMessage('finished', names)),
      );

      const faulted = await project('ngo-faulted');
      await sql.unsafe(`create function public.at_refuse_notice() returns trigger language plpgsql as $f$ begin raise exception 'the notice could not be stored'; end $f$;
        create trigger at_refuse_notice before insert on public.notification_deliveries for each row
          when (new.recipient_id = '${faulted.ngo.accountId}' and new.channel = 'inapp') execute function public.at_refuse_notice();`);
      try {
        expect((await accept(faulted.matchId)).json.ok).toBe(false);
      } finally {
        await sql`drop function public.at_refuse_notice() cascade`;
      }
      expect((await matchRow(stack, faulted.matchId)).state, 'the accept stands although the NGO was not told').toBe('invited');
      expect(await assignedVolunteer(stack, faulted.projectId)).toBeNull();
      expect(await noticesTo(stack, faulted.ngo.accountId)).toEqual([]);
      expect((await accept(faulted.matchId)).json).toMatchObject({ ok: true, changed: true });
      expect(await noticesTo(stack, faulted.ngo.accountId)).toHaveLength(2);
    } finally { await sql.close(); }
  },
  default: async () => { throw new AtPending('AT-007.56', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.57', 'a project whose request was declined cannot be accepted', { timeoutMs: { integration: 120_000 } }, {
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const who = await actors(stack, sut, w);
    const { projectId, ngo } = await seedProject(stack, sut.needs, w.email('ngo'), true);
    const vol = await volunteer(stack, sut.needs, w.email('volunteer'));
    const matchId = await invite(stack, who, projectId, vol.accountId);
    const read = async () => (await functionPost(stack, 'volunteer-invitation', { matchId, timeZone: 'UTC' }, vol.bearer)).json as {
      invitation: { projectStopped: boolean }; match: { kind: string };
    };
    const accept = () => answer(stack, vol.bearer, { matchId, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION });
    const waiting: ReturnType<typeof accept>[] = [];
    await declineRequest(stack, projectId, ngo.organizationId, async (tx) => {
      waiting.push(accept());
      await expect.poll(async () => {
        const [locks] = await tx`select count(distinct pid)::int as blocked from pg_locks
          where not granted and pg_backend_pid() = any(pg_blocking_pids(pid))` as { blocked: number }[];
        return locks!.blocked;
      }, { timeout: 20_000 }).toBe(1);
    });

    for (const refused of [await waiting[0]!, await accept()]) {
      expect(refused).toMatchObject({ status: 409, json: { ok: false, kind: 'project-stopped' } });
      expect(JSON.stringify(refused.json), 'the refusal tells the volunteer that the request was declined').not.toMatch(/declin|developer/i);
    }
    expect((await matchRow(stack, matchId)).state).toBe('invited');
    expect(await termsRows(stack, vol.accountId)).toHaveLength(0);
    expect(await assignedVolunteer(stack, projectId)).toBeNull();
    expect(await noticesTo(stack, ngo.accountId), 'a refused accept told the NGO').toEqual([]);
    expect(await read()).toMatchObject({ invitation: { projectStopped: true }, match: { kind: 'invited' } });

    const declined = await answer(stack, vol.bearer, { matchId, answer: 'decline', reason: 'no-time' });
    expect(declined, JSON.stringify(declined.json)).toMatchObject({ status: 200, json: { ok: true, state: 'declined', changed: true } });
    expect(await noticesTo(stack, ngo.accountId), 'a decline told the NGO').toEqual([]);
  },
  default: async () => { throw new AtPending('AT-007.57', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.13', 'the disclaimer re-fires only on a material text change', { timeoutMs: { integration: 180_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(decide({ matchId: MATCH, answer: 'accept', agreedTermsVersion: '0' })).toEqual({ ok: true, args: acceptArgs('0') });
    const decided = decide({ matchId: MATCH, answer: 'accept' });
    expect(decided.ok && decided.args.p_terms_version).toBe(VOLUNTEER_TERMS_VERSION);
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const who = await actors(stack, sut, w);
    const first = await seedProject(stack, sut.needs, w.email('ngo-first'), true);
    const second = await seedProject(stack, sut.needs, w.email('ngo-second'), true);
    const third = await seedProject(stack, sut.needs, w.email('ngo-third'), true);
    const vol = await volunteer(stack, sut.needs, w.email('volunteer'));

    const firstMatch = await invite(stack, who, first.projectId, vol.accountId);
    expect((await answer(stack, vol.bearer, { matchId: firstMatch, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION })).status).toBe(200);
    const secondMatch = await invite(stack, who, second.projectId, vol.accountId);
    const again = await answer(stack, vol.bearer, { matchId: secondMatch, answer: 'accept' });
    expect(again, JSON.stringify(again.json)).toMatchObject({ status: 200, json: { state: 'consented', termsSigned: false, changed: true } });
    expect(await termsRows(stack, vol.accountId)).toHaveLength(1);
    expect(await assignedVolunteer(stack, second.projectId)).toBe(vol.accountId);

    const older = await volunteer(stack, sut.needs, w.email('older-terms'));
    const sql = sqlClient(stack);
    try {
      await sql`insert into public.acknowledgments (account_id, kind, ip, text_version, signer_name)
        values (${older.accountId}::uuid, 'volunteer_terms', null, '0', 'older-terms')`;
    } finally { await sql.close(); }
    const olderMatch = await invite(stack, who, third.projectId, older.accountId);
    expect(await answer(stack, older.bearer, { matchId: olderMatch, answer: 'accept' })).toMatchObject({ status: 409, json: { kind: 'terms-required' } });
    expect(await assignedVolunteer(stack, third.projectId)).toBeNull();
    const agreed = await answer(stack, older.bearer, { matchId: olderMatch, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION });
    expect(agreed, JSON.stringify(agreed.json)).toMatchObject({ status: 200, json: { state: 'consented', termsSigned: true } });
    expect((await termsRows(stack, older.accountId)).map((row) => row.text_version)).toEqual(['0', VOLUNTEER_TERMS_VERSION]);
  },
  default: async () => { throw new AtPending('AT-007.13', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.16', 'a decline is recorded with time and reason', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(decide({ matchId: MATCH, answer: 'decline', reason: 'skills', note: '  not my stack  ' })).toEqual({
      ok: true,
      args: {
        p_account_id: VOLUNTEER, p_match_id: MATCH, p_answer: 'decline', p_terms_version: VOLUNTEER_TERMS_VERSION,
        p_agreed_terms_version: null, p_decline_reason: 'skills', p_decline_note: 'not my stack', p_ip: IP, p_notice: null,
      },
    });
    expect(decide({ matchId: MATCH, answer: 'decline', reason: 'no-time' })).toMatchObject({ ok: true, args: { p_decline_note: null } });
    expect(decide({ matchId: MATCH, answer: 'decline', reason: 'other', note: '😀'.repeat(300) })).toMatchObject({ ok: true });
    expect(decide({ matchId: MATCH, answer: 'decline', reason: 'other', note: '😀'.repeat(301) })).toMatchObject({ ok: false, kind: 'invalid-request' });
    for (const body of [
      { matchId: MATCH, answer: 'decline' },
      { matchId: MATCH, answer: 'decline', reason: 'bored' },
      { matchId: MATCH, answer: 'decline', reason: 'other' },
      { matchId: MATCH, answer: 'decline', reason: 'other', note: '   ' },
      { matchId: MATCH, answer: 'decline', reason: 'skills', note: 'x'.repeat(301) },
      { matchId: MATCH, answer: 'decline', reason: 'skills', note: 7 },
      { matchId: MATCH, answer: 'decline', reason: 'skills', agreedTermsVersion: '1' },
    ]) {
      expect(decide(body), JSON.stringify(body)).toMatchObject({ ok: false, kind: 'invalid-request', status: 400 });
    }
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const who = await actors(stack, sut, w);
    const { projectId, ngo, ngoBearer } = await seedProject(stack, sut.needs, w.email('ngo'), true);
    const vol = await volunteer(stack, sut.needs, w.email('volunteer'));
    const matchId = await invite(stack, who, projectId, vol.accountId);

    expect(await answer(stack, vol.bearer, { matchId, answer: 'decline', reason: 'other' })).toMatchObject({ status: 400, json: { kind: 'invalid-request' } });
    const declined = await answer(stack, vol.bearer, { matchId, answer: 'decline', reason: 'skills', note: 'Not my stack right now.' });
    expect(declined, JSON.stringify(declined.json)).toMatchObject({ status: 200, json: { ok: true, matchId, state: 'declined', termsSigned: false, changed: true } });
    const row = await matchRow(stack, matchId);
    expect(row).toMatchObject({ state: 'declined', decline_reason: 'skills', decline_note: 'Not my stack right now.' });
    expect(row.answered_at).not.toBeNull();
    expect(await assignedVolunteer(stack, projectId)).toBeNull();
    expect(await termsRows(stack, vol.accountId)).toHaveLength(0);
    expect(await noticesTo(stack, ngo.accountId), 'a decline told the NGO').toEqual([]);

    const late = await answer(stack, vol.bearer, { matchId, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION });
    expect(late).toMatchObject({ status: 409, json: { ok: false, kind: 'already-answered' } });
    expect(await assignedVolunteer(stack, projectId)).toBeNull();

    const ngoRead = await restGet(stack, `/volunteer_matches?project_id=eq.${projectId}&select=id`, ngoBearer);
    expect(ngoRead.status).toBe(200);
    expect(JSON.parse(ngoRead.text)).toEqual([]);
  },
  default: async () => { throw new AtPending('AT-007.16', 'sut-missing', 'The drill stack has not been configured.'); },
});
