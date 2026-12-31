import {
  ACCOUNT_TYPES,
  ngoOnlyActionAllowed,
  parseAccountLifecycle,
  type AccountLifecycle,
  type AccountType,
} from './accounts.ts';
import { parseOrgRole, type OrgRole } from './memberships.ts';
import type { Caller } from './caller.ts';
import type { CallerReads } from './tenant-reads.ts';

export type RouteSurface =
  | { readonly kind: 'edge'; readonly rpc: string }
  | { readonly kind: 'stand-in'; readonly reason: string };

export type RouteStanding =
  | { readonly kind: 'account-required'; readonly admits: readonly AccountType[] }
  | { readonly kind: 'account-absent-by-design'; readonly reason: string };

export const WRITE_ROUTES = {
  'complete-signup': {
    surface: { kind: 'edge', rpc: 'complete_signup' },
    standing: {
      kind: 'account-absent-by-design',
      reason: 'the account row is what this route creates; the lifecycle check still applies when a row already exists',
    },
  },
  'create-organization': {
    surface: { kind: 'edge', rpc: 'create_organization' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'update-organization': {
    surface: { kind: 'edge', rpc: 'update_organization' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'set-organization-profile': {
    surface: { kind: 'edge', rpc: 'set_organization_profile' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'project-need': {
    surface: { kind: 'edge', rpc: 'project_need' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'move-project-credit': {
    surface: { kind: 'edge', rpc: 'move_project_credit' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'transfer-organization-contact': {
    surface: { kind: 'edge', rpc: 'transfer_organization_contact' },
    standing: { kind: 'account-required', admits: ['platform_admin'] },
  },
  'set-escalation-contact': {
    surface: { kind: 'edge', rpc: 'set_escalation_contact' },
    standing: { kind: 'account-required', admits: ['platform_admin'] },
  },
  'set-account-lifecycle': {
    surface: { kind: 'edge', rpc: 'set_account_lifecycle' },
    standing: { kind: 'account-required', admits: ['platform_admin'] },
  },
  'set-organization-vetting': {
    surface: { kind: 'edge', rpc: 'set_organization_vetting' },
    standing: { kind: 'account-required', admits: ['platform_admin'] },
  },
  'match-volunteer': {
    surface: { kind: 'edge', rpc: 'match_volunteer' },
    standing: { kind: 'account-required', admits: ['platform_admin'] },
  },
  'answer-match': {
    surface: { kind: 'edge', rpc: 'answer_volunteer_match' },
    standing: { kind: 'account-required', admits: ['volunteer'] },
  },
  'set-volunteer-profile': {
    surface: { kind: 'edge', rpc: 'set_volunteer_profile' },
    standing: { kind: 'account-required', admits: ['volunteer'] },
  },
  'discovery-allowance': {
    surface: { kind: 'edge', rpc: 'discovery_allowance' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'discovery-message': {
    surface: { kind: 'edge', rpc: 'discovery_turn_reserve' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'discovery-brief': {
    surface: { kind: 'edge', rpc: 'discovery_brief_commit' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'discovery-file': {
    surface: { kind: 'edge', rpc: 'discovery_file_commit' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'discovery-scope': {
    surface: { kind: 'edge', rpc: 'discovery_scope_begin' },
    standing: { kind: 'account-required', admits: ['ngo'] },
  },
  'set-organization-discovery': {
    surface: { kind: 'edge', rpc: 'set_organization_discovery' },
    standing: { kind: 'account-required', admits: ['platform_admin'] },
  },
  'prd-open': {
    surface: { kind: 'edge', rpc: 'prd_open_begin' },
    standing: { kind: 'account-required', admits: ['volunteer', 'ngo'] },
  },
  'prd-draft': {
    surface: { kind: 'edge', rpc: 'prd_save_draft' },
    standing: { kind: 'account-required', admits: ['volunteer', 'ngo'] },
  },
  'prd-message': {
    surface: { kind: 'edge', rpc: 'prd_turn_reserve' },
    standing: { kind: 'account-required', admits: ['volunteer', 'ngo'] },
  },
  'prd-action': {
    surface: { kind: 'edge', rpc: 'prd_action' },
    standing: { kind: 'account-required', admits: ['volunteer', 'ngo'] },
  },
  'screens-action': {
    surface: { kind: 'edge', rpc: 'screens_act' },
    standing: { kind: 'account-required', admits: ['volunteer'] },
  },
} as const satisfies Record<string, { surface: RouteSurface; standing: RouteStanding }>;

export type WriteRouteName = keyof typeof WRITE_ROUTES;

export const WRITE_REFUSAL_KINDS = [
  'refused',
  'account-deactivated',
  'no-account',
  'not-a-platform-admin',
  'not-an-ngo-account',
  'not-a-member',
  'not-an-admin',
  'invalid-request',
  'invalid-name',
  'invalid-contact',
  'invalid-evidence',
  'invalid-credit-amount',
  'daily-allowance-exhausted',
  'daily-limit',
  'discovery-ready',
  'mode-changed',
  'debit-exceeds-remaining',
  'email-unverified',
  'no-such-organisation',
  'no-such-need',
  'missing-description',
  'draft-exists',
  'need-changed',
  'personal-details',
  'platform-acknowledgment-missing',
  'sample-data-agreement-needed',
  'not-the-current-contact',
  'transferee-no-account',
  'transferee-not-ngo',
  'transferee-deactivated',
  'subject-no-account',
  'no-such-project',
  'forbidden',
  'discovery-frozen',
  'need-not-in-discovery',
  'turn-in-flight',
  'turn-not-open',
  'stale-context',
  'fuel-exhausted',
  'discovery-disabled',
  'elicitation-incomplete',
  'scope-already-generated',
  'scope-not-generated',
  'scope-not-open',
  'generation-in-flight',
  'stale-revision',
  'finished',
  'file-reading',
  'file-limit',
  'duplicate-file',
  'file-too-large',
  'project-files-too-large',
  'unsupported-file-type',
  'no-such-file',
  'open-gaps',
  'key-topics-open',
  'data-ack',
  'declined',
  'discovery-declined',
  'unknown-section',
  'unknown-topic',
  'no-suggestion',
  'stale',
  'busy',
  'closed',
  'not-yet',
  'follow-up-open',
  'not-ready',
  'not-confirmed',
  'not-vetted',
  'funds',
  'not-a-volunteer',
  'volunteer-deactivated',
  'volunteer-not-linked',
  'already-assigned',
  'already-matched',
  'no-project-credit',
  'no-such-match',
  'terms-required',
  'already-answered',
  'expired',
  'unknown-cause',
  'github-unavailable',
  'criterion-unknown',
  'requirement-unknown',
  'name-missing',
  'name-long',
  'name-taken',
  'has-screens',
] as const;

export type WriteRefusalKind = (typeof WRITE_REFUSAL_KINDS)[number];

export function parseWriteRefusalKind(raw: unknown): WriteRefusalKind {
  if (typeof raw !== 'string') return 'refused';
  const candidate = raw.trim();
  return (WRITE_REFUSAL_KINDS as readonly string[]).includes(candidate) ? (candidate as WriteRefusalKind) : 'refused';
}

export type SubjectStanding = {
  readonly accountType: AccountType;
  readonly lifecycle: AccountLifecycle;
};

export type WriteStanding =
  | { readonly kind: 'no-account' }
  | { readonly kind: 'unreadable'; readonly detail: string }
  | {
      readonly kind: 'account';
      readonly accountType: AccountType;
      readonly lifecycle: AccountLifecycle;
      readonly orgRole: OrgRole | null;
      readonly orgExists: boolean;
      readonly orgSeatAccountId: string | null;
      readonly subject: SubjectStanding | null;
    };

export type AccountStanding = Extract<WriteStanding, { kind: 'account' }>;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseKnownAccountType(raw: unknown): AccountType | null {
  if (typeof raw !== 'string') return null;
  const candidate = raw.trim();
  return (ACCOUNT_TYPES as readonly string[]).includes(candidate) ? (candidate as AccountType) : null;
}

function unreadable(detail: string): WriteStanding {
  return { kind: 'unreadable', detail };
}

export function parseWriteStanding(raw: unknown): WriteStanding {
  if (!isRecord(raw)) return unreadable('the standing answer is not an object');
  if (raw.account === null) return { kind: 'no-account' };
  if (!isRecord(raw.account)) return unreadable('the standing answer carries no account field');

  const accountType = parseKnownAccountType(raw.account.account_type);
  if (accountType === null) return unreadable('the standing answer carries an unknown account type');
  const lifecycle = parseAccountLifecycle(raw.account.lifecycle);
  if (lifecycle === null) return unreadable('the standing answer carries an unknown lifecycle');

  if (typeof raw.org_exists !== 'boolean') {
    return unreadable('the standing answer does not say whether the organisation exists');
  }
  const rawRole = raw.org_role ?? null;
  const orgRole = rawRole === null ? null : parseOrgRole(rawRole);
  if (rawRole !== null && orgRole === null) return unreadable('the standing answer carries an unknown organisation role');

  const seat = raw.org_seat_account_id ?? null;
  if (seat !== null && typeof seat !== 'string') return unreadable('the standing answer carries a seat holder that is not an id');

  let subject: SubjectStanding | null = null;
  const rawSubject = raw.subject ?? null;
  if (rawSubject !== null) {
    if (!isRecord(rawSubject)) return unreadable('the standing answer carries a subject that is not an object');
    const subjectType = parseKnownAccountType(rawSubject.account_type);
    const subjectLifecycle = parseAccountLifecycle(rawSubject.lifecycle);
    if (subjectType === null || subjectLifecycle === null) {
      return unreadable('the standing answer carries a subject with an unknown type or lifecycle');
    }
    subject = { accountType: subjectType, lifecycle: subjectLifecycle };
  }

  return {
    kind: 'account',
    accountType,
    lifecycle,
    orgRole,
    orgExists: raw.org_exists,
    orgSeatAccountId: seat,
    subject,
  };
}

export type WriteRouteInput = {
  readonly caller: Caller;
  readonly standing: WriteStanding;
  readonly body: Record<string, unknown>;
  readonly target: string | null;
  readonly subject: string | null;
  readonly ip: string | null;
};

export type AccountWriteRouteInput = WriteRouteInput & { readonly standing: AccountStanding };

export type WriteRouteDecision<Args> =
  | { readonly ok: true; readonly args: Args }
  | {
      readonly ok: false;
      readonly kind: WriteRefusalKind;
      readonly reason: string;
      readonly status: number;
    };

export type SettleActResult = {
  readonly args: Record<string, unknown> | null;
  readonly failure: string | null;
  readonly status?: number;
  readonly skipSettle?: boolean;
  readonly suffix?: string;
  readonly tail?: readonly Record<string, unknown>[];
};

export type SettleDatabase = (
  name: string,
  args: Record<string, unknown>,
) => Promise<
  | { ok: true; value: unknown }
  | { ok: false; message: string; details?: string | null; hint?: string | null; code?: string | null }
>;
export type WriteRouteSpec<Args, Input extends WriteRouteInput = WriteRouteInput> = {
  readonly name: WriteRouteName;
  readonly readBody?: (request: Request) => Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; reason: string; kind?: WriteRefusalKind; status?: number }>;
  readonly commitRefused?: (args: Args) => Promise<void>;
  readonly target?: (body: Record<string, unknown>) => string | null;
  readonly subject?: (body: Record<string, unknown>) => string | null;
  readonly from?: (body: Record<string, unknown>) => string | null;
  readonly decide: (input: Input) => WriteRouteDecision<Args>;
  readonly prepare?: (caller: Caller, args: Args, reads: CallerReads, stream: boolean) => Promise<WriteRouteDecision<Args>>;
  readonly settle?: {
    readonly rpc: string;
    readonly act: (reserved: unknown, args: Args, database?: SettleDatabase) => Promise<SettleActResult>;
    readonly uiStream?: (
      value: unknown,
      args: Args,
      emit: (chunk: unknown) => void,
      closed: () => boolean,
    ) => Promise<SettleActResult>;
    readonly stream?: (value: unknown, args: Args, onDelta: (text: string) => void, signal: AbortSignal) => Promise<SettleActResult>;
    readonly streamHead?: (value: unknown, args: Args) => {
      messageId: string;
      textId: string;
      prefix?: string;
      replay: { text: string; parts: readonly Record<string, unknown>[] } | null;
    } | null;
  };
  readonly render?: (value: unknown) => Record<string, unknown>;
};

export function refuseWrite<Args>(kind: WriteRefusalKind, status: number, reason: string): WriteRouteDecision<Args> {
  return { ok: false, kind, reason, status };
}

export function rpcRefusalStatus(outcome: { code: string | null }): 409 | 502 {
  return typeof outcome.code === 'string' && /^[0-9A-Z]{5}$/.test(outcome.code) ? 409 : 502;
}

const UNSTORABLE_TEXT = /\u0000|[\uD800-\uDFFF]/u;

export function holdsUnstorableText(value: unknown): boolean {
  const pending: unknown[] = [value];
  while (pending.length > 0) {
    const item = pending.pop();
    if (typeof item === 'string') {
      if (UNSTORABLE_TEXT.test(item)) return true;
    } else if (Array.isArray(item)) {
      for (const child of item) pending.push(child);
    } else if (isRecord(item)) {
      for (const [key, child] of Object.entries(item)) pending.push(key, child);
    }
  }
  return false;
}

export function stringField(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export function uuidField(value: unknown): string | null {
  const trimmed = stringField(value);
  return trimmed !== null && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed) ? trimmed : null;
}

export function timeZoneField(value: unknown): string | null {
  return typeof value === 'string' && value.length <= 64 ? value : null;
}

export function integerField(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  return value;
}

export function booleanField(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

export function timestampField(value: unknown): string | null {
  const raw = stringField(value);
  if (raw === null) return null;
  return Number.isNaN(Date.parse(raw)) ? null : raw;
}

export function isoDay(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return match ? match[1] : null;
}

export function organizationIdField(body: Record<string, unknown>): string | null {
  return stringField(body.organizationId);
}

export function typeRefusalKind(admits: readonly AccountType[]): WriteRefusalKind {
  if (admits.length === 1 && admits[0] === 'platform_admin') return 'not-a-platform-admin';
  if (admits.length === 1 && admits[0] === 'ngo') return 'not-an-ngo-account';
  if (admits.length === 1 && admits[0] === 'volunteer') return 'not-a-volunteer';
  return 'refused';
}

function typeRefusalReason(admits: readonly AccountType[], accountType: AccountType): string {
  if (admits.length === 1 && admits[0] === 'ngo') {
    const decision = ngoOnlyActionAllowed(accountType);
    if (!decision.ok) return decision.reason;
  }
  const who = admits.length === 1 && admits[0] === 'platform_admin' ? 'platform administrators' : `${admits.join(', ')} accounts`;
  return `this action is available to ${who} only â€” the caller's account is of type ${JSON.stringify(accountType)}`;
}

export function writeGateDecision(name: WriteRouteName, standing: WriteStanding): WriteRouteDecision<'admitted'> {
  const route = WRITE_ROUTES[name];
  if (standing.kind === 'unreadable') {
    return refuseWrite('refused', 502, `the caller's standing could not be read, so no decision was made: ${standing.detail}`);
  }
  if (standing.kind === 'account' && standing.lifecycle === 'deactivated') {
    return refuseWrite('account-deactivated', 403, 'this account is deactivated, so it may perform no write');
  }
  if (route.standing.kind === 'account-absent-by-design') return { ok: true, args: 'admitted' };
  if (standing.kind === 'no-account') {
    return refuseWrite('no-account', 409, 'complete signup before this action â€” the caller holds no account yet');
  }
  const admits: readonly AccountType[] = route.standing.admits;
  if (!admits.includes(standing.accountType)) {
    return refuseWrite(typeRefusalKind(admits), 403, typeRefusalReason(admits, standing.accountType));
  }
  return { ok: true, args: 'admitted' };
}

export function writePipeline<Args, Input extends WriteRouteInput = WriteRouteInput>(
  spec: WriteRouteSpec<Args, Input>,
  input: WriteRouteInput,
): WriteRouteDecision<Args> {
  const gate = writeGateDecision(spec.name, input.standing);
  if (!gate.ok) return gate;
  if (WRITE_ROUTES[spec.name].standing.kind === 'account-required' && input.standing.kind === 'account') {
    return spec.decide({ ...input, standing: input.standing } as Input);
  }
  return spec.decide(input as Input);
}
