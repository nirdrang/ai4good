import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { stackFromLocalStatus } from '../../../../tests/at/harness/local-stack.ts';
import { followLink, mailIdentification, redactValue, sqlClient, verifyLinksFor } from '../../../../tests/at/harness/live-stack.ts';
import { repoRoot } from './prepare-chat-page.ts';

const outDir = resolve(repoRoot, process.argv[2] ?? `loop/verify-evidence/sign-in-screen-${Date.now()}`);
mkdirSync(outDir, { recursive: true });
const stack = stackFromLocalStatus(repoRoot);
const sql = sqlClient(stack);
const rows: { step: string; observed: string; pass: boolean }[] = [];
const id = (testId: string) => `[data-testid="${testId}"]`;
let app: ReturnType<typeof spawn> | null = null;

function check(step: string, pass: boolean, observed: string) {
  rows.push({ step, observed, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${step}: ${observed}`);
}

async function startApp(): Promise<string> {
  app = spawn('node', [join(repoRoot, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '0'], {
    cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey },
  });
  return new Promise((done, fail) => {
    let output = '';
    const timer = setTimeout(() => fail(new Error('The app did not start within 60 seconds.')), 60_000);
    const read = (chunk: Buffer) => {
      output += chunk.toString().replace(/\x1b\[[0-9;]*m/g, '');
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(output)?.[0];
      if (url) { clearTimeout(timer); done(url); }
    };
    app!.stdout!.on('data', read);
    app!.stderr!.on('data', read);
  });
}

async function mailLink(email: string, kind: 'signup' | 'recovery', after = 0): Promise<string> {
  for (let i = 0; i < 80; i++) {
    const links = await verifyLinksFor(stack, email, kind);
    if (links.length > after) return links[0]!;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no ${kind} mail for ${email}`);
}

async function signUp(page: Page, base: string, type: 'ngo' | 'volunteer', email: string, password: string) {
  await page.goto(`${base}/sign-in?step=sign-up`);
  await page.locator(id(`type-${type}`)).click();
  await page.locator(id('signup-email')).fill(email);
  await page.locator(id('signup-password')).fill(password);
  await page.locator(id('signup-submit')).click();
  await page.locator(id('check-email')).waitFor();
}

async function signIn(page: Page, base: string, email: string, password: string) {
  await page.goto(`${base}/sign-in`);
  await page.locator(id('signin-email')).fill(email);
  await page.locator(id('signin-password')).fill(password);
  await page.locator(id('signin-submit')).click();
}

try {
  await mailIdentification(stack);
  const base = await startApp();
  const browser = await chromium.launch({ headless: true });
  const tag = `${Date.now()}-${randomBytes(2).toString('hex')}`;
  const pw = `Pw-${randomBytes(12).toString('base64url')}-1a`;
  const email = `verify-signin-${tag}@example.com`;
  const orgName = `Sign-in drive ${tag}`;
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await desktop.newPage();
  page.setDefaultTimeout(30_000);
  const shot = (name: string) => page.screenshot({ path: join(outDir, `${name}.png`) });

  await signUp(page, base, 'ngo', email, pw);
  const shown = (await page.locator(id('check-email-address')).textContent())?.trim();
  await shot('d01-check-email');
  check('NGO sign-up shows Check your email', shown === email, `address shown: ${shown}`);

  const [unconfirmed] = (await sql`select email_confirmed_at is not null as c from auth.users where email = ${email}`) as { c: boolean }[];
  await signIn(page, base, email, pw);
  await page.locator(id('signin-error')).waitFor();
  const unconfirmedText = (await page.locator(id('signin-error')).textContent()) ?? '';
  await shot('d02-unconfirmed');
  check('Sign-in before confirming is refused', unconfirmed?.c === false && /Confirm your email before you sign in/.test(unconfirmedText), unconfirmedText);

  await followLink(await mailLink(email, 'signup'));
  await signIn(page, base, email, `${pw}x`);
  await page.locator(id('signin-error')).waitFor();
  const wrongText = (await page.locator(id('signin-error')).textContent()) ?? '';
  await shot('d03-wrong-password');
  check('Wrong password is refused', /do not match/.test(wrongText), wrongText);

  await signIn(page, base, email, pw);
  await page.locator(id('finish-ngo-form')).waitFor();
  await shot('d04-finish-ngo');
  await page.locator(id('finish-org-name')).fill(orgName);
  await page.locator(id('finish-full-name')).fill('Sign-in Verifier');
  await page.locator(id('finish-title')).fill('Coordinator');
  await page.locator(id('finish-authority')).click();
  await page.locator(id('finish-terms')).click();
  await page.locator(id('finish-submit')).click();
  await page.waitForURL(/\/projects\/[0-9a-f-]{36}/);
  await shot('d05-projects-landing');
  const [ack] = (await sql`select o.id, k.signer_name, k.signer_title, k.authority_attestation is not null as attested
    from public.organizations o join public.org_memberships m on m.org_id = o.id
    join public.acknowledgments k on k.account_id = m.account_id where o.name = ${orgName}`) as { id: string; signer_name: string; signer_title: string; attested: boolean }[];
  check('NGO finish lands on /projects/<org>', page.url().includes(`/projects/${ack?.id}`) && ack?.signer_name === 'Sign-in Verifier',
    `url ${new URL(page.url()).pathname}; signer_title=${ack?.signer_title}; attested=${ack?.attested}`);

  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(`${base}/sign-in?step=forgot`);
  await page.locator(id('forgot-email')).fill(email);
  await page.locator(id('forgot-submit')).click();
  await page.locator(id('reset-sent')).waitFor();
  await shot('d06-reset-sent');
  check('Reset request shows Check your email', true, 'reset-sent panel visible');
  const recovery = await mailLink(email, 'recovery');
  await page.goto(recovery);
  await page.locator(id('new-password-form')).waitFor();
  await page.reload();
  await page.locator(id('new-password-form')).waitFor();
  check('A reload keeps the reset step', page.url().includes('step=reset'), page.url());
  await page.locator(id('new-password')).fill(pw);
  await page.locator(id('new-password-submit')).click();
  await page.locator('text=Choose a password different from your current one.').first().waitFor();
  await shot('d07-same-password');
  check('Same password is refused on reset', true, 'Choose a password different from your current one.');
  const pw2 = `${pw}-new`;
  await page.locator(id('new-password')).fill(pw2);
  await page.locator(id('new-password-submit')).click();
  await page.locator(id('signin-form')).waitFor();
  const notice = (await page.locator(id('signin-notice')).first().textContent().catch(() => null)) ?? '';
  await shot('d08-password-saved');
  check('New password saved, back at sign-in', true, `notice: ${notice}`);

  await signIn(page, base, email, pw);
  await page.locator(id('signin-error')).waitFor();
  check('Old password no longer works', /do not match/.test((await page.locator(id('signin-error')).textContent()) ?? ''), 'refused');
  await signIn(page, base, email, pw2);
  await page.waitForURL(/\/projects\/[0-9a-f-]{36}/);
  check('New password signs in to /projects/<org>', true, new URL(page.url()).pathname);

  const volEmail = `verify-signin-vol-${tag}@example.com`;
  const volPw = `Pw-${randomBytes(12).toString('base64url')}-2b`;
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await signUp(page, base, 'volunteer', volEmail, volPw);
  await followLink(await mailLink(volEmail, 'signup'));
  await signIn(page, base, volEmail, volPw);
  await page.locator(id('finish-volunteer-form')).waitFor();
  await shot('d09-volunteer-no-github');
  const handle = `verifier-${tag.slice(-6)}`;
  await sql`insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    select ${`gh-${tag}`}, u.id, jsonb_build_object('sub', ${`gh-${tag}`}::text, 'user_name', ${handle}::text, 'full_name', 'Volunteer Verifier'::text), 'github', now(), now(), now()
    from auth.users u where u.email = ${volEmail}`;
  await page.reload();
  await page.locator(id('github-linked')).waitFor();
  await shot('d10-volunteer-github-linked');
  await page.locator(id('finish-terms')).click();
  await page.locator(id('finish-submit')).click();
  await page.locator(id('signed-in-home')).waitFor();
  await shot('d11-volunteer-home');
  const [vol] = (await sql`select k.signer_title, k.authority_attestation, v.github_handle
    from public.acknowledgments k join public.volunteer_profiles v on v.account_id = k.account_id
    join auth.users u on u.id = k.account_id where u.email = ${volEmail}`) as { signer_title: string | null; authority_attestation: string | null; github_handle: string }[];
  check('Volunteer finishes with the operator-linked GitHub identity', vol?.github_handle === handle && vol?.signer_title === null && vol?.authority_attestation === null,
    `handle=${vol?.github_handle}; signer_title=${vol?.signer_title}; attestation=${vol?.authority_attestation}`);

  await page.locator(id('sign-out')).click();
  await page.locator(id('signin-form')).waitFor();
  await shot('d12-signed-out');
  check('Sign out returns to sign-in', true, new URL(page.url()).pathname + new URL(page.url()).search);

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await phone.newPage();
  p.setDefaultTimeout(30_000);
  await p.goto(`${base}/sign-in`);
  await p.locator(id('signin-form')).waitFor();
  await p.screenshot({ path: join(outDir, 'p01-sign-in.png') });
  await p.locator(id('signin-email')).fill(email);
  await p.locator(id('signin-password')).fill(`${pw2}x`);
  await p.locator(id('signin-submit')).click();
  await p.locator(id('signin-error')).waitFor();
  await p.screenshot({ path: join(outDir, 'p02-wrong-password.png') });
  await p.goto(`${base}/sign-in?step=sign-up`);
  await p.locator(id('signup-form')).waitFor();
  await p.screenshot({ path: join(outDir, 'p03-sign-up.png') });
  await p.goto(`${base}/sign-in?step=forgot`);
  await p.locator(id('forgot-form')).waitFor();
  await p.screenshot({ path: join(outDir, 'p04-forgot.png') });
  await p.goto(`${base}/sign-in`);
  await p.locator(id('signin-email')).fill(email);
  await p.locator(id('signin-password')).fill(pw2);
  await p.locator(id('signin-submit')).click();
  await p.waitForURL(/\/projects\/[0-9a-f-]{36}/);
  await p.screenshot({ path: join(outDir, 'p05-projects-landing.png') });
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check('Phone 390x844: sign-in, error, sign-up, forgot, landing render', !overflow, `horizontal overflow: ${overflow}`);
  await browser.close();
} catch (error) {
  check('drive', false, error instanceof Error ? error.message : String(error));
} finally {
  (app as ReturnType<typeof spawn> | null)?.kill();
  writeFileSync(join(outDir, 'transcript.json'), JSON.stringify(redactValue(rows), null, 2));
  process.exit(rows.every((r) => r.pass) ? 0 : 1);
}
