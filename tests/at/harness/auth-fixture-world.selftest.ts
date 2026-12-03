import { describe, expect, it } from 'vitest';
import { openAuthWorld, type AuthScenario } from '../../../design/astra/src/auth-fixture-world.ts';
import type { AuthSession } from '../../../src/components/sign-in/model.ts';

const ALIAS = 'sam.rivera+linkedagain@gmail.com';

function world(scenario: AuthScenario) {
  let clock = 0;
  const opened = openAuthWorld(scenario, { pace: 'test', now: () => clock });
  return { ...opened, tick: (ms: number) => (clock += ms) };
}

function account(session: AuthSession): { kind: AuthSession['kind']; email: string | null } {
  return {
    kind: session.kind,
    email: session.kind === 'unfinished' || session.kind === 'signed-in' ? session.account.email : null,
  };
}

describe('the sample auth world finds a provider sign-in by its identity', () => {
  it('signs in with GitHub to the account GitHub is linked to', async () => {
    const auth = world('sign-up');
    await auth.port.signUp({ type: 'volunteer', email: ALIAS, password: 'Linked-2026' });
    auth.openConfirmation();
    expect((await auth.port.linkGithub()).ok).toBe(true);
    expect((await auth.port.finishVolunteer({ terms: true })).ok).toBe(true);
    await auth.port.signOut();

    const signedIn = await auth.port.continueWith('github', null);
    expect(signedIn.ok && account(signedIn.value)).toEqual({ kind: 'signed-in', email: ALIAS });
    expect(auth.knownEmails(), 'no second account').toEqual([ALIAS]);
  });

  it('signs in with Google to the account with the Google email', async () => {
    const auth = world('sign-in');
    const signedIn = await auth.port.continueWith('google', null);
    expect(signedIn.ok && account(signedIn.value)).toEqual({ kind: 'signed-in', email: 'dana@harborkitchen.org' });
  });

  it('creates an account only when no account holds the identity', async () => {
    const auth = world('sign-up');
    const first = await auth.port.continueWith('github', null);
    expect(first.ok && account(first.value)).toEqual({ kind: 'unfinished', email: 'sam.rivera@gmail.com' });
    await auth.port.finishLater();
    const again = await auth.port.continueWith('github', null);
    expect(again.ok && account(again.value)).toEqual({ kind: 'unfinished', email: 'sam.rivera@gmail.com' });
    expect(auth.knownEmails()).toEqual(['sam.rivera@gmail.com']);
  });
});
