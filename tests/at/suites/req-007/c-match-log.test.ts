import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { authPost, functionPost, functionPostRaw, restGet, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { matchLogAnswer } from '../../../../supabase/functions/_shared/match-log.ts';
import type { NeedsSut } from '../req-003/_contract.ts';

const PASSWORD = 'correct horse battery staple';
const UNBUILT_KINDS = 'consented, declined, expired and released have no producer yet: consent and decline wait for the consent gate, expiry for the invitation wiring, release for the release requirement.';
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
  return { stack, adminBearer, ngoBearer, volunteerBearer, projectId, volunteerId: volunteer.accountId, matchId: String(made.json.matchId), reason, before, after };
}

atTest('AT-007.17', 'the admin reads every match event in the log', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(matchLogAnswer({ ok: true, value: [EVENT] })).toEqual({ status: 200, body: { ok: true, events: [EVENT] } });
    throw new AtPending('AT-007.17', 'sut-missing', `The log carries the invitation. ${UNBUILT_KINDS}`);
  },
  integration: async ({ open }) => {
    const world = await matchedWorld(open);
    const replay = await functionPost(world.stack, 'match-volunteer', { projectId: world.projectId, volunteerId: world.volunteerId, reason: world.reason }, world.adminBearer);
    expect(replay.json).toMatchObject({ ok: true, changed: false });

    const log = await functionPost(world.stack, 'match-log', {}, world.adminBearer);
    expect(log.status, JSON.stringify(log.json)).toBe(200);
    const events = (log.json.events as Record<string, unknown>[]).filter((event) => event.match_id === world.matchId);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ kind: 'invited', reason: world.reason, project_id: world.projectId, volunteer_id: world.volunteerId });
    const occurredAt = Date.parse(String(events[0]!.occurred_at));
    expect(occurredAt).toBeGreaterThanOrEqual(world.before - 5_000);
    expect(occurredAt).toBeLessThanOrEqual(world.after + 5_000);
    throw new AtPending('AT-007.17', 'sut-missing', `The log carries the invitation. ${UNBUILT_KINDS}`);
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
