import { expect } from "vitest";
import { shellUrl } from "../../harness/screen.ts";
import { atTest } from "./_bind.ts";
import {
  backendFiles,
  choiceControls,
  choiceFieldProblems,
  createRepoUnder,
  expectPublicMitRepo,
  shellScreens,
  SHELL_SURFACES,
} from "./_policy.ts";

const driver = shellScreens();

atTest(
  "AT-005.05",
  "no repository visibility control or license selector is offered on the Discovery and publishing surfaces",
  { surface: "ui", timeoutMs: { loop: 180_000, integration: 180_000 } },
  async ({ open }) => {
    await open();
    expect(
      choiceFieldProblems(backendFiles()),
      "an edge function or migration names a visibility or license field",
    ).toEqual([]);
    expectPublicMitRepo(await createRepoUnder({}));

    for (const surface of SHELL_SURFACES) {
      const opened = await driver.open({
        viewport: "desktop",
        url: (base) => shellUrl(base, surface.scenario, surface.route),
      });
      try {
        const seen = await choiceControls(opened.page, surface.what);
        expect(seen.controls, `${surface.what} shows controls to inspect`).toBeGreaterThan(0);
        expect(seen.problems).toEqual([]);
      } finally {
        await opened.close();
      }
    }
  },
);
