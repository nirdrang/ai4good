import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenPage,
  type Viewport,
} from '../../harness/screen.ts';
import { AtPending, TIER, type AtContext } from './_bind.ts';

type AuthScenario = 'sign-up' | 'check' | 'finish-ngo' | 'finish-volunteer' | 'sign-in' | 'forgot';
type AuthStep = 'sign-up' | 'check-email' | 'finish' | 'sign-in' | 'forgot' | 'forgot-sent' | 'reset' | 'home';

export const DANA = { email: 'dana@harborkitchen.org', password: 'Harbor-2026' } as const;
export const SAM = { email: 'sam.rivera@gmail.com', password: 'Rivera-2026' } as const;

type Box = { x: number; y: number; width: number; height: number };

const by = (testId: string): LocatorStep[] => [{ testId }];

export class SignInPage {
  constructor(
    private readonly page: ScreenPage,
    readonly viewport: Viewport,
  ) {}

  get width(): number {
    return VIEWPORT_SIZE[this.viewport].width;
  }

  get phone(): boolean {
    return this.viewport !== 'desktop';
  }

  click(testId: string): Promise<void> {
    return this.page.click(by(testId));
  }

  fill(testId: string, text: string): Promise<void> {
    return this.page.fill(by(testId), text);
  }

  press(chain: LocatorStep[] | string, key: string): Promise<void> {
    return this.page.press(typeof chain === 'string' ? by(chain) : chain, key);
  }

  back(): Promise<void> {
    return this.page.back();
  }

  installClock(): Promise<void> {
    return this.page.installClock();
  }

  fastForward(ms: number): Promise<void> {
    return this.page.fastForward(ms);
  }

  value(testId: string): Promise<string> {
    return this.page.value(by(testId));
  }

  attribute(testId: string, name: string): Promise<string | null> {
    return this.page.attribute(by(testId), name);
  }

  count(testId: string): Promise<number> {
    return this.page.count(by(testId));
  }

  buttonsNamed(name: string): Promise<number> {
    return this.page.count([{ role: 'button', name, exact: true }]);
  }

  async text(testId: string): Promise<string> {
    await this.shows(testId);
    return this.page.text(by(testId));
  }

  async shows(testId: string): Promise<void> {
    await eventually(`${testId} shows`, () => this.page.visible(by(testId)), (visible) => visible);
  }

  async gone(testId: string): Promise<void> {
    await eventually(`${testId} is gone`, () => this.page.count(by(testId)), (count) => count === 0);
  }

  async box(chain: LocatorStep[] | string): Promise<Box> {
    const steps = typeof chain === 'string' ? by(chain) : chain;
    const box = await eventually(`${JSON.stringify(steps)} has a box`, () => this.page.box(steps), (value) => value !== null);
    if (box === null) throw new Error(`${JSON.stringify(steps)} has no box`);
    return box;
  }

  async above(upper: LocatorStep[] | string, lower: LocatorStep[] | string): Promise<boolean> {
    const a = await this.box(upper);
    const b = await this.box(lower);
    return a.y + a.height <= b.y + 1;
  }

  async focusMovesTo(chain: LocatorStep[] | string, what: string): Promise<void> {
    const steps = typeof chain === 'string' ? by(chain) : chain;
    await eventually(`focus moves to ${what}`, () => this.page.focused(steps), (focused) => focused);
  }

  radio(testId: string): LocatorStep[] {
    return [{ testId }, { role: 'radio' }];
  }

  checkbox(testId: string): LocatorStep[] {
    return [{ testId }, { role: 'checkbox' }];
  }

  async checked(chain: LocatorStep[]): Promise<boolean> {
    return (await this.page.attribute(chain, 'aria-checked')) === 'true';
  }

  async passwordShown(testId: string): Promise<boolean> {
    return (await this.attribute(testId, 'type')) === 'text';
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.shows('signin-form');
    await this.fill('signin-email', email);
    await this.fill('signin-password', password);
    await this.click('signin-submit');
  }

  async signUpByEmail(type: 'ngo' | 'volunteer', email: string, password: string): Promise<void> {
    await this.shows('signup-form');
    await this.click(`type-${type}`);
    await this.fill('signup-email', email);
    await this.fill('signup-password', password);
    await this.click('signup-submit');
  }

  async controls(): Promise<{ what: string; box: Box }[]> {
    const found: { what: string; box: Box }[] = [];
    for (const role of ['button', 'link', 'textbox']) {
      const total = await this.page.count([{ role }]);
      for (let index = 0; index < total; index += 1) {
        const box = await this.page.box([{ role, position: index }]);
        if (box) found.push({ what: `${role} ${index}`, box });
      }
    }
    for (const testId of ['type-ngo', 'type-volunteer', 'signup-password', 'signin-password', 'new-password']) {
      const box = (await this.count(testId)) > 0 ? await this.page.box(by(testId)) : null;
      if (box) found.push({ what: testId, box });
    }
    return found;
  }

  async mainBox(): Promise<Box> {
    return this.box([{ role: 'main' }]);
  }
}

type SignInGiven = { scenario: AuthScenario; step: AuthStep; viewport: Viewport; pace?: 'test' | 'demo'; outage?: boolean };

export function signInScreens() {
  const driver = useScreenDriver({ viteConfig: 'design/astra/vite.config.ts', enabled: TIER === 'loop' });
  return async function withSignIn(
    ctx: AtContext,
    given: SignInGiven,
    body: (screen: SignInPage) => Promise<void>,
  ): Promise<void> {
    if (TIER !== 'loop') {
      throw new AtPending(ctx.atId, 'sut-missing', 'screen wiring connects the sign-in screens to the backend');
    }
    await ctx.open();
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => shellUrl(base, given.scenario, `auth/${given.step}`, given.pace, given.outage ? { outage: '1' } : {}),
    });
    try {
      await body(new SignInPage(opened.page, given.viewport));
    } finally {
      await opened.close();
    }
  };
}
