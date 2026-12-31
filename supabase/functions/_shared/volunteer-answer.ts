import { renderCopy, type Copy } from './notification-copy.ts';
import { channelsFor, taxonomyRow, type Channel, type TaxonomyRow } from './notification-taxonomy.ts';
import {
  isRecord,
  refuseWrite,
  stringField,
  uuidField,
  type AccountWriteRouteInput,
  type WriteRouteDecision,
} from './write-routes.ts';

export const VOLUNTEER_TERMS_VERSION = '1';

export const DECLINE_REASONS = ['no-time', 'skills', 'not-interested', 'other'] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];

const DECLINE_NOTE_MAX = 300;
const ACCEPT_KEYS: ReadonlySet<string> = new Set(['matchId', 'answer', 'agreedTermsVersion']);
const DECLINE_KEYS: ReadonlySet<string> = new Set(['matchId', 'answer', 'reason', 'note']);

export type MatchAnswer =
  | { readonly matchId: string; readonly answer: 'accept'; readonly agreedTermsVersion: string | null }
  | { readonly matchId: string; readonly answer: 'decline'; readonly reason: DeclineReason; readonly note: string | null };

const NEXT_STEP = {
  briefFinished: 'Nothing to do now. Next, %2$s writes the requirements, the list of what the tool must do.\n\nIf %2$s has a question for you, it waits on your project page in ai4good. You get no email about it, so look there from time to time.',
  briefChanged: 'Next: finish the planning chat again, from Your projects in ai4good. You changed your brief. Finish before %2$s starts the requirements, or your change is left out of them.',
} as const;

type ConsentPayload = { readonly volunteer: string; readonly project: string; readonly nextStep: string; readonly brief: 'finished' | 'changed' };
type ConsentMessage = { readonly payload: ConsentPayload; readonly copy: Copy };

export type ConsentNotice = {
  readonly channels: readonly Channel[];
  readonly briefFinished: ConsentMessage;
  readonly briefChanged: ConsentMessage;
};

function consentNotice(row: TaxonomyRow): ConsentNotice {
  const message = (brief: ConsentPayload['brief'], nextStep: string): ConsentMessage => {
    const payload = { volunteer: '%1$s', project: '%3$s', nextStep, brief };
    return { payload, copy: renderCopy(row, payload) };
  };
  return { channels: channelsFor(row), briefFinished: message('finished', NEXT_STEP.briefFinished), briefChanged: message('changed', NEXT_STEP.briefChanged) };
}

export type MatchAnswerArgs = {
  readonly p_account_id: string;
  readonly p_match_id: string;
  readonly p_answer: 'accept' | 'decline';
  readonly p_terms_version: string;
  readonly p_agreed_terms_version: string | null;
  readonly p_decline_reason: DeclineReason | null;
  readonly p_decline_note: string | null;
  readonly p_ip: string | null;
  readonly p_notice: ConsentNotice | null;
};

export type MatchAnswerRender = {
  matchId: string | null;
  projectId: string | null;
  state: string | null;
  termsSigned: boolean;
  changed: boolean;
};

function isDeclineReason(value: unknown): value is DeclineReason {
  return typeof value === 'string' && (DECLINE_REASONS as readonly string[]).includes(value);
}

export function parseMatchAnswer(body: Record<string, unknown>): { ok: true; value: MatchAnswer } | { ok: false; reason: string } {
  const matchId = uuidField(body.matchId);
  if (matchId === null) return { ok: false, reason: 'the answer must name the match by id (matchId)' };
  const allowed = body.answer === 'accept' ? ACCEPT_KEYS : body.answer === 'decline' ? DECLINE_KEYS : null;
  if (allowed === null) return { ok: false, reason: 'the answer must be accept or decline' };
  const extras = Object.keys(body).filter((key) => !allowed.has(key));
  if (extras.length > 0) return { ok: false, reason: `the ${body.answer} answer does not accept ${extras.join(', ')}` };

  if (body.answer === 'accept') {
    if (body.agreedTermsVersion !== undefined && stringField(body.agreedTermsVersion) === null) {
      return { ok: false, reason: 'agreedTermsVersion must name a terms version' };
    }
    return { ok: true, value: { matchId, answer: 'accept', agreedTermsVersion: stringField(body.agreedTermsVersion) } };
  }

  if (!isDeclineReason(body.reason)) return { ok: false, reason: `a decline reason is one of ${DECLINE_REASONS.join(', ')}` };
  if (body.note !== undefined && typeof body.note !== 'string') return { ok: false, reason: 'the decline note must be text' };
  const note = stringField(body.note);
  if (note !== null && [...note].length > DECLINE_NOTE_MAX) {
    return { ok: false, reason: `the decline note holds at most ${DECLINE_NOTE_MAX} characters` };
  }
  if (body.reason === 'other' && note === null) return { ok: false, reason: 'a decline for another reason needs a note' };
  return { ok: true, value: { matchId, answer: 'decline', reason: body.reason, note } };
}

export function decideMatchAnswer(input: AccountWriteRouteInput): WriteRouteDecision<MatchAnswerArgs> {
  const parsed = parseMatchAnswer(input.body);
  if (!parsed.ok) return refuseWrite('invalid-request', 400, parsed.reason);
  const answer = parsed.value;
  const row = taxonomyRow('match.consented');
  if (row === undefined) return refuseWrite('refused', 502, 'match.consented is missing from the notification taxonomy');
  return {
    ok: true,
    args: {
      p_account_id: input.caller.id,
      p_match_id: answer.matchId,
      p_answer: answer.answer,
      p_terms_version: VOLUNTEER_TERMS_VERSION,
      p_agreed_terms_version: answer.answer === 'accept' ? answer.agreedTermsVersion : null,
      p_decline_reason: answer.answer === 'decline' ? answer.reason : null,
      p_decline_note: answer.answer === 'decline' ? answer.note : null,
      p_ip: input.ip,
      p_notice: answer.answer === 'accept' ? consentNotice(row) : null,
    },
  };
}

export function renderMatchAnswer(value: unknown): MatchAnswerRender {
  const row = isRecord(value) ? value : null;
  const text = (field: unknown) => (typeof field === 'string' ? field : null);
  return {
    matchId: text(row?.match_id),
    projectId: text(row?.project_id),
    state: text(row?.state),
    termsSigned: row?.terms_signed === true,
    changed: row?.changed === true,
  };
}
