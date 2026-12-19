import { expect } from "vitest";
import {
  eventually,
  shellUrl,
  useScreenDriver,
  type LocatorStep,
  type ScreenPage,
  type Viewport,
} from "../../harness/screen.ts";
import {
  VOLUNTEER_HOME_GIVEN,
  type VolunteerHomeScenario,
} from "../../../../design/astra/src/volunteer-home-givens.ts";
import { stackFromEnv } from "../../harness/live-stack.ts";
import { seedHome, type HomeSut } from "./_home-seed.ts";
import { testIds, type TestId } from "../../../../src/components/volunteer-home/testids.ts";
import { AtPending } from "./_bind.ts";
import { TIER } from "../../harness/registry.ts";

export { testIds };

export const SIZES: readonly Viewport[] = ["phone", "desktop"];

export const PLACEHOLDER = {
  screen: "next-screen",
  back: "next-screen-back",
  accept: "next-screen-accept",
  decline: "next-screen-decline",
  readAnswers: "next-screen-read-answers",
  answersRead: "next-screen-answers-read",
  closePrd: "next-screen-close-prd",
} as const;

type Placeholder = (typeof PLACEHOLDER)[keyof typeof PLACEHOLDER];

export function id(
  testId: TestId | Placeholder,
  extra: Omit<LocatorStep, "testId"> = {},
): LocatorStep[] {
  return [{ testId, ...extra }];
}

export class HomePage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
  ) {}

  get phone(): boolean {
    return this.viewport !== "desktop";
  }

  shows(chain: LocatorStep[], what: string, timeoutMs = 5_000): Promise<number> {
    return eventually(
      what,
      () => this.page.count(chain),
      (count) => count > 0,
      timeoutMs,
    );
  }

  gone(chain: LocatorStep[], what: string, timeoutMs = 5_000): Promise<number> {
    return eventually(
      what,
      () => this.page.count(chain),
      (count) => count === 0,
      timeoutMs,
    );
  }

  isFocused(chain: LocatorStep[], what: string): Promise<boolean> {
    return eventually(
      what,
      () => this.page.focused(chain),
      (focused) => focused,
    );
  }

  text(testId: TestId): Promise<string> {
    return this.page.text(id(testId));
  }

  async textBecomes(testId: TestId, expected: string, what: string): Promise<string> {
    return eventually(
      what,
      () => this.page.text(id(testId)),
      (value) => value.includes(expected),
    );
  }

  async ready(): Promise<void> {
    await eventually(
      "the volunteer home finished loading",
      async () =>
        (await this.page.count(id(testIds.homeHeading))) +
        (await this.page.count(id(testIds.profileForm))) +
        (await this.page.count(id(testIds.signedOutSignIn))),
      (count) => count > 0,
      10_000,
    );
  }

  async opensPlaceholder(control: LocatorStep[], title: string, what: string): Promise<string> {
    await this.page.click(control);
    await this.shows(id(PLACEHOLDER.screen), `${what}: the next screen opens`);
    const text = await this.page.text(id(PLACEHOLDER.screen));
    expect(text, `${what}: it is the ${title}`).toContain(title);
    return text;
  }

  async backHome(button: Placeholder = PLACEHOLDER.back): Promise<void> {
    await this.page.click(id(button));
    await this.shows(id(testIds.homeHeading), "the home shows again");
  }

  async openAccount(): Promise<void> {
    await this.page.click(id(testIds.accountButton));
    await this.shows(id(testIds.accountDialog), "the Account dialog opens");
  }

  async openEditor(): Promise<void> {
    await this.page.click(id(testIds.profileEdit));
    await this.shows(id(testIds.profileForm), "the profile editor opens");
  }

  async isCurrent(testId: TestId): Promise<string | null> {
    return this.page.attribute(id(testId), "aria-current");
  }
}

type Given = { scenario: VolunteerHomeScenario; viewport: Viewport; pace?: "test" | "demo" };
type Ctx = { atId: string; open(): Promise<unknown> };

const ON_REAL_DATA: ReadonlySet<string> = new Set(["AT-014.12", "AT-014.13", "AT-014.14"]);

const SAMPLE_ONLY =
  "this test keys cards by the sample project id, dates the invitation by the sample clock, presses the design shell's stand-in pages (accept, decline, read answers, close the PRD) or signs in again without GitHub, none of which the real app has";

function useVolunteerHomeScreens() {
  const stack = TIER === "integration" ? stackFromEnv() : null;
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop" || TIER === "integration",
    ...(stack
      ? {
          appEnv: { VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey },
        }
      : {}),
  });
  return async function withHome(
    ctx: Ctx,
    given: Given,
    body: (screen: HomePage) => Promise<void>,
  ) {
    if (TIER !== "loop" && TIER !== "integration")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "the volunteer home runs at the loop and integration tiers",
      );
    if (stack && !ON_REAL_DATA.has(ctx.atId))
      throw new AtPending(ctx.atId, "sut-missing", SAMPLE_ONLY);
    const world = (await ctx.open()) as { w: { email(tag: string): string }; sut: HomeSut };
    const seed = stack
      ? await seedHome(stack, world.sut, (tag) => world.w.email(tag), given.scenario)
      : null;
    const startOn = VOLUNTEER_HOME_GIVEN[given.scenario].startOn;
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) =>
        stack
          ? `${base}/volunteer${startOn === "profile" ? "?view=profile" : ""}`
          : shellUrl(base, given.scenario, "volunteer-home", given.pace),
      ...(stack && seed
        ? {
            storageState: (base: string) => ({
              cookies: [],
              origins: [
                {
                  origin: base,
                  localStorage: [
                    {
                      name: `sb-${new URL(stack.apiUrl).hostname.split(".")[0]}-auth-token`,
                      value: JSON.stringify(seed.session),
                    },
                  ],
                },
              ],
            }),
          }
        : {}),
    });
    try {
      const screen = new HomePage(opened.page, given.viewport);
      await screen.ready();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}

export const volunteerHomeScreens = useVolunteerHomeScreens;
