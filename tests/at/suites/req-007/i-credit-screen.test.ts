import { expect } from "vitest";
import type { LocatorStep, Viewport } from "../../harness/screen.ts";
import { atTest } from "./_bind.ts";
import {
  creditScreens,
  id,
  MEAL_COUNTS,
  row,
  SCHEDULING,
  testIds,
  type CreditScreen,
} from "./_credit.ts";

const withCredit = creditScreens();
const SIZES: readonly Viewport[] = ["phone", "desktop"];
const UI = { surface: "ui", timeoutMs: { loop: 180_000, integration: 600_000 } } as const;

const inDialog = (step: LocatorStep): LocatorStep[] => [{ testId: testIds.accountDialog }, step];
const ABOUT = [
  "Credit pays for planning chat replies after the free ones each day.",
  "A project also needs credit before ai4good can invite a volunteer.",
  "It cannot be paid out as money.",
  "Amounts are in US dollars.",
];
const LOCKED_CONTROLS = [
  id(testIds.addTab),
  id(testIds.backTab),
  id(testIds.quickAmount, { position: 0 }),
  id(testIds.quickAmount, { position: "last" }),
  id(testIds.moveSubmit),
];

async function saysAboutCredit(screen: CreditScreen, where: string): Promise<void> {
  const text = await screen.text(testIds.accountDialog);
  for (const sentence of ABOUT) expect(text, where).toContain(sentence);
}

async function top(screen: CreditScreen, chain: LocatorStep[]): Promise<number> {
  const box = await screen.page.box(chain);
  if (!box) throw new Error(`${JSON.stringify(chain)} is not on the screen`);
  return box.y;
}

atTest("AT-007.47", "Settings shows donated, bought and per-project credit", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCredit(ctx, { credit: "normal", viewport }, async (screen) => {
        const { page } = screen;
        await screen.reads(
          testIds.donated,
          "Donated by ai4good\n$180.00 not yet given to a project",
        );
        await screen.reads(
          testIds.bought,
          "Credit you bought\n$0.00 · you can buy credit here once payments open",
        );
        const order = [
          await top(screen, id(testIds.donated)),
          await top(screen, id(testIds.bought)),
          await top(screen, id(testIds.projectList)),
          await top(screen, id(testIds.draftNote)),
          await top(screen, inDialog({ text: "Email" })),
        ];
        expect(order, "the credit sections stand before the account details").toEqual(
          [...order].sort((a, b) => a - b),
        );

        expect(await page.count(id(testIds.project))).toBe(2);
        expect(await page.attribute(row(SCHEDULING), "data-testkey")).toBe("volunteer-scheduling");
        expect(await page.attribute(row(MEAL_COUNTS), "data-testkey")).toBe("weekly-meal-counts");
        expect(await screen.leftInList(SCHEDULING), "no credit is held").toBe("$5.00 left");
        expect(await screen.leftInList(MEAL_COUNTS)).toBe("$0.00 left");
        await screen.reads(
          testIds.draftNote,
          "Food donation log is a draft. You can give it credit after you post it.",
        );
        expect(await page.count(row("Food donation log")), "the draft has no row").toBe(0);
        await saysAboutCredit(screen, `${viewport}: Settings`);

        expect(
          await page.count(inDialog({ role: "button" })),
          "Back, two projects, Organisation profile and Sign out",
        ).toBe(5);
        expect(await page.count(inDialog({ role: "link" }))).toBe(0);
        await screen.absent(testIds.donatedEmpty, testIds.projectsEmpty, testIds.moving);

        for (const [title, left] of [
          [SCHEDULING, "$5.00"],
          [MEAL_COUNTS, "$0.00"],
        ] as const) {
          await screen.openProject(title);
          await screen.chosen("add");
          await screen.reads(testIds.projectLeft, left);
          await saysAboutCredit(screen, `${viewport}: the credit page of ${title}`);
          await screen.back(title);
        }
      });
    }
    await withCredit(ctx, { credit: "held", viewport: "phone" }, async (screen) => {
      await screen.shows(id(testIds.projectList), "the projects show");
      expect(await screen.leftInList(SCHEDULING)).toBe("$5.00 left, $0.60 of it held for a reply");
      expect(await screen.leftInList(MEAL_COUNTS)).toBe("$0.00 left");
    });
    await withCredit(ctx, { credit: "load-fails", viewport: "phone" }, async (screen) => {
      await screen.reads(testIds.loadFailed, "Your credit did not load.");
      await screen.absent(testIds.donated, testIds.projectList);
      await screen.controlsFit("the failed read");
      await screen.page.click(id(testIds.loadRetry));
      await screen.shows(id(testIds.donated), "Try again reads the credit");
      await screen.inSettings({ donated: "$180.00", projects: { [SCHEDULING]: "$5.00 left" } });
      await screen.absent(testIds.loadFailed);
    });
    await withCredit(ctx, { credit: "part-cent-held", viewport: "phone" }, async (screen) => {
      await screen.reads(testIds.donated, "Donated by ai4good\n$180.00 not yet given to a project");
      await screen.reads(
        testIds.bought,
        "Credit you bought\n$12.89 · you can buy credit here once payments open",
      );
    });
    await withCredit(
      ctx,
      { credit: "reread-fails", viewport: "phone", movesWaitForAnswer: true },
      async (screen) => {
        await screen.shows(id(testIds.projectList), "the first read answers");
        await screen.closeSettings();
        await screen.openSettings();
        await screen.openProject(SCHEDULING);
        await screen.type("12.50");
        await screen.answer();
        await screen.reads(testIds.afterProject, "$17.50");
        expect(await screen.typed(), "a failed read keeps the typed amount").toBe("12.50");
        await screen.back(SCHEDULING);
        await screen.reads(
          testIds.loadFailed,
          "Your credit did not update. The amounts below may be old.",
        );
        await screen.inSettings({ donated: "$180.00", projects: { [SCHEDULING]: "$5.00 left" } });
        await screen.controlsFit("a failed update");
        await screen.openProject(SCHEDULING);
        await screen.move("10");
        await screen.back(SCHEDULING);
        await screen.reads(testIds.moving, `Adding credit to ${SCHEDULING}…`);
        expect(await screen.page.attribute(id(testIds.loadRetry), "aria-disabled")).toBe("true");
        await screen.answer();
        await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
        await screen.absent(testIds.loadFailed);
      },
    );
    await withCredit(
      ctx,
      { credit: "fails-then-offline", viewport: "phone", movesWaitForAnswer: true },
      async (screen) => {
        await screen.openProject(SCHEDULING);
        await screen.move("10");
        await screen.back(SCHEDULING);
        await screen.answer();
        await screen.shows(id(testIds.moveFailed), "the move is refused");
        await screen.closeSettings();
        await screen.openSettings();
        await screen.answer();
        await screen.shows(id(testIds.loadFailed), "the read on opening fails");
        await screen.openProject(SCHEDULING);
        await screen.controlsFit("a failed update on the credit page");
        await screen.type("12.50");
        await screen.reads(testIds.loadRetry, "Try again");
        await screen.page.press(id(testIds.loadRetry), "Enter");
        await screen.reads(testIds.loadRetry, "Trying again…");
        await screen.reads(
          testIds.loadFailed,
          "Your credit did not update. The amounts below may be old.",
        );
        expect(await screen.page.attribute(id(testIds.loadRetry), "aria-disabled")).toBe("true");
        await screen.answer();
        await screen.gone(id(testIds.loadFailed), "Try again updates the credit");
        await screen.isFocused(id(testIds.amount), "focus goes to the amount");
        expect(await screen.typed()).toBe("12.50");
      },
    );
  },
});

atTest("AT-007.48", "adding donated credit to a project", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCredit(
        ctx,
        { credit: "normal", viewport, movesWaitForAnswer: true },
        async (screen) => {
          const { page } = screen;
          await screen.openProject(SCHEDULING);
          await screen.reads(testIds.afterProject, "–");
          await screen.reads(testIds.afterDonated, "–");
          await screen.reads(testIds.moveSubmit, "Add credit");
          const submitTop = await top(screen, id(testIds.moveSubmit));

          await screen.type("12.50");
          await screen.reads(testIds.afterProject, "$17.50");
          await screen.reads(testIds.afterDonated, "$167.50");
          await screen.reads(testIds.moveSubmit, "Add $12.50");
          expect(await top(screen, id(testIds.moveSubmit)), "the button stays").toBe(submitTop);

          expect(await screen.quick()).toEqual(["$5", "$10", "$25"]);
          await page.click(id(testIds.quickAmount, { text: "$10" }));
          expect(await screen.typed()).toBe("10.00");
          await screen.reads(testIds.afterProject, "$15.00");
          await screen.reads(testIds.afterDonated, "$170.00");
          await screen.reads(testIds.moveSubmit, "Add $10.00");
          await screen.reads(testIds.projectLeft, "$5.00");
          await screen.reads(
            testIds.available,
            "You have $180.00 of donated credit. Unused credit can move back later.",
          );

          await screen.enter();
          await screen.enter();
          await screen.reads(testIds.moveSubmit, "Adding…");
          await screen.absent(testIds.moved);
          await screen.answer();
          await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
          await screen.answer();
          await screen.reads(testIds.projectLeft, "$15.00");
          await screen.reads(
            testIds.available,
            "You have $170.00 of donated credit. Unused credit can move back later.",
          );
          expect(await screen.typed(), "a move that worked clears the amount").toBe("");
          await screen.enter();
          await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
          await screen.reads(testIds.amountError, "Enter an amount.");

          await screen.type("2");
          await screen.absent(testIds.moved);
          await page.press(id(testIds.moveSubmit), "Enter");
          await page.press(id(testIds.moveSubmit), "Enter");
          await screen.answer();
          await screen.reads(testIds.moved, `$2.00 added to ${SCHEDULING}.`);
          await screen.answer();
          await screen.reads(testIds.projectLeft, "$17.00");

          await screen.back(SCHEDULING);
          await screen.inSettings({
            donated: "$168.00",
            projects: { [SCHEDULING]: "$17.00 left", [MEAL_COUNTS]: "$0.00 left" },
          });
        },
      );
    }
    await withCredit(ctx, { credit: "normal", viewport: "phone" }, async (screen) => {
      await screen.openProject(MEAL_COUNTS);
      for (const [amount, moved, left, quick] of [
        ["154.99", "$154.99", "$154.99", ["$5", "$10", "$25"]],
        ["0.01", "$0.01", "$155.00", ["$5", "$10", "All $25.00"]],
        ["15", "$15.00", "$170.00", ["$5", "All $10.00"]],
        ["5", "$5.00", "$175.00", ["All $5.00"]],
      ] as const) {
        await screen.move(amount);
        await screen.reads(testIds.moved, `${moved} added to ${MEAL_COUNTS}.`);
        await screen.reads(testIds.projectLeft, left);
        expect(await screen.quick(), `after ${moved}`).toEqual(quick);
      }
      await screen.page.click(id(testIds.quickAmount, { text: "All $5.00" }));
      await screen.reads(testIds.afterDonated, "$0.00");
      await screen.page.click(id(testIds.moveSubmit));
      await screen.reads(testIds.projectLeft, "$180.00");
    });
    await withCredit(
      ctx,
      { credit: "reread-late", viewport: "phone", movesWaitForAnswer: true },
      async (screen) => {
        await screen.shows(id(testIds.projectList), "the first read answers");
        await screen.closeSettings();
        await screen.openSettings();
        await screen.openProject(SCHEDULING);
        await screen.move("10");
        await screen.answer();
        await screen.reads(testIds.projectLeft, "$15.00");
        await screen.answer();
        await screen.answer();
        await screen.back(SCHEDULING);
        await screen.inSettings({ donated: "$170.00", projects: { [SCHEDULING]: "$15.00 left" } });
      },
    );
  },
});

atTest("AT-007.49", "moving unused credit back, except what a reply holds", UI, {
  default: async (ctx) => {
    const HELD_REST =
      "Nothing can move back now. The $0.60 left is held until the reply is finished.";
    for (const viewport of SIZES) {
      await withCredit(ctx, { credit: "held", viewport }, async (screen) => {
        const { page } = screen;
        await screen.openProject(SCHEDULING);
        await screen.reads(
          testIds.held,
          "$0.60 is held for a reply that is being written now. $4.40 can move back.",
        );
        await screen.move("10");
        await screen.reads(
          testIds.held,
          "$0.60 is held for a reply that is being written now. $14.40 can move back.",
        );
        await screen.type("3");
        await page.click(id(testIds.backTab));
        await screen.chosen("back");
        expect(await screen.typed(), "the amount field is empty").toBe("");
        await screen.reads(testIds.available, "Up to $14.40 can go back to your donated credit");
        await screen.reads(testIds.moveSubmit, "Move credit back");
        expect(await screen.quick()).toEqual(["$5", "$10", "All $14.40"]);
        await page.click(id(testIds.quickAmount, { position: "last" }));
        await screen.reads(testIds.afterProject, "$0.60");
        await screen.reads(testIds.afterDonated, "$184.40");
        await screen.reads(testIds.moveSubmit, "Move back $14.40");
        await screen.reads(testIds.projectLeft, "$15.00");
        await page.click(id(testIds.moveSubmit));
        await screen.reads(
          testIds.moved,
          `$14.40 moved back from ${SCHEDULING}. You now have $184.40 of donated credit.`,
        );
        await screen.reads(testIds.projectLeft, "$0.60");
        await screen.reads(testIds.nothingToMove, HELD_REST);
        await screen.absent(testIds.amount, testIds.quickAmount, testIds.moveSubmit);
        await screen.back(SCHEDULING);
        await screen.inSettings({
          donated: "$184.40",
          projects: { [SCHEDULING]: "$0.60 left, $0.60 of it held for a reply" },
        });

        await screen.openProject(MEAL_COUNTS);
        await screen.absent(testIds.held);
        await page.click(id(testIds.backTab));
        await screen.reads(testIds.nothingToMove, "This project has no credit to move back.");
      });
    }
    await withCredit(
      ctx,
      { credit: "held", viewport: "phone", movesWaitForAnswer: true },
      async (screen) => {
        await screen.openProject(SCHEDULING);
        await screen.page.click(id(testIds.backTab));
        expect(await screen.quick(), "All is offered alone").toEqual(["All $4.40"]);
        await screen.move("4.40");
        await screen.back(SCHEDULING);
        await screen.reads(testIds.moving, `Moving credit back from ${SCHEDULING}…`);
        await screen.answer();
        await screen.reads(
          testIds.moved,
          `$4.40 moved back from ${SCHEDULING}. You now have $184.40 of donated credit.`,
        );
      },
    );
    await withCredit(ctx, { credit: "part-cent", viewport: "phone" }, async (screen) => {
      const { page } = screen;
      await screen.shows(id(testIds.projectList), "the projects show");
      expect(await screen.leftInList(SCHEDULING), "4.987765 dollars").toBe("$4.98 left");
      await screen.openProject(SCHEDULING);
      await screen.reads(testIds.projectLeft, "$4.98");
      await page.click(id(testIds.backTab));
      await screen.reads(testIds.available, "Up to $4.98 can go back to your donated credit");
      expect(await screen.quick()).toEqual(["All $4.98"]);
      await screen.type("4.99");
      await screen.reads(testIds.amountError, "You can move back up to $4.98.");
      await page.click(id(testIds.quickAmount, { text: "All $4.98" }));
      await screen.reads(testIds.afterProject, "$0.00");
      await screen.reads(testIds.afterDonated, "$184.98");
      await page.click(id(testIds.moveSubmit));
      await screen.reads(
        testIds.moved,
        `$4.98 moved back from ${SCHEDULING}. You now have $184.98 of donated credit.`,
      );
      await screen.reads(testIds.projectLeft, "$0.00");
      await screen.reads(testIds.nothingToMove, "This project has no credit to move back.");
    });
    await withCredit(ctx, { credit: "part-cent-held", viewport: "phone" }, async (screen) => {
      await screen.shows(id(testIds.projectList), "the projects show");
      expect(await screen.leftInList(SCHEDULING)).toBe("$5.00 left, $0.60 of it held for a reply");
      await screen.openProject(SCHEDULING);
      await screen.reads(
        testIds.held,
        "$0.60 is held for a reply that is being written now. $4.39 can move back.",
      );
      await screen.reads(
        testIds.available,
        "You have $180.00 of donated credit. Unused credit can move back later.",
      );
      await screen.type("180.01");
      await screen.reads(
        testIds.amountError,
        "You have $180.00 of donated credit. Enter that or less.",
      );
      await screen.back(SCHEDULING);
      expect(await screen.leftInList(MEAL_COUNTS)).toBe(
        "$0.01 left, less than $0.01 of it held for a reply",
      );
      await screen.openProject(MEAL_COUNTS);
      await screen.reads(
        testIds.held,
        "Less than $0.01 is held for a reply that is being written now. $0.00 can move back.",
      );
      await screen.page.click(id(testIds.backTab));
      await screen.reads(
        testIds.nothingToMove,
        "Nothing can move back now. The $0.01 left is held until the reply is finished.",
      );
    });
  },
});

atTest("AT-007.50", "amounts that cannot move are refused with a reason", UI, {
  default: async (ctx) => {
    const NOT_AN_AMOUNT = "Enter an amount in dollars and cents, for example 12.50.";
    const REFUSED: readonly (readonly [typed: string, reason: string])[] = [
      ["", "Enter an amount."],
      ["0", "Enter an amount more than $0.00."],
      ["-5", NOT_AN_AMOUNT],
      ["five", NOT_AN_AMOUNT],
      [",005", NOT_AN_AMOUNT],
      ["0,005", NOT_AN_AMOUNT],
      ["12,50", NOT_AN_AMOUNT],
      ["1.005", NOT_AN_AMOUNT],
    ];
    const DIRECTIONS = [
      {
        tab: testIds.addTab,
        verb: "Add",
        justOver: "180.01",
        most: "180.00",
        tooBig: "You have $180.00 of donated credit. Enter that or less.",
      },
      {
        tab: testIds.backTab,
        verb: "Move back",
        justOver: "5.01",
        most: "5.00",
        tooBig: "You can move back up to $5.00.",
      },
    ] as const;
    for (const viewport of SIZES) {
      for (const direction of DIRECTIONS) {
        await withCredit(ctx, { credit: "normal", viewport }, async (screen) => {
          const { page } = screen;
          await screen.openProject(SCHEDULING);
          await page.click(id(direction.tab));
          const places = async () =>
            Promise.all([
              top(screen, id(testIds.addTab)),
              top(screen, id(testIds.quickAmount, { position: 0 })),
              top(screen, id(testIds.moveSubmit)),
            ]);
          const before = await places();
          await screen.shows(id(testIds.available), "the available credit shows");
          for (const [typed, reason] of [
            ...REFUSED,
            [direction.justOver, direction.tooBig] as const,
          ]) {
            await screen.type("1");
            await screen.type(typed);
            await page.press(id(testIds.moveSubmit), "Enter");
            await screen.reads(testIds.amountError, reason);
            await screen.absent(testIds.available, testIds.moved, testIds.moveFailed);
            await screen.reads(testIds.afterProject, "–");
            await screen.reads(testIds.afterDonated, "–");
            expect(await places(), `"${typed}": no button changes place`).toEqual(before);
            await screen.isFocused(id(testIds.amount), `"${typed}": focus is on the amount`);
            expect(await screen.typed()).toBe(typed);
          }

          await screen.type("text");
          await screen.shows(id(testIds.available), "other reasons wait for the submit");
          await screen.type(direction.justOver);
          await screen.reads(testIds.amountError, direction.tooBig);
          await screen.type(direction.most);
          await screen.shows(id(testIds.available), "the whole amount is not too big");
          await screen.reads(testIds.moveSubmit, `${direction.verb} $${direction.most}`);

          await screen.type("$2");
          await screen.reads(testIds.moveSubmit, `${direction.verb} $2.00`);
          await screen.type(".50");
          await screen.reads(testIds.moveSubmit, `${direction.verb} $0.50`);
          await screen.type("1,000.00");
          await screen.reads(testIds.amountError, direction.tooBig);

          await page.click(id(testIds.back));
          await screen.inSettings({ donated: "$180.00", projects: { [SCHEDULING]: "$5.00 left" } });
        });
      }
    }
    await withCredit(ctx, { credit: "normal", viewport: "phone" }, async (screen) => {
      const { page } = screen;
      await screen.openProject(SCHEDULING);
      await screen.type("$10");
      await screen.reads(testIds.moveSubmit, "Add $10.00");
      await page.click(id(testIds.addTab));
      expect(await screen.typed(), "the chosen direction keeps the amount").toBe("$10");
      await page.click(id(testIds.backTab));
      expect(await screen.typed(), "the other direction clears it").toBe("");

      const box = await page.box(id(testIds.amountBox));
      if (!box) throw new Error("the amount box is not on the screen");
      for (const [where, x] of [
        ["the left edge", 4],
        ["the $ sign", 20],
        ["the right edge", box.width - 4],
      ] as const) {
        await page.click(id(testIds.backTab));
        expect(await page.focused(id(testIds.amount))).toBe(false);
        await page.click(id(testIds.amountBox), { x, y: box.height / 2 });
        await screen.isFocused(id(testIds.amount), `a press on ${where} focuses the amount`);
      }

      await page.click(id(testIds.addTab));
      await screen.move(".50");
      await screen.reads(testIds.moved, `$0.50 added to ${SCHEDULING}.`);
      await screen.reads(testIds.projectLeft, "$5.50");
    });
  },
});

atTest("AT-007.51", "a running or failed move is never silent", UI, {
  default: async (ctx) => {
    await runningIsLocked(ctx);
    await failuresSayWhatHappened(ctx);
    await resultWaitsForTheNextOpening(ctx);
    await changedAmounts(ctx);
    await lostAnswers(ctx);
  },
});

type Ctx = Parameters<typeof withCredit>[0];

async function runningIsLocked(ctx: Ctx): Promise<void> {
  for (const viewport of SIZES) {
    await withCredit(
      ctx,
      { credit: "normal", viewport, movesWaitForAnswer: true },
      async (screen) => {
        const { page } = screen;
        await screen.openProject(SCHEDULING);
        await screen.type("10");
        const locked = async (expected: boolean) => {
          for (const control of LOCKED_CONTROLS) {
            expect(await page.attribute(control, "aria-disabled")).toBe(String(expected));
            expect((await screen.opacity(control)) < 1, JSON.stringify(control)).toBe(expected);
          }
          expect((await page.attribute(id(testIds.amount), "readonly")) !== null).toBe(expected);
          expect((await screen.opacity(id(testIds.amountBox))) < 1).toBe(expected);
        };
        await locked(false);
        await screen.enter();
        await screen.reads(testIds.moveSubmit, "Adding…");
        await locked(true);
        await page.press(id(testIds.backTab), "Enter");
        await page.press(id(testIds.quickAmount, { position: 0 }), "Enter");
        await page.press(id(testIds.amount), "5");
        await screen.chosen("add");
        expect(await screen.typed()).toBe("10");

        await screen.back(SCHEDULING);
        await screen.reads(testIds.moving, `Adding credit to ${SCHEDULING}…`);
        for (const title of [SCHEDULING, MEAL_COUNTS]) {
          expect(await page.attribute(row(title), "aria-disabled")).toBe("true");
          expect(await screen.opacity(row(title)), `${title} looks off`).toBeLessThan(1);
        }
        await page.press(row(SCHEDULING), "Enter");
        await screen.shows(id(testIds.projectList), "a locked row opens nothing");
        await screen.answer();
        await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
        await screen.absent(testIds.moving);
        await screen.isFocused(row(SCHEDULING), "focus stays on the project's row");
        await screen.inSettings({ donated: "$170.00", projects: { [SCHEDULING]: "$15.00 left" } });
        expect(await screen.opacity(row(SCHEDULING))).toBe(1);

        await screen.openProject(SCHEDULING);
        await locked(false);
        await screen.move("20");
        await screen.back(SCHEDULING);
        await screen.closeSettings();
        await screen.answer();
        await screen.openSettings();
        await screen.reads(testIds.moved, `$20.00 added to ${SCHEDULING}.`);
        await screen.inSettings({ donated: "$150.00", projects: { [SCHEDULING]: "$35.00 left" } });
        await screen.closeSettings();
        await screen.openSettings();
        await screen.shows(id(testIds.projectList), "the projects show");
        await screen.absent(testIds.moved);

        await screen.openProject(SCHEDULING);
        await screen.move("30");
        await screen.back(SCHEDULING);
        await screen.closeSettings();
        await screen.openSettings();
        await screen.reads(testIds.moving, `Adding credit to ${SCHEDULING}…`);
        await screen.answer();
        await screen.reads(testIds.moved, `$30.00 added to ${SCHEDULING}.`);
        await screen.inSettings({ donated: "$120.00", projects: { [SCHEDULING]: "$65.00 left" } });
      },
    );
  }
}

async function failuresSayWhatHappened(ctx: Ctx): Promise<void> {
  const NOT_ADDED = `$10.00 was not added to ${SCHEDULING}. Your amounts are unchanged. Try again.`;
  await withCredit(ctx, { credit: "fails", viewport: "phone" }, async (screen) => {
    await screen.openProject(SCHEDULING);
    await screen.move("10");
    await screen.reads(testIds.moveFailed, NOT_ADDED);
    await screen.isFocused(id(testIds.amount), "focus stays on the amount");
    await screen.reads(testIds.projectLeft, "$5.00");
    expect(await screen.typed(), "the typed amount stays").toBe("10");
    await screen.enter();
    await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
    await screen.absent(testIds.moveFailed);
    await screen.reads(testIds.projectLeft, "$15.00");
  });
  await withCredit(
    ctx,
    { credit: "fails", viewport: "phone", movesWaitForAnswer: true },
    async (screen) => {
      await screen.openProject(SCHEDULING);
      await screen.page.click(id(testIds.backTab));
      await screen.move("2");
      await screen.back(SCHEDULING);
      await screen.answer();
      await screen.reads(
        testIds.moveFailed,
        `$2.00 was not moved back from ${SCHEDULING}. Your amounts are unchanged. Try again.`,
      );
      await screen.inSettings({ donated: "$180.00", projects: { [SCHEDULING]: "$5.00 left" } });
    },
  );
}

async function resultWaitsForTheNextOpening(ctx: Ctx): Promise<void> {
  const SAME = "Your amounts are unchanged. Try again.";
  const leaveDuringMove = async (screen: CreditScreen) => {
    await screen.openProject(SCHEDULING);
    await screen.move("10");
    await screen.back(SCHEDULING);
    await screen.closeSettings();
    await screen.answer();
    await screen.openSettings();
  };
  await withCredit(
    ctx,
    { credit: "reread-fails", viewport: "phone", movesWaitForAnswer: true },
    async (screen) => {
      await leaveDuringMove(screen);
      await screen.answer();
      await screen.shows(id(testIds.loadFailed), "the read on opening fails");
      await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
      await screen.inSettings({ donated: "$170.00", projects: { [SCHEDULING]: "$15.00 left" } });
    },
  );
  await withCredit(
    ctx,
    { credit: "fails-then-offline", viewport: "phone", movesWaitForAnswer: true },
    async (screen) => {
      await leaveDuringMove(screen);
      await screen.reads(testIds.moveFailed, `$10.00 was not added to ${SCHEDULING}. ${SAME}`);
      await screen.answer();
      await screen.shows(id(testIds.loadFailed), "the read on opening fails");
      await screen.reads(testIds.moveFailed, `$10.00 was not added to ${SCHEDULING}. Try again.`);
    },
  );
  await withCredit(
    ctx,
    { credit: "fails-then-changed", viewport: "phone", movesWaitForAnswer: true },
    async (screen) => {
      await leaveDuringMove(screen);
      await screen.answer();
      await screen.reads(
        testIds.moveFailed,
        `$10.00 was not added to ${SCHEDULING}. Your amounts changed after you opened this page. You now have $8.00 of donated credit. Check the amount and try again.`,
      );
      await screen.inSettings({
        donated: "$8.00",
        projects: { [SCHEDULING]: "$5.00 left", [MEAL_COUNTS]: "$172.00 left" },
      });
    },
  );
}

async function changedAmounts(ctx: Ctx): Promise<void> {
  const CHANGED = "Your amounts changed after you opened this page.";
  await withCredit(ctx, { credit: "changed", viewport: "phone" }, async (screen) => {
    await screen.openProject(SCHEDULING);
    await screen.move("10");
    await screen.reads(
      testIds.moveFailed,
      `$10.00 was not added to ${SCHEDULING}. ${CHANGED} You now have $8.00 of donated credit. Check the amount and try again.`,
    );
    expect(await screen.typed()).toBe("10");
    await screen.reads(
      testIds.amountError,
      "You have $8.00 of donated credit. Enter that or less.",
    );
    expect(await screen.quick()).toEqual(["$5", "All $8.00"]);
    await screen.reads(testIds.projectLeft, "$5.00");
    await screen.back(SCHEDULING);
    await screen.inSettings({
      donated: "$8.00",
      projects: { [SCHEDULING]: "$5.00 left", [MEAL_COUNTS]: "$172.00 left" },
    });
  });
  await withCredit(ctx, { credit: "changed", viewport: "phone" }, async (screen) => {
    await screen.openProject(SCHEDULING);
    await screen.move("8");
    await screen.reads(testIds.moved, `$8.00 added to ${SCHEDULING}.`);
    await screen.reads(testIds.projectLeft, "$13.00");
  });
  for (const [credit, reason, error, left] of [
    [
      "changed",
      "$3.00 can move back now. Check the amount and try again.",
      "You can move back up to $3.00.",
      "$3.00",
    ],
    [
      "held-late",
      "$4.40 can move back now. $0.60 is held for a reply that is being written now. Check the amount and try again.",
      "You can move back up to $4.40.",
      "$5.00",
    ],
  ] as const) {
    await withCredit(ctx, { credit, viewport: "phone" }, async (screen) => {
      await screen.openProject(SCHEDULING);
      await screen.page.click(id(testIds.backTab));
      await screen.move("5");
      await screen.reads(
        testIds.moveFailed,
        `$5.00 was not moved back from ${SCHEDULING}. ${CHANGED} ${reason}`,
      );
      expect(await screen.typed()).toBe("5");
      await screen.reads(testIds.amountError, error);
      await screen.reads(testIds.projectLeft, left);
    });
  }
  await withCredit(ctx, { credit: "held-late", viewport: "phone" }, async (screen) => {
    await screen.openProject(SCHEDULING);
    await screen.page.click(id(testIds.backTab));
    await screen.move("4.40");
    await screen.reads(
      testIds.moved,
      `$4.40 moved back from ${SCHEDULING}. You now have $184.40 of donated credit.`,
    );
  });
}

async function lostAnswers(ctx: Ctx): Promise<void> {
  const UNKNOWN = `We could not confirm whether $10.00 was added to ${SCHEDULING}. Check your connection, then press Check again. No other credit can move until then.`;
  await withCredit(ctx, { credit: "lost-applied", viewport: "phone" }, async (screen) => {
    await screen.openProject(SCHEDULING);
    await screen.move("10");
    await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
    await screen.absent(testIds.moveFailed);
    await screen.reads(testIds.projectLeft, "$15.00");
  });
  await withCredit(ctx, { credit: "lost-dropped", viewport: "phone" }, async (screen) => {
    await screen.openProject(SCHEDULING);
    await screen.move("10");
    await screen.reads(
      testIds.moveFailed,
      `$10.00 was not added to ${SCHEDULING}. Your amounts are unchanged. Try again.`,
    );
    await screen.reads(testIds.projectLeft, "$5.00");
    await screen.enter();
    await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
    await screen.reads(testIds.projectLeft, "$15.00");
    await screen.back(SCHEDULING);
    await screen.inSettings({ donated: "$170.00", projects: { [SCHEDULING]: "$15.00 left" } });
  });

  const unconfirmed = async (screen: CreditScreen) => {
    await screen.openProject(SCHEDULING);
    await screen.move("10");
    await screen.reads(testIds.moveFailed, UNKNOWN);
  };
  await withCredit(ctx, { credit: "offline", viewport: "phone" }, async (screen) => {
    const { page } = screen;
    await unconfirmed(screen);
    expect(await screen.typed()).toBe("10");
    for (const control of LOCKED_CONTROLS)
      expect(await page.attribute(control, "aria-disabled"), JSON.stringify(control)).toBe("true");
    await screen.controlsFit("an unconfirmed move");
    await screen.enter();
    await page.press(id(testIds.backTab), "Enter");
    await screen.reads(testIds.moveFailed, UNKNOWN);
    await screen.chosen("add");

    await screen.back(SCHEDULING);
    await screen.reads(testIds.moveFailed, UNKNOWN);
    await screen.openProject(MEAL_COUNTS);
    await screen.reads(testIds.moveFailed, UNKNOWN);
    expect(await page.attribute(id(testIds.amount), "readonly")).not.toBeNull();
    await page.press(id(testIds.check), "Enter");
    await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
    await screen.absent(testIds.moveFailed, testIds.check);
    await screen.isFocused(id(testIds.amount), "focus goes to the amount");
    await screen.reads(testIds.projectLeft, "$0.00");
    await screen.move("3");
    await screen.reads(testIds.moved, `$3.00 added to ${MEAL_COUNTS}.`);
    await screen.back(MEAL_COUNTS);
    await screen.inSettings({
      donated: "$167.00",
      projects: { [SCHEDULING]: "$15.00 left", [MEAL_COUNTS]: "$3.00 left" },
    });
  });
  await withCredit(ctx, { credit: "offline-dropped", viewport: "phone" }, async (screen) => {
    await unconfirmed(screen);
    await screen.page.click(id(testIds.check));
    await screen.reads(testIds.moving, `Checking whether $10.00 was added to ${SCHEDULING}…`);
    await screen.reads(
      testIds.moveFailed,
      `$10.00 was not added to ${SCHEDULING}. Your amounts are unchanged. Try again.`,
    );
    expect(await screen.typed(), "one press tries again").toBe("10");
    await screen.enter();
    await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
    await screen.reads(testIds.projectLeft, "$15.00");
    await screen.back(SCHEDULING);
    await screen.inSettings({ donated: "$170.00", projects: { [SCHEDULING]: "$15.00 left" } });
  });
  await withCredit(ctx, { credit: "offline", viewport: "phone" }, async (screen) => {
    await unconfirmed(screen);
    await screen.back(SCHEDULING);
    await screen.closeSettings();
    await screen.openSettings();
    await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
    await screen.inSettings({ donated: "$170.00", projects: { [SCHEDULING]: "$15.00 left" } });
  });
  await withCredit(ctx, { credit: "offline", viewport: "phone" }, async (screen) => {
    await unconfirmed(screen);
    await screen.back(SCHEDULING);
    await screen.page.press(id(testIds.check), "Enter");
    await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
    await screen.isFocused(row(SCHEDULING), "focus goes to the project's row");
  });
  for (const [credit, answer, target] of [
    ["none-donated-offline", testIds.moved, id(testIds.amount)],
    [
      "none-donated-offline-dropped",
      testIds.moveFailed,
      [{ role: "heading", name: "Project credit" }],
    ],
  ] as const) {
    await withCredit(ctx, { credit, viewport: "phone" }, async (screen) => {
      await screen.openProject(SCHEDULING);
      await screen.page.click(id(testIds.backTab));
      await screen.move("40");
      await screen.shows(id(testIds.check), "the move is not confirmed");
      await screen.back(SCHEDULING);
      await screen.openProject(MEAL_COUNTS);
      await screen.shows(id(testIds.nothingToMove), "nothing can be added");
      await screen.page.press(id(testIds.check), "Enter");
      await screen.gone(id(testIds.check), "the check has an answer");
      await screen.shows(id(answer), "the result shows");
      await screen.isFocused([...target], `${credit}: focus does not get lost`);
    });
  }
}

atTest("AT-007.52", "no donated credit left, and no posted project", UI, {
  default: async (ctx) => {
    await withCredit(ctx, { credit: "no-credit", viewport: "phone" }, async (screen) => {
      await screen.reads(
        testIds.donatedEmpty,
        "You have no donated credit to give now. Only ai4good adds it.",
      );
      await screen.openProject(SCHEDULING);
      await screen.reads(
        testIds.nothingToMove,
        "You have no donated credit left to add. Only ai4good adds more.",
      );
      await screen.absent(testIds.sourceProject, testIds.amount);
    });
    await withCredit(ctx, { credit: "none-donated-held", viewport: "phone" }, async (screen) => {
      await screen.reads(
        testIds.donatedEmpty,
        "You have no donated credit to give now. Only ai4good adds it.",
      );
      await screen.openProject(MEAL_COUNTS);
      await screen.reads(
        testIds.nothingToMove,
        "You have no donated credit left to add. Only ai4good adds more.",
      );
      await screen.absent(testIds.sourceProject);
    });
    for (const viewport of SIZES) {
      await withCredit(ctx, { credit: "none-donated", viewport }, async (screen) => {
        const { page } = screen;
        await screen.reads(
          testIds.donatedEmpty,
          "All donated credit is with your projects. Only ai4good adds more. You can move unused credit from one project back here, then add it to another.",
        );
        await screen.openProject(MEAL_COUNTS);
        await screen.reads(
          testIds.nothingToMove,
          "You have no donated credit left to add. Move unused credit back from another project first, or wait until ai4good adds more.",
        );
        await screen.absent(testIds.amount, testIds.quickAmount, testIds.moveSubmit);
        await screen.reads(testIds.sourceProject, `Move back from ${SCHEDULING} · up to $165.00`);
        expect(await page.attribute(id(testIds.sourceProject), "data-testkey")).toBe(
          "volunteer-scheduling",
        );
        await page.click(id(testIds.sourceProject));
        await screen.onProject(SCHEDULING);
        await screen.chosen("back");
        await screen.headingFocused("the source page starts at its heading");
        await screen.absent(testIds.nextProject);
        await screen.move("40");
        await screen.reads(testIds.nextProject, `Add credit to ${MEAL_COUNTS}`);
        await page.click(id(testIds.nextProject));
        await screen.onProject(MEAL_COUNTS);
        await screen.chosen("add");
        await screen.reads(
          testIds.available,
          "You have $40.00 of donated credit. Unused credit can move back later.",
        );
        await screen.absent(testIds.nextProject, testIds.moved);
        expect(await screen.typed(), "the moved amount waits for the press").toBe("40.00");
        await screen.reads(testIds.projectLeft, "$20.00");
        await screen.enter();
        await screen.reads(testIds.projectLeft, "$60.00");
      });
    }
    await withCredit(ctx, { credit: "normal", viewport: "phone" }, async (screen) => {
      await screen.shows(id(testIds.projectList), "the projects show");
      await screen.absent(testIds.donatedEmpty);
      await screen.openProject(SCHEDULING);
      await screen.move("180");
      await screen.reads(
        testIds.nothingToMove,
        "You have no donated credit left to add. You can move unused credit back from this project. Only ai4good adds more.",
      );
      await screen.absent(testIds.sourceProject);
      await screen.page.click(id(testIds.backTab));
      await screen.move("1");
      await screen.shows(id(testIds.moved), "the credit moves back");
      await screen.absent(testIds.nextProject);
    });
    await withCredit(ctx, { credit: "no-projects", viewport: "phone" }, async (screen) => {
      await screen.reads(
        testIds.projectsEmpty,
        "No project can hold credit yet. When you post a request, it becomes a project here and you can give it credit.",
      );
      await screen.absent(testIds.projectList);
      await screen.reads(
        testIds.draftNote,
        "Food donation log is a draft. You can give it credit after you post it.",
      );
    });
  },
});

atTest("AT-007.53", "the browser Back button and the keyboard on the credit page", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCredit(ctx, { credit: "normal", viewport }, async (screen) => {
        const { page } = screen;
        for (const title of [SCHEDULING, MEAL_COUNTS]) {
          await screen.openProject(title);
          await page.back();
          await screen.shows(id(testIds.projectList), "the browser's Back shows Settings");
          await screen.absent(testIds.back);
          await screen.isFocused(row(title), "focus returns to the project's row");
        }
        await screen.openProject(SCHEDULING);
        await page.press(id(testIds.amount), "Escape");
        await screen.shows(id(testIds.projectList), "Escape shows Settings");
        await screen.isFocused(row(SCHEDULING), "Escape returns focus to the row");
        await page.press(row(SCHEDULING), "Escape");
        await screen.gone(id(testIds.accountDialog), "Escape in Settings closes it");
      });

      await withCredit(ctx, { credit: "normal", viewport }, async (screen) => {
        const { page } = screen;
        const ring = async (chain: LocatorStep[]) => {
          const box = chain[0]?.testId === testIds.amount ? id(testIds.amountBox) : chain;
          return `${await page.style(box, "box-shadow")} ${await page.style(box, "outline-style")}`;
        };
        const walks = async (stops: LocatorStep[][]) => {
          const plain = new Map<LocatorStep[], string>();
          await page.press(stops[0]!, "Shift");
          for (const stop of stops.slice(1)) plain.set(stop, await ring(stop));
          await page.press(stops[1]!, "Shift");
          plain.set(stops[0]!, await ring(stops[0]!));
          for (const key of ["Tab", "Shift+Tab"]) {
            const path = key === "Tab" ? stops : [stops[0]!, ...stops.slice(1).reverse()];
            for (const [index, stop] of path.entries()) {
              const next = path[(index + 1) % path.length]!;
              await page.press(stop, key);
              await screen.isFocused(next, `${viewport}: ${key} ${index + 1}`);
              if (plain.has(next))
                expect(await ring(next), `${JSON.stringify(next)} has a focus ring`).not.toBe(
                  plain.get(next),
                );
            }
          }
        };
        await screen.shows(id(testIds.projectList), "the projects show");
        await walks([
          id(testIds.accountClose),
          row(SCHEDULING),
          row(MEAL_COUNTS),
          id(testIds.accountOrgProfile),
          id(testIds.accountSignOut),
        ]);
        await page.press(row(SCHEDULING), "Enter");
        await screen.onProject(SCHEDULING);
        await screen.headingFocused("focus moves to the heading when a page opens");
        await walks([
          id(testIds.back),
          id(testIds.addTab),
          id(testIds.backTab),
          id(testIds.amount),
          id(testIds.quickAmount, { position: 0 }),
          id(testIds.quickAmount, { position: 1 }),
          id(testIds.quickAmount, { position: 2 }),
          id(testIds.moveSubmit),
        ]);
        await screen.move("10");
        await screen.reads(testIds.moved, `$10.00 added to ${SCHEDULING}.`);
        await screen.isFocused(id(testIds.amount), "more can move, so focus stays");
        await screen.move("170");
        await screen.shows(id(testIds.nothingToMove), "nothing more can be added");
        await screen.headingFocused("focus moves to the heading when nothing is left to move");
        await page.press(id(testIds.back), "Enter");
        await screen.isFocused(row(SCHEDULING), "Enter on Back returns to the row");
      });
    }
    await withCredit(
      ctx,
      { credit: "normal", viewport: "phone", inPlanningChat: true },
      async (screen) => {
        const { page } = screen;
        await screen.openProject(SCHEDULING);
        await page.back();
        await screen.isFocused(row(SCHEDULING), "the browser's Back shows Settings");
        await page.forward();
        await page.press(row(SCHEDULING), "Enter");
        await screen.onProject(SCHEDULING);
        await page.back();
        await screen.isFocused(row(SCHEDULING), "Settings stays after the browser's Forward");
        await page.back();
        await screen.gone(id(testIds.accountDialog), "the browser's Back closes Settings");
      },
    );
    for (const viewport of ["phone", "narrow"] as const) {
      await withCredit(ctx, { credit: "none-donated", viewport }, async (screen) => {
        const { page } = screen;
        await screen.shows(id(testIds.projectList), "the projects show");
        await screen.controlsFit("Settings");
        await screen.openProject(MEAL_COUNTS);
        await screen.controlsFit("nothing to add");
        await page.click(id(testIds.sourceProject));
        await screen.onProject(SCHEDULING);
        expect(await screen.quick()).toEqual(["$5", "$10", "$25", "All $165.00"]);
        await screen.controlsFit("Move back");
        await screen.move("5");
        await screen.shows(id(testIds.nextProject), "the way back to the first project shows");
        await screen.controlsFit("after a move back");
      });
    }
  },
});

atTest("AT-007.54", "a deleted project that still holds credit", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCredit(ctx, { credit: "deleted", viewport }, async (screen) => {
        await screen.inSettings({
          donated: "$180.00",
          projects: {
            [SCHEDULING]: "Deleted project · $5.00 left, $0.60 of it held for a reply",
            [MEAL_COUNTS]: "$0.00 left",
          },
        });
        await screen.openProject(SCHEDULING);
        await screen.headingFocused("the page starts at its heading");
        await saysItIsDeleted(screen);
        await screen.controlsFit("the credit page of a deleted project");
        expect(await screen.quick()).toEqual(["All $4.40"]);
        await screen.move("4");
        await screen.reads(
          testIds.moved,
          `$4.00 moved back from ${SCHEDULING}. You now have $184.00 of donated credit.`,
        );
        await saysItIsDeleted(screen);
        await screen.back(SCHEDULING);
        await screen.openProject(MEAL_COUNTS);
        await screen.chosen("add");
        await screen.absent(testIds.deleted);
      });
    }
    await withCredit(ctx, { credit: "deleted-late", viewport: "phone" }, async (screen) => {
      await screen.openProject(MEAL_COUNTS);
      await screen.move("10");
      await screen.reads(
        testIds.moveFailed,
        `$10.00 was not added to ${MEAL_COUNTS}. The project is deleted. You now have $180.00 of donated credit.`,
      );
      await saysItIsDeleted(screen);
      expect(await screen.typed(), "the amount to add is not kept as an amount to move back").toBe(
        "",
      );
      await screen.move("20");
      await screen.reads(
        testIds.moved,
        `$20.00 moved back from ${MEAL_COUNTS}. You now have $200.00 of donated credit.`,
      );
      await screen.inSettings({ donated: "$200.00", projects: { [SCHEDULING]: "$5.00 left" } });
      await screen.gone(row(MEAL_COUNTS), "a deleted project with no credit leaves the list");
    });
    for (const direction of ["add", "back"] as const) {
      await withCredit(
        ctx,
        { credit: "reread-deleted", viewport: "phone", movesWaitForAnswer: true },
        async (screen) => {
          await screen.shows(id(testIds.projectList), "the first read answers");
          await screen.closeSettings();
          await screen.openSettings();
          await screen.openProject(MEAL_COUNTS);
          if (direction === "back") await screen.page.click(id(testIds.backTab));
          await screen.type("5");
          await screen.answer();
          await saysItIsDeleted(screen);
          expect(await screen.typed(), `an amount to ${direction}`).toBe(
            direction === "back" ? "5" : "",
          );
        },
      );
    }
    await withCredit(ctx, { credit: "deleted-empty-late", viewport: "phone" }, async (screen) => {
      await screen.openProject(MEAL_COUNTS);
      await screen.move("10");
      await screen.reads(
        testIds.moveFailed,
        `$10.00 was not added to ${MEAL_COUNTS}. The project is no longer in your list. You now have $180.00 of donated credit.`,
      );
      await screen.gone(row(MEAL_COUNTS), "the deleted project is not in the list");
    });
    await withCredit(
      ctx,
      { credit: "none-donated-deleted-late", viewport: "phone" },
      async (screen) => {
        await screen.openProject(MEAL_COUNTS);
        await screen.page.click(id(testIds.sourceProject));
        await screen.onProject(SCHEDULING);
        await screen.move("40");
        await screen.shows(id(testIds.moved), "the credit moves back");
        await screen.absent(testIds.nextProject);
      },
    );
  },
});

async function saysItIsDeleted(screen: CreditScreen): Promise<void> {
  await screen.reads(
    testIds.deleted,
    "This project is deleted, so it cannot take more credit. You can still move its unused credit back to your donated credit.",
  );
  await screen.absent(testIds.addTab, testIds.backTab);
  expect(await screen.text(testIds.moveForm)).not.toContain("Add");
}
