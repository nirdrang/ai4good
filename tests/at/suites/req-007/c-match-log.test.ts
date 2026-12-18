import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { authPost, functionPost, functionPostRaw, restGet, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { matchLogAnswer } from '../../../../supabase/functions/_shared/match-log.ts';
import { VOLUNTEER_TERMS_VERSION } from '../../../../supabase/functions/_shared/volunteer-answer.ts';
import type { NeedsSut } from '../req-003/_contract.ts';

const PASSWORD = 'correct horse battery staple';
const UNBUILT_KINDS = 'expired and released have no producer yet: expiry waits for the invitation wiring, release for the release requirement.';
const EVENT = {
  match_id: '3b8e1f62-2c4d-4e7a-9f10-5a6b7c8d9e01', project_id: '7c2d9e41-8a3b-4c5d-8e6f-1a2b3c4d5e6f',
  volunteer_id: '0f1d6a2e-6d1c-4a3b-9a7e-2c5b8d4f1a90', kind: 'invited', reason: 'pilot match',
  actor_id: '0f1d6a2e-6d1c-4a3b-9a7e-2c5b8d4f1a91', occurred_at: '2026-12-17T07:00:00+00:00',
};

async function bearer(stack: Stack, email: string): Promise<string> {
  const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password: PASSWORD });
  if (login.status !== 200) throw new Error(`signing ${email} in answered ${login.status}`);
  return String(login.json.access_token);
}

async function seedConfirmedProject(stack: Stack, needs: NeedsSut, email: string) {
  const ngo = await needs.provisionNgo(email, { emailVerified: true });
  const started = await needs.startNeed(ngo.session, { organizationId: ngo.organizationId, title: 'Kitchen volunteer rota', description: 'Coordinate volunteers across three community kitchens.' });
  if (!started.ok) throw new Error(started.reason);
  const projectId = started.need.projectId;
  const sql = sqlClient(stack);
  try {
    const document = JSON.stringify(testOpening(started.need.description!).document);
    await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      values (${projectId}::uuid, 1, ${document}::text::jsonb, ${ngo.accountId}::uuid)`;
    await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
      values (${projectId}::uuid, 1, ${ngo.accountId}::uuid, 'Maya Levi', clock_timestamp(), '[]'::jsonb)`;
  } finally { await sql.close(); }
  return { projectId, ngoBearer: await bearer(stack, email) };
}

async function matchedWorld(open: () => Promise<{ w: { email(label: string): string }; sut: { needs: NeedsSut; organizations: { provisionPlatformAdmin(email: string): Promise<unknown> } } }>) {
  const { w, sut } = await open();
  const stack = stackFromEnv();
  const adminEmail = w.email('admin');
  await sut.organizations.provisionPlatformAdmin(adminEmail);
  const adminBearer = await bearer(stack, adminEmail);
  const { projectId, ngoBearer } = await seedConfirmedProject(stack, sut.needs, w.email('ngo'));
  const volunteerEmail = w.email('volunteer');
  const volunteer = await sut.needs.provisionVolunteer(volunteerEmail);
  const volunteerBearer = await bearer(stack, volunteerEmail);
  const reason = 'pilot match by the founder';
  const before = Date.now();
  const made = await functionPost(stack, 'match-volunteer', { projectId, volunteerId: volunteer.accountId, reason }, adminBearer);
  const after = Date.now();
  expect(made, JSON.stringify(made.json)).toMatchObject({ status: 200, json: { ok: true, changed: true } });
  return { w, sut, stack, adminBearer, ngoBearer, volunteerBearer, projectId, volunteerId: volunteer.accountId, matchId: String(made.json.matchId), reason, before, after };
}

atTest('AT-007.17', 'the admin reads every match event in the log', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(matchLogAnswer({ ok: true, value: [EVENT] })).toEqual({ status: 200, body: { ok: true, events: [EVENT] } });
    throw new AtPending('AT-007.17', 'sut-missing', `The log carries invitation, consent and decline. ${UNBUILT_KINDS}`);
  },
  integration: async ({ open }) => {
    const world = await matchedWorld(open);
    const replay = await functionPost(world.stack, 'match-volunteer', { projectId: world.projectId, volunteerId: world.volunteerId, reason: world.reason }, world.adminBearer);
    expect(replay.json).toMatchObject({ ok: true, changed: false });
    const accepted = await functionPost(world.stack, 'answer-match', { matchId: world.matchId, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION }, world.volunteerBearer);
    expect(accepted.status, JSON.stringify(accepted.json)).toBe(200);

    const { w, sut } = world;
    const second = await seedConfirmedProject(world.stack, sut.needs, w.email('ngo-2'));
    const declinerEmail = w.email('volunteer-2');
    const decliner = await sut.needs.provisionVolunteer(declinerEmail);
    const declinerBearer = await bearer(world.stack, declinerEmail);
    const invited = await functionPost(world.stack, 'match-volunteer', { projectId: second.projectId, volunteerId: decliner.accountId, reason: 'second pilot match' }, world.adminBearer);
    const declinedMatch = String(invited.json.matchId);
    const declined = await functionPost(world.stack, 'answer-match', { matchId: declinedMatch, answer: 'decline', reason: 'skills', note: 'not my stack' }, declinerBearer);
    expect(declined.status, JSON.stringify(declined.json)).toBe(200);

    const log = await functionPost(world.stack, 'match-log', {}, world.adminBearer);
    expect(log.status, JSON.stringify(log.json)).toBe(200);
    const events = log.json.events as Record<string, unknown>[];
    const first = events.filter((event) => event.match_id === world.matchId);
    expect(first.map((event) => event.kind).sort()).toEqual(['consented', 'invited']);
    expect(first.find((event) => event.kind === 'invited')).toMatchObject({ reason: world.reason, project_id: world.projectId, volunteer_id: world.volunteerId });
    expect(first.find((event) => event.kind === 'consented')).toMatchObject({ actor_id: world.volunteerId });
    const invitedAt = Date.parse(String(first.find((event) => event.kind === 'invited')!.occurred_at));
    expect(invitedAt).toBeGreaterThanOrEqual(world.before - 5_000);
    expect(invitedAt).toBeLessThanOrEqual(world.after + 5_000);
    const secondEvents = events.filter((event) => event.match_id === declinedMatch);
    expect(secondEvents.map((event) => event.kind).sort()).toEqual(['declined', 'invited']);
    expect(secondEvents.find((event) => event.kind === 'declined')).toMatchObject({ reason: 'skills: not my stack', actor_id: decliner.accountId });
    for (const event of [...first, ...secondEvents]) expect(Number.isNaN(Date.parse(String(event.occurred_at)))).toBe(false);
    throw new AtPending('AT-007.17', 'sut-missing', `The log carries invitation, consent and decline. ${UNBUILT_KINDS}`);
  },
  default: async () => { throw new AtPending('AT-007.17', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.18', 'the match log is denied to everyone but the admin', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    const refused = matchLogAnswer({ ok: false, message: 'match_log refuses', details: 'not-a-platform-admin', code: '42501' });
    expect(refused).toEqual({ status: 403, body: { ok: false, kind: 'not-a-platform-admin', reason: 'match_log refuses' } });
    expect(refused.body).not.toHaveProperty('events');
    expect(() => matchLogAnswer({ ok: false, message: 'boom', details: null, code: 'XX000' })).toThrow('boom');
  },
  integration: async ({ open }) => {
    const world = await matchedWorld(open);

    const admin = await functionPost(world.stack, 'match-log', {}, world.adminBearer);
    expect(admin.status, JSON.stringify(admin.json)).toBe(200);
    expect(JSON.stringify(admin.json)).toContain(world.matchId);

    const callers = [
      { who: 'ngo', bearer: world.ngoBearer as string | null, status: 403 },
      { who: 'volunteer', bearer: world.volunteerBearer as string | null, status: 403 },
      { who: 'unauthenticated', bearer: null, status: 401 },
    ];
    for (const caller of callers) {
      const answer = await functionPostRaw(world.stack, 'match-log', {}, caller.bearer);
      expect(answer.status, `${caller.who}: ${answer.text}`).toBe(caller.status);
      expect(JSON.parse(answer.text), caller.who).not.toHaveProperty('events');
      expect(answer.text, caller.who).not.toContain(world.matchId);
      expect(answer.text, caller.who).not.toContain(world.reason);

      const direct = await restGet(world.stack, '/volunteer_match_events?select=*', caller.bearer);
      expect(direct.status, `${caller.who}: ${direct.text}`).not.toBe(200);
      expect(direct.text, caller.who).not.toContain(world.matchId);
      expect(direct.text, caller.who).not.toContain(world.reason);
    }
  },
  default: async () => { throw new AtPending('AT-007.18', 'sut-missing', 'The drill stack has not been configured.'); },
});
