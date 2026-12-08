import { expect } from 'vitest';
import { eventually } from '../../harness/screen.ts';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { atTest } from './_bind.ts';
import { DANA, SAM, signInScreens, type SignInPage } from './_sign-in-screen.ts';

const withSignIn = signInScreens();
const UI = { surface: 'ui', timeoutMs: { loop: 120_000 } } as const;
const TYPE_ERROR = 'Choose nonprofit or volunteer developer to continue.';
const SHORT = 'Hëllo-🙂';
const RESEND_WAIT_SECONDS = 60;
const OUTAGE = 'This service is not answering. Try again in a few minutes.';

async function secondsLeft(screen: SignInPage, waitLine: string): Promise<number> {
  const text = await screen.text(waitLine);
  const match = /^You can send another link in (\d+) seconds?\.$/.exec(text);
  if (!match) throw new Error(`${waitLine} reads "${text}"`);
  return Number(match[1]);
}

async function waitsBeforeResending(screen: SignInPage, button: string, waitLine: string, ready: string, most: number): Promise<void> {
  expect(await screen.text(button)).toBe(ready);
  expect(await screen.attribute(button, 'disabled'), 'a second send waits').not.toBeNull();
  const left = await secondsLeft(screen, waitLine);
  expect(left, `${waitLine} counts down from the last send`).toBeLessThanOrEqual(most);
  expect(left).toBeGreaterThan(most - 5);
  await screen.fastForward(left * 1000);
  await eventually(`${button} works again when the wait ends`, () => screen.attribute(button, 'disabled'), (disabled) => disabled === null);
  await screen.gone(waitLine);
}

atTest('AT-001.42', 'sign-up asks the account type first and checks email and an 8-character password', UI, async (ctx) => {
  for (const viewport of ['phone', 'desktop'] as const) {
    await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport }, async (screen) => {
      const form = await screen.text('signup-form');
      expect(form, 'no platform admin account type').not.toMatch(/admin/i);
      expect(await screen.text('type-ngo')).toContain('Nonprofit');
      expect(await screen.text('type-volunteer')).toContain('Volunteer developer');
      expect(await screen.count('type-ngo') + (await screen.count('type-volunteer'))).toBe(2);

      await screen.click('signup-google');
      await eventually('the type error shows', () => screen.text('signup-form'), (text) => text.includes(TYPE_ERROR));
      const afterGoogle = await screen.text('signup-form');
      expect(afterGoogle, 'Google before a type flags only the type').not.toContain('Enter your email address.');
      expect(afterGoogle).not.toContain('Choose a password.');
      expect(await screen.attribute('signup-email', 'aria-invalid')).toBe('false');

      await screen.click('signup-submit');
      await screen.focusMovesTo(screen.radio('type-ngo'), 'the nonprofit choice');
      const empty = await screen.text('signup-form');
      expect(empty).toContain('Enter your email address.');
      expect(empty).toContain('Choose a password.');
      expect(
        empty.indexOf(TYPE_ERROR),
        'the type error comes before the email error',
      ).toBeLessThan(empty.indexOf('Enter your email address.'));

      await screen.click('type-ngo');
      await screen.shows('ngo-privacy-note');
      expect(await screen.above('ngo-privacy-note', 'signup-google'), 'the privacy note sits above Google').toBe(true);
      expect(await screen.text('signup-form'), 'choosing a type keeps the field errors').toContain('Choose a password.');

      await screen.click('type-volunteer');
      expect(await screen.text('volunteer-github-note')).toContain('GitHub is required for volunteers, and the link is permanent.');
      expect(await screen.above('signup-github', 'signup-google'), 'GitHub comes before Google').toBe(true);
      expect(await screen.count('ngo-privacy-note')).toBe(0);

      await screen.fill('signup-email', 'sam.rivera@gmail');
      await screen.fill('signup-password', SHORT);
      await screen.click('signup-submit');
      await screen.focusMovesTo('signup-email', 'the malformed email');
      const malformed = await screen.text('signup-form');
      expect(malformed).toContain('Enter an email like name@example.org.');
      expect(malformed, 'the length counts what the person sees').toContain('Use at least 8 characters. It has 7.');
      expect(await screen.value('signup-email')).toBe('sam.rivera@gmail');
      expect(await screen.value('signup-password')).toBe(SHORT);
      expect(await screen.count('check-email')).toBe(0);

      await screen.fill('signup-email', SAM.email);
      await screen.click('signup-submit');
      await screen.focusMovesTo('signup-password', 'the short password');
      expect(await screen.count('check-email')).toBe(0);
      expect(await screen.value('signup-password')).toBe(SHORT);

      expect(await screen.text('preview-sign-up-people')).toContain(
        'This sample starts with no accounts, so Dana and Sam can sign up from the start. Google signs up as Dana for a nonprofit and as Sam for a volunteer; GitHub signs up as Sam.',
      );
      if (screen.phone) {
        expect(await screen.count('intro-sign-in')).toBe(0);
        await screen.click('header-sign-in');
      } else {
        expect(await screen.count('header-sign-in')).toBe(0);
        await screen.click('intro-sign-in');
      }
      await screen.shows('signin-form');
    });
  }
});

atTest('AT-001.43', 'an email sign-up confirms its email before it can sign in', UI, async (ctx) => {
  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'phone' }, async (screen) => {
    await screen.installClock();
    const email = 'lena@riversideshelter.org';
    const password = 'Riverside-2026';
    await screen.signUpByEmail('ngo', email, password);
    expect(await screen.text('check-email-address')).toBe(email);
    expect(await screen.attribute('resend-email', 'disabled'), 'the first mail starts the wait').not.toBeNull();
    expect(await secondsLeft(screen, 'resend-wait')).toBeGreaterThan(RESEND_WAIT_SECONDS - 5);
    await screen.shows('change-email');

    await screen.click('change-email');
    await screen.shows('signup-form');
    expect(await screen.value('signup-email')).toBe(email);
    expect(await screen.value('signup-password')).toBe(password);
    expect(await screen.checked(screen.radio('type-ngo'))).toBe(true);

    await screen.click('auth-back');
    expect(await screen.text('check-email-address')).toBe(email);
    await screen.fastForward(20_000);
    await screen.click('change-email');
    await screen.click('signup-submit');
    expect(await screen.text('check-email-address'), 'a second sign-up within the minute still waits for the link').toBe(email);
    await waitsBeforeResending(screen, 'resend-email', 'resend-wait', 'Resend the email', RESEND_WAIT_SECONDS - 20);

    await screen.click('resend-email');
    expect(await screen.text('resend-status')).toContain('We sent another link.');
    await screen.focusMovesTo('resend-status', 'the sent status');
    await screen.fastForward(15_000);
    await screen.click('change-email');
    await screen.click('header-sign-in');
    await screen.signIn(email, password);
    const error = await screen.text('signin-error');
    expect(error).toContain('Confirm your email before you sign in.');
    expect(await screen.count('signed-in-home')).toBe(0);
    await waitsBeforeResending(screen, 'signin-resend-confirmation', 'signin-resend-wait', 'Send the confirmation link again', RESEND_WAIT_SECONDS - 15);
    await screen.click('signin-resend-confirmation');
    expect(await screen.text('check-email-address')).toBe(email);
    expect(await screen.text('resend-status')).toContain('We sent another link.');
    expect(await screen.attribute('resend-email', 'disabled')).not.toBeNull();
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'desktop', pace: 'demo' }, async (screen) => {
    await screen.installClock();
    const email = 'lee@riversideshelter.org';
    await screen.signUpByEmail('volunteer', email, 'Riverside-2026');
    await screen.fastForward(1_000);
    expect(await screen.text('check-email-address')).toBe(email);
    await screen.click('change-email');
    await screen.click('signup-submit');
    expect(await screen.text('signup-submit')).toBe('Creating your account…');
    await screen.click('preview-confirm');
    expect(await screen.text('finish-volunteer-form')).toContain(`Email confirmed: ${email}`);
    await screen.fastForward(1_000);
    await screen.click('link-github');
    await screen.fastForward(1_000);
    expect(await screen.text('github-linked'), 'the late sign-up answer left the confirmed session').toContain('@samrivera');
    expect(await screen.count('check-email')).toBe(0);
  });

  await withSignIn(ctx, { scenario: 'check', step: 'check-email', viewport: 'desktop', pace: 'demo' }, async (screen) => {
    await screen.click('resend-email');
    await screen.click('preview-confirm');
    await screen.fill('finish-org-name', 'Harbor Kitchen');
    await screen.fill('finish-title', 'Director');
    await screen.click('finish-authority');
    await screen.click('finish-terms');
    await screen.click('finish-submit');
    const settled = await eventually(
      'the finish answer arrives',
      async () => ({ home: await screen.count('signed-in-home'), idle: await screen.buttonsNamed('Finish sign-up') }),
      (state) => state.home > 0 || state.idle > 0,
    );
    expect(settled.idle, 'the late resend answer leaves Finish sign-up busy').toBe(0);
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'phone' }, async (screen) => {
    const first = 'first@riversideshelter.org';
    await screen.signUpByEmail('ngo', first, 'Riverside-2026');
    expect(await screen.text('check-email-address')).toBe(first);
    await screen.click('change-email');
    await screen.fill('signup-email', 'second@riversideshelter.org');
    await screen.click('signup-submit');
    await screen.shows('check-email');
    await screen.click('change-email');
    await screen.click('header-sign-in');
    await screen.signIn(first, 'Riverside-2026');
    await screen.shows('signin-error');
    expect(await screen.attribute('signin-resend-confirmation', 'disabled'), 'the first address still waits after a send to another').not.toBeNull();
    expect(await secondsLeft(screen, 'signin-resend-wait')).toBeGreaterThan(RESEND_WAIT_SECONDS - 10);
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'desktop' }, async (screen) => {
    await screen.installClock();
    const first = 'first@riversideshelter.org';
    const second = 'second@riversideshelter.org';
    await screen.signUpByEmail('ngo', first, 'Riverside-2026');
    expect(await screen.text('check-email-address')).toBe(first);
    await screen.click('change-email');
    await screen.fill('signup-email', second);
    await screen.click('signup-submit');
    expect(await screen.text('check-email-address')).toBe(second);
    await screen.fastForward(10_000);
    await screen.click('change-email');
    await screen.fill('signup-email', first);
    await screen.click('signup-submit');
    await eventually('a too-soon sign-up opens Check your email for its own address', () => screen.text('check-email-address'), (text) => text === first);
    const left = await secondsLeft(screen, 'resend-wait');
    expect(left, 'the countdown comes from the refusal').toBeLessThanOrEqual(RESEND_WAIT_SECONDS - 10);
    expect(left).toBeGreaterThan(RESEND_WAIT_SECONDS - 15);
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'desktop', pace: 'demo' }, async (screen) => {
    await screen.installClock();
    await screen.signUpByEmail('ngo', 'lena@riversideshelter.org', 'Riverside-2026');
    await screen.click('intro-sign-in');
    await screen.shows('signin-form');
    await screen.fastForward(1_000);
    await screen.shows('preview-confirm');
    expect(await screen.count('check-email'), 'a late sign-up answer leaves the step the person chose').toBe(0);
    await screen.shows('signin-form');
  });
});

atTest('AT-001.44', 'the NGO finish step records the organisation, the signer and the agreement', UI, async (ctx) => {
  await withSignIn(ctx, { scenario: 'check', step: 'check-email', viewport: 'phone' }, async (screen) => {
    await screen.click('preview-confirm');
    await screen.shows('finish-ngo-form');
    expect(await screen.count('auth-back'), 'no Back to the email step').toBe(0);
    const order = ['finish-org-name', 'finish-full-name', 'finish-title', 'terms-details', 'finish-authority', 'finish-terms'];
    for (let index = 1; index < order.length; index += 1) {
      expect(await screen.above(order[index - 1], order[index]), `${order[index - 1]} comes before ${order[index]}`).toBe(true);
    }
    expect(await screen.text('finish-authority')).toContain(ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement);

    await screen.fill('finish-full-name', '');
    await screen.click('finish-submit');
    await screen.focusMovesTo('finish-org-name', 'the organisation name');
    expect(await screen.count('signed-in-home')).toBe(0);

    await screen.fill('finish-org-name', 'Harbor Community Kitchen');
    await screen.fill('finish-full-name', 'Dana Okonkwo');
    await screen.click('finish-submit');
    await screen.focusMovesTo('finish-title', 'the role');

    await screen.fill('finish-title', 'Director');
    await screen.click('finish-authority');
    await screen.click('finish-terms');
    expect(await screen.checked(screen.checkbox('finish-authority'))).toBe(true);
    expect(await screen.checked(screen.checkbox('finish-terms'))).toBe(true);
    await screen.fill('finish-org-name', 'Harbor Kitchen');
    expect(await screen.text('consent-reset')).toContain('tick both boxes again for Harbor Kitchen');
    expect(await screen.checked(screen.checkbox('finish-authority'))).toBe(false);
    expect(await screen.checked(screen.checkbox('finish-terms')), 'the Terms tick clears too').toBe(false);

    await screen.click('finish-submit');
    await screen.focusMovesTo(screen.checkbox('finish-authority'), 'the authority tick');
    await screen.click('finish-authority');
    await screen.click('finish-submit');
    await screen.focusMovesTo(screen.checkbox('finish-terms'), 'the agreement tick');
    expect(await screen.count('signed-in-home'), 'nothing is saved while a tick is missing').toBe(0);

    await screen.click('finish-terms');
    await screen.click('finish-submit');
    const home = await screen.text('signed-in-home');
    expect(home).toContain('Sign-up complete');
    expect(await screen.text('signed-in-as')).toContain('Harbor Kitchen');
    expect(await screen.text('preview-end')).toContain('Recorded: Dana Okonkwo, Director, agreed for Harbor Kitchen');
  });
});

atTest('AT-001.45', 'a volunteer finishes only after linking GitHub', UI, async (ctx) => {
  await withSignIn(ctx, { scenario: 'finish-volunteer', step: 'finish', viewport: 'desktop' }, async (screen) => {
    const form = await screen.text('finish-volunteer-form');
    expect(form).toContain('We read your public profile');
    expect(form).toContain('The link is permanent.');
    await screen.shows('link-github');
    expect(await screen.count('finish-submit')).toBe(0);

    await screen.click('link-github');
    expect(await screen.text('github-linked')).toContain('@samrivera');
    await screen.focusMovesTo('github-linked', 'the linked GitHub account');
    await screen.click('finish-submit');
    await screen.focusMovesTo(screen.checkbox('finish-terms'), 'the agreement tick');
    expect(await screen.count('signed-in-home')).toBe(0);
    await screen.click('finish-terms');
    await screen.click('finish-submit');
    expect(await screen.text('signed-in-home')).toContain('Sign-up complete');
    expect(await screen.text('signed-in-as')).toContain('@samrivera');
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'phone' }, async (screen) => {
    await screen.click('type-volunteer');
    await screen.click('signup-google');
    expect(await screen.text('finish-volunteer-form')).toContain(`Signed in with Google as ${SAM.email}`);
    await screen.shows('link-github');
    expect(await screen.count('finish-submit')).toBe(0);
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'phone' }, async (screen) => {
    await screen.click('type-volunteer');
    await screen.click('signup-github');
    expect(await screen.text('github-linked')).toContain('@samrivera');
    expect(await screen.count('link-github')).toBe(0);
    await screen.shows('finish-submit');
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'desktop' }, async (screen) => {
    const email = 'lee@riversideshelter.org';
    await screen.signUpByEmail('volunteer', email, 'Riverside-2026');
    await screen.click('change-email');
    await screen.click('signup-github');
    expect(await screen.text('github-linked')).toContain('@samrivera');
    await screen.click('finish-terms');
    expect(await screen.checked(screen.checkbox('finish-terms'))).toBe(true);
    await screen.click('preview-confirm');
    await eventually('the confirmed account takes over', () => screen.text('finish-volunteer-form'), (text) => text.includes(`Email confirmed: ${email}`));
    expect(await screen.text('preview-confirmed')).toContain(email);
    await screen.shows('link-github');
    await eventually('the Terms tick clears for the confirmed account', () => screen.checked(screen.checkbox('finish-terms')), (ticked) => !ticked);
    await screen.focusMovesTo([{ testId: 'finish-volunteer-form' }, { role: 'heading', position: 0 }], 'the finish heading');
  });

  await withSignIn(ctx, { scenario: 'sign-in', step: 'sign-up', viewport: 'desktop' }, async (screen) => {
    await screen.signUpByEmail('volunteer', 'lee@riversideshelter.org', 'Riverside-2026');
    await screen.click('preview-confirm');
    await screen.click('link-github');
    await eventually('the link is refused', () => screen.text('finish-volunteer-form'), (text) =>
      text.includes(
        'This GitHub account is already linked to another ai4good account. Sign in with GitHub to use that account, or link a different GitHub account.',
      ),
    );
    await screen.shows('link-github');
    expect(await screen.count('github-linked'), 'a GitHub account links to one ai4good account').toBe(0);
    await screen.click('finish-later');
    await screen.click('signin-github');
    expect(await screen.text('signed-in-as'), 'GitHub still signs in to the account it is linked to').toContain(SAM.email);
  });
});

atTest('AT-001.46', 'an unfinished account returns to its finish step and can finish later', UI, async (ctx) => {
  await withSignIn(ctx, { scenario: 'finish-ngo', step: 'finish', viewport: 'phone' }, async (screen) => {
    await screen.shows('finish-ngo-form');
    await screen.click('finish-later');
    expect(await screen.text('signin-notice')).toContain('sign in with your email and password');
    expect(await screen.value('signin-email'), 'Finish later fills the email').toBe(DANA.email);
    expect(await screen.above('signin-email', 'signin-google'), 'the email form comes first').toBe(true);
    expect(await screen.above('signin-github-note', 'signin-github'), 'the GitHub note sits above its button').toBe(true);
    expect(await screen.text('signin-github-note')).toBe(
      'For volunteers who have not linked GitHub yet, signing in with GitHub links it to your account for good.',
    );

    await screen.signIn(DANA.email, 'Harbor-2025');
    await screen.shows('signin-error');
    expect(await screen.above('signin-email', 'signin-google'), 'the email form stays first while the password is corrected').toBe(true);
    expect(await screen.above('signin-github-note', 'signin-github')).toBe(true);

    await screen.signIn(DANA.email, DANA.password);
    await screen.shows('finish-ngo-form');
    expect(await screen.count('signed-in-home')).toBe(0);

    await screen.click('finish-later');
    await screen.click('signin-google');
    await screen.shows('finish-ngo-form');
    expect(await screen.count('signed-in-home')).toBe(0);
  });

  await withSignIn(ctx, { scenario: 'finish-volunteer', step: 'finish', viewport: 'phone' }, async (screen) => {
    await screen.click('finish-later');
    expect(await screen.text('signin-notice')).toContain('sign in with your email and password');
    expect(await screen.value('signin-email'), 'Finish later fills the email').toBe(SAM.email);
    await screen.click('signin-github');
    await screen.shows('finish-volunteer-form');
    expect(await screen.count('signed-in-home')).toBe(0);
  });

  for (const provider of ['google', 'github'] as const) {
    await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-in', viewport: 'desktop' }, async (screen) => {
      await screen.click('to-sign-up');
      await screen.shows('auth-back');
      await screen.click(provider === 'google' ? 'type-ngo' : 'type-volunteer');
      await screen.click(`signup-${provider}`);
      const finish = provider === 'google' ? 'finish-ngo-form' : 'finish-volunteer-form';
      await screen.shows(finish);
      expect(await screen.count('auth-back'), `no Back after a ${provider} sign-up`).toBe(0);
      for (const press of [1, 2]) {
        await screen.back();
        await screen.shows(finish);
        expect(await screen.count('auth-back'), `browser Back ${press} keeps the finish step`).toBe(0);
      }
      await screen.click('finish-later');
      expect(await screen.text('signin-notice')).toContain(`sign in with ${provider === 'google' ? 'Google' : 'GitHub'}`);
      expect(await screen.value('signin-email'), 'Finish later fills the email').toBe(provider === 'google' ? DANA.email : SAM.email);
    });
  }

  await withSignIn(ctx, { scenario: 'sign-in', step: 'sign-in', viewport: 'desktop', pace: 'demo' }, async (screen) => {
    await screen.click('signin-google');
    expect(await screen.text('signin-google')).toBe('Opening Google…');
    await screen.click('sign-out');
    await screen.click('signin-github');
    expect(await screen.text('signin-github')).toBe('Opening GitHub…');
    await screen.shows('signed-in-home');
  });
});

atTest('AT-001.47', 'a wrong password or malformed email on sign-in says which one is wrong', UI, async (ctx) => {
  await withSignIn(ctx, { scenario: 'sign-in', step: 'sign-in', viewport: 'phone' }, async (screen) => {
    await screen.fill('signin-email', DANA.email);
    await screen.fill('signin-password', 'Harbor-2025');
    await screen.click('signin-password-toggle');
    expect(await screen.passwordShown('signin-password')).toBe(true);
    await screen.click('signin-submit');
    expect(await screen.text('signin-error')).toContain('That email and password do not match.');
    await screen.focusMovesTo('signin-password', 'the password field');
    expect(await screen.value('signin-password')).toBe('');
    expect(await screen.passwordShown('signin-password'), 'a failed sign-in hides the password').toBe(false);
    expect(await screen.value('signin-email')).toBe(DANA.email);

    await screen.fill('signin-password', 'Harbor');
    expect(await screen.text('signin-error'), 'the error stays while retyping').toContain('do not match');

    await screen.fill('signin-email', 'dana@harborkitchen');
    await screen.fill('signin-password', '');
    await screen.click('signin-submit');
    await eventually('the email message shows', () => screen.text('signin-error'), (text) => text.startsWith('Check the email address'));
    expect(await screen.text('signin-error')).not.toContain('password');
    expect(await screen.attribute('signin-email', 'aria-invalid'), 'the malformed email is marked').toBe('true');
    await screen.focusMovesTo('signin-email', 'the malformed email');

    await screen.fill('signin-email', 'dana@harborkitchen.');
    expect(await screen.attribute('signin-email', 'aria-invalid'), 'a still malformed email stays marked').toBe('true');
    await screen.fill('signin-email', DANA.email);
    await screen.gone('signin-error');
    expect(await screen.attribute('signin-email', 'aria-invalid'), 'the corrected email is no longer marked').not.toBe('true');

    await screen.fill('signin-email', '');
    await screen.click('signin-submit');
    expect(await screen.text('signin-error')).toContain('Enter your email and password.');
    await screen.fill('signin-email', DANA.email);
    expect(await screen.text('signin-error'), 'the message stays while a field is still empty').toContain('Enter your email and password.');
    await screen.fill('signin-password', 'Harbor-2025');
    await screen.gone('signin-error');

    await screen.click('forgot-password');
    await screen.shows('forgot-form');
    expect(await screen.value('forgot-email')).toBe(DANA.email);
  });

  await withSignIn(ctx, { scenario: 'check', step: 'sign-in', viewport: 'desktop', outage: true }, async (screen) => {
    await screen.click('signin-google');
    await eventually('a refused Google sign-in says why', () => screen.text('signin-form'), (text) => text.includes(OUTAGE));
    await screen.signIn(DANA.email, DANA.password);
    expect(await screen.text('signin-error')).toContain('Confirm your email before you sign in.');
    await screen.click('signin-resend-confirmation');
    await eventually('a refused resend says why', () => screen.text('signin-form'), (text) => text.includes(OUTAGE));
    await screen.click('to-sign-up');
    await screen.click('type-ngo');
    await screen.click('signup-google');
    await eventually('a refused Google sign-up says why', () => screen.text('signup-form'), (text) => text.includes(OUTAGE));
  });

  await withSignIn(ctx, { scenario: 'sign-in', step: 'sign-in', viewport: 'desktop', pace: 'demo' }, async (screen) => {
    await screen.installClock();
    await screen.signIn(DANA.email, 'Harbor-2025');
    await screen.click('forgot-password');
    await screen.shows('forgot-form');
    await screen.fastForward(1_000);
    await screen.click('forgot-to-sign-in');
    await screen.focusMovesTo([{ role: 'heading', name: 'Sign in' }], 'the heading, not the password a late refusal asked for');
    expect(await screen.count('signin-error')).toBe(0);
  });
});

atTest('AT-001.48', 'reset gives one answer for any email and the new password replaces the old', UI, async (ctx) => {
  await withSignIn(ctx, { scenario: 'forgot', step: 'forgot', viewport: 'phone' }, async (screen) => {
    await screen.installClock();
    const sentFor = async (email: string): Promise<string> => {
      await screen.fill('forgot-email', email);
      await screen.click('forgot-submit');
      const words = (await screen.text('reset-sent')).split(email).join('<email>').replace(/\d+ seconds/, 'N seconds');
      await screen.shows('reset-resend');
      return words;
    };
    const unknown = await sentFor('nobody@example.org');
    await screen.click('reset-sent-to-sign-in');
    await screen.click('forgot-password');
    const known = await sentFor(DANA.email);
    expect(known, 'the same words whether or not an account uses the email').toBe(unknown);
    expect(await screen.attribute('reset-resend', 'disabled'), 'the first mail starts the wait').not.toBeNull();
    await screen.fastForward(20_000);
    await screen.click('auth-back');
    await screen.click('forgot-submit');
    await waitsBeforeResending(screen, 'reset-resend', 'reset-wait', 'Send another reset link', RESEND_WAIT_SECONDS - 20);
    await screen.click('reset-resend');
    expect(await screen.text('reset-resend-status')).toContain('We sent another link.');
    await screen.focusMovesTo('reset-resend-status', 'the sent status');
    expect(await secondsLeft(screen, 'reset-wait')).toBeGreaterThan(RESEND_WAIT_SECONDS - 5);

    await screen.click('preview-reset-link');
    await screen.back();
    await screen.shows('new-password-form');
    await screen.gone('auth-back');
    await screen.fill('new-password', 'Short-1');
    await screen.click('new-password-submit');
    expect(await screen.text('new-password-form')).toContain('Use at least 8 characters. It has 7.');
    await screen.focusMovesTo('new-password', 'the new password');

    await screen.fill('new-password', DANA.password);
    await screen.click('new-password-submit');
    await eventually('the same password is refused', () => screen.text('new-password-form'), (text) => text.includes('Choose a password different from your current one.'));
    expect(await screen.attribute('new-password', 'aria-invalid')).toBe('true');
    await screen.focusMovesTo('new-password', 'the refused password');
    expect(await screen.count('signin-notice')).toBe(0);

    await screen.fill('new-password', 'Harbor-2027');
    await screen.click('new-password-submit');
    expect(await screen.text('signin-notice')).toContain('Password changed.');
    await screen.focusMovesTo('signin-password', 'the password field');

    await screen.signIn(DANA.email, DANA.password);
    expect(await screen.text('signin-error'), 'the old password no longer works').toContain('do not match');

    await screen.fastForward((RESEND_WAIT_SECONDS + 1) * 1000);
    await screen.click('forgot-password');
    await screen.fill('forgot-email', DANA.email);
    await screen.click('forgot-submit');
    await screen.click('reset-sent-to-sign-in');
    await screen.fill('signin-email', SAM.email);
    await screen.fill('signin-password', SAM.password);
    await screen.click('preview-reset-link');
    await screen.back();
    await screen.shows('new-password-form');
    await screen.gone('auth-back');
    expect(await screen.value('new-password'), 'the reset link opens with an empty new password').toBe('');
    await screen.fill('new-password', DANA.password);
    expect(await screen.text('new-password-form'), 'the earlier refusal no longer applies').not.toContain('Choose a password different from your current one.');
    expect(await screen.attribute('new-password', 'aria-invalid')).not.toBe('true');
    await screen.click('new-password-submit');
    expect(await screen.text('signin-notice')).toContain('Password changed.');
    expect(await screen.value('signin-email'), 'sign-in names the account whose password changed').toBe(DANA.email);
    await screen.signIn(DANA.email, DANA.password);
    await screen.shows('signed-in-home');
  });
});

async function fitsPhone(screen: SignInPage, where: string): Promise<void> {
  const main = await screen.mainBox();
  expect(main.x + main.width, `${where}: the page fits the width`).toBeLessThanOrEqual(screen.width + 1);
  for (const control of await screen.controls()) {
    expect(control.box.height, `${where}: ${control.what} is at least 44 px high`).toBeGreaterThanOrEqual(44);
    expect(control.box.x, `${where}: ${control.what} starts inside the screen`).toBeGreaterThanOrEqual(-1);
    expect(control.box.x + control.box.width, `${where}: ${control.what} ends inside the screen`).toBeLessThanOrEqual(screen.width + 1);
  }
}

async function toggles(screen: SignInPage, field: string): Promise<void> {
  const toggle = `${field}-toggle`;
  await screen.fill(field, 'Secret-pass-1');
  expect(await screen.attribute(toggle, 'aria-pressed')).toBe('false');
  expect(await screen.attribute(toggle, 'aria-label')).toBe('Show password');
  await screen.press(toggle, 'Enter');
  await eventually(`${field} shows its password`, () => screen.passwordShown(field), (shown) => shown);
  expect(await screen.attribute(toggle, 'aria-pressed')).toBe('true');
  expect(await screen.attribute(toggle, 'aria-label')).toBe('Hide password');
  await screen.press(toggle, ' ');
  await eventually(`${field} hides its password`, () => screen.passwordShown(field), (shown) => !shown);
  await screen.press(toggle, 'Enter');
  await eventually(`${field} shows its password again`, () => screen.passwordShown(field), (shown) => shown);
}

atTest('AT-001.49', 'phone sizes, keyboard password toggle and sign out', UI, async (ctx) => {
  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'desktop' }, async (screen) => {
    const ngo = screen.radio('type-ngo');
    const volunteer = screen.radio('type-volunteer');
    await screen.press(ngo, 'Shift+ArrowDown');
    await screen.click('signup-email');
    await screen.press(ngo, 'Shift');
    expect(await screen.checked(ngo), 'focus alone does not choose a type').toBe(false);
    await screen.click('type-ngo');
    await screen.press(ngo, 'ArrowDown');
    await screen.focusMovesTo(volunteer, 'the volunteer choice');
    await eventually('ArrowDown after a click also selects', () => screen.checked(volunteer), (checked) => checked);
    expect(await screen.checked(ngo)).toBe(false);
    await screen.shows('signup-github');

    await screen.click('type-volunteer');
    await screen.press(volunteer, 'ArrowUp');
    await screen.focusMovesTo(ngo, 'the nonprofit choice');
    await eventually('ArrowUp after a click also selects', () => screen.checked(ngo), (checked) => checked);
    expect(await screen.checked(volunteer)).toBe(false);
    await screen.shows('ngo-privacy-note');
  });

  for (const viewport of ['phone', 'narrow'] as const) {
    await withSignIn(ctx, { scenario: 'sign-in', step: 'sign-up', viewport }, async (screen) => {
      await screen.click('type-volunteer');
      await fitsPhone(screen, 'sign-up');
      await screen.click('header-sign-in');
      await screen.shows('signin-form');
      await fitsPhone(screen, 'sign-in');
      await screen.click('forgot-password');
      await screen.shows('forgot-form');
      await fitsPhone(screen, 'reset request');
      await screen.fill('forgot-email', DANA.email);
      await screen.click('forgot-submit');
      await screen.shows('reset-sent');
      await fitsPhone(screen, 'reset sent');
      await screen.click('preview-reset-link');
      await screen.back();
      await screen.shows('new-password-form');
      await screen.gone('auth-back');
      await fitsPhone(screen, 'new password');
    });
  }

  await withSignIn(ctx, { scenario: 'finish-ngo', step: 'finish', viewport: 'narrow' }, async (screen) => {
    const name = 'InternationalThunderbirdConservationAssociation';
    await screen.fill('finish-org-name', 'InternationalThunderbirdConservation');
    await screen.click('finish-authority');
    await screen.click('finish-terms');
    await screen.fill('finish-org-name', name);
    await screen.shows('consent-reset');
    for (const tick of ['finish-authority', 'finish-terms']) {
      const box = await screen.box([{ testId: tick }, { text: name, exact: false }]);
      expect(box.x + box.width, `${tick}: a long organisation name wraps inside the screen`).toBeLessThanOrEqual(screen.width + 1);
    }
    await fitsPhone(screen, 'finish');
  });

  await withSignIn(ctx, { scenario: 'sign-in', step: 'sign-up', viewport: 'phone' }, async (screen) => {
    await toggles(screen, 'signup-password');
    await screen.click('signup-submit');
    await eventually('a failed sign-up hides the password', () => screen.passwordShown('signup-password'), (shown) => !shown);

    await screen.click('header-sign-in');
    await screen.fill('signin-email', DANA.email);
    await toggles(screen, 'signin-password');
    await screen.click('signin-submit');
    await screen.shows('signin-error');
    expect(await screen.passwordShown('signin-password'), 'a failed sign-in hides the password').toBe(false);

    await screen.click('forgot-password');
    await screen.click('forgot-submit');
    await screen.click('preview-reset-link');
    await toggles(screen, 'new-password');
    await screen.fill('new-password', 'Short-1');
    await screen.click('new-password-submit');
    await screen.focusMovesTo('new-password', 'the new password');
    expect(await screen.passwordShown('new-password'), 'a failed save hides the password').toBe(false);
  });

  await withSignIn(ctx, { scenario: 'sign-up', step: 'sign-up', viewport: 'phone', outage: true }, async (screen) => {
    await screen.click('type-ngo');
    await screen.fill('signup-email', 'lena@riversideshelter.org');
    await toggles(screen, 'signup-password');
    await screen.click('signup-submit');
    await eventually('the refusal shows', () => screen.text('signup-form'), (text) => text.includes(OUTAGE));
    expect(await screen.passwordShown('signup-password'), 'a refused sign-up hides the password').toBe(false);
  });

  await withSignIn(ctx, { scenario: 'sign-in', step: 'sign-in', viewport: 'phone' }, async (screen) => {
    await screen.signIn(DANA.email, DANA.password);
    expect(await screen.text('signed-in-home')).toContain('Your projects');
    await screen.click('sign-out');
    expect(await screen.text('signin-notice')).toContain('You are signed out.');
    await screen.focusMovesTo('signin-notice', 'the signed-out notice');
    expect(await screen.count('signed-in-home')).toBe(0);

    await screen.click('signin-github');
    expect(await screen.text('signed-in-home')).toContain('Your volunteer profile');
    await screen.click('sign-out');
    await screen.shows('signin-form');
    await screen.gone('signed-in-home');
  });

  await withSignIn(ctx, { scenario: 'sign-in', step: 'home', viewport: 'phone' }, async (screen) => {
    await screen.shows('signin-form');
    expect(await screen.count('signed-in-home'), 'the signed-in pages need sign-in').toBe(0);
  });
});
