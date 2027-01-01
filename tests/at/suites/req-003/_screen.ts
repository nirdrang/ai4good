import { expect } from 'vitest';
import { AtPending, TIER } from './_bind.ts';
import type { NeedsSut } from './_contract.ts';
import { authPost, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenPage,
  type Viewport,
} from '../../harness/screen.ts';
import { testIds } from '../../../../src/components/project-intake/testids.ts';

export { testIds };

export type IntakeScenario = 'intake-empty' | 'intake-filled' | 'intake-posted' | 'intake-declined' | 'intake-late-decline' | 'intake-slow-read' | 'intake-ai-down' | 'intake-ai-unusable' | 'intake-signed-out';
export type IntakeGiven = { scenario: IntakeScenario; viewport: Viewport };

type IntakeCtx = { atId: string; open(): Promise<{ w: { email(name: string): string }; sut: NeedsSut }> };
type Box = { x: number; y: number; width: number; height: number };

export const TOUCH = 44;
export const ORG = 'Harbor Community Kitchen';
export const SAMPLE_TITLE = 'Volunteer scheduling';
const SAMPLE_DESCRIPTION =
  'We serve hot meals three evenings a week with about 60 volunteers. Shifts are booked in a WhatsApp group and on a paper sheet in the kitchen, so some evenings have eight helpers and others have one. Our coordinator spends every Sunday evening phoning people to fill the gaps. We want volunteers to see the open shifts and sign up themselves, and we want to see who is coming each evening.';
export const DECLINE = {
  when: 'Declined 28 December',
  reason: 'The shift tool needs a developer to keep it running for years.',
  nextStep: 'A simple sign-up form that your staff can change themselves.',
};
const DANA_EMAIL = 'dana@harborkitchen.org';
const PASSWORD = 'correct horse battery staple';

type Seed = { organizationId: string; session: Record<string, unknown> | null };
const seededOrgs: string[] = [];

async function recordDecline(sql: ReturnType<typeof sqlClient>, projectId: string): Promise<void> {
  const [turn] = (await sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day,
      user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, charged_credits, opened_at, settled_at)
    select id, org_id, 1, 'failed', 'fuel', current_date, 'seed', '{}'::jsonb, 0, 0, 0, 0, now(), now()
    from public.projects where id = ${projectId}::uuid returning id`) as { id: string }[];
  if (!turn) throw new Error('no discovery turn for the declined project');
  await sql`insert into public.discovery_declines (project_id, org_id, turn_id, cause, reason, reshaping, declined_at)
    select id, org_id, ${turn.id}::uuid, 'developer-maintenance', ${DECLINE.reason}, ${DECLINE.nextStep}, '2026-12-28T12:00:00Z'
    from public.projects where id = ${projectId}::uuid`;
}

async function onStack<T>(run: (sql: ReturnType<typeof sqlClient>) => Promise<T>): Promise<T> {
  const sql = sqlClient(stackFromEnv());
  try {
    return await run(sql);
  } finally {
    await sql.close();
  }
}

export async function declineWhileOpen(projectId: string): Promise<void> {
  if (TIER === 'integration') await onStack((sql) => recordDecline(sql, projectId));
}

export async function setStoredUrgency(projectId: string, urgency: string | null): Promise<void> {
  await onStack((sql) => sql`update public.need_intakes set urgency = ${urgency} where project_id = ${projectId}::uuid`);
}

export async function storedUrgency(projectId: string): Promise<string | null> {
  const [row] = await onStack(async (sql) =>
    (await sql`select urgency from public.need_intakes where project_id = ${projectId}::uuid`) as { urgency: string | null }[]);
  if (!row) throw new Error('no need for this project');
  return row.urgency;
}

async function seedIntakeScreen(stack: Stack, ctx: Awaited<ReturnType<IntakeCtx['open']>>, scenario: IntakeScenario): Promise<Seed> {
  const { w, sut } = ctx;
  const sql = sqlClient(stack);
  try {
    await sql`update public.projects set deleted_at = now() where deleted_at is null
      and org_id = any(${`{${seededOrgs.join(',')}}`}::uuid[])`;
    const reader = await sut.provisionNgo(w.email('screen-riverside'), { emailVerified: true });
    await sql`update public.organizations set name = 'Riverside Reading Club' where id = ${reader.organizationId}::uuid`;
    const tutoring = await sut.startNeed(reader.session, { organizationId: reader.organizationId, title: 'Matching tutors to pupils',
      description: 'About 40 volunteer tutors and 90 pupils are matched by hand in a spreadsheet each term.', urgency: 'soon' });
    if (!tutoring.ok) throw new Error(tutoring.reason);
    const posted = await sut.submitNeed(reader.session, { organizationId: reader.organizationId, projectId: tutoring.need.projectId });
    if (!posted.ok) throw new Error(posted.reason);
    await sql`update public.need_intakes set submitted_at = now() - interval '6 days' where project_id = ${tutoring.need.projectId}::uuid`;
    const rescue = await sut.provisionNgo(w.email('screen-northside'), { emailVerified: true });
    await sql`update public.organizations set name = 'Northside Food Rescue' where id = ${rescue.organizationId}::uuid`;
    await sql`insert into public.projects (org_id, name, created_at) values (${rescue.organizationId}::uuid, 'Donation pickup routes', now() - interval '3 days')`;

    const dana = await sut.provisionNgo(w.email('screen-dana'), { emailVerified: true });
    seededOrgs.push(dana.organizationId, reader.organizationId, rescue.organizationId);
    await sql`update auth.users set email = 'retired-' || id || '@example.test' where email = ${DANA_EMAIL}`;
    await sql`update auth.users set email = ${DANA_EMAIL} where id = ${dana.accountId}::uuid`;
    await sql`update public.organizations set name = ${ORG} where id = ${dana.organizationId}::uuid`;
    if (scenario === 'intake-filled' || scenario === 'intake-posted' || scenario === 'intake-declined' || scenario === 'intake-late-decline') {
      const draft = await sut.startNeed(dana.session, { organizationId: dana.organizationId, title: SAMPLE_TITLE,
        description: SAMPLE_DESCRIPTION, urgency: 'soon' });
      if (!draft.ok) throw new Error(draft.reason);
      if (scenario !== 'intake-filled') {
        const submitted = await sut.submitNeed(dana.session, { organizationId: dana.organizationId, projectId: draft.need.projectId });
        if (!submitted.ok) throw new Error(submitted.reason);
      }
      if (scenario === 'intake-declined') await recordDecline(sql, draft.need.projectId);
    }
    if (scenario === 'intake-signed-out') return { organizationId: dana.organizationId, session: null };
    const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email: DANA_EMAIL, password: PASSWORD });
    if (typeof login.json.access_token !== 'string') throw new Error(`signing Dana in answered ${login.status}`);
    return { organizationId: dana.organizationId, session: login.json };
  } finally {
    await sql.close();
  }
}

export function byId(testId: string, text?: string, position?: number): LocatorStep[] {
  return [{ testId, ...(text === undefined ? {} : { text }), ...(position === undefined ? {} : { position }) }];
}

export function heading(name: string): LocatorStep[] {
  return [{ role: 'heading', name }];
}

export class IntakePage {
  readonly width: number;
  readonly height: number;

  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
  ) {
    this.width = VIEWPORT_SIZE[viewport].width;
    this.height = VIEWPORT_SIZE[viewport].height;
  }

  get phone(): boolean {
    return this.viewport !== 'desktop';
  }

  async ready(): Promise<void> {
    await eventually(
      'the layout for this screen size',
      () => this.page.count(byId(testIds.navPublicList)),
      (count) => count === (this.phone ? 0 : 1),
    );
    await eventually('a view heading', () => this.page.count([{ role: 'heading' }]), (count) => count > 0);
  }

  click(testId: string, text?: string, position?: number): Promise<void> {
    return this.page.click(byId(testId, text, position));
  }

  fill(testId: string, text: string): Promise<void> {
    return this.page.fill(byId(testId), text);
  }

  count(testId: string, text?: string): Promise<number> {
    return this.page.count(byId(testId, text));
  }

  text(testId: string, text?: string, position?: number): Promise<string> {
    return this.page.text(byId(testId, text, position));
  }

  focused(chain: LocatorStep[]): Promise<boolean> {
    return this.page.focused(chain);
  }

  async shows(testId: string, what: string): Promise<void> {
    await eventually(what, () => this.page.count(byId(testId)), (count) => count > 0);
    expect(await this.page.visible(byId(testId)), what).toBe(true);
  }

  async gone(testId: string, what: string): Promise<void> {
    await eventually(what, () => this.page.count(byId(testId)), (count) => count === 0);
  }

  async onView(name: string): Promise<void> {
    await eventually(`the ${name} view`, () => this.page.count(heading(name)), (count) => count === 1);
  }

  async focusOn(chain: LocatorStep[], what: string): Promise<void> {
    await eventually(what, () => this.page.focused(chain), (value) => value);
  }

  async disabled(chain: LocatorStep[]): Promise<boolean> {
    const disabled = await this.page.attribute(chain, 'disabled');
    const aria = await this.page.attribute(chain, 'aria-disabled');
    return disabled !== null || aria === 'true';
  }

  async box(chain: LocatorStep[], what: string): Promise<Box> {
    const box = await eventually(
      what,
      () => this.page.box(chain),
      (value) => value !== null && value.width > 0 && value.height > 0,
    );
    if (box === null) throw new Error(`${what} has no box`);
    return box;
  }

  async inView(chain: LocatorStep[], what: string): Promise<void> {
    const box = await this.box(chain, what);
    expect(box.y, `${what} starts inside the visible screen`).toBeGreaterThanOrEqual(-1);
    expect(box.y + box.height, `${what} ends inside the visible screen`).toBeLessThanOrEqual(this.height + 1);
  }

  async withinWidth(chain: LocatorStep[], what: string): Promise<Box> {
    const box = await this.box(chain, what);
    expect(box.x, `${what} starts inside the screen width`).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width, `${what} ends inside the screen width`).toBeLessThanOrEqual(this.width + 1);
    return box;
  }

  async wraps(chain: LocatorStep[], what: string): Promise<void> {
    const box = await this.withinWidth(chain, what);
    const lineHeight = Number.parseFloat(await this.page.style(chain, 'line-height'));
    expect(Number.isFinite(lineHeight), `${what} has a line height`).toBe(true);
    expect(box.height, `${what} wraps onto more lines instead of running off the side`).toBeGreaterThan(lineHeight * 1.5);
  }

  async controlsFit(where: string): Promise<void> {
    const scrolled = await this.page.scrollPage(1000, 0);
    expect(scrolled.scrollWidth, `${where}: the page is as wide as the screen`).toBe(this.width);
    expect(scrolled.scrollX, `${where}: the page does not scroll sideways`).toBe(0);
    const groups: [LocatorStep[], string][] = [
      [[{ role: 'button' }], 'button'],
      [[{ role: 'link' }], 'link'],
      [[{ role: 'textbox' }], 'text field'],
      [byId(testIds.urgencyOption), 'urgency option'],
      [byId(testIds.intakeConfirmNoPersonal), 'confirmation'],
    ];
    for (const [chain, label] of groups) {
      const count = await this.page.count(chain);
      for (let index = 0; index < count; index += 1) {
        const step = { ...chain[0], position: index };
        if (!(await this.page.visible([step]))) continue;
        await this.page.scrollIntoView([step]);
        const name = `${where}: ${label} ${index + 1}`;
        const box = await this.withinWidth([step], name);
        expect(box.height, `${name} is at least 44 pixels high`).toBeGreaterThanOrEqual(TOUCH);
      }
    }
  }

  async pickUrgency(label: 'Urgent' | 'Soon' | 'No fixed date'): Promise<void> {
    await this.page.click([{ testId: testIds.urgencyOption, text: label }]);
  }

  async home(): Promise<void> {
    if (this.phone) await this.click(testIds.intakeBack);
    else await this.click(testIds.navProjects);
    await this.onView('Your projects');
  }

  async publicList(): Promise<void> {
    if (this.phone) {
      await this.home();
      await this.click(testIds.homePublicList);
    } else {
      await this.click(testIds.navPublicList);
    }
    await this.onView('Projects looking for help');
    await eventually(
      'the public cards',
      () => this.page.count(byId(testIds.publicOpenCard)),
      (count) => count > 0,
    );
  }

  async saved(): Promise<void> {
    await eventually(
      'the draft is saved',
      () => this.text(testIds.draftSaveState),
      (text) => text.includes('Draft saved · private to your admins'),
    );
  }

  async fillForm(title: string, description: string, urgency: 'Urgent' | 'Soon' | 'No fixed date'): Promise<void> {
    await this.fill(testIds.projectTitleInput, title);
    await this.fill(testIds.problemDescriptionInput, description);
    await this.pickUrgency(urgency);
    await this.saved();
  }

  async toReview(): Promise<void> {
    await this.click(testIds.intakeReviewButton);
    await this.onView('Preview your public card');
  }

  async post(): Promise<void> {
    await this.click(testIds.intakeConfirmNoPersonal);
    await this.click(testIds.intakeSubmitButton);
    await eventually(
      'the Discovery chat opens',
      () => this.page.count(byId(testIds.intakePostedBanner)),
      (count) => count === 1,
      10_000,
    );
  }
}

export function intakeScreens() {
  const stack = TIER === 'integration' ? stackFromEnv() : null;
  const driver = useScreenDriver({
    viteConfig: 'design/astra/vite.config.ts',
    enabled: TIER === 'loop' || TIER === 'integration',
    ...(stack ? { appEnv: { VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey } } : {}),
  });
  return async function withIntake(
    ctx: IntakeCtx,
    given: IntakeGiven,
    body: (screen: IntakePage) => Promise<void>,
  ): Promise<void> {
    if (TIER !== 'loop' && TIER !== 'integration') {
      throw new AtPending(ctx.atId, 'sut-missing', 'the intake screen runs at the loop and integration tiers');
    }
    const world = await ctx.open();
    const seed = stack ? await seedIntakeScreen(stack, world, given.scenario) : null;
    const session = seed?.session ?? null;
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => (seed ? `${base}/projects/${seed.organizationId}` : shellUrl(base, given.scenario, 'project-intake')),
      ...(stack && session
        ? {
            storageState: (base: string) => ({
              cookies: [] as never[],
              origins: [{ origin: base, localStorage: [{
                name: `sb-${new URL(stack.apiUrl).hostname.split('.')[0]}-auth-token`, value: JSON.stringify(session),
              }] }],
            }),
          }
        : {}),
    });
    try {
      const screen = new IntakePage(opened.page, given.viewport);
      await screen.ready();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}
