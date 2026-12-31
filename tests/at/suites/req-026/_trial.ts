import { expect } from "vitest";
import { eventually, shellUrl, useScreenDriver, type LocatorStep } from "../../harness/screen.ts";
import { TIER, type AtContext } from "../../harness/registry.ts";
import { trialIds, type TrialIdKey } from "../../../../src/components/ngo-trial/testids.ts";
import { AtPending } from "./_bind.ts";
import { CoordinatorScreen, id, testIds } from "./_screens.ts";

export { trialIds };

export type TrialStart = "trial" | "reports" | "building" | "sentBack" | "worked";

export const APP_URL = "https://harbor-kitchen-shifts.example";

export function t(key: TrialIdKey, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId: trialIds[key], ...extra }];
}

export class TrialScreen extends CoordinatorScreen {
  async keyedTrial(key: TrialIdKey, testKey: string): Promise<LocatorStep[]> {
    const position = await eventually(
      `a ${trialIds[key]} keyed ${testKey}`,
      async () => {
        const count = await this.page.count(t(key));
        for (let at = 0; at < count; at += 1)
          if ((await this.page.attribute(t(key, { position: at }), "data-testkey")) === testKey)
            return at;
        return -1;
      },
      (at) => at >= 0,
    );
    return t(key, { position });
  }

  async keys(key: TrialIdKey): Promise<string[]> {
    const count = await this.page.count(t(key));
    const all: string[] = [];
    for (let at = 0; at < count; at += 1)
      all.push((await this.page.attribute(t(key, { position: at }), "data-testkey")) ?? "");
    return all;
  }

  async none(what: string, ...keys: TrialIdKey[]): Promise<void> {
    for (const key of keys)
      expect(await this.page.count(t(key)), `${what}: no ${trialIds[key]}`).toBe(0);
  }

  async report(id: string): Promise<string> {
    return this.text(await this.keyedTrial("report", id));
  }

  async status(id: string): Promise<string> {
    return this.text([...(await this.keyedTrial("report", id)), { testId: trialIds.reportStatus }]);
  }

  async pick(partKey: string): Promise<void> {
    await this.page.click(await this.keyedTrial("reportPart", partKey));
  }

  async write(words: string): Promise<void> {
    await this.page.fill(t("reportText"), words);
  }

  async sendReport(): Promise<void> {
    await this.page.click(t("reportSend"));
    await this.gone(t("reportForm"), "the report is sent and the form closes");
  }

  async openReport(): Promise<void> {
    await this.page.click(t("reportOpen"));
    await this.shows(t("reportForm"), "the report form opens");
  }

  async home(): Promise<void> {
    await this.nav("ngohome");
    await this.shows(id(testIds.weeklyUpdate), "the NGO's home shows");
  }

  async leave(): Promise<void> {
    await this.progress();
    await this.home();
  }

  async progress(): Promise<void> {
    await this.nav("pm");
    await this.shows(t("stage"), "the progress page shows the build stages");
  }
}

function useTrialScreens() {
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop",
  });
  return async function withTrial(
    ctx: AtContext<"req-026", "needs">,
    given: { readonly trial: TrialStart; readonly start?: "pm" },
    body: (screen: TrialScreen) => Promise<void>,
  ): Promise<void> {
    if (TIER !== "loop")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "The NGO trial runs on sample data until screen wiring connects it to the edge functions.",
      );
    await ctx.open();
    const opened = await driver.open({
      viewport: "phone",
      url: (base) =>
        shellUrl(base, "away", "coordinator", "test", {
          coordinator: "ngo",
          trial: given.trial,
          ...(given.start ? { start: given.start } : {}),
        }),
    });
    try {
      const screen = new TrialScreen(opened.page, "phone", "ngo");
      await screen.shows(id(testIds.creditsChip), "the coordinator frame loads");
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}

export const trialScreens = useTrialScreens;
