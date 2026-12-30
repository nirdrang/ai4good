import { describe, expect, it } from 'vitest';

import { decideSignupCompletion, type SignupCompletionArgs } from '../../../supabase/functions/_shared/accounts.ts';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../supabase/functions/_shared/acknowledgment-copy.ts';
import {
  writePipeline,
  type WriteRouteDecision,
  type WriteRouteSpec,
  type WriteStanding,
} from '../../../supabase/functions/_shared/write-routes.ts';

const ACCOUNT = '0f1d6a2e-6d1c-4a3b-9a7e-2c5b8d4f1a90';

const INPUT = {
  caller: { id: ACCOUNT, githubHandle: 'riverside-dev', githubUserId: '583231', emailVerified: true },
  body: {
    accountType: 'volunteer',
    acknowledgmentTextVersion: 'tos-2026-01+promise-2026-01',
    signerName: 'Mira Okafor',
    signerTitle: 'Volunteer',
    authorityAttestation: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement,
  },
  target: null,
  subject: null,
  ip: null,
};

function volunteer(lifecycle: 'active' | 'deactivated'): WriteStanding {
  return {
    kind: 'account',
    accountType: 'volunteer',
    lifecycle,
    orgRole: null,
    orgExists: false,
    orgSeatAccountId: null,
    subject: null,
  };
}

function route() {
  let prepared = 0;
  const spec: WriteRouteSpec<SignupCompletionArgs> = {
    name: 'complete-signup',
    decide: decideSignupCompletion,
    prepare: async (_caller, args) => {
      prepared += 1;
      return { ok: true, args };
    },
  };
  const run = async (standing: WriteStanding): Promise<WriteRouteDecision<SignupCompletionArgs>> => {
    const decision = writePipeline(spec, { ...INPUT, standing });
    return decision.ok && spec.prepare ? spec.prepare(INPUT.caller, decision.args, {} as never, false) : decision;
  };
  return { run, prepared: () => prepared };
}

describe('a repeat signup completion is refused before GitHub is read', () => {
  it('refuses an account that already finished signup with the database refusal', () => {
    expect(decideSignupCompletion({ ...INPUT, standing: volunteer('active') })).toEqual({
      ok: false,
      kind: 'refused',
      reason: `complete_signup refuses ${ACCOUNT}: this account has already completed signup`,
      status: 409,
    });
  });

  it('returns that refusal from the pipeline and never runs prepare', async () => {
    const { run, prepared } = route();
    expect(await run(volunteer('active'))).toMatchObject({ ok: false, kind: 'refused', status: 409 });
    expect(prepared(), 'the GitHub read ran for an account that already finished signup').toBe(0);
  });

  it('keeps the gate first, so a deactivated account still gets the deactivated refusal', async () => {
    const { run, prepared } = route();
    expect(await run(volunteer('deactivated'))).toMatchObject({ ok: false, kind: 'account-deactivated', status: 403 });
    expect(prepared()).toBe(0);
  });

  it('still lets a caller with no account through to prepare', async () => {
    const { run, prepared } = route();
    expect(await run({ kind: 'no-account' })).toMatchObject({ ok: true, args: { p_account_id: ACCOUNT, p_github_handle: 'riverside-dev' } });
    expect(prepared()).toBe(1);
  });
});
