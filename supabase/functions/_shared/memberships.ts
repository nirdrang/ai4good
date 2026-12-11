import { COUNTRIES } from './countries.ts';
import { validateOrganizationName } from './accounts.ts';
import { isRecord, type AccountWriteRouteInput, type WriteRouteDecision } from './write-routes.ts';

export const ORG_ROLES = ['admin', 'member'] as const;

export type OrgRole = (typeof ORG_ROLES)[number];

export function parseOrgRole(raw: unknown): OrgRole | null {
  if (typeof raw !== 'string') return null;
  const candidate = raw.trim();
  return (ORG_ROLES as readonly string[]).includes(candidate) ? (candidate as OrgRole) : null;
}

export type OrgAdminRefusalKind = 'not-a-member' | 'not-an-admin';

export type OrgAdminDecision =
  | { ok: true; role: 'admin' }
  | { ok: false; kind: OrgAdminRefusalKind; reason: string };

export function orgAdminActionAllowed(role: OrgRole | null): OrgAdminDecision {
  if (role === 'admin') return { ok: true, role: 'admin' };
  if (role === 'member') {
    return {
      ok: false,
      kind: 'not-an-admin',
      reason:
        'this action is available to the admin of this organisation only — the caller holds the member role here, ' +
        'and a role is held per organisation, so admin standing in another organisation does not carry into this one',
    };
  }
  return {
    ok: false,
    kind: 'not-a-member',
    reason:
      'this action is available to members of this organisation only — the caller holds no membership in it, ' +
      'and membership is held per organisation, so acting in one organisation grants nothing in another',
  };
}

export type OrganizationRenameArgs = {
  readonly p_account_id: string;
  readonly p_organization_id: string;
  readonly p_name: string;
};

export function decideOrganizationRename(input: AccountWriteRouteInput): WriteRouteDecision<OrganizationRenameArgs> {
  if (input.target === null) {
    return { ok: false, kind: 'invalid-request', reason: 'an organisation rename must name the organisation to rename', status: 400 };
  }
  const allowed = orgAdminActionAllowed(input.standing.orgRole);
  if (!allowed.ok) return { ok: false, kind: allowed.kind, reason: allowed.reason, status: 403 };
  const name = validateOrganizationName(input.body.name);
  if (!name.ok) return { ok: false, kind: 'invalid-name', reason: name.reason, status: 400 };
  return { ok: true, args: { p_account_id: input.caller.id, p_organization_id: input.target, p_name: name.value } };
}

export type OrganizationProfileArgs = {
  readonly p_account_id: string;
  readonly p_organization_id: string;
  readonly p_name: string;
  readonly p_mission: string;
  readonly p_country: string;
  readonly p_website: string | null;
  readonly p_logo: string | null;
};

export const ORGANIZATION_NAME_MAX = 120;
export const ORGANIZATION_MISSION_MAX = 600;
export const ORGANIZATION_LOGO_MAX_BYTES = 2 * 1024 * 1024;

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function graphemeCount(text: string): number {
  return Array.from(graphemes.segment(text)).length;
}

function nonEmptyProfileText(raw: unknown, field: string): { ok: true; value: string } | { ok: false; reason: string } {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return { ok: false, reason: `an organisation needs a non-empty ${field}` };
  }
  return { ok: true, value: raw.trim() };
}

function optionalProfileText(raw: unknown, field: string): { ok: true; value: string | null } | { ok: false; reason: string } {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (typeof raw !== 'string') return { ok: false, reason: `an organisation ${field} is text or absent` };
  return { ok: true, value: raw.trim() === '' ? null : raw.trim() };
}

const LOGO_SIGNATURES: Readonly<Record<string, (head: Uint8Array) => boolean>> = {
  png: (head) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, at) => head[at] === byte),
  webp: (head) => String.fromCharCode(...head.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...head.subarray(8, 12)) === 'WEBP',
};

const LOGO_DATA_URL = /^data:image\/(png|webp);base64,([A-Za-z0-9+/]*={0,2})$/;

function base64Bytes(payload: string): number {
  const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
  return Math.floor((payload.length * 3) / 4) - padding;
}

function logoProblem(logo: string): string | null {
  const [, kind, payload] = LOGO_DATA_URL.exec(logo) ?? [];
  if (kind === undefined || payload === undefined || payload.length < 16 || payload.length % 4 !== 0
    || !LOGO_SIGNATURES[kind](Uint8Array.from(atob(payload.slice(0, 16)), (char) => char.charCodeAt(0)))) {
    return 'an organisation logo is a PNG or WebP image in a data:image/png;base64 or data:image/webp;base64 URL';
  }
  if (base64Bytes(payload) >= ORGANIZATION_LOGO_MAX_BYTES) return 'an organisation logo is under 2 MB';
  return null;
}

export function decideOrganizationProfile(input: AccountWriteRouteInput): WriteRouteDecision<OrganizationProfileArgs> {
  if (input.target === null) {
    return {
      ok: false,
      kind: 'invalid-request',
      reason: 'an organisation profile write must name the organisation to write',
      status: 400,
    };
  }
  const allowed = orgAdminActionAllowed(input.standing.orgRole);
  if (!allowed.ok) return { ok: false, kind: allowed.kind, reason: allowed.reason, status: 403 };
  const name = validateOrganizationName(input.body.name);
  if (!name.ok) return { ok: false, kind: 'invalid-name', reason: name.reason, status: 400 };
  if (graphemeCount(name.value) > ORGANIZATION_NAME_MAX) {
    return { ok: false, kind: 'invalid-name', reason: `an organisation name has at most ${ORGANIZATION_NAME_MAX} characters`, status: 400 };
  }
  const mission = nonEmptyProfileText(input.body.mission, 'mission');
  if (!mission.ok) return { ok: false, kind: 'invalid-request', reason: mission.reason, status: 400 };
  if (graphemeCount(mission.value) > ORGANIZATION_MISSION_MAX) {
    return { ok: false, kind: 'invalid-request', reason: `an organisation mission has at most ${ORGANIZATION_MISSION_MAX} characters`, status: 400 };
  }
  const country = nonEmptyProfileText(input.body.country, 'country');
  if (!country.ok) return { ok: false, kind: 'invalid-request', reason: country.reason, status: 400 };
  if (!(COUNTRIES as readonly string[]).includes(country.value)) {
    return { ok: false, kind: 'invalid-request', reason: 'an organisation country is one of the listed country names', status: 400 };
  }
  const website = optionalProfileText(input.body.website, 'website');
  if (!website.ok) return { ok: false, kind: 'invalid-request', reason: website.reason, status: 400 };
  const logo = optionalProfileText(input.body.logo, 'logo');
  if (!logo.ok) return { ok: false, kind: 'invalid-request', reason: logo.reason, status: 400 };
  const badLogo = logo.value === null ? null : logoProblem(logo.value);
  if (badLogo !== null) return { ok: false, kind: 'invalid-request', reason: badLogo, status: 400 };
  return {
    ok: true,
    args: {
      p_account_id: input.caller.id,
      p_organization_id: input.target,
      p_name: name.value,
      p_mission: mission.value,
      p_country: country.value,
      p_website: website.value,
      p_logo: logo.value,
    },
  };
}

export type OrganizationProfileRender = {
  organizationId: string | null;
  name: string | null;
  mission: string | null;
  country: string | null;
  website: string | null;
  logo: string | null;
};

export function renderOrganizationProfile(value: unknown): OrganizationProfileRender {
  const row = isRecord(value) ? value : null;
  return {
    organizationId: typeof row?.organization_id === 'string' ? row.organization_id : null,
    name: typeof row?.name === 'string' ? row.name : null,
    mission: typeof row?.mission === 'string' ? row.mission : null,
    country: typeof row?.country === 'string' ? row.country : null,
    website: typeof row?.website === 'string' ? row.website : null,
    logo: typeof row?.logo === 'string' ? row.logo : null,
  };
}
