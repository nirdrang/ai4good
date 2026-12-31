import { afterAll, beforeAll, expect } from "vitest";
import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenDriver,
  type ScreenPage,
  type Viewport,
} from "../../harness/screen.ts";
import { TIER, type AtContext } from "../../harness/registry.ts";
import { stackFromEnv } from "../../harness/live-stack.ts";
import {
  CREDIT_GIVEN,
  type CreditScenario,
} from "../../../../design/astra/src/ngo-credit-givens.ts";
import { testIds, type TestId } from "../../../../src/components/ngo-credit/testids.ts";
import type { NeedsSut } from "../req-003/_contract.ts";
import { AtPending } from "./_bind.ts";
import { startCreditRelay, type CreditRelay } from "./_credit-relay.ts";
import { seedCredit, seedPlanningChat } from "./_credit-seed.ts";

export { testIds };

export const SCHEDULING = "Volunteer scheduling";
export const MEAL_COUNTS = "Weekly meal counts report";

const TOUCH = 44;
const HELD_OPEN_MS = 60_000;

export function id(testId: TestId, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId, ...extra }];
}

export const row = (title: string) => id(testIds.project, { text: title });

export class CreditScreen {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
    private readonly relay: CreditRelay | null = null,
  ) {}

  async text(testId: TestId): Promise<string> {
    return (await this.page.text(id(testId))).trim();
  }

  async reads(testId: TestId, expected: string): Promise<void> {
    const text = await eventually(
      `${testId} reads "${expected}"`,
      async () => ((await this.page.count(id(testId))) === 1 ? this.text(testId) : null),
      (value) => value === expected,
    );
    expect(text).toBe(expected);
  }

  shows(chain: LocatorStep[], what: string, timeoutMs?: number): Promise<number> {
    return eventually(
      what,
      () => this.page.count(chain),
      (count) => count > 0,
      timeoutMs,
    );
  }

  gone(chain: LocatorStep[], what: string): Promise<number> {
    return eventually(
      what,
      () => this.page.count(chain),
      (count) => count === 0,
    );
  }

  async absent(...ids: TestId[]): Promise<void> {
    for (const testId of ids) expect(await this.page.count(id(testId)), `no ${testId}`).toBe(0);
  }

  isFocused(chain: LocatorStep[], what: string): Promise<boolean> {
    return eventually(
      what,
      async () => (await this.page.count(chain)) === 1 && (await this.page.focused(chain)),
      (focused) => focused,
    );
  }

  headingFocused(what: string): Promise<boolean> {
    return this.isFocused([{ role: "heading", name: "Project credit" }], what);
  }

  async openSettings(): Promise<void> {
    await this.page.click(id(testIds.accountButton));
    await this.shows(id(testIds.accountDialog), "Settings opens");
  }

  async closeSettings(): Promise<void> {
    await this.page.click(id(testIds.accountClose));
    await this.gone(id(testIds.accountDialog), "Settings closes");
  }

  async openProject(title: string): Promise<void> {
    await this.page.click(row(title));
    await this.onProject(title);
  }

  async onProject(title: string): Promise<void> {
    await this.shows([{ role: "heading", name: title }], `the credit page of ${title} shows`);
  }

  async back(title: string): Promise<void> {
    await this.page.click(id(testIds.back));
    await this.shows(id(testIds.projectList), "Settings shows again");
    await this.isFocused(row(title), `Back puts the focus on ${title}`);
  }

  async chosen(direction: "add" | "back"): Promise<void> {
    expect(await this.page.attribute(id(testIds.addTab), "aria-pressed")).toBe(
      String(direction === "add"),
    );
    expect(await this.page.attribute(id(testIds.backTab), "aria-pressed")).toBe(
      String(direction === "back"),
    );
  }

  type(amount: string): Promise<void> {
    return this.page.fill(id(testIds.amount), amount);
  }

  typed(): Promise<string> {
    return this.page.value(id(testIds.amount));
  }

  enter(): Promise<void> {
    return this.page.press(id(testIds.amount), "Enter");
  }

  async move(amount: string): Promise<void> {
    await this.type(amount);
    await this.enter();
  }

  async quick(): Promise<string[]> {
    const labels: string[] = [];
    const count = await this.page.count(id(testIds.quickAmount));
    for (let position = 0; position < count; position += 1)
      labels.push((await this.page.text(id(testIds.quickAmount, { position }))).trim());
    return labels;
  }

  async leftInList(title: string): Promise<string> {
    return (await this.page.text(row(title))).replace(title, "").trim();
  }

  async inSettings(expected: { donated: string; projects: Record<string, string> }): Promise<void> {
    await this.reads(
      testIds.donated,
      `Donated by ai4good\n${expected.donated} not yet given to a project`,
    );
    for (const [title, left] of Object.entries(expected.projects))
      expect(await this.leftInList(title), title).toBe(left);
  }

  async holdAnswers(): Promise<void> {
    if (!this.relay) await this.page.installClock();
  }

  answer(): Promise<void> {
    return this.relay ? this.relay.answer() : this.page.fastForward(HELD_OPEN_MS);
  }

  async opacity(chain: LocatorStep[]): Promise<number> {
    return Number(await this.page.style(chain, "opacity"));
  }

  async controlsFit(where: string): Promise<void> {
    const { width } = VIEWPORT_SIZE[this.viewport];
    const button = (position: number): LocatorStep[] => [
      { testId: testIds.accountDialog },
      { role: "button", position },
    ];
    const count = await this.page.count([{ testId: testIds.accountDialog }, { role: "button" }]);
    expect(count, `${where}: controls are present`).toBeGreaterThan(0);
    const controls = Array.from({ length: count }, (_, position) => button(position));
    if ((await this.page.count(id(testIds.amount))) > 0) controls.push(id(testIds.amount));
    for (const [index, control] of controls.entries()) {
      const box = await this.page.box(control);
      const what = `${where}, ${width} px: control ${index}`;
      expect(box?.height ?? 0, `${what} is 44 px tall`).toBeGreaterThanOrEqual(TOUCH);
      expect(box?.x ?? -1, `${what} starts on the screen`).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0), `${what} ends on the screen`).toBeLessThanOrEqual(
        width,
      );
    }
    for (const label of await this.quick()) {
      const button = await this.page.box(id(testIds.quickAmount, { text: label }));
      const text = await this.page.box([...id(testIds.quickAmount), { text: label }]);
      if (!button || !text) throw new Error(`${where}: ${label} is not on the screen`);
      expect(text.x, `${where}: "${label}" starts in its button`).toBeGreaterThan(button.x);
      expect(text.x + text.width, `${where}: "${label}" ends in its button`).toBeLessThan(
        button.x + button.width,
      );
    }
  }
}

type Given = {
  credit: CreditScenario;
  viewport: Viewport;
  movesWaitForAnswer?: boolean;
  inPlanningChat?: boolean;
};

type Ctx = AtContext<"req-007", "matching">;
type Target = Pick<Parameters<ScreenDriver["open"]>[0], "url" | "storageState"> & {
  relay: CreditRelay | null;
};

function sampleTarget(given: Given): Target {
  return {
    relay: null,
    url: (base) =>
      shellUrl(
        base,
        given.inPlanningChat ? "mid-interview" : "home-projects",
        given.inPlanningChat ? "discovery" : "org-home",
        "test",
        {
          credit: given.credit,
          ...(given.movesWaitForAnswer ? { "credit-ms": String(HELD_OPEN_MS) } : {}),
        },
      ),
  };
}

function realCredit() {
  const stack = stackFromEnv();
  const appEnv = { VITE_SUPABASE_URL: "", VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey };
  let started: CreditRelay | null = null;
  beforeAll(async () => {
    started = await startCreditRelay(stack.apiUrl.replace(/\/$/, ""));
    appEnv.VITE_SUPABASE_URL = started.url;
  });
  afterAll(() => started?.close());
  let seeds = 0;

  async function target({ w, sut }: Awaited<ReturnType<Ctx["open"]>>, given: Given) {
    if (!started) throw new Error("the credit relay is not started");
    const relay = started;
    const { needs } = sut as { needs: NeedsSut };
    const scenario = CREDIT_GIVEN[given.credit];
    const seed = await seedCredit(stack, needs, w.email(`credit-${++seeds}`), scenario.credit);
    const chat = given.inPlanningChat ? [...seed.projectIds.values()][0]! : null;
    if (chat) await seedPlanningChat(stack, chat);
    relay.begin({ given: scenario, seed, stepped: given.movesWaitForAnswer === true });
    return {
      relay,
      url: (base) => (chat ? `${base}/discovery/${seed.organizationId}/${chat}` : `${base}/home`),
      storageState: (base) => ({
        cookies: [],
        origins: [
          {
            origin: base,
            localStorage: [
              {
                name: `sb-${new URL(relay.url).hostname.split(".")[0]}-auth-token`,
                value: JSON.stringify(seed.session),
              },
            ],
          },
        ],
      }),
    } satisfies Target;
  }
  return { appEnv, target };
}

function useCreditScreens() {
  const real = TIER === "integration" ? realCredit() : null;
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop" || TIER === "integration",
    ...(real ? { appEnv: real.appEnv } : {}),
  });
  const worlds = new WeakMap<Ctx, Awaited<ReturnType<Ctx["open"]>>>();
  return async function withCredit(
    ctx: Ctx,
    given: Given,
    body: (screen: CreditScreen) => Promise<void>,
  ): Promise<void> {
    if (TIER !== "loop" && TIER !== "integration")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "the credit screen runs at the loop and integration tiers",
      );
    const world = worlds.get(ctx) ?? (await ctx.open());
    worlds.set(ctx, world);
    const { relay, ...target } = real ? await real.target(world, given) : sampleTarget(given);
    const opened = await driver.open({ viewport: given.viewport, ...target });
    try {
      const screen = new CreditScreen(opened.page, given.viewport, relay);
      await screen.shows(id(testIds.accountButton), "the screen loads", relay ? 30_000 : undefined);
      if (given.movesWaitForAnswer) await screen.holdAnswers();
      await screen.openSettings();
      await body(screen);
    } finally {
      relay?.end();
      await opened.close();
    }
  };
}

export const creditScreens = useCreditScreens;
