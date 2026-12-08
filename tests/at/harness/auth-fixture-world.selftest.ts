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

  it('refuses to link a GitHub account another account holds', async () => {
    const auth = world('sign-in');
    const email = 'lee@example.org';
    await auth.port.signUp({ type: 'volunteer', email, password: 'Lee-pass-2026' });
    auth.openConfirmation();
    const link = await auth.port.linkGithub();
    expect(!link.ok && link.refusal.kind).toBe('github-taken');
    expect(auth.session().kind === 'unfinished' && auth.session()).toMatchObject({ account: { email, github: null } });

    await auth.port.finishLater();
    const signedIn = await auth.port.continueWith('github', null);
    expect(signedIn.ok && account(signedIn.value)).toEqual({ kind: 'signed-in', email: 'sam.rivera@gmail.com' });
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

describe('the sample auth world never lets a late answer replace a newer session', () => {
  it('keeps the session a confirmation link opened while a sign-up was pending', async () => {
    const auth = world('sign-up');
    const email = 'lee@example.org';
    await auth.port.signUp({ type: 'volunteer', email, password: 'Lee-pass-2026' });
    auth.tick(5_000);
    const pending = auth.port.signUp({ type: 'volunteer', email, password: 'Lee-pass-2026' });
    auth.openConfirmation();
    const late = await pending;
    expect(late.ok, 'the overtaken answer is a refusal').toBe(false);
    expect(account(auth.session())).toEqual({ kind: 'unfinished', email });
    expect(auth.outbox()).toEqual({ kind: 'confirmed', email });
  });
});

describe('the sample auth world changes nothing on a refused sign-up', () => {
  it('keeps the session and the outbox when a sign-up is too soon', async () => {
    const auth = world('sign-up');
    await auth.port.signUp({ type: 'ngo', email: 'first@example.org', password: 'First-2026' });
    await auth.port.signUp({ type: 'ngo', email: 'second@example.org', password: 'Second-2026' });
    auth.tick(10_000);
    const session = auth.session();
    const outbox = auth.outbox();
    const again = await auth.port.signUp({ type: 'volunteer', email: 'first@example.org', password: 'First-2027' });
    expect(!again.ok && again.refusal).toEqual({ kind: 'too-soon', retryInSeconds: 50 });
    expect(auth.session()).toBe(session);
    expect(auth.outbox()).toEqual(outbox);
  });
});

describe('the sample auth world lets a reset link work once', () => {
  it('drops a used link even when a too-soon request follows', async () => {
    const auth = world('forgot');
    const email = 'dana@harborkitchen.org';
    await auth.port.requestReset(email);
    auth.openResetLink();
    expect(auth.session()).toEqual({ kind: 'recovering', email });
    expect((await auth.port.saveNewPassword('Harbor-2030')).ok).toBe(true);

    auth.tick(10_000);
    const again = await auth.port.requestReset(email);
    expect(!again.ok && again.refusal.kind).toBe('too-soon');
    expect(auth.outbox().kind, 'no link is offered again').not.toBe('reset');
    auth.openResetLink();
    expect(auth.session().kind).toBe('signed-out');
  });

  it('drops a link opened while a second request was pending', async () => {
    const auth = world('forgot');
    const email = 'dana@harborkitchen.org';
    await auth.port.requestReset(email);
    auth.tick(10_000);
    const pending = auth.port.requestReset(email);
    auth.openResetLink();
    await pending;
    expect(auth.outbox().kind).toBe('empty');
    expect((await auth.port.saveNewPassword('Harbor-2030')).ok).toBe(true);
    auth.openResetLink();
    expect(auth.session().kind).toBe('signed-out');
  });

  it('offers a fresh link once the wait is over', async () => {
    const auth = world('forgot');
    const email = 'dana@harborkitchen.org';
    await auth.port.requestReset(email);
    auth.openResetLink();
    auth.tick(61_000);
    await auth.port.requestReset(email);
    expect(auth.outbox()).toEqual({ kind: 'reset', email, known: true });
  });
});

describe('the sample auth world signs in the account a confirmation link confirms', () => {
  it('switches to the confirmed account after a GitHub sign-up', async () => {
    const auth = world('sign-up');
    const email = 'lee@example.org';
    await auth.port.signUp({ type: 'volunteer', email, password: 'Lee-pass-2026' });
    const github = await auth.port.continueWith('github', 'volunteer');
    expect(github.ok && account(github.value)).toEqual({ kind: 'unfinished', email: 'sam.rivera@gmail.com' });
    expect(auth.outbox()).toEqual({ kind: 'confirm', email });

    const heard: AuthSession[] = [];
    auth.port.subscribe((session) => heard.push(session));
    auth.openConfirmation();
    expect(account(auth.session())).toEqual({ kind: 'unfinished', email });
    expect(heard.map(account)).toEqual([{ kind: 'unfinished', email }]);
    expect(auth.outbox()).toEqual({ kind: 'confirmed', email });
    expect(auth.knownEmails()).toContain(email);
  });
});
