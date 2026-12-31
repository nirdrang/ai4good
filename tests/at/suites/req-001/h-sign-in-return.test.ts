import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { sqlClient, stackFromEnv } from '../../harness/live-stack.ts';
import { eventually, useScreenDriver, type ScreenPage } from '../../harness/screen.ts';
import { AtPending, atTest, TIER, type AtContext } from './_bind.ts';
import { at00124 } from './_integration.ts';

const PASSWORD = 'Harbor-2026-return';
const SIGNER = {
  signerName: 'Dana Okonkwo',
  signerTitle: 'Executive Director',
  authorityAttestation: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement,
};

const stack = TIER === 'integration' ? stackFromEnv() : null;
const driver = useScreenDriver({
  viteConfig: 'design/astra/vite.config.ts',
  enabled: true,
  appEnv: {
    VITE_SUPABASE_URL: stack?.apiUrl ?? 'http://127.0.0.1:9',
    VITE_SUPABASE_PUBLISHABLE_KEY: stack?.anonKey ?? 'no-stack',
  },
});

type World = Awaited<ReturnType<AtContext['open']>>;
type Ngo = { email: string; organizationId: string };

async function confirmedSession(sut: World['sut'], email: string) {
  await sut.registerWithEmailPassword(email, PASSWORD);
  const link = await sut.emailedVerificationLink(email);
  if (link === null) throw new Error(`no confirmation email for ${email}`);
  if (!(await sut.useVerificationLink(link)).ok) throw new Error(`confirming ${email} was refused`);
  const signedIn = await sut.signInWithEmailPassword(email, PASSWORD);
  if (!signedIn.ok) throw new Error(`signing ${email} in was refused`);
  return signedIn.session;
}

async function ngo(world: World, tag: string, profile: 'finished' | 'unfinished'): Promise<Ngo> {
  const { w, sut } = world;
  const email = w.email(tag);
  const completion = await sut.completeSignup(
    await confirmedSession(sut, email),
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

async function volunteer(world: World, tag: string): Promise<string> {
  const { w, sut } = world;
  const email = w.email(tag);
  const session = await confirmedSession(sut, email);
  await sut.linkGithubIdentity(session, `list-${session.accountId.slice(0, 8)}`);
  const completion = await sut.completeSignup(
    session, { accountType: 'volunteer', acknowledgmentTextVersion: 'tos-2026-01+promise-2026-01', ...SIGNER }, '203.0.113.7',
  );
  if (!completion.ok) throw new Error(`the volunteer sign-up for ${email} did not complete`);
  return email;
}

async function postCard(organizationId: string, title: string): Promise<void> {
  const sql = sqlClient(stack!);
  try {
    const [project] = await sql`insert into public.projects (org_id, name) values (${organizationId}::uuid, ${title}) returning id` as { id: string }[];
    await sql`insert into public.need_intakes (project_id, org_id, description, urgency, stage, submitted_at)
      values (${project!.id}::uuid, ${organizationId}::uuid, 'Drivers miss pickups.', 'soon', 'discovery_in_progress', now())`;
  } finally {
    await sql.close();
  }
}

atTest(
  'AT-001.51',
  'the public list opens for a signed-in volunteer and for the admin of another organisation, with their own header',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'the public list for a non-member needs the real routes on the stack');
    }
    const world = await ctx.open();
    const host = await ngo(world, 'list-host', 'finished');
    const other = await ngo(world, 'list-other', 'finished');
    const volunteerEmail = await volunteer(world, 'list-volunteer');
    const card = `Donation pickup calendar ${crypto.randomUUID().slice(0, 8)}`;
    await postCard(other.organizationId, card);
    const list = `/projects/${host.organizationId}`;

    const listShows = async (page: ScreenPage, who: string) => {
      await eventually(`${who} sees the list`, () => page.count([{ role: 'heading', name: 'Projects looking for help' }]), (count) => count === 1, 15_000);
      await eventually(`${who} sees the card`, () => page.count([{ role: 'heading', name: card }]), (count) => count === 1, 15_000);
      expect(await page.count([{ testId: 'header-sign-in' }]), `${who} is not asked to sign in`).toBe(0);
    };

    for (const viewer of [
      { who: 'the volunteer', email: volunteerEmail, header: 'Volunteer', back: 'Your work', home: '/volunteer', mine: 0, signOut: 'account-sign-out' },
      { who: 'the other admin', email: other.email, header: 'Harbor Community Kitchen', back: 'Projects', home: '/home', mine: 1, signOut: 'sign-out' },
    ]) {
      await opened((base) => `${base}${list}`, async (page) => {
        await page.click([{ testId: 'header-sign-in' }]);
        await signIn(page, viewer.email);
        await at(page, 'sign-in returns to the public list', (url) => url.pathname === list);
        await listShows(page, viewer.who);
        expect(await page.text([{ role: 'banner' }])).toContain(viewer.header);
        expect(await page.count([{ text: 'Your project', exact: true }])).toBe(viewer.mine);

        expect((await page.text([{ testId: 'intake-back' }])).trim()).toBe(viewer.back);
        await page.click([{ testId: 'intake-back' }]);
        const home = await at(page, `${viewer.who} goes to their own page`, (url) => url.pathname === viewer.home);

        await page.go(-1);
        await at(page, 'browser Back returns to the list', (url) => url.origin === home.origin && url.pathname === list);
        await listShows(page, viewer.who);

        await page.click([{ testId: 'account-button' }]);
        await page.click([{ testId: viewer.signOut }]);
        await eventually('signing out leaves the list open with Sign in', () => page.visible([{ testId: 'header-sign-in' }]), (visible) => visible, 15_000);
        await eventually('focus moves to the list heading', () => page.focused([{ role: 'heading', name: 'Projects looking for help' }]), (focused) => focused);
        expect(await page.count([{ role: 'heading', name: card }])).toBe(1);
      });
    }
  },
);

const SIGNED_OUT_ROUTES = {
  '/': 'public',
  '/sign-in': 'public',
  '/projects/$organizationId': 'public',
  '/projects/$organizationId/$projectId': 'public',
  '/home': 'sign-in',
  '/volunteer': 'sign-in',
  '/invitations/$matchId': 'sign-in',
  '/discovery/$organizationId/$projectId': 'sign-in',
  '/prd/$organizationId/$projectId': 'sign-in',
  '/projects/$organizationId/$projectId/coordinator': 'sign-in',
} as const;

function appRoutes(): string[] {
  const tree = readFileSync(new URL('../../../../src/routeTree.gen.ts', import.meta.url), 'utf8');
  const fullPaths = /fullPaths:([^;]*?)\n  fileRoutesByTo/.exec(tree)?.[1] ?? '';
  return [...fullPaths.matchAll(/'([^']+)'/g)].map((match) => match[1]!);
}

async function browseSignedOut(ids: { organizationId: string; projectId: string }, card: string | null): Promise<void> {
  expect(appRoutes().sort(), 'every route is public or leads to sign-in').toEqual(Object.keys(SIGNED_OUT_ROUTES).sort());
  const address = (route: string) =>
    route
      .replace('$organizationId', ids.organizationId)
      .replace('$projectId', ids.projectId)
      .replace('$matchId', crypto.randomUUID());

  const signedIn = Object.entries(SIGNED_OUT_ROUTES).filter(([, leadsTo]) => leadsTo === 'sign-in').map(([route]) => address(route));
  for (const path of [...signedIn, '/home?view=profile', '/volunteer?view=profile']) {
    await opened((base) => `${base}${path}`, async (page) => {
      const landed = await eventually(`${path} leads a signed-out visitor to sign-in`, async () => {
        const headings = await page.count([{ role: 'heading' }]);
        const url = new URL(await page.url());
        if (url.pathname !== '/sign-in') expect(headings, `${path} shows a page to a signed-out visitor`).toBe(0);
        return url;
      }, (url) => url.pathname === '/sign-in', 15_000);
      expect(landed.searchParams.get('return'), `the return address of ${path}`).toBe(path === '/home' ? null : path);
      await eventually(`${path} shows the sign-in form`, () => page.visible([{ testId: 'signin-form' }]), (visible) => visible, 15_000);
    });
  }

  const list = address('/projects/$organizationId');
  for (const path of [list, `${list}?view=form`]) {
    await opened((base) => `${base}${path}`, async (page) => {
      await eventually(`${path} shows the public list`, () => page.count([{ role: 'heading', name: 'Projects looking for help' }]), (count) => count === 1, 15_000);
      expect(await page.count([{ testId: 'header-sign-in' }])).toBe(1);
      expect(await page.count([{ testId: 'account-button' }])).toBe(0);
      if (card !== null) await eventually(`${path} shows the card`, () => page.count([{ role: 'heading', name: card }]), (count) => count === 1, 15_000);
      expect(new URL(await page.url()).pathname).toBe(list);
    });
  }
}

atTest(
  'AT-001.24',
  'a logged-out visitor renders public surfaces only; authenticated surfaces redirect to sign-in',
  { surface: 'ui', timeoutMs: { loop: 180_000, integration: 300_000 } },
  {
    default: async (ctx) => {
      const world = await ctx.open();
      const { organizationId } = await ngo(world, 'signed-out', 'unfinished');
      const project = await world.sut.createProjectAsOperator(organizationId, 'Volunteer scheduling');
      expect(await world.sut.publicProjectPage(project.id), 'the public project page needs no sign-in').toMatchObject({ ok: true });
      await browseSignedOut({ organizationId, projectId: project.id }, null);
    },
    integration: async (ctx) => {
      const ids = await at00124(await ctx.open());
      const card = `Night shelter rota ${crypto.randomUUID().slice(0, 8)}`;
      await postCard(ids.organizationId, card);
      await browseSignedOut(ids, card);

      const project = `/projects/${ids.organizationId}/${ids.projectId}`;
      await opened((base) => `${base}${project}`, async (page) => {
        await eventually('the public project page shows', () => page.count([{ role: 'heading', name: 'Riverside Shelter Website 24' }]), (count) => count === 1, 15_000);
        expect(await page.count([{ testId: 'header-sign-in' }])).toBe(1);
        expect(await page.count([{ testId: 'workspaces' }])).toBe(0);
        expect(new URL(await page.url()).pathname).toBe(project);
      });
    },
  },
);

async function endSession(email: string): Promise<void> {
  const sql = sqlClient(stack!);
  try {
    await sql`delete from auth.sessions where user_id = (select id from auth.users where email = ${email})`;
  } finally {
    await sql.close();
  }
}

const shows = (page: ScreenPage, testId: string, what: string) =>
  eventually(what, () => page.count([{ testId }]), (count) => count > 0, 15_000);

atTest(
  'AT-001.53',
  'profile edits survive a session that ends, for the same person only',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'an ended session needs the real routes on the stack');
    }
    const world = await ctx.open();
    const editor = await ngo(world, 'ended-editor', 'finished');
    const other = await ngo(world, 'ended-other', 'finished');
    const mission = 'Hot meals five evenings a week.';

    const editUntilTheSessionEnds = async (page: ScreenPage, save: boolean) => {
      await signIn(page, editor.email);
      await shows(page, 'org-profile-form', 'the profile form opens');
      await page.fill([{ testId: 'org-mission' }], mission);
      if (save) {
        await endSession(editor.email);
        await page.click([{ testId: 'org-profile-save' }]);
      } else {
        const second = await page.tab(new URL('/home', await page.url()).href);
        await second.click([{ testId: 'account-button' }]);
        await second.click([{ testId: 'account-sign-out' }]);
      }
      await shows(page, 'signed-out-sign-in', 'the form gives way to the signed-out page');
      await page.click([{ testId: 'signed-out-sign-in' }]);
    };

    for (const save of [true, false]) {
      await opened((base) => `${base}/home?view=profile`, async (page) => {
        await editUntilTheSessionEnds(page, save);
        await signIn(page, editor.email);
        await shows(page, 'org-profile-form', 'the form opens again after sign-in');
        expect(await page.value([{ testId: 'org-mission' }])).toBe(mission);
        await eventually('focus is on the form heading', () => page.focused([{ role: 'heading', name: 'Edit the organisation profile' }]), (focused) => focused);
        if (!save) return;
        await page.click([{ testId: 'org-profile-save' }]);
        await eventually('the form closes once saved', () => page.count([{ testId: 'org-profile-form' }]), (count) => count === 0, 15_000);
        const sql = sqlClient(stack!);
        try {
          const [row] = await sql`select mission from public.organizations where id = ${editor.organizationId}::uuid` as { mission: string }[];
          expect(row!.mission).toBe(mission);
          await sql`update public.organizations set mission = 'Hot meals three evenings a week.' where id = ${editor.organizationId}::uuid`;
        } finally {
          await sql.close();
        }
      });
    }

    await opened((base) => `${base}/home?view=profile`, async (page) => {
      await editUntilTheSessionEnds(page, true);
      await signIn(page, other.email);
      await shows(page, 'org-profile-form', 'the other organisation sees its own profile form');
      expect(await page.value([{ testId: 'org-mission' }])).toBe('Hot meals three evenings a week.');
    });

    await opened((base) => `${base}/home?view=profile`, async (page) => {
      await signIn(page, editor.email);
      await shows(page, 'org-profile-form', 'the profile form opens');
      await page.fill([{ testId: 'org-mission' }], mission);
      await page.click([{ testId: 'account-button' }]);
      await page.click([{ testId: 'account-sign-out' }]);
      await page.click([{ testId: 'signed-out-sign-in' }]);
      await signIn(page, editor.email);
      await shows(page, 'org-profile-form', 'the form opens again after the person discarded the edits');
      expect(await page.value([{ testId: 'org-mission' }])).toBe('Hot meals three evenings a week.');
    });

    const volunteerEmail = await volunteer(world, 'ended-volunteer');
    await opened((base) => `${base}/volunteer?view=profile`, async (page) => {
      await signIn(page, volunteerEmail);
      await shows(page, 'profile-form', 'the volunteer profile form opens');
      await page.fill([{ testId: 'profile-form-bio' }], 'I build tools for food banks.');
      const second = await page.tab(new URL('/volunteer', await page.url()).href);
      await second.click([{ testId: 'account-button' }]);
      await second.click([{ testId: 'account-sign-out' }]);
      await shows(page, 'signed-out-sign-in', 'the volunteer form gives way to the signed-out page');
      await page.go(-1);
      await page.click([{ testId: 'signed-out-sign-in' }]);
      await signIn(page, volunteerEmail);
      await shows(page, 'profile-form', 'the volunteer form opens again after sign-in');
      expect(await page.value([{ testId: 'profile-form-bio' }])).toBe('I build tools for food banks.');
      await eventually('focus is on the form heading', () => page.focused([{ role: 'heading', name: 'Your profile' }]), (focused) => focused);
      await page.go(-1);
      await shows(page, 'profile-form-discard', 'Back asks before it drops the edits');
      await page.click([{ testId: 'profile-form-discard-no' }]);
      expect(await page.value([{ testId: 'profile-form-bio' }])).toBe('I build tools for food banks.');
    });
  },
);

atTest(
  'AT-001.54',
  'a sign-out in one tab ends the signed-in pages in every other tab',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'a second tab needs the real routes on the stack');
    }
    const world = await ctx.open();
    const host = await ngo(world, 'tabs-host', 'finished');
    const volunteerEmail = await volunteer(world, 'tabs-volunteer');
    const project = await world.sut.createProjectAsOperator(host.organizationId, 'Volunteer scheduling');
    const list = `/projects/${host.organizationId}`;
    const projectPage = `${list}/${project.id}`;

    for (const { email, home, tabs } of [
      {
        email: host.email,
        home: '/home',
        tabs: [
          { path: '/home', before: 'home-heading', after: 'signed-out-sign-in' },
          { path: '/home?view=profile', before: 'org-profile-form', after: 'signed-out-sign-in' },
          { path: `${list}?view=list`, before: 'account-button', after: null },
          { path: projectPage, before: 'workspaces', after: 'signed-out-notice' },
        ],
      },
      {
        email: volunteerEmail,
        home: '/volunteer',
        tabs: [
          { path: '/volunteer', before: 'home-heading', after: 'signed-out-sign-in' },
          { path: '/volunteer?view=profile', before: 'profile-form', after: 'signed-out-sign-in' },
          { path: `${list}?view=list`, before: 'account-button', after: 'header-sign-in' },
        ],
      },
    ]) {
      await opened((base) => `${base}${home}`, async (page) => {
        await signIn(page, email);
        await shows(page, 'home-heading', `${home} opens`);
        const origin = new URL(await page.url()).origin;
        const others: { path: string; before: string; after: string | null; tab: ScreenPage }[] = [];
        for (const other of tabs) {
          const tab = await page.tab(`${origin}${other.path}`);
          await shows(tab, other.before, `${other.path} shows signed-in content`);
          others.push({ ...other, tab });
        }
        await page.click([{ testId: 'account-button' }]);
        await page.click([{ testId: 'account-sign-out' }]);
        await shows(page, 'signed-out-sign-in', 'the first tab signs out');
        for (const { path, before, after, tab } of others) {
          await eventually(`${path} drops its signed-in content`, () => tab.count([{ testId: before }]), (count) => count === 0, 15_000);
          await eventually(`${path} has no account`, () => tab.count([{ testId: 'account-button' }]), (count) => count === 0, 15_000);
          if (after !== null) await shows(tab, after, `${path} says that the person is signed out`);
        }
      });
    }
  },
);

atTest(
  'AT-001.55',
  'an organisation account on a volunteer page learns that the page is for volunteers and can go home',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'the wrong account type needs the real routes on the stack');
    }
    const world = await ctx.open();
    const { email } = await ngo(world, 'wrong-type', 'finished');
    for (const path of ['/volunteer', '/volunteer?view=profile', `/invitations/${crypto.randomUUID()}`]) {
      await opened((base) => `${base}${path}`, async (page) => {
        await signIn(page, email);
        await shows(page, 'volunteers-only', `${path} says who it is for`);
        expect(await page.text([{ testId: 'volunteers-only' }])).toContain('Harbor Community Kitchen');
        const button = await page.box([{ testId: 'volunteers-only-home' }]);
        expect(button!.height).toBeGreaterThanOrEqual(44);
        await page.click([{ testId: 'volunteers-only-home' }]);
        await at(page, 'the button opens the organisation home', (url) => url.pathname === '/home');
        await shows(page, 'home-heading', 'the organisation home shows');
      });
    }
  },
);

atTest(
  'AT-001.56',
  'the changes to a posted card and the text of a new draft survive a session that ends, for the same person only',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'an ended session needs the real routes on the stack');
    }
    const world = await ctx.open();
    const editor = await ngo(world, 'card-editor', 'finished');
    const other = await ngo(world, 'card-other', 'finished');
    await postCard(editor.organizationId, 'Donation pickup calendar');
    const projects = `/projects/${editor.organizationId}`;
    const changed = 'Drivers miss one pickup in five.';

    const editCard = async (page: ScreenPage) => {
      await page.click([{ testId: 'project-edit-card' }]);
      await shows(page, 'card-edit-save', 'the card editor opens');
      await page.fill([{ testId: 'problem-description-input' }], changed);
    };
    const description = (page: ScreenPage) => page.value([{ testId: 'problem-description-input' }]);

    const openProjects = async (page: ScreenPage) => {
      await signIn(page, editor.email);
      await at(page, 'sign-in opens home', (url) => url.pathname === '/home');
      await shows(page, 'home-heading', 'home shows');
    };

    for (const how of ['save', 'other tab'] as const) {
      await opened((base) => `${base}/sign-in`, async (first) => {
        await openProjects(first);
        const page = await first.tab(new URL(projects, await first.url()).href);
        await editCard(page);
        if (how === 'save') {
          await endSession(editor.email);
          await page.click([{ testId: 'card-edit-save' }]);
        } else {
          await first.click([{ testId: 'account-button' }]);
          await first.click([{ testId: 'account-sign-out' }]);
        }
        await shows(page, 'sign-in-again', 'the card editor gives way to the signed-out page');
        await page.click([{ testId: 'sign-in-again' }]);
        await signIn(page, editor.email);
        await shows(page, 'card-edit-save', 'the card editor opens again after sign-in');
        expect(await description(page)).toBe(changed);
        await eventually('focus is on the editor heading', () => page.focused([{ role: 'heading', name: 'Edit the public card' }]), (focused) => focused);
        if (how === 'other tab') return;
        await page.click([{ testId: 'card-edit-save' }]);
        await shows(page, 'home-notice', 'the kept changes can be saved');
        await page.click([{ testId: 'project-edit-card' }]);
        expect(await description(page)).toBe(changed);
        await page.fill([{ testId: 'problem-description-input' }], 'Drivers miss pickups.');
        await page.click([{ testId: 'card-edit-save' }]);
        await shows(page, 'home-notice', 'the card has its first text again');
      });
    }

    await opened((base) => `${base}/sign-in`, async (first) => {
      await openProjects(first);
      const page = await first.tab(new URL(projects, await first.url()).href);
      await editCard(page);
      await endSession(editor.email);
      await page.click([{ testId: 'card-edit-save' }]);
      await page.click([{ testId: 'sign-in-again' }]);
      await signIn(page, other.email);
      await eventually('the other organisation sees the public list', () => page.count([{ role: 'heading', name: 'Projects looking for help' }]), (count) => count === 1, 15_000);
      expect(await page.count([{ testId: 'card-edit-save' }])).toBe(0);
      expect(await page.aria([{ role: 'main' }])).not.toContain(changed);
    });

    await opened((base) => `${base}/sign-in`, async (first) => {
      await openProjects(first);
      const page = await first.tab(new URL(`${projects}?view=form`, await first.url()).href);
      await page.fill([{ testId: 'project-title-input' }], 'Volunteer rota');
      await eventually('the draft is saved', () => page.text([{ testId: 'draft-save-state' }]), (text) => text.includes('Draft saved'), 15_000);
      await endSession(editor.email);
      await page.fill([{ testId: 'problem-description-input' }], 'Nobody knows who opens the kitchen.');
      await shows(page, 'sign-in-again', 'the draft gives way to the signed-out page');
      await page.click([{ testId: 'sign-in-again' }]);
      await signIn(page, editor.email);
      await shows(page, 'problem-description-input', 'the draft opens again after sign-in');
      expect(await page.value([{ testId: 'project-title-input' }])).toBe('Volunteer rota');
      expect(await description(page)).toBe('Nobody knows who opens the kitchen.');
      const saved = async () => {
        const sql = sqlClient(stack!);
        try {
          return await sql`select description from public.need_intakes where org_id = ${editor.organizationId}::uuid and stage = 'draft'` as { description: string }[];
        } finally {
          await sql.close();
        }
      };
      await eventually('the kept text is saved', saved, (rows) => rows[0]?.description === 'Nobody knows who opens the kitchen.', 15_000);

      await page.fill([{ testId: 'problem-description-input' }], '');
      await eventually('the shorter draft is saved', saved, (rows) => rows.length === 1 && !rows[0]!.description, 15_000);
      await endSession(editor.email);
      await page.fill([{ testId: 'project-title-input' }], '');
      await shows(page, 'sign-in-again', 'the cleared draft gives way to the signed-out page');
      await page.click([{ testId: 'sign-in-again' }]);
      await signIn(page, editor.email);
      await shows(page, 'project-title-input', 'the cleared form opens again after sign-in');
      expect(await page.value([{ testId: 'project-title-input' }])).toBe('');
      await eventually('the cleared draft is gone', saved, (rows) => rows.length === 0, 15_000);
    });
  },
);

atTest(
  'AT-001.57',
  'a volunteer on the organisation home learns that the page is for organisations and can go to the volunteer home',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'the wrong account type needs the real routes on the stack');
    }
    const email = await volunteer(await ctx.open(), 'wrong-home');
    for (const path of ['/home', '/home?view=profile']) {
      await opened((base) => `${base}/volunteer`, async (first) => {
        await signIn(first, email);
        await shows(first, 'home-heading', 'the volunteer home opens');
        const page = await first.tab(new URL(path, await first.url()).href);
        await shows(page, 'organisations-only', `${path} says who it is for`);
        expect(await page.text([{ testId: 'organisations-only' }])).toMatch(/You are signed in as .+, a volunteer account\./);
        const button = await page.box([{ testId: 'organisations-only-home' }]);
        expect(button!.height).toBeGreaterThanOrEqual(44);
        await page.click([{ testId: 'organisations-only-home' }]);
        await at(page, 'the button opens the volunteer home', (url) => url.pathname === '/volunteer');
        await shows(page, 'home-heading', 'the volunteer home shows');
      });
    }
  },
);

atTest(
  'AT-001.58',
  'a volunteer whose profile save meets an ended session signs in again and finds the edits',
  { surface: 'ui', timeoutMs: { integration: 300_000 } },
  async (ctx) => {
    if (stack === null) {
      throw new AtPending(ctx.atId, 'sut-missing', 'an ended session needs the real routes on the stack');
    }
    const email = await volunteer(await ctx.open(), 'save-volunteer');
    const bio = 'I build tools for food banks.';
    await opened((base) => `${base}/volunteer?view=profile`, async (page) => {
      await signIn(page, email);
      await shows(page, 'profile-form', 'the profile form opens');
      await page.fill([{ testId: 'profile-form-skill-input' }], 'Go');
      await page.press([{ testId: 'profile-form-skill-input' }], 'Enter');
      await page.fill([{ testId: 'profile-form-hours' }], '4');
      await page.fill([{ testId: 'profile-form-bio' }], bio);
      await endSession(email);
      await page.click([{ testId: 'profile-form-save' }]);
      await shows(page, 'signed-out-sign-in', 'the form gives way to the signed-out page');
      await page.click([{ testId: 'signed-out-sign-in' }]);
      await signIn(page, email);
      await shows(page, 'profile-form', 'the form opens again after sign-in');
      expect(await page.value([{ testId: 'profile-form-bio' }])).toBe(bio);
      await page.click([{ testId: 'profile-form-save' }]);
      await eventually('the form closes once saved', () => page.count([{ testId: 'profile-form' }]), (count) => count === 0, 15_000);
      await page.reload();
      await page.click([{ testId: 'profile-edit' }]);
      expect(await page.value([{ testId: 'profile-form-bio' }])).toBe(bio);
    });
  },
);
