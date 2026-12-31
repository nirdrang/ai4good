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
import type { Command, Viewer } from "../../../../src/components/coordinator/port.ts";
import { testIds, type TestId } from "../../../../src/components/coordinator/testids.ts";
import { AtPending } from "./_bind.ts";

export { testIds };

export const SIZES: readonly Viewport[] = ["desktop", "phone"];
export const UI = { surface: "ui", timeoutMs: { loop: 300_000, integration: 600_000 } } as const;

export type NavKey = "chat" | "overview" | "questions" | "pm" | "dev" | "memory" | "ngohome";

export type Given = {
  readonly viewport: Viewport;
  readonly viewer?: Viewer;
  readonly start?: string;
  readonly tid?: string;
  readonly scenario?: "away" | "push";
  readonly given?: readonly (readonly [Viewer, Command])[];
};

export function id(testId: TestId, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId, ...extra }];
}

export const within = (outer: LocatorStep[], ...inner: LocatorStep[]): LocatorStep[] => [
  ...outer,
  ...inner,
];

const MAIN: LocatorStep[] = [{ role: "main" }];

export class CoordinatorScreen {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
    readonly viewer: Viewer,
  ) {}

  get phone(): boolean {
    return this.viewport !== "desktop";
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

  async absent(what: string, ...ids: TestId[]): Promise<void> {
    for (const testId of ids)
      expect(await this.page.count(id(testId)), `${what}: no ${testId}`).toBe(0);
  }

  async count(chain: LocatorStep[]): Promise<number> {
    return this.page.count(chain);
  }

  async text(chain: LocatorStep[]): Promise<string> {
    return (await this.page.text(chain)).replace(/\s+/g, " ").trim();
  }

  async texts(chain: LocatorStep[]): Promise<string[]> {
    const count = await this.page.count(chain);
    const all: string[] = [];
    for (let position = 0; position < count; position += 1) {
      const step = chain[chain.length - 1];
      all.push(await this.text([...chain.slice(0, -1), { ...step, position }]));
    }
    return all;
  }

  contains(chain: LocatorStep[], words: string, what: string): Promise<string> {
    return eventually(
      what,
      async () => ((await this.page.count(chain)) > 0 ? this.text(chain) : ""),
      (text) => text.includes(words),
    );
  }

  lacks(chain: LocatorStep[], words: string, what: string): Promise<string> {
    return eventually(
      what,
      async () => ((await this.page.count(chain)) > 0 ? this.text(chain) : ""),
      (text) => !text.includes(words),
    );
  }

  main(): Promise<string> {
    return this.text(MAIN);
  }

  says(words: string, what = `the page says "${words}"`): Promise<string> {
    return this.contains(MAIN, words, what);
  }

  async saysNot(words: string, what: string): Promise<void> {
    expect(await this.main(), what).not.toContain(words);
  }

  async mentions(words: string): Promise<number> {
    return (await this.main()).split(words).length - 1;
  }

  async keyed(testId: TestId, key: string): Promise<LocatorStep[]> {
    const position = await eventually(
      `a ${testId} keyed ${key}`,
      async () => {
        const count = await this.page.count(id(testId));
        for (let at = 0; at < count; at += 1)
          if ((await this.page.attribute(id(testId, { position: at }), "data-testkey")) === key)
            return at;
        return -1;
      },
      (at) => at >= 0,
    );
    return id(testId, { position });
  }

  async inView(chain: LocatorStep[], what: string): Promise<void> {
    const { height } = VIEWPORT_SIZE[this.viewport];
    await eventually(
      what,
      () => this.page.box(chain),
      (box) => box !== null && box.y >= 0 && box.y + Math.min(box.height, 40) <= height,
    );
  }

  async openMenu(): Promise<void> {
    if (!this.phone) return;
    if ((await this.page.count(id(testIds.navBackdrop))) > 0) return;
    await this.page.click(id(testIds.menu));
    await this.shows(id(testIds.navBackdrop), "the menu opens");
  }

  async nav(key: NavKey): Promise<void> {
    await this.openMenu();
    await this.page.click(id(`nav-${key}` as TestId));
    if (this.phone) await this.gone(id(testIds.navBackdrop), "the menu closes");
  }

  async navText(key: NavKey): Promise<string> {
    await this.openMenu();
    const text = await this.text(id(`nav-${key}` as TestId));
    if (this.phone) {
      await this.page.click(id(testIds.navBackdrop), {
        x: VIEWPORT_SIZE[this.viewport].width - 10,
        y: 20,
      });
      await this.gone(id(testIds.navBackdrop), "the menu closes");
    }
    return text;
  }

  async openThread(tid: string, title: string): Promise<void> {
    await this.openMenu();
    await this.page.click(await this.keyed(testIds.threadNav, tid));
    await this.onThread(title);
  }

  onThread(title: string): Promise<string> {
    return this.contains(id(testIds.threadHeader), title, `the thread page of ${title} shows`);
  }

  async toChat(): Promise<void> {
    if ((await this.page.count(id(testIds.switchChat))) > 0)
      await this.page.click(id(testIds.switchChat));
    else await this.nav("chat");
    await this.shows(id(testIds.chatInput), "the project chat shows");
  }

  async toThreads(): Promise<void> {
    if ((await this.page.count(id(testIds.switchThreads))) === 0) await this.toChat();
    await this.page.click(id(testIds.switchThreads));
    await this.shows(id(testIds.threadsPane), "the Threads pane shows");
  }

  async say(words: string): Promise<void> {
    await this.send(testIds.chatInput, testIds.chatSend, words);
  }

  async steer(words: string): Promise<void> {
    await this.send(testIds.steerInput, testIds.steerSend, words);
  }

  private async send(input: TestId, button: TestId, words: string): Promise<void> {
    await this.page.fill(id(input), words);
    await this.page.click(id(button));
    await eventually(
      `"${words}" is sent`,
      async () =>
        (await this.page.count(id(input))) === 0 || (await this.page.value(id(input))) === "",
      (sent) => sent,
    );
  }

  async checkReads(words: string): Promise<void> {
    await this.contains(id(testIds.typedCheck), words, `the typed check reads "${words}"`);
  }

  async confirm(): Promise<void> {
    await this.page.click(id(testIds.typedCheckYes));
    await this.gone(id(testIds.typedCheck), "the typed check closes after the confirm press");
  }

  async decline(): Promise<void> {
    await this.page.click(id(testIds.typedCheckNo));
    await this.gone(id(testIds.typedCheck), "the typed check closes after No");
  }

  async sendToNgo(button: LocatorStep[], when = "Toronto time"): Promise<string> {
    await this.page.click(button);
    const box = await this.contains(
      id(testIds.sendBox),
      when,
      `the first press opens the words, who sees them and "${when}"`,
    );
    expect(box, "the box names who can see the words").toMatch(/Maya/);
    await this.page.click(id(testIds.sendBoxSend));
    await this.gone(id(testIds.sendBox), "the second press sends");
    return box;
  }

  noCheck(what: string): Promise<number> {
    return this.gone(id(testIds.typedCheck), what);
  }

  pushPill(): Promise<string> {
    return this.text(id(testIds.headPush));
  }

  async questionGroup(label: string): Promise<string> {
    return this.text(id(testIds.questionsGroup, { text: label }));
  }

  async scrollMain(top: number): Promise<void> {
    await this.page.scroll(MAIN, top);
  }

  async top(chain: LocatorStep[]): Promise<number> {
    const box = await this.page.box(chain);
    if (!box) throw new Error(`${JSON.stringify(chain)} is not on the screen`);
    return box.y;
  }
}

export function coordinatorUrl(base: string, given: Given): string {
  return shellUrl(base, given.scenario ?? "away", "coordinator", "test", {
    coordinator: given.viewer ?? "volunteer",
    ...(given.start ? { start: given.start } : {}),
    ...(given.tid ? { tid: given.tid } : {}),
    ...(given.given?.length ? { given: JSON.stringify(given.given) } : {}),
  });
}

function useCoordinatorScreens() {
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop",
  });
  return async function withCoordinator(
    ctx: AtContext<"req-026", "needs">,
    given: Given,
    body: (screen: CoordinatorScreen) => Promise<void>,
  ): Promise<void> {
    if (TIER !== "loop")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "The coordinator screens run on sample data until screen wiring connects them to the edge functions.",
      );
    await ctx.open();
    const viewer = given.viewer ?? "volunteer";
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => coordinatorUrl(base, given),
    });
    try {
      const screen = new CoordinatorScreen(opened.page, given.viewport, viewer);
      await screen.shows(id(testIds.creditsChip), "the coordinator frame loads");
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}

export const coordinatorScreens = useCoordinatorScreens;

export const typed = (place: string, text: string): readonly [Viewer, Command] => [
  "volunteer",
  { type: "say", place, text },
];
export const asVolunteer = (command: Command): readonly [Viewer, Command] => ["volunteer", command];
export const asNgo = (command: Command): readonly [Viewer, Command] => ["ngo", command];
