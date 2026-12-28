import { decideDiscoveryBrief, prepareDiscoveryBrief, renderDiscoveryBrief } from '../../../../supabase/functions/_shared/discovery-brief-write.ts';
import type { Confirmation } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import { BRIEF_REASONS, briefVersionFrom, notSureNote, requiredAgreement, type BriefDocument, type BriefVersion } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import { dailyAllowanceExhaustedReason } from '../../../../supabase/functions/_shared/discovery-allowance.ts';
import { createFixtureAdapter as createNeedsAdapter } from '../req-003/_fixture.ts';
import { reserveSettings,
  DISCOVERY_MESSAGE_MAX_CHARS, DISCOVERY_REQUEST_SETTINGS, DISCOVERY_TURN_DEADLINE_SECONDS } from '../../../../supabase/functions/_shared/discovery-metering.ts';
import { decideDiscoveryMessage, discoveryPrepare, discoveryAct, conversationAnswer, turnViewFromSql, renderDiscoveryMessage,
  contextMessagesFrom, discoveryDecline,
  type CallerReads, type DiscoveryReserveArgs, type DiscoverySettleArgs, type DiscoveryTurnSqlRow } from '../../../../supabase/functions/_shared/discovery-turn.ts';
import { canonicalLabel } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import { organizationDashboard } from '../../../../supabase/functions/_shared/tenant-reads.ts';
import { organizationIdField, writePipeline } from '../../../../supabase/functions/_shared/write-routes.ts';
import { decideOrganizationDiscovery, renderDiscoverySwitch } from '../../../../supabase/functions/_shared/discovery-switch.ts';
import { discoveryMessageAllowed } from '../../../../supabase/functions/_shared/verification.ts';
import type { AnthropicMessagesPort } from '../../harness/contracts.ts';
import { DISCOVERY_SKILLS } from '../../../../supabase/functions/_shared/discovery-skills/index.ts';
import type { DeclineRecord, DiscoverySut, Session, OperatorReserveOutcome, DiscoveryMessageOutcome, DiscoverySwitchAuditRow } from './_contract.ts';

export const requirement = 'req-004' as const;
export const VETTING_EVIDENCE = {
  action: 'vet', organizationName: 'Riverside Shelter', publicReferenceUrl: 'https://example.org/riverside',
  contactName: 'Dana Okonkwo', contactTitle: 'Executive Director',
  authorityAttestation: 'The named contact attests they have authority to bind the organisation.',
  evidenceType: 'organization_website', note: 'The website and named contact match the organisation.',
} as const;
const SEND_SPEC = { name: 'discovery-message', target: organizationIdField, decide: decideDiscoveryMessage } as const;
const SWITCH_SPEC = { name: 'set-organization-discovery', target: organizationIdField, decide: decideOrganizationDiscovery } as const;
const BRIEF_SPEC = { name: 'discovery-brief', target: organizationIdField, decide: decideDiscoveryBrief } as const;
export function createFixtureAdapter(opts: Parameters<typeof createNeedsAdapter>[0] & { vendors: { anthropic: AnthropicMessagesPort } }) {
  const inner = createNeedsAdapter(opts);
  const needs = inner.sut.needs;
  const organizations = inner.organizations;
  const accounts = inner.accounts;
  const actors = new Map<string, { session: Session; organizationId: string | null; role: 'admin' | 'member'; type: 'ngo' | 'volunteer' | 'platform_admin'; emailVerified: boolean }>();
  const turns = new Map<string, DiscoveryTurnSqlRow[]>();
  const confirmations = new Map<string, Map<number, Confirmation>>();
  const briefs = new Map<string, BriefVersion>();
  const history = new Map<string, Map<number, BriefDocument>>();
  const publications = new Map<string, Map<number, string>>();
  const keepBrief = (projectId: string, version: BriefVersion) => {
    briefs.set(projectId, version);
    history.set(projectId, (history.get(projectId) ?? new Map()).set(version.revision, version.document));
  };
  const vocabulary = new Map<string, { label: string; firstProjectId: string | null }>();
  const needCauseLabels = new Map<string, string[]>();
  const funding = new Map<string, { fundedAt: string | null; fuelMicros: number }>();
  const switches = new Map<string, { disabledAt: string; disabledBy: string; reason: string }>();
  const switchAudits: DiscoverySwitchAuditRow[] = [];
  const notificationRows: { event: string; payload: Record<string, unknown> }[] = [];
  const declines = new Map<string, DeclineRecord>();
  const opsItems: { kind: string; detail: Record<string, unknown> }[] = [];
  const projectsByOrg = new Map<string, { id: string; name: string }[]>();
  const skills = DISCOVERY_SKILLS;
  const now = () => new Date(opts.clock.now()).toISOString();
  const sqlAllowance = (allowance: { organizationId: string; utcDay: string; vetted: boolean; dailyGrant: number; spentToday: number; remaining: number }) => ({
    organization_id: allowance.organizationId, utc_day: allowance.utcDay, vetted: allowance.vetted,
    daily_grant: allowance.dailyGrant, spent_today: allowance.spentToday, remaining: allowance.remaining,
  });
  const usageOf = async (session: Session, org: string, project: string) => {
    const read = await organizations.readAllowance(session, org);
    if (!read.ok) throw new Error(read.reason);
    const fuelTurns = (turns.get(project) ?? []).filter((row) => row.billing === 'fuel');
    const reserved = fuelTurns.filter((row) => row.status === 'open').reduce((sum, row) => sum + row.reserved_micros, 0);
    const spentToday = fuelTurns.filter((row) => row.status === 'settled' && row.utc_day === read.allowance.utcDay)
      .reduce((sum, row) => sum + (row.actual_micros ?? 0), 0);
    return { daily_left: read.allowance.remaining, daily_grant: read.allowance.dailyGrant,
      available_micros: (funding.get(project)?.fuelMicros ?? 0) - reserved, reserved_micros: reserved, allocation_micros: 0,
      settled_micros: 0, hold_micros: 100000, spent_today_micros: spentToday, next_reply: read.allowance.remaining > 0 ? 'free' : 'unavailable',
      next_reset_at: new Date(Date.parse(read.allowance.utcDay) + 86400000).toISOString() };
  };
  const refuse = (kind: Parameters<typeof import('../../../../supabase/functions/_shared/write-routes.ts').refuseWrite>[0], reason: string) =>
    ({ ok: false as const, kind, status: 409, reason });
  const reserve = async (args: DiscoveryReserveArgs): Promise<OperatorReserveOutcome> => {
    const actor = [...actors.values()].find((a) => a.session.accountId === args.p_account_id);
    if (!actor || actor.organizationId !== args.p_organization_id) return refuse('not-a-member', 'the caller holds no membership');
    if (actor.role !== 'admin') return refuse('not-an-admin', 'only the organisation admin may send');
    const switched = switches.get(args.p_organization_id);
    if (switched !== undefined) {
      return refuse('discovery-disabled', `a platform admin switched Discovery off for this organisation — ${switched.reason}`);
    }
    const email = discoveryMessageAllowed({ emailVerified: actor.emailVerified });
    if (!email.ok) return refuse('email-unverified', email.reason);
    const need = await needs.needRow(args.p_project_id);
    if (!need || need.organizationId !== args.p_organization_id) return refuse('no-such-project', 'no such project');
    if (need.stage !== 'discovery_in_progress') return refuse('need-not-in-discovery', 'the need is not in Discovery');
    const rows = turns.get(need.projectId) ?? [];
    const open = rows.find((row) => row.status === 'open');
    if (open && opts.clock.now() - Date.parse(open.opened_at) < DISCOVERY_TURN_DEADLINE_SECONDS * 1000) {
      return refuse('turn-in-flight', 'a Discovery turn is in flight');
    }
    const settled = rows.filter((row) => row.status === 'settled');
    const message = args.p_message.trim();
    const live = (row: DiscoveryTurnSqlRow) => row.status === 'open' || row.status === 'settled';
    const existing = rows.find((row) => row.user_message_id === args.p_settings.user_message_id
      && (args.p_settings.mode !== 'opening' || live(row)))
      ?? (args.p_settings.mode === 'opening' ? rows.find((row) => row.billing === 'opening' && live(row)) : undefined);
    if (existing) return { ok: true, reservation: { turn: structuredClone(existing),
      need: { title: need.title, description: need.description, urgency: need.urgency },
      context: contextMessagesFrom(settled), allowance: null, replay: 'stored',
      brief: briefs.get(need.projectId) ?? null, usage: await usageOf(actor.session, need.organizationId, need.projectId) } };
    if (open) {
      Object.assign(open, { status: 'abandoned', charged_credits: 0, settled_at: now() });
      const spend = (await organizations.spendRows(open.org_id)).find((row) => row.utcDay === open.utc_day);
      if (spend && open.reserved_credits) await organizations.writeSpendRowAsOperator({ ...spend, spent: spend.spent - open.reserved_credits });
    }
    const current = briefs.get(need.projectId);
    if (current && requiredAgreement(current).ready) return refuse('discovery-ready', 'Discovery is ready for review.');
    const before = await organizations.readAllowance(actor.session, need.organizationId);
    if (!before.ok) return before;
    const opening = args.p_settings.mode === 'opening';
    const keptOpen = !opening && args.p_settings.answers.length > 0 && args.p_settings.answers.every((answer) => !answer.certain && notSureNote(answer.text) !== null)
      && args.p_settings.note.trim() === '';
    const actual = before.allowance.remaining > 0 ? 'free' : (funding.get(need.projectId)?.fuelMicros ?? 0) >= 100000 ? 'paid' : 'unavailable';
    if (!opening && !keptOpen && actual === 'unavailable') return refuse('daily-limit', dailyAllowanceExhaustedReason(need.organizationId));
    if (!opening && !keptOpen && actual !== args.p_settings.expected_charge) return refuse('mode-changed', 'The reply cost changed. Review the usage card, then send again.');
    const billing = opening ? 'opening' as const : keptOpen ? 'kept-open' as const : actual === 'paid' ? 'fuel' as const : 'free' as const;
    const maxOutputTokens = DISCOVERY_REQUEST_SETTINGS.maxOutputTokens;
    const bound = { reservedMicros: billing === 'fuel' ? 100000 : 0, reservedCredits: billing === 'free' ? 1 : 0 };
    const utcDay = before.allowance.utcDay;
    let debitAllowance = sqlAllowance(before.allowance);
    if (billing === 'free') {
      const debit = await organizations.debitAllowance(actor.session, need.organizationId, 1);
      if (!debit.ok) return debit;
      debitAllowance = sqlAllowance(debit.allowance);
    }
    const row: DiscoveryTurnSqlRow = {
      id: crypto.randomUUID(), project_id: need.projectId, org_id: need.organizationId, seq: (rows.at(-1)?.seq ?? 0) + 1,
      status: 'open', billing, utc_day: utcDay, user_message: message,
      assistant_message: null, elicitation: null, request_settings: {
        assistant_message_id: args.p_settings.assistant_message_id, model: args.p_settings.model, max_tokens: maxOutputTokens, effort: args.p_settings.effort,
      }, max_output_tokens: maxOutputTokens, reserved_micros: bound.reservedMicros,
      reserved_credits: bound.reservedCredits, input_tokens: null, output_tokens: null, stop_reason: null, served_model: null,
      actual_micros: null, charged_credits: null, overrun_micros: null, opened_at: now(), settled_at: null,
      user_message_id: args.p_settings.user_message_id, answers: args.p_settings.answers, base_revision: current?.revision ?? null,
    };
    turns.set(need.projectId, [...rows, row]);
    return { ok: true, reservation: { turn: structuredClone(row),
      need: { title: need.title, description: need.description, urgency: need.urgency },
      context: [...contextMessagesFrom(settled), { role: 'user', content: message }], allowance: debitAllowance, brief: current ?? null, usage: await usageOf(actor.session, need.organizationId, need.projectId) } };
  };
  const declineArgs = (decline: Parameters<typeof discoveryDecline>[0] | undefined) => {
    if (decline === undefined) return null;
    const built = discoveryDecline(decline);
    if (!built.ok) throw new Error(built.reason);
    return built.value;
  };
  const settle = async (args: DiscoverySettleArgs): Promise<DiscoveryMessageOutcome> => {
    const row = [...turns.values()].flat().find((r) => r.id === args.p_turn_id);
    if (!row || row.status !== 'open') return refuse('turn-not-open', 'the Discovery turn is not open');
    const actor = [...actors.values()].find((a) => a.session.accountId === args.p_account_id);
    if (!actor || actor.organizationId !== row.org_id) return refuse('not-a-member', 'the caller holds no membership');
    if (actor.role !== 'admin') return refuse('not-an-admin', 'only the organisation admin may settle');
    if (args.p_outcome === 'completed') {
      if (args.p_input_tokens === null || args.p_input_tokens < 0 || args.p_output_tokens === null ||
        args.p_output_tokens < 0 || args.p_output_tokens > row.max_output_tokens || args.p_assistant_message === null) {
        return refuse('invalid-request', 'invalid Discovery usage');
      }
      const result = { actualMicros: row.billing === 'fuel' ? 100000 : 0, chargedCredits: row.billing === 'free' ? 1 : 0, overrunMicros: 0 };
      Object.assign(row, { status: 'settled', assistant_message: args.p_assistant_message, input_tokens: args.p_input_tokens,
        output_tokens: args.p_output_tokens, stop_reason: args.p_stop_reason, served_model: args.p_served_model, elicitation: args.p_elicitation?.source ?? null, assistant_ui: args.p_elicitation?.ui ?? null,
        actual_micros: result.actualMicros, charged_credits: result.chargedCredits, overrun_micros: result.overrunMicros });
      if (args.p_elicitation?.document) {
        const brief = briefVersionFrom(briefs.get(row.project_id) ? briefs.get(row.project_id)!.revision + 1 : 1, args.p_elicitation.document);
        if (brief) keepBrief(row.project_id, brief);
        if (brief?.document.dataTier?.tier === 2) await needs.classifyTier2AsOperator(row.project_id);
      }
      const decline = args.p_decline;
      if (decline !== null && !declines.has(row.project_id)) {
        for (const notice of [decline.ngo, decline.review]) {
          if ([...notice.channels].sort().join() !== 'email,inapp') return refuse('invalid-request', 'invalid Discovery decline notice');
        }
        declines.set(row.project_id, { cause: decline.cause, reason: decline.reason, reshaping: decline.reshaping, declinedAt: now() });
        notificationRows.push({ event: 'discovery.fit_declined', payload: { ...decline.ngo.payload } });
        if ([...actors.values()].some((entry) => entry.type === 'platform_admin')) {
          notificationRows.push({ event: 'discovery.fit_decline_review', payload: { ...decline.review.payload } });
          const conversation = (turns.get(row.project_id) ?? []).filter((item) => item.status === 'settled')
            .sort((a, b) => a.seq - b.seq).map((item) => ({ seq: item.seq, user: item.user_message, assistant: item.assistant_message }));
          opsItems.push({ kind: 'discovery.fit_decline_review', detail: {
            projectId: row.project_id, organizationId: row.org_id, cause: decline.cause, reason: decline.reason,
            reshaping: decline.reshaping, conversation } });
        }
      }
      if (row.billing === 'fuel') {
        const entry = funding.get(row.project_id);
        if (entry) entry.fuelMicros -= result.actualMicros;
      }
    } else Object.assign(row, { status: 'failed', charged_credits: 0 });
    row.settled_at = now();
    const released = row.reserved_credits - row.charged_credits!;
    if (released > 0) {
      const spend = (await organizations.spendRows(row.org_id)).find((s) => s.utcDay === row.utc_day);
      if (!spend || spend.spent < released) throw new Error('release exceeds recorded spend');
      await organizations.writeSpendRowAsOperator({ ...spend, spent: spend.spent - released });
    }
    const after = await organizations.readAllowance(actor.session, row.org_id);
    if (!after.ok) return after;
    return { ok: true, ...renderDiscoveryMessage({
      turn: row, allowance: sqlAllowance(after.allowance),
    }) };
  };
  const briefPayload = (projectId: string) => {
    const latest = briefs.get(projectId);
    const confirmation = latest === undefined ? null : confirmations.get(projectId)?.get(latest.revision) ?? null;
    const publishedRevision = Math.max(...publications.get(projectId)?.keys() ?? []);
    const previous = latest === undefined ? undefined : history.get(projectId)?.get(latest.revision - 1);
    return { revision: latest?.revision ?? null, document: latest?.document ?? null, confirmation, lines: [],
      vocabulary: [...vocabulary.keys()].sort(),
      published: latest === undefined || publishedRevision === -Infinity ? null : { revision: publishedRevision,
        document: history.get(projectId)?.get(publishedRevision) ?? null, published_at: publications.get(projectId)!.get(publishedRevision)! },
      previous: latest === undefined || previous === undefined ? null : { revision: latest.revision - 1, document: previous } };
  };
  const sut: DiscoverySut = {
    ...needs,
    provisionNgo: async (email, options) => {
      const ngo = await needs.provisionNgo(email, options);
      actors.set(ngo.session.sessionId, { session: ngo.session, organizationId: ngo.organizationId, role: 'admin', type: 'ngo', emailVerified: options.emailVerified });
      return ngo;
    },
    provisionVolunteer: async (email) => {
      const session = await needs.provisionVolunteer(email);
      actors.set(session.sessionId, { session, organizationId: null, role: 'member', type: 'volunteer', emailVerified: true });
      return session;
    },
    signInAgain: async (email) => {
      const session = await needs.signInAgain(email);
      const actor = [...actors.values()].find((entry) => entry.session.accountId === session.accountId);
      if (!actor) throw new Error('no Discovery actor for the new session');
      actors.set(session.sessionId, { ...actor, session });
      return session;
    },
    setMembershipRoleAsOperator: async (org, account, role) => {
      await needs.setMembershipRoleAsOperator(org, account, role);
      for (const actor of actors.values()) if (actor.session.accountId === account && actor.organizationId === org) actor.role = role;
    },
    provisionPlatformAdmin: async (email) => {
      const session = await organizations.provisionPlatformAdmin(email);
      actors.set(session.sessionId, { session, organizationId: null, role: 'member', type: 'platform_admin', emailVerified: true });
      return session;
    },
    vetOrganizationAsAdmin: async (admin, organizationId) => {
      const result = await organizations.setVetting(admin, { ...VETTING_EVIDENCE, organizationId });
      if (!result.ok) throw new Error(result.reason);
    },
    startDiscoveryNeed: async (session, organizationId, intake) => {
      const started = await needs.startNeed(session, { organizationId, ...intake });
      if (!started.ok) throw new Error(started.reason);
      const submitted = await needs.submitNeed(session, { organizationId, projectId: started.need.projectId });
      if (!submitted.ok) throw new Error(submitted.reason);
      projectsByOrg.set(organizationId, [...projectsByOrg.get(organizationId) ?? [], { id: submitted.need.projectId, name: intake.title }]);
      return { projectId: submitted.need.projectId };
    },
    drainAllowance: async (session, organizationId, leave = 0) => {
      const read = await organizations.readAllowance(session, organizationId);
      if (!read.ok) throw new Error(read.reason);
      if (read.allowance.remaining > leave) {
        const debit = await organizations.debitAllowance(session, organizationId, read.allowance.remaining - leave);
        if (!debit.ok) throw new Error(debit.reason);
      }
    },
    writeSpendRowAsOperator: organizations.writeSpendRowAsOperator, spendRows: organizations.spendRows,
    readNeed: async (session, projectId) => {
      const read = await needs.readNeed(session, projectId);
      return read.ok ? { ...read, value: { ...read.value, need: { ...read.value.need, causeLabels: needCauseLabels.get(projectId) ?? read.value.need.causeLabels } } } : read;
    },
    briefAction: async (session, request) => {
      const actor = session === null ? undefined : actors.get(session.sessionId);
      if (!session || !actor) return { ok: false, kind: 'unauthenticated', status: 401, reason: 'authenticate before calling discovery-brief' };
      const caller = { id: session.accountId, githubHandle: null, githubUserId: null, emailVerified: actor.emailVerified };
      const decision = writePipeline(BRIEF_SPEC, { caller, target: request.organizationId, subject: null, ip: null, body: request,
        standing: { kind: 'account', accountType: actor.type, lifecycle: 'active', orgExists: await organizations.profile(request.organizationId) !== null,
          orgRole: actor.organizationId === request.organizationId ? actor.role : null, orgSeatAccountId: null, subject: null } });
      if (!decision.ok) return decision;
      const owner = (await needs.needRow(request.projectId))?.organizationId;
      const readable = actor.type === 'platform_admin' || (owner !== undefined && actor.organizationId === owner);
      const prepared = await prepareDiscoveryBrief(caller, decision.args, { discoveryBriefOf: async () => ({ ok: true,
        value: readable ? briefPayload(request.projectId) : { revision: null, document: null, confirmation: null, lines: [] } }) });
      if (!prepared.ok) return prepared;
      if (owner !== request.organizationId) return refuse('no-such-project', 'no such project in this organisation');
      const current = briefs.get(request.projectId);
      if (!current) return refuse('invalid-request', 'Discovery has no brief yet.');
      if (prepared.args.p_base_revision !== current.revision) return refuse('stale-revision', 'The brief changed.');
      const confirmed = confirmations.get(request.projectId) ?? new Map<number, Confirmation>();
      const vetted = (await organizations.vettingRecord(request.organizationId))?.vetted === true;
      const published = publications.get(request.projectId) ?? new Map<number, string>();
      if (prepared.args.p_action === 'publish') {
        if (!confirmed.has(current.revision)) return refuse('not-confirmed', BRIEF_REASONS.notConfirmed);
        if (!vetted) return refuse('not-vetted', BRIEF_REASONS.notVetted);
        if (!published.has(current.revision)) publications.set(request.projectId, published.set(current.revision, now()));
      }
      if (prepared.args.p_document) keepBrief(request.projectId, { revision: current.revision + 1, document: prepared.args.p_document });
      if (prepared.args.p_confirmation) {
        confirmations.set(request.projectId, confirmed.set(current.revision, { ...prepared.args.p_confirmation, approver: session.email }));
        if (published.size > 0 && vetted) publications.set(request.projectId, published.set(current.revision, now()));
        const labels = current.document.causeLabels;
        needCauseLabels.set(request.projectId, [...labels]);
        for (const label of labels) if (!vocabulary.has(label)) vocabulary.set(label, { label, firstProjectId: request.projectId });
      }
      return { ok: true, ...renderDiscoveryBrief(briefPayload(request.projectId)) };
    },
    seedCauseLabelsAsOperator: async (labels) => {
      for (const raw of labels) {
        const label = canonicalLabel(raw);
        if (label === '' || vocabulary.has(label)) continue;
        vocabulary.set(label, { label, firstProjectId: null });
      }
    },
    causeLabelRows: async () => [...vocabulary.values()]
      .sort((left, right) => left.label.localeCompare(right.label))
      .map((row) => ({ ...row })),
    turnRows: async (projectId) => structuredClone((turns.get(projectId) ?? []).map(turnViewFromSql)),
    reserveTurnAsOperator: async (input) => reserve({
      p_account_id: input.accountId, p_organization_id: input.organizationId, p_project_id: input.projectId,
      p_message: input.message, p_settings: { ...reserveSettings(), mode: input.mode ?? 'answer',
        user_message_id: input.userMessageId ?? crypto.randomUUID(), answers: [], note: input.message,
        assistant_message_id: crypto.randomUUID(), expected_charge: input.expectedCharge ?? 'free' },
    }),
    settleTurnAsOperator: async (input) => {
      const row = [...turns.values()].flat().find((item) => item.id === input.turnId);
      return settle({
        p_account_id: input.accountId, p_turn_id: input.turnId, p_outcome: input.outcome, p_assistant_message: input.reply ?? '',
        p_input_tokens: input.usage?.inputTokens ?? null, p_output_tokens: input.usage?.outputTokens ?? null,
        p_stop_reason: 'end_turn', p_served_model: DISCOVERY_REQUEST_SETTINGS.model, p_elicitation: { replyContract: true, ui: { id: crypto.randomUUID(), role: 'assistant', parts: [{ type: 'text', text: input.reply ?? '' }] }, document: null, baseRevision: row?.base_revision ?? null },
        p_decline: declineArgs(input.decline),
        p_requests: input.usage ? [{ input: input.usage.inputTokens, cached: 0, output: input.usage.outputTokens }] : null,
      });
    },
    backdateOpenTurnAsOperator: async (id, openedAt) => {
      const row = [...turns.values()].flat().find((r) => r.id === id && r.status === 'open');
      if (!row) throw new Error('no open turn to backdate');
      row.opened_at = openedAt;
    },
    sendMessage: async (session, request) => {
      const actor = session === null ? undefined : actors.get(session.sessionId);
      if (!actor || actor.session.accountId !== session?.accountId) return { ok: false, kind: 'unauthenticated', status: 401, reason: 'authenticate before Discovery' };
      const caller = { id: session.accountId, githubHandle: null, githubUserId: null, emailVerified: actor.emailVerified };
      const decision = writePipeline(SEND_SPEC, { caller, target: request.organizationId, subject: null, ip: null, body: { mode: 'answer', userMessageId: crypto.randomUUID(), answers: [], expectedCharge: 'free', ...request },
        standing: { kind: 'account', accountType: actor.type, lifecycle: 'active', orgExists: await organizations.profile(request.organizationId) !== null,
          orgRole: actor.organizationId === request.organizationId ? actor.role : null, orgSeatAccountId: null, subject: null } });
      if (!decision.ok) return decision;
      const need = await needs.needRow(request.projectId);
      const visible = need && actor.organizationId === need.organizationId ? need : null;
      const reads: CallerReads = {
        organization: async () => ({ ok: true, rows: [] }), seatsOf: async () => ({ ok: true, rows: [] }), projectsOf: async () => ({ ok: true, rows: [] }),
        project: async () => ({ ok: true, rows: visible ? [{
          id: visible.projectId, name: visible.title, org_id: visible.organizationId, assigned_volunteer_id: null,
          funded_at: funding.get(request.projectId)?.fundedAt ?? null,
        }] : [] }),
        need: async () => ({ ok: true, rows: visible ? [{ project_id: visible.projectId, description: visible.description, urgency: visible.urgency,
          stage: visible.stage, cause_labels: visible.causeLabels, tier2_classified_at: visible.tier2ClassifiedAt, submitted_at: visible.submittedAt, updated_at: visible.updatedAt }] : [] }),
        discoveryTurnsOf: async () => ({ ok: true, rows: visible ? structuredClone(turns.get(request.projectId) ?? []) : [] }),
        discoveryScopesOf: async () => ({ ok: true, rows: visible ? [] : [] }),
        discoveryBriefOf: async () => ({ ok: true, value: { revision: briefs.get(request.projectId)?.revision ?? null, document: briefs.get(request.projectId)?.document ?? null, confirmation: null, lines: [], vocabulary: [...vocabulary.keys()].sort() } }),
        discoveryAllowance: async (organizationId) => {
          const original = [...actors.values()].find((entry) => entry.session.accountId === actor.session.accountId)!;
          const result = await organizations.readAllowance(original.session, organizationId);
          return result.ok ? { ok: true, value: sqlAllowance(result.allowance) } : { ok: false, detail: result.reason };
        },
      };
      const prepared = await discoveryPrepare(opts.vendors.anthropic, skills)(caller, decision.args, reads);
      if (!prepared.ok) return prepared;
      const reserved = await reserve(prepared.args);
      if (!reserved.ok) return reserved;
      const acted = await discoveryAct(opts.vendors.anthropic)(reserved.reservation, prepared.args);
      if (acted.args === null) return { ok: false, kind: 'refused', status: 502, reason: acted.failure! };
      const result = await settle(acted.args);
      return acted.failure === null ? result : { ok: false, kind: 'refused', status: 502, reason: acted.failure };
    },
    readConversation: async (session, projectId) => {
      const need = await needs.readNeed(session, projectId);
      if (!need.ok) return need;
      const actor = session && actors.get(session.sessionId);
      if (!actor) return { ok: false, answer: { status: 401, body: JSON.stringify({ ok: false, reason: 'authenticate before Discovery' }) } };
      const answer = await conversationAnswer({
        project: async () => ({ ok: true, rows: [{ id: projectId, name: need.value.need.title,
          org_id: need.value.need.organizationId, assigned_volunteer_id: null }] }),
        discoveryTurnsOf: async () => ({ ok: true, rows: structuredClone(turns.get(projectId) ?? []) }),
        discoveryScopesOf: async () => ({ ok: true, rows: [] }),
        discoveryBriefOf: async () => ({ ok: true, value: briefPayload(projectId) }),
        discoveryAllowance: async (organizationId) => {
          const original = [...actors.values()].find((entry) => entry.session.accountId === actor.session.accountId)!;
          const result = await organizations.readAllowance(original.session, organizationId);
          return result.ok ? { ok: true, value: sqlAllowance(result.allowance) } : { ok: false, detail: result.reason };
        },
      }, projectId);
      const raw = { status: answer.status, body: JSON.stringify(answer.body) };
      return answer.status === 200 ? { ok: true, value: answer.body, answer: raw } : { ok: false, answer: raw };
    },
    setEmailVerifiedAsOperator: async (accountId, verified) => {
      const actor = [...actors.values()].find((entry) => entry.session.accountId === accountId);
      if (!actor) throw new Error('no Discovery actor whose email confirmation could be set');
      if (verified) {
        const link = await accounts.emailedVerificationLink(actor.session.email);
        if (link === null) throw new Error('no verification link for the Discovery actor');
        const used = await accounts.useVerificationLink(link);
        if (!used.ok) throw new Error('the verification link did not confirm the address');
      } else {
        await accounts.clearEmailConfirmationAsOperator(accountId);
      }
      for (const entry of actors.values()) if (entry.session.accountId === accountId) entry.emailVerified = verified;
    },
    setProjectFundingAsOperator: async (projectId, value) => {
      if (value.fundedAt === null) funding.delete(projectId);
      else funding.set(projectId, { fundedAt: value.fundedAt, fuelMicros: value.fuelMicros });
    },
    projectFundingAsOperator: async (projectId) => {
      const entry = funding.get(projectId);
      return entry === undefined ? { fundedAt: null, fuelMicros: 0 } : { ...entry };
    },
    setDiscoverySwitch: async (session, request) => {
      const actor = session === null ? undefined : actors.get(session.sessionId);
      if (!actor || actor.session.accountId !== session?.accountId) {
        return { ok: false, kind: 'unauthenticated', status: 401, reason: 'authenticate before Discovery' };
      }
      const caller = { id: session.accountId, githubHandle: null, githubUserId: null, emailVerified: actor.emailVerified };
      const decision = writePipeline(SWITCH_SPEC, {
        caller, target: request.organizationId, subject: null, ip: null, body: { mode: 'answer', userMessageId: crypto.randomUUID(), answers: [], expectedCharge: 'free', ...request },
        standing: {
          kind: 'account', accountType: actor.type, lifecycle: 'active',
          orgExists: await organizations.profile(request.organizationId) !== null,
          orgRole: actor.organizationId === request.organizationId ? actor.role : null,
          orgSeatAccountId: null, subject: null,
        },
      });
      if (!decision.ok) return decision;
      const current = switches.get(decision.args.p_organization_id);
      const currentlyEnabled = current === undefined;
      const rendered = (row: { organization_id: string; discovery_enabled: boolean; changed: boolean; disabled_at: string | null }) => {
        const view = renderDiscoverySwitch(row);
        return { ok: true as const, organizationId: view.organizationId ?? row.organization_id,
          discoveryEnabled: view.discoveryEnabled, changed: view.changed, disabledAt: view.disabledAt };
      };
      if (decision.args.p_enabled === currentlyEnabled) {
        return rendered({
          organization_id: decision.args.p_organization_id, discovery_enabled: decision.args.p_enabled,
          changed: false, disabled_at: current?.disabledAt ?? null,
        });
      }
      if (decision.args.p_enabled) {
        switches.delete(decision.args.p_organization_id);
        switchAudits.push({
          id: crypto.randomUUID(), actorAccountId: session.accountId, subjectOrgId: decision.args.p_organization_id,
          reason: decision.args.p_reason, detail: { enabled: true, previously_disabled_at: current?.disabledAt ?? null },
        });
        return rendered({
          organization_id: decision.args.p_organization_id, discovery_enabled: true, changed: true, disabled_at: null,
        });
      }
      const disabledAt = now();
      switches.set(decision.args.p_organization_id, { disabledAt, disabledBy: session.accountId, reason: decision.args.p_reason });
      switchAudits.push({
        id: crypto.randomUUID(), actorAccountId: session.accountId, subjectOrgId: decision.args.p_organization_id,
        reason: decision.args.p_reason, detail: { enabled: false, previously_disabled_at: current?.disabledAt ?? null },
      });
      return rendered({
        organization_id: decision.args.p_organization_id, discovery_enabled: false, changed: true, disabled_at: disabledAt,
      });
    },
    discoverySwitchAuditEvents: async (organizationId) => switchAudits.filter((event) => event.subjectOrgId === organizationId).map((event) => structuredClone(event)),
    seedTurnsAsOperator: async (projectId, seeds) => {
      const need = await needs.needRow(projectId);
      if (!need) throw new Error('no need for seeded turns');
      const settings = reserveSettings();
      const rows = turns.get(projectId) ?? [];
      for (const seed of seeds) {

        const maxOutputTokens = Math.max(settings.max_output_tokens, seed.usage.outputTokens);
        const bound = { reservedMicros: 0, reservedCredits: 1 };
        const cost = { actualMicros: 0, chargedCredits: 1, overrunMicros: 0 };
        rows.push({ id: crypto.randomUUID(), project_id: projectId, org_id: need.organizationId,
          seq: (rows.at(-1)?.seq ?? 0) + 1, status: 'settled', billing: 'free', utc_day: seed.utcDay ?? now().slice(0, 10),
          user_message: seed.message, assistant_message: seed.reply, elicitation: seed.elicitation ?? null,
          request_settings: { model: settings.model, max_tokens: maxOutputTokens, effort: settings.effort },
          max_output_tokens: maxOutputTokens, reserved_micros: bound.reservedMicros,
          reserved_credits: bound.reservedCredits, input_tokens: seed.usage.inputTokens, output_tokens: seed.usage.outputTokens,
          stop_reason: 'end_turn', served_model: settings.model, actual_micros: cost.actualMicros,
          charged_credits: cost.chargedCredits, overrun_micros: cost.overrunMicros, opened_at: now(), settled_at: now() });
      }
      turns.set(projectId, rows);
    },
    declineRecordAsOperator: async (projectId) => structuredClone(declines.get(projectId) ?? null),
    opsItemsAsOperator: async (kind) => structuredClone(opsItems.filter((item) => item.kind === kind)),
    projectList: async (session, organizationId) => {
      if (actors.get(session.sessionId)?.organizationId !== organizationId) throw new Error('the caller is not a member of this organisation');
      const answer = await organizationDashboard({
        organization: async () => ({ ok: true, rows: [{ id: organizationId, name: 'organisation', mission: null, country: null, website: null, logo: null }] }),
        seatsOf: async () => ({ ok: true, rows: [] }),
        projectsOf: async () => ({ ok: true, rows: (projectsByOrg.get(organizationId) ?? []).map((project) => {
          const decline = declines.get(project.id);
          return { id: project.id, name: project.name, assigned_volunteer_id: null, discovery_declines: decline === undefined ? null
            : { cause: decline.cause, reason: decline.reason, reshaping: decline.reshaping, declined_at: decline.declinedAt } };
        }) }),
        project: async () => ({ ok: true, rows: [] }),
      }, organizationId);
      if (answer.status !== 200) throw new Error('the project list was refused');
      return answer.body.projects;
    },
    notificationEvents: async (event) => notificationRows.filter((row) => row.event === event).map((row) => structuredClone(row)),
    spendLedgerInvariantProblems: async (organizationId) => {
      const spend = await organizations.spendRows(organizationId);
      const free = [...turns.values()].flat().filter((row) => row.org_id === organizationId && row.billing === 'free');
      const problems: string[] = [];
      for (const row of spend) {
        const accounted = free.filter((turn) => turn.utc_day === row.utcDay)
          .reduce((sum, turn) => sum + (turn.status === 'open' ? turn.reserved_credits : turn.charged_credits ?? 0), 0);
        if (row.spent !== accounted) problems.push(`utc_day=${row.utcDay} spent=${row.spent} accounted=${accounted}`);
      }
      for (const turn of [...turns.values()].flat().filter((row) => row.org_id === organizationId)) {
        if (turn.status === 'settled' && (turn.overrun_micros ?? 0) > 0) {
          problems.push(`overrun utc_day=${turn.utc_day} overrun_micros=${turn.overrun_micros}`);
        }
      }
      return problems;
    },
  };
  return { sut: { discovery: sut }, organizations, fixtures: inner.fixtures, teardown: async () => { await inner.teardown(); actors.clear(); turns.clear(); vocabulary.clear(); needCauseLabels.clear(); funding.clear(); switches.clear(); switchAudits.length = 0; notificationRows.length = 0; declines.clear(); opsItems.length = 0; projectsByOrg.clear(); } };
}
