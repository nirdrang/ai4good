import {
  isRecord,
  refuseWrite,
  stringField,
  uuidField,
  type AccountWriteRouteInput,
  type WriteRouteDecision,
} from './write-routes.ts';

const MATCH_BODY_KEYS: ReadonlySet<string> = new Set(['projectId', 'volunteerId', 'reason']);

export type VolunteerMatchArgs = {
  readonly p_account_id: string;
  readonly p_project_id: string;
  readonly p_volunteer_id: string;
  readonly p_reason: string;
};

export type VolunteerMatchRender = {
  matchId: string | null;
  projectId: string | null;
  volunteerId: string | null;
  state: string | null;
  changed: boolean;
};

export function volunteerIdField(body: Record<string, unknown>): string | null {
  return stringField(body.volunteerId);
}

export function decideVolunteerMatch(input: AccountWriteRouteInput): WriteRouteDecision<VolunteerMatchArgs> {
  const extras = Object.keys(input.body).filter((key) => !MATCH_BODY_KEYS.has(key));
  if (extras.length > 0) {
    return refuseWrite('invalid-request', 400, `the match does not accept ${extras.join(', ')} — it takes projectId, volunteerId and reason only`);
  }
  const projectId = uuidField(input.body.projectId);
  if (projectId === null) {
    return refuseWrite('invalid-request', 400, 'the match must name the project by id (projectId)');
  }
  const volunteerId = input.subject;
  if (volunteerId === null) {
    return refuseWrite('invalid-request', 400, 'the match must name the volunteer by account id (volunteerId)');
  }
  const reason = stringField(input.body.reason);
  if (reason === null) {
    return refuseWrite('invalid-request', 400, 'the match must carry a reason');
  }
  const volunteer = input.standing.subject;
  if (volunteer === null || volunteer.accountType !== 'volunteer') {
    return refuseWrite('not-a-volunteer', 409, `account ${volunteerId} is not a volunteer account`);
  }
  if (volunteer.lifecycle === 'deactivated') {
    return refuseWrite('volunteer-deactivated', 409, `volunteer ${volunteerId} is deactivated`);
  }
  return {
    ok: true,
    args: { p_account_id: input.caller.id, p_project_id: projectId, p_volunteer_id: volunteerId, p_reason: reason },
  };
}

export function renderVolunteerMatch(value: unknown): VolunteerMatchRender {
  const row = isRecord(value) ? value : null;
  const text = (field: unknown) => (typeof field === 'string' ? field : null);
  return {
    matchId: text(row?.match_id),
    projectId: text(row?.project_id),
    volunteerId: text(row?.volunteer_id),
    state: text(row?.state),
    changed: row?.changed === true,
  };
}
