import { expect } from 'vitest';
import { AtPending, TIER } from './_bind.ts';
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

export type IntakeScenario = 'intake-empty' | 'intake-filled' | 'intake-posted' | 'intake-signed-out';
export type IntakeGiven = { scenario: IntakeScenario; viewport: Viewport };

type IntakeCtx = { open(): Promise<unknown> };
type Box = { x: number; y: number; width: number; height: number };

export const TOUCH = 44;
export const ORG = 'Harbor Community Kitchen';
export const SAMPLE_TITLE = 'Volunteer scheduling';

export function wiringPending(atId: string): () => Promise<void> {
  return async () => {
    throw new AtPending(atId, 'sut-missing', 'the intake screen is wired to edge functions in screen wiring');
  };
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
    const groups: [LocatorStep[], string][] = [
      [[{ role: 'button' }], 'button'],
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
  const driver = useScreenDriver({ viteConfig: 'design/astra/vite.config.ts', enabled: TIER === 'loop' });
  return async function withIntake(
    ctx: IntakeCtx,
    given: IntakeGiven,
    body: (screen: IntakePage) => Promise<void>,
  ): Promise<void> {
    await ctx.open();
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => shellUrl(base, given.scenario, 'project-intake'),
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
