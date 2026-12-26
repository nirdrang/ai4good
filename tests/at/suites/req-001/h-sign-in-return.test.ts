import { expect } from 'vitest';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { sqlClient, stackFromEnv } from '../../harness/live-stack.ts';
import { eventually, useScreenDriver, type ScreenPage } from '../../harness/screen.ts';
import { AtPending, atTest, TIER, type AtContext } from './_bind.ts';

const PASSWORD = 'Harbor-2026-return';
const SIGNER = {
  signerName: 'Dana Okonkwo',
  signerTitle: 'Executive Director',
  authorityAttestation: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement,
};

const stack = TIER === 'integration' ? stackFromEnv() : null;
const driver = useScreenDriver({
  viteConfig: 'design/astra/vite.config.ts',
  enabled: stack !== null,
  ...(stack ? { appEnv: { VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey } } : {}),
});

type World = Awaited<ReturnType<AtContext['open']>>;
type Ngo = { email: string; organizationId: string };

async function ngo(world: World, tag: string, profile: 'finished' | 'unfinished'): Promise<Ngo> {
  const { w, sut } = world;
  const email = w.email(tag);
  await sut.registerWithEmailPassword(email, PASSWORD);
  const link = await sut.emailedVerificationLink(email);
  if (link === null) throw new Error(`no confirmation email for ${email}`);
  if (!(await sut.useVerificationLink(link)).ok) throw new Error(`confirming ${email} was refused`);
  const signedIn = await sut.signInWithEmailPassword(email, PASSWORD);
  if (!signedIn.ok) throw new Error(`signing ${email} in was refused`);
  const completion = await sut.completeSignup(
    signedIn.session,
    { accountType: 'ngo', organizationName: 'Harbor Community Kitchen', acknowledgmentTextVersion: 'tos-2026-01+promise-2026-01', ...SIGNER },
    '203.0.113.7',
  );
  if (!completion.ok || completion.organizationId === null) throw new Error(`the NGO sign-up for ${email} did not complete`);
  const organizationId = completion.organizationId;
  if (profile === 'finished') {
    const sql = sqlClient(stack!);
    try {
      await sql`update public.organizations set mission = 'Hot meals three evenings a week.', country = 'Kenya'
        where id = ${organizationId}::uuid`;
    } finally {
      await sql.close();
    }
  }
  return { email, organizationId };
}

async function opened(url: (base: string) => string, body: (page: ScreenPage) => Promise<void>): Promise<void> {
  const tab = await driver.open({ viewport: 'phone', url });
  try {
    await body(tab.page);
  } finally {
    await tab.close();
  }
}

async function at(page: ScreenPage, what: string, expected: (url: URL) => boolean): Promise<URL> {
  const href = await eventually(what, () => page.url(), (value) => expected(new URL(value)), 15_000);
  return new URL(href);
}

async function signIn(page: ScreenPage, email: string): Promise<void> {
  await eventually('the sign-in screen shows', () => page.visible([{ testId: 'signin-form' }]), (visible) => visible, 15_000);
  await page.fill([{ testId: 'signin-email' }], email);
  await page.fill([{ testId: 'signin-password' }], PASSWORD);
  await page.click([{ testId: 'signin-submit' }]);
}

atTest(
  'AT-001.50',
  'sign-in returns to the page it started from, after an unfinished profile, and only to a same-site address',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'the return address needs the real routes on the stack');
    }
    const world = await ctx.open();
    const ready = await ngo(world, 'return-ready', 'finished');
    const list = `/projects/${ready.organizationId}`;

    await opened((base) => `${base}${list}`, async (page) => {
      await page.click([{ testId: 'header-sign-in' }]);
      const signInUrl = await at(page, 'Sign in on the public list opens sign-in', (url) => url.pathname === '/sign-in');
      expect(signInUrl.searchParams.get('return')).toBe(`${list}?view=list`);
      await signIn(page, ready.email);
      const back = await at(page, 'sign-in returns to the public list', (url) => url.pathname === list);
      expect(back.searchParams.get('view')).toBe('list');
      await eventually('the public list shows', () => page.count([{ role: 'heading', name: 'Projects looking for help' }]), (count) => count === 1, 15_000);
    });

    const project = await world.sut.createProjectAsOperator(ready.organizationId, 'Volunteer scheduling');
    const chat = `/discovery/${ready.organizationId}/${project.id}`;
    await opened((base) => `${base}${chat}#review`, async (page) => {
      const signInUrl = await at(page, 'a signed-out planning chat opens sign-in', (url) => url.pathname === '/sign-in');
      expect(signInUrl.searchParams.get('return')).toBe(`${chat}#review`);
      for (const testId of ['signin-email', 'signin-password', 'signin-submit', 'signin-google', 'signin-github', 'forgot-password']) {
        await eventually(`${testId} shows`, () => page.visible([{ testId }]), (visible) => visible, 15_000);
      }
      await signIn(page, ready.email);
      const back = await at(page, 'sign-in returns to the planning chat', (url) => url.pathname === chat);
      expect(back.hash).toBe('#review');
      expect(await page.count([{ testId: 'signin-form' }])).toBe(0);
    });

    const fresh = await ngo(world, 'return-unfinished', 'unfinished');
    const freshList = `/projects/${fresh.organizationId}`;
    await opened((base) => `${base}${freshList}`, async (page) => {
      await page.click([{ testId: 'header-sign-in' }]);
      await signIn(page, fresh.email);
      await at(page, 'an unfinished organisation opens home first', (url) => url.pathname === '/home');
      await eventually('the profile form shows', () => page.visible([{ testId: 'org-profile-form' }]), (visible) => visible, 15_000);
      await page.fill([{ testId: 'org-mission' }], 'Hot meals three evenings a week.');
      for (const letter of 'Kenya') await page.press([{ testId: 'org-country' }], letter);
      await page.click([{ testId: 'org-profile-save' }]);
      const back = await at(page, 'the finished profile returns to the public list', (url) => url.pathname === freshList);
      expect(back.searchParams.get('view')).toBe('list');
    });

    for (const offSite of ['//evil.example/steal', 'https://evil.example/steal', '/\\evil.example']) {
      await opened((base) => `${base}/sign-in?${new URLSearchParams({ return: offSite })}`, async (page) => {
        await signIn(page, ready.email);
        const landed = await at(page, `an off-site return ${offSite} lands on home`, (url) => url.pathname === '/home');
        expect(landed.origin, 'sign-in stays on this site').not.toContain('evil.example');
        expect(landed.searchParams.get('return')).toBeNull();
        await eventually('home shows', () => page.count([{ testId: 'home-heading' }]), (count) => count > 0, 15_000);
      });
    }
  },
);
