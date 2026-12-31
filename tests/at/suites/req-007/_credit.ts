import { expect } from "vitest";
import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenPage,
  type Viewport,
} from "../../harness/screen.ts";
import { TIER, type AtContext } from "../../harness/registry.ts";
import type { CreditScenario } from "../../../../design/astra/src/ngo-credit-givens.ts";
import { testIds, type TestId } from "../../../../src/components/ngo-credit/testids.ts";
import { AtPending } from "./_bind.ts";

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

  shows(chain: LocatorStep[], what: string): Promise<number> {
    return eventually(
      what,
      () => this.page.count(chain),
      (count) => count > 0,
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

  holdAnswers(): Promise<void> {
    return this.page.installClock();
  }

  answer(): Promise<void> {
    return this.page.fastForward(HELD_OPEN_MS);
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

function useCreditScreens() {
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop",
  });
  return async function withCredit(
    ctx: AtContext<"req-007", "matching">,
    given: Given,
    body: (screen: CreditScreen) => Promise<void>,
  ): Promise<void> {
    if (TIER !== "loop")
      throw new AtPending(ctx.atId, "sut-missing", "The credit edge functions have not landed.");
    await ctx.open();
    const opened = await driver.open({
      viewport: given.viewport,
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
    });
    try {
      const screen = new CreditScreen(opened.page, given.viewport);
      await screen.shows(id(testIds.accountButton), "the screen loads");
      if (given.movesWaitForAnswer) await screen.holdAnswers();
      await screen.openSettings();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}

export const creditScreens = useCreditScreens;
