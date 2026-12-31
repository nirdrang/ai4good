import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { functionPost, restGet, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { assignedVolunteer, bearer, seedProject } from './_match.ts';
import type { AccountType } from '../../../../supabase/functions/_shared/accounts.ts';
import { decideVolunteerMatch, volunteerIdField, type VolunteerMatchArgs } from '../../../../supabase/functions/_shared/volunteer-match.ts';
import {
  WRITE_ROUTES,
  writePipeline,
  type AccountWriteRouteInput,
  type RouteStanding,
  type WriteRouteSpec,
  type WriteStanding,
} from '../../../../supabase/functions/_shared/write-routes.ts';

const ADMIN = '0f1d6a2e-6d1c-4a3b-9a7e-2c5b8d4f1a90';
const PROJECT = '3b8e1f62-2c4d-4e7a-9f10-5a6b7c8d9e01';
const VOLUNTEER = '7c2d9e41-8a3b-4c5d-8e6f-1a2b3c4d5e6f';
const SPEC: WriteRouteSpec<VolunteerMatchArgs, AccountWriteRouteInput> = {
  name: 'match-volunteer', subject: volunteerIdField, decide: decideVolunteerMatch,
};

function standing(callerType: AccountType, subjectType: AccountType | null = 'volunteer'): WriteStanding {
  return {
    kind: 'account', accountType: callerType, lifecycle: 'active', orgRole: null, orgExists: false, orgSeatAccountId: null,
    subject: subjectType === null ? null : { accountType: subjectType, lifecycle: 'active' },
  };
}

function decide(callerType: AccountType, subjectType: AccountType | null = 'volunteer') {
  const body = { projectId: PROJECT, volunteerId: VOLUNTEER, reason: 'pilot match' };
  return writePipeline(SPEC, {
    caller: { id: ADMIN, githubHandle: null, githubUserId: null, emailVerified: true },
    standing: standing(callerType, subjectType), body, target: null, subject: VOLUNTEER, ip: null,
  });
}

function matchingRoutes() {
  return Object.entries(WRITE_ROUTES).filter(([name, route]) => /match/.test(name) || (route.surface.kind === 'edge' && /match/.test(route.surface.rpc)));
}

function admitsNgo(standing: RouteStanding): boolean {
  return standing.kind === 'account-required' && standing.admits.includes('ngo');
}

async function matchRows(stack: Stack, projectId: string) {
  const sql = sqlClient(stack);
  try {
    return await sql`select volunteer_id, state, matched_by, reason from public.volunteer_matches where project_id = ${projectId}::uuid` as
      { volunteer_id: string; state: string; matched_by: string; reason: string }[];
  } finally { await sql.close(); }
}

async function matchDeliveries(stack: Stack, volunteerId: string) {
  const sql = sqlClient(stack);
  try {
    return [...await sql`select channel, event, role, recipient_address as address, payload, subject, body, to_jsonb(d)::text as row
      from public.notification_deliveries d where recipient_id = ${volunteerId}::uuid order by channel` as
      { channel: string; event: string; role: string; address: string; payload: Record<string, unknown>; subject: string; body: string; row: string }[]];
  } finally { await sql.close(); }
}

atTest('AT-007.09', 'the founder makes a binding invited match the NGO cannot approve or decline', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(decide('platform_admin')).toEqual({ ok: true, args: {
      p_account_id: ADMIN, p_project_id: PROJECT, p_volunteer_id: VOLUNTEER, p_reason: 'pilot match',
      p_notice: {
        channels: ['email', 'inapp'],
        copy: {
          subject: 'A project match is ready for your consent',
          body: 'A project match is ready. Read the brief. You accept or decline on the invitation page, which shows the date to answer by.',
        },
        payload: { consentCta: 'Read the brief. You accept or decline on the invitation page, which shows the date to answer by.' },
      },
    } });
    expect(decide('ngo')).toMatchObject({ ok: false, kind: 'not-a-platform-admin', status: 403 });
    const routes = matchingRoutes();
    expect(routes.map(([name]) => name)).toEqual(['match-volunteer', 'answer-match']);
    expect(WRITE_ROUTES['match-volunteer'].standing).toEqual({ kind: 'account-required', admits: ['platform_admin'] });
    for (const [, route] of routes) expect(admitsNgo(route.standing)).toBe(false);
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const adminEmail = w.email('admin');
    await sut.organizations.provisionPlatformAdmin(adminEmail);
    const adminBearer = await bearer(stack, adminEmail);
    const { projectId, ngoBearer } = await seedProject(stack, sut.needs, w.email('ngo'), true);
    const volunteerEmail = w.email('volunteer');
    const volunteer = await sut.needs.provisionVolunteer(volunteerEmail);
    const volunteerBearer = await bearer(stack, volunteerEmail);
    const body = { projectId, volunteerId: volunteer.accountId, reason: 'pilot match by the founder' };

    const made = await functionPost(stack, 'match-volunteer', body, adminBearer);
    expect(made, JSON.stringify(made.json)).toMatchObject({ status: 200, json: { ok: true, projectId, volunteerId: volunteer.accountId, state: 'invited', changed: true } });
    const again = await functionPost(stack, 'match-volunteer', body, adminBearer);
    expect(again.json).toMatchObject({ ok: true, matchId: made.json.matchId, state: 'invited', changed: false });

    const rows = await matchRows(stack, projectId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ volunteer_id: volunteer.accountId, state: 'invited', reason: 'pilot match by the founder' });
    expect(await assignedVolunteer(stack, projectId)).toBeNull();

    const ngoRead = await restGet(stack, `/volunteer_matches?project_id=eq.${projectId}&select=id`, ngoBearer);
    expect(ngoRead.status).toBe(200);
    expect(JSON.parse(ngoRead.text)).toEqual([]);
    const adminRead = await restGet(stack, `/volunteer_matches?project_id=eq.${projectId}&select=id`, adminBearer);
    expect(JSON.parse(adminRead.text)).toEqual([{ id: made.json.matchId }]);
    const volunteerRead = await restGet(stack, `/volunteer_matches?project_id=eq.${projectId}&select=id`, volunteerBearer);
    expect(JSON.parse(volunteerRead.text)).toEqual([{ id: made.json.matchId }]);

    for (const [, route] of matchingRoutes()) expect(admitsNgo(route.standing)).toBe(false);
    const ngoMatch = await functionPost(stack, 'match-volunteer', body, ngoBearer);
    expect(ngoMatch).toMatchObject({ status: 403, json: { ok: false, kind: 'not-a-platform-admin' } });

    const uncredited = await seedProject(stack, sut.needs, w.email('ngo-uncredited'), true, false);
    const refused = await functionPost(stack, 'match-volunteer', { ...body, projectId: uncredited.projectId }, adminBearer);
    expect(refused).toMatchObject({ status: 409, json: { ok: false, kind: 'no-project-credit' } });
    expect(await matchRows(stack, uncredited.projectId)).toHaveLength(0);

    const consentCta = 'Read the brief. You accept or decline on the invitation page, which shows the date to answer by.';
    const payload = { consentCta, matchId: made.json.matchId };
    const events = (await sut.organizations.notificationEvents({ recipientId: volunteer.accountId }))
      .map(({ type, actorAccountId, payload, recipients }) => ({ type, actorAccountId, payload, recipients }));
    expect(events, 'one match queues one event, and the repeat and the refusals queue none').toEqual([{
      type: 'match.created', actorAccountId: rows[0]!.matched_by, payload,
      recipients: [{ role: 'volunteer', recipientId: volunteer.accountId, channels: ['email', 'inapp'] }],
    }]);
    const deliveries = await matchDeliveries(stack, volunteer.accountId);
    const queued = {
      event: 'match.created', role: 'volunteer', address: volunteerEmail, payload,
      subject: 'A project match is ready for your consent', body: `A project match is ready. ${consentCta}`,
    };
    expect(deliveries.map(({ row: _row, ...delivery }) => delivery)).toEqual([{ channel: 'email', ...queued }, { channel: 'inapp', ...queued }]);
    expect(JSON.stringify([events, deliveries]), 'the notice carries the match reason').not.toContain('pilot match by the founder');
  },
  default: async () => { throw new AtPending('AT-007.09', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.10', 'non-admins, unlinked volunteers and unconfirmed briefs are refused', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(decide('ngo')).toMatchObject({ ok: false, kind: 'not-a-platform-admin', status: 403 });
    expect(decide('volunteer')).toMatchObject({ ok: false, kind: 'not-a-platform-admin', status: 403 });
    expect(decide('platform_admin', null)).toMatchObject({ ok: false, kind: 'not-a-volunteer' });
    expect(decide('platform_admin', 'ngo')).toMatchObject({ ok: false, kind: 'not-a-volunteer' });
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const adminEmail = w.email('admin');
    await sut.organizations.provisionPlatformAdmin(adminEmail);
    const adminBearer = await bearer(stack, adminEmail);
    const confirmed = await seedProject(stack, sut.needs, w.email('ngo-confirmed'), true);
    const unconfirmed = await seedProject(stack, sut.needs, w.email('ngo-unconfirmed'), false);
    const linkedEmail = w.email('linked');
    const linked = await sut.needs.provisionVolunteer(linkedEmail);
    const unlinked = await sut.needs.provisionVolunteer(w.email('unlinked'));
    const unreachable = await sut.needs.provisionVolunteer(w.email('unreachable'));
    const sql = sqlClient(stack);
    try {
      await sql`delete from public.volunteer_profiles where account_id = ${unlinked.accountId}::uuid`;
      await sql`update auth.users set email = null where id = ${unreachable.accountId}::uuid`;
    } finally { await sql.close(); }
    const match = (projectId: string, volunteerId: string, callerBearer: string) =>
      functionPost(stack, 'match-volunteer', { projectId, volunteerId, reason: 'pilot match' }, callerBearer);

    expect(await match(confirmed.projectId, linked.accountId, confirmed.ngoBearer)).toMatchObject({ status: 403, json: { kind: 'not-a-platform-admin' } });
    expect(await match(confirmed.projectId, linked.accountId, await bearer(stack, linkedEmail))).toMatchObject({ status: 403, json: { kind: 'not-a-platform-admin' } });
    expect(await match(confirmed.projectId, unlinked.accountId, adminBearer)).toMatchObject({ status: 409, json: { kind: 'volunteer-not-linked' } });
    expect(await match(confirmed.projectId, unreachable.accountId, adminBearer)).toMatchObject({ status: 409, json: { ok: false, kind: 'refused', reason: expect.stringContaining('no email address') } });
    expect(await match(unconfirmed.projectId, linked.accountId, adminBearer)).toMatchObject({ status: 409, json: { kind: 'not-confirmed' } });
    expect(await match(confirmed.projectId, confirmed.ngo.accountId, adminBearer)).toMatchObject({ status: 409, json: { kind: 'not-a-volunteer' } });

    expect(await matchRows(stack, confirmed.projectId)).toHaveLength(0);
    expect(await matchRows(stack, unconfirmed.projectId)).toHaveLength(0);
  },
  default: async () => { throw new AtPending('AT-007.10', 'sut-missing', 'The drill stack has not been configured.'); },
});
