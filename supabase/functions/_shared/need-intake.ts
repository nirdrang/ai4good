import type { Caller } from './caller.ts';
import { orgAdminActionAllowed } from './memberships.ts';
import { contactsIn } from './personal-details.ts';
import { TENANT_NOT_FOUND, TENANT_READ_FAILED, type CallerReads, type ReadResult, type TenantReads } from './tenant-reads.ts';
import { isRecord, refuseWrite, uuidField, type AccountWriteRouteInput, type WriteRouteDecision } from './write-routes.ts';

export const NEED_STAGES = ['draft', 'discovery_in_progress'] as const;
export type NeedStage = (typeof NEED_STAGES)[number];
export const NEED_URGENCIES = ['urgent', 'soon', 'flexible'] as const;
export type NeedUrgency = (typeof NEED_URGENCIES)[number];
export type NeedIntakeView = {
  projectId: string; organizationId: string; title: string; description: string | null;
  urgency: NeedUrgency | null; stage: NeedStage; causeLabels: readonly string[];
  tier2ClassifiedAt: string | null; submittedAt: string | null; updatedAt: string;
};
export type NeedIntakeSqlRow = {
  project_id: string; org_id: string; title: string; description: string | null;
  urgency: string | null; stage: string; cause_labels: readonly string[];
  tier2_classified_at: string | null;
  submitted_at: string | null; updated_at: string;
};
export type ProjectNeedAction = 'start' | 'save' | 'submit' | 'discard' | 'delete';
export type StartPayload = { title: string; description: string | null; urgency: NeedUrgency | null };
export type NeedPatch = { title?: string; description?: string | null; urgency?: NeedUrgency | null };
export type ProjectNeedArgs = {
  readonly p_account_id: string; readonly p_organization_id: string;
  readonly p_action: ProjectNeedAction; readonly p_project_id: string | null;
  readonly p_payload: StartPayload | NeedPatch | Record<never, never> | (NeedPatch & { expectedUpdatedAt: string });
};

export function needViewFromSql(row: NeedIntakeSqlRow): NeedIntakeView {
  if (!(NEED_STAGES as readonly string[]).includes(row.stage)) throw new Error('unknown need stage');
  if (row.urgency !== null && !(NEED_URGENCIES as readonly string[]).includes(row.urgency)) {
    throw new Error('unknown need urgency');
  }
  return {
    projectId: row.project_id, organizationId: row.org_id, title: row.title, description: row.description,
    urgency: row.urgency as NeedUrgency | null, stage: row.stage as NeedStage,
    causeLabels: [...row.cause_labels], tier2ClassifiedAt: row.tier2_classified_at,
    submittedAt: row.submitted_at, updatedAt: row.updated_at,
  };
}

export function decideProjectNeed(input: AccountWriteRouteInput): WriteRouteDecision<ProjectNeedArgs> {
  if (input.target === null) return refuseWrite('invalid-request', 400, 'a need write must name its organisation');
  const allowed = orgAdminActionAllowed(input.standing.orgRole);
  if (!allowed.ok) return refuseWrite(allowed.kind, 403, allowed.reason);
  const body = input.body;
  if (body.action === 'save' || body.action === 'submit' || body.action === 'discard' || body.action === 'delete') {
    const keys = body.action === 'save' ? ['organizationId', 'action', 'projectId', 'patch'] : ['organizationId', 'action', 'projectId'];
    const projectId = uuidField(body.projectId);
    if (projectId === null) return refuseWrite('invalid-request', 400, 'a need write must name the project as a uuid');
    if (Object.keys(body).some((key) => !keys.includes(key))) {
      return refuseWrite('invalid-request', 400, 'a need write requires a project id and known fields');
    }
    const patch = body.action === 'save' ? parseNeedPatch(body.patch) : { ok: true as const, args: {} };
    if (!patch.ok) return patch;
    return { ok: true, args: {
      p_account_id: input.caller.id, p_organization_id: input.target, p_action: body.action,
      p_project_id: projectId, p_payload: patch.args,
    } };
  }
  if (body.action !== 'start') return refuseWrite('invalid-request', 400, 'a need write requires the start action');
  if (Object.keys(body).some((key) => !['organizationId', 'action', 'title', 'description', 'urgency'].includes(key))) {
    return refuseWrite('invalid-request', 400, 'a need write contains an unknown intake field');
  }
  if (typeof body.title !== 'string') return refuseWrite('invalid-name', 400, 'a need requires a text title');
  if (body.description !== undefined && body.description !== null && typeof body.description !== 'string') {
    return refuseWrite('invalid-request', 400, 'a need description must be text');
  }
  const urgency = body.urgency ?? null;
  if (urgency !== null && (typeof urgency !== 'string' || !(NEED_URGENCIES as readonly string[]).includes(urgency))) {
    return refuseWrite('invalid-request', 400, 'a need requires a known urgency');
  }
  const title = body.title.trim();
  const description = descriptionField(body.description);
  if (title === '' && description === null && urgency === null) {
    return refuseWrite('invalid-name', 400, 'a need requires a title, a description or an urgency');
  }
  return { ok: true, args: {
    p_account_id: input.caller.id, p_organization_id: input.target, p_action: 'start', p_project_id: null,
    p_payload: { title, description, urgency: urgency as NeedUrgency | null },
  } };
}

export async function prepareProjectNeed(
  _caller: Caller, args: ProjectNeedArgs, reads: CallerReads,
): Promise<WriteRouteDecision<ProjectNeedArgs>> {
  if ((args.p_action !== 'save' && args.p_action !== 'submit') || args.p_project_id === null) return { ok: true, args };
  const read = await needIntakeAnswer(reads, args.p_project_id);
  if (read.status === 502) throw new Error(read.body.reason);
  if (read.status !== 200 || (args.p_action === 'save' && read.body.need.stage === 'draft')) return { ok: true, args };
  const patch: NeedPatch = args.p_payload;
  const title = patch.title ?? read.body.need.title;
  const description = patch.description === undefined ? read.body.need.description : patch.description;
  const kinds = [...new Set([...contactsIn(title), ...contactsIn(description ?? '')])];
  if (kinds.length === 0) return { ok: true, args: { ...args, p_payload: { ...patch, expectedUpdatedAt: read.body.need.updatedAt } } };
  return refuseWrite('personal-details', 400, `The card will be public. Remove ${kinds.join(' and ')} first.`);
}

export function renderProjectNeed(value: unknown): { changed: boolean; need: NeedIntakeView | null } {
  if (!isRecord(value)) return { changed: false, need: null };
  return { changed: value.changed === true, need: isRecord(value.need) ? needViewFromSql(value.need as NeedIntakeSqlRow) : null };
}

function descriptionField(value: unknown): string | null {
  return typeof value === 'string' && /[^ \t\r\n\f\u00a0]/.test(value) ? value : null;
}

function parseNeedPatch(value: unknown): WriteRouteDecision<NeedPatch> {
  if (!isRecord(value) || Object.keys(value).some((key) => !['title', 'description', 'urgency'].includes(key)) ||
      ('title' in value && typeof value.title !== 'string') ||
      ('description' in value && value.description !== null && typeof value.description !== 'string') ||
      ('urgency' in value && value.urgency !== null &&
        (typeof value.urgency !== 'string' || !(NEED_URGENCIES as readonly string[]).includes(value.urgency)))) {
    return refuseWrite('invalid-request', 400, 'a need patch requires known fields with valid types');
  }
  const patch: NeedPatch = {};
  if ('title' in value) patch.title = (value.title as string).trim();
  if ('description' in value) patch.description = descriptionField(value.description);
  if ('urgency' in value) patch.urgency = value.urgency as NeedUrgency | null;
  return { ok: true, args: patch };
}

export function submitGate(need: Pick<NeedIntakeView, 'description'>): { ok: true } | { ok: false; kind: 'missing-description'; reason: string } {
  return descriptionField(need.description) === null
    ? { ok: false, kind: 'missing-description', reason: 'the problem description is missing' }
    : { ok: true };
}
export function submitTransition(stage: NeedStage): { next: 'discovery_in_progress'; changed: boolean } {
  return { next: 'discovery_in_progress', changed: stage === 'draft' };
}
export function applyNeedPatch(need: NeedIntakeView, patch: NeedPatch, now: string): { need: NeedIntakeView; changed: boolean } {
  const parsed = parseNeedPatch(patch);
  if (!parsed.ok) throw new Error(parsed.kind);
  const next = { ...need, ...parsed.args };
  const changed = next.title !== need.title || next.description !== need.description || next.urgency !== need.urgency;
  return { need: changed ? { ...next, updatedAt: now } : need, changed };
}
export type IntakeSnapshot = {
  project_id: string; org_id: string; title: string; description: string | null; urgency: NeedUrgency | null;
  submitted_at: string;
};
export function intakeSnapshotOf(need: NeedIntakeView & { submittedAt: string }): IntakeSnapshot {
  return {
    project_id: need.projectId, org_id: need.organizationId, title: need.title,
    description: need.description, urgency: need.urgency,
    submitted_at: need.submittedAt,
  };
}
export function intakeSnapshotFromDetail(detail: unknown): IntakeSnapshot | null {
  if (!isRecord(detail) || typeof detail.project_id !== 'string' || typeof detail.org_id !== 'string' ||
      typeof detail.title !== 'string' || (detail.description !== null && typeof detail.description !== 'string') ||
      (detail.urgency !== null && (typeof detail.urgency !== 'string' ||
        !(NEED_URGENCIES as readonly string[]).includes(detail.urgency))) ||
      typeof detail.submitted_at !== 'string') return null;
  return {
    project_id: detail.project_id, org_id: detail.org_id, title: detail.title,
    description: detail.description, urgency: detail.urgency as NeedUrgency | null,
    submitted_at: detail.submitted_at,
  };
}

export type NeedReads = { need(projectId: string): Promise<ReadResult<Omit<NeedIntakeSqlRow, 'org_id' | 'title'>>> };
export type NeedIntakeAnswer = { status: 200; body: { ok: true; need: NeedIntakeView } } | typeof TENANT_NOT_FOUND | typeof TENANT_READ_FAILED;

export async function needIntakeAnswer(reads: Pick<TenantReads, 'project'> & NeedReads, projectId: string): Promise<NeedIntakeAnswer> {
  const project = await reads.project(projectId);
  if (!project.ok) return TENANT_READ_FAILED;
  const source = project.rows[0];
  if (source === undefined) return TENANT_NOT_FOUND;
  const intake = await reads.need(projectId);
  if (!intake.ok) return TENANT_READ_FAILED;
  const row = intake.rows[0];
  if (row === undefined) return TENANT_NOT_FOUND;
  try {
    return { status: 200, body: { ok: true, need: needViewFromSql({ ...row, org_id: source.org_id, title: source.name }) } };
  } catch {
    return TENANT_READ_FAILED;
  }
}
