import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { functionPost, restGet, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { assignedVolunteer, bearer, seedProject } from './_match.ts';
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

function acceptArgs(agreed: string | null) {
  return {
    p_account_id: VOLUNTEER, p_match_id: MATCH, p_answer: 'accept', p_terms_version: VOLUNTEER_TERMS_VERSION,
    p_agreed_terms_version: agreed, p_decline_reason: null, p_decline_note: null, p_ip: IP,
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
    const { projectId } = await seedProject(stack, sut.needs, w.email('ngo'), true);
    const vol = await volunteer(stack, sut.needs, w.email('volunteer'));
    const matchId = await invite(stack, who, projectId, vol.accountId);

    const refused = await answer(stack, vol.bearer, { matchId, answer: 'accept' });
    expect(refused).toMatchObject({ status: 409, json: { ok: false, kind: 'terms-required' } });
    expect((await matchRow(stack, matchId)).state).toBe('invited');
    expect(await termsRows(stack, vol.accountId)).toHaveLength(0);
    expect(await assignedVolunteer(stack, projectId)).toBeNull();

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
  },
  default: async () => { throw new AtPending('AT-007.12', 'sut-missing', 'The drill stack has not been configured.'); },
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
        p_agreed_terms_version: null, p_decline_reason: 'skills', p_decline_note: 'not my stack', p_ip: IP,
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
    const { projectId, ngoBearer } = await seedProject(stack, sut.needs, w.email('ngo'), true);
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

    const late = await answer(stack, vol.bearer, { matchId, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION });
    expect(late).toMatchObject({ status: 409, json: { ok: false, kind: 'already-answered' } });
    expect(await assignedVolunteer(stack, projectId)).toBeNull();

    const ngoRead = await restGet(stack, `/volunteer_matches?project_id=eq.${projectId}&select=id`, ngoBearer);
    expect(ngoRead.status).toBe(200);
    expect(JSON.parse(ngoRead.text)).toEqual([]);
  },
  default: async () => { throw new AtPending('AT-007.16', 'sut-missing', 'The drill stack has not been configured.'); },
});
