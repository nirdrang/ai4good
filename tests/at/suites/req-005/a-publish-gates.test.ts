import { expect } from 'vitest';
import { ngoOnlyActionAllowed } from '../../../../supabase/functions/_shared/accounts.ts';
import { orgAdminActionAllowed } from '../../../../supabase/functions/_shared/memberships.ts';
import { BRIEF_REASONS } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import type { AtHarness } from '../../harness/contracts.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { sqlClient, stackFromEnv } from '../../harness/live-stack.ts';
import { TIER } from '../../harness/registry.ts';
import type { NgoActor } from '../req-003/_contract.ts';
import { agreeKeyTopics } from '../req-004/_brief.ts';
import type { DiscoverySut } from '../req-004/_contract.ts';
import { discoveryScreens } from '../req-004/_screen.ts';
import { atTest } from './_bind.ts';

const withDiscovery = discoveryScreens();

const NEED = {
  title: 'Shelter bed board',
  description: 'Our shelter houses people overnight. Coordinators need to see which shelter beds are free tonight.',
};

async function confirmedProject(sut: DiscoverySut, h: Pick<AtHarness, 'vendors'>, ngo: NgoActor): Promise<string> {
  const { projectId } = await sut.startDiscoveryNeed(ngo.session, ngo.organizationId, NEED);
  if (TIER === 'integration') {
    const sql = sqlClient(stackFromEnv());
    try {
      await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
        values (${projectId}::uuid, 1, ${JSON.stringify(testOpening(NEED.description).document)}::text::jsonb, ${ngo.accountId}::uuid)`;
      await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
        values (${projectId}::uuid, 1, ${ngo.accountId}::uuid, 'Dana Okonkwo', clock_timestamp(), '[]'::jsonb)`;
    } finally { await sql.close(); }
    return projectId;
  }
  h.vendors.anthropic.script([{ kind: 'tool', name: 'reply', usage: { inputTokens: 1600, outputTokens: 80 },
    input: { text: 'Recorded.', questions: [], agreed: [], openQuestions: [], causeLabels: [] } }]);
  expect(await sut.sendMessage(ngo.session, { organizationId: ngo.organizationId, projectId, message: NEED.description })).toMatchObject({ ok: true });
  const brief = await agreeKeyTopics(sut, ngo.session, ngo.organizationId, projectId);
  expect(await sut.briefAction(ngo.session, { organizationId: ngo.organizationId, projectId, action: 'finish', revision: brief.revision,
    acks: { reviewed: true, openGaps: true, data: true } })).toMatchObject({ ok: true });
  return projectId;
}

async function vet(sut: DiscoverySut, email: string, organizationId: string): Promise<void> {
  await sut.vetOrganizationAsAdmin(await sut.provisionPlatformAdmin(email), organizationId);
}

async function projectState(sut: DiscoverySut, ngo: NgoActor, projectId: string) {
  const read = await sut.readConversation(ngo.session, projectId);
  if (!read.ok) throw new Error(`the owner could not read the planning chat: ${read.answer.status} ${read.answer.body}`);
  const need = await sut.readNeed(ngo.session, projectId);
  return {
    revision: read.value.brief?.revision ?? null,
    published: read.value.published?.revision ?? null,
    stage: need.ok ? need.value.need.stage : need.answer.status,
    funding: await sut.projectFundingAsOperator(projectId),
  };
}

function refusalReason(decision: { ok: true } | { ok: false; reason: string }): string {
  if (decision.ok) throw new Error('expected a refusal');
  return decision.reason;
}

function publish(sut: DiscoverySut, session: NgoActor['session'] | null, organizationId: string, projectId: string, revision: number) {
  return sut.briefAction(session, { organizationId, projectId, action: 'publish', revision });
}

atTest('AT-005.07', 'an unvetted NGO cannot publish', { surface: 'ui', timeoutMs: { loop: 180_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const { w, sut, h } = await ctx.open();
    const discovery = sut.discovery;
    const ngo = await discovery.provisionNgo(w.email('unvetted'), { emailVerified: true });
    const projectId = await confirmedProject(discovery, h, ngo);
    const before = await projectState(discovery, ngo, projectId);
    expect(before.published, 'nothing is published before the attempt').toBeNull();

    expect(await publish(discovery, ngo.session, ngo.organizationId, projectId, before.revision!)).toEqual({
      ok: false, status: 409, kind: 'not-vetted', reason: BRIEF_REASONS.notVetted,
    });
    expect(await projectState(discovery, ngo, projectId), 'the refused publish changes nothing').toEqual(before);

    await withDiscovery({ open: async () => ({ ...(await ctx.open()), sut: discovery }) }, { scenario: 'confirmed-unvetted', viewport: 'phone' }, async (screen) => {
      await screen.status.findVolunteer();
      expect(await screen.status.publishRefused(), 'Publish brief says the organisation must be vetted first').toBe(BRIEF_REASONS.notVetted);
      expect(await screen.status.has('published'), 'the screen never shows the brief as published').toBe(false);
      if (screen.backend) expect((await screen.backend.read()).published, 'the server holds no publication').toBeFalsy();
    });
  },
});

atTest('AT-005.20', 'only the owning NGO publishes', {
  default: async ({ open }) => {
    const { w, sut, h } = await open();
    const discovery = sut.discovery;
    const owner = await discovery.provisionNgo(w.email('owner'), { emailVerified: true });
    await vet(discovery, w.email('admin'), owner.organizationId);
    const projectId = await confirmedProject(discovery, h, owner);
    const other = await discovery.provisionNgo(w.email('other'), { emailVerified: true });
    await vet(discovery, w.email('admin-2'), other.organizationId);
    const volunteer = await discovery.provisionVolunteer(w.email('volunteer'));
    const before = await projectState(discovery, owner, projectId);
    expect(before.published, 'nothing is published before the attempts').toBeNull();
    const revision = before.revision!;

    const attempts = {
      otherNgoNamingTheOwner: await publish(discovery, other.session, owner.organizationId, projectId, revision),
      otherNgoNamingItself: await publish(discovery, other.session, other.organizationId, projectId, revision),
      volunteer: await publish(discovery, volunteer, owner.organizationId, projectId, revision),
      visitor: await publish(discovery, null, owner.organizationId, projectId, revision),
    };
    expect(attempts).toEqual({
      otherNgoNamingTheOwner: { ok: false, status: 403, kind: 'not-a-member', reason: refusalReason(orgAdminActionAllowed(null)) },
      otherNgoNamingItself: { ok: false, status: 409, kind: 'invalid-request', reason: 'Discovery has no brief yet.' },
      volunteer: { ok: false, status: 403, kind: 'not-an-ngo-account', reason: refusalReason(ngoOnlyActionAllowed('volunteer')) },
      visitor: { ok: false, status: 401, kind: 'unauthenticated', reason: 'authenticate before calling discovery-brief' },
    });
    expect(await projectState(discovery, owner, projectId), 'no refused attempt changes the project').toEqual(before);

    expect(await publish(discovery, owner.session, owner.organizationId, projectId, revision), 'the owner can publish the same project')
      .toMatchObject({ ok: true, published: { revision } });
  },
});

atTest('AT-005.08', 'publishing needs no credit deposit', {
  default: async ({ open }) => {
    const { w, sut, h } = await open();
    const discovery = sut.discovery;
    const ngo = await discovery.provisionNgo(w.email('no-credit'), { emailVerified: true });
    await vet(discovery, w.email('admin'), ngo.organizationId);
    const projectId = await confirmedProject(discovery, h, ngo);
    expect((await discovery.projectFundingAsOperator(projectId)).fuelMicros, 'the project holds no credit').toBe(0);
    const before = await projectState(discovery, ngo, projectId);
    const allowanceBefore = await discovery.readAllowance(ngo.session, ngo.organizationId);
    expect(allowanceBefore.ok, 'the owner can read the daily allowance').toBe(true);

    expect(await publish(discovery, ngo.session, ngo.organizationId, projectId, before.revision!))
      .toMatchObject({ ok: true, published: { revision: before.revision } });
    expect(await projectState(discovery, ngo, projectId)).toEqual({ ...before, published: before.revision });
    expect((await discovery.projectFundingAsOperator(projectId)).fuelMicros, 'publishing takes no credit').toBe(0);
    expect(await discovery.readAllowance(ngo.session, ngo.organizationId), 'publishing spends none of the daily allowance').toEqual(allowanceBefore);
  },
});
