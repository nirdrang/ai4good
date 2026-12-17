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
import { TIER } from "../../harness/registry.ts";
import type { ProjectPageScenario } from "../../../../design/astra/src/project-page-givens.ts";
import { testIds } from "../../../../src/components/project-page/testids.ts";
import { AtPending } from "./_bind.ts";

export { testIds };

export const TOUCH = 44;

export function id(testId: string): LocatorStep[] {
  return [{ testId }];
}

export class ProjectPage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
  ) {}

  get phone(): boolean {
    return this.viewport !== "desktop";
  }

  get size() {
    return VIEWPORT_SIZE[this.viewport];
  }

  count(testId: string): Promise<number> {
    return this.page.count(id(testId));
  }

  text(testId: string): Promise<string> {
    return this.page.text(id(testId));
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

  isFocused(testId: string, what: string): Promise<boolean> {
    return eventually(
      what,
      () => this.page.focused(id(testId)),
      (focused) => focused,
    );
  }

  async ready(): Promise<void> {
    await this.shows(id(testIds.projectTitle), "the project page finished loading", 10_000);
  }

  async openPlaceholder(control: string, title: string, what: string): Promise<void> {
    await this.page.click(id(control));
    await this.shows(id(testIds.placeholderDialog), `${what} opens a placeholder`);
    expect(await this.text(testIds.placeholderDialog), `${what} opens ${title}`).toContain(title);
    await this.page.click(id(testIds.placeholderBack));
    await this.gone(id(testIds.placeholderDialog), `${what}: the placeholder closes`);
    await this.isFocused(control, `${what}: focus returns to the control`);
  }

  async withinWidth(chain: LocatorStep[], what: string): Promise<void> {
    const box = await this.page.box(chain);
    if (!box) return;
    expect(box.x, `${what} starts on the screen`).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width, `${what} ends inside ${this.size.width} px`).toBeLessThanOrEqual(
      this.size.width + 0.5,
    );
  }

  async everyRole(role: string, check: (chain: LocatorStep[], index: number) => Promise<void>) {
    const total = await this.page.count([{ role }]);
    for (let index = 0; index < total; index += 1) await check([{ role, position: index }], index);
    return total;
  }
}

type Given = { scenario: ProjectPageScenario; viewport: Viewport };

function useProjectPageScreens() {
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop",
  });
  return async function withProjectPage(
    ctx: { atId: string; open: () => Promise<unknown> },
    given: Given,
    body: (screen: ProjectPage) => Promise<void>,
  ) {
    if (TIER !== "loop")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "the project page runs on sample data at the loop tier until screen wiring",
      );
    await ctx.open();
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => shellUrl(base, given.scenario, "project-page"),
    });
    try {
      const screen = new ProjectPage(opened.page, given.viewport);
      await screen.ready();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}
export const projectPageScreens = useProjectPageScreens;
