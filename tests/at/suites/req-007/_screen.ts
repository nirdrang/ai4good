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
import {
  INVITATION_CALL_PROBE,
  type InvitationScenario,
} from "../../../../design/astra/src/volunteer-invitation-fixture-data.ts";
import type { InvitationCall } from "../../../../design/astra/src/volunteer-invitation-fixture-port.ts";
import { testIds, type TestId } from "../../../../src/components/volunteer-invitation/testids.ts";
import { AtPending } from "./_bind.ts";

export { testIds };

export const TOUCH = 44;

export function id(testId: TestId, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId, ...extra }];
}

export class InvitationPage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
  ) {}

  get width(): number {
    return VIEWPORT_SIZE[this.viewport].width;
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

  async ready(): Promise<void> {
    await eventually(
      "the invitation finished loading",
      async () =>
        (await this.page.count(id(testIds.projectTitle))) +
        (await this.page.count(id(testIds.signedOut))),
      (count) => count > 0,
      10_000,
    );
  }

  async calls(): Promise<InvitationCall[]> {
    return (await this.page.modelCalls()).map((call) => JSON.parse(call) as InvitationCall);
  }

  async tapOutside(): Promise<void> {
    await this.page.click(id(testIds.dialogBackdrop), { x: 8, y: 8 });
  }
}

type Given = { scenario: InvitationScenario; viewport: Viewport };

function useInvitationScreens() {
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop",
  });
  return async function withInvitation(
    ctx: AtContext<"req-007", "matching">,
    given: Given,
    body: (screen: InvitationPage) => Promise<void>,
  ) {
    await ctx.open();
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => shellUrl(base, given.scenario, "volunteer-invitation"),
      probeName: INVITATION_CALL_PROBE,
    });
    try {
      const screen = new InvitationPage(opened.page, given.viewport);
      await screen.ready();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}

export const invitationScreens = useInvitationScreens;

export function screenWiringPending(atId: string): never {
  throw new AtPending(
    atId,
    "sut-missing",
    "the invitation screen is wired to edge functions in screen wiring",
  );
}
