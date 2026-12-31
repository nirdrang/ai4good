import { expect } from "vitest";
import { eventually } from "../../harness/screen.ts";
import { atTest } from "./_bind.ts";
import {
  asNgo,
  asVolunteer,
  coordinatorScreens,
  id,
  SIZES,
  testIds,
  typed,
  UI,
  within,
  type CoordinatorScreen,
} from "./_screens.ts";

const withCoordinator = coordinatorScreens();

const SIGN_UP = "Shift sign-up form";
const REMINDERS = "Reminder emails";
const WHO = "Who is coming page";
const ROLES = "Shift roles";
const GOOGLE = "Google sign-in";
const HOURS = "Hours export";

const WARN = "Warn, then let the volunteer choose";
const BLOCK = "Block the second sign-up";
const ALLOW = "Allow it with no warning";
const BOTH = "Both: they pick, and the coordinator can change it";
const OVERLAP = "Two shifts overlap for the same volunteer";
const ROLES_Q = "do they pick a role";

const answerWarn = asVolunteer({ type: "decide", option: WARN });
const mayaAnswers = asNgo({ type: "ngo-answer", askId: "a1", pick: 2, words: "" });

async function pushRows(screen: CoordinatorScreen): Promise<string[]> {
  return screen.texts(id(testIds.pushRow));
}

async function grows(screen: CoordinatorScreen, before: string[], by: number): Promise<string[]> {
  const after = await eventually(
    `What I did on your boards gains ${by} entr${by === 1 ? "y" : "ies"}`,
    () => pushRows(screen),
    (rows) => rows.length === before.length + by,
  );
  expect(
    after.filter((row) => before.includes(row)),
    "every earlier entry stays, unchanged and in its order",
  ).toEqual(before);
  return after.filter((row) => !before.includes(row));
}

async function pausedEverywhere(screen: CoordinatorScreen, running: string[]): Promise<void> {
  const pill = await eventually(
    "the header pill shows the push paused",
    () => screen.pushPill(),
    (t) => /paused/i.test(t),
  );
  if (running.length)
    expect(pill, "the header pill counts the running threads").toContain(
      `${running.length} running`,
    );
  else expect(pill).not.toContain("running");
  expect(await screen.text(id(testIds.headAll)), "the header offers one press for all").toBe(
    running.length ? `Pause everything · ${running.length} running` : "Resume all",
  );
  await screen.contains(
    id(testIds.pushToggle),
    "Resume the push",
    "the chat card offers to resume the push",
  );
}

async function onEverywhere(screen: CoordinatorScreen): Promise<void> {
  await eventually(
    "the header pill shows the push on",
    () => screen.pushPill(),
    (t) => t === "Push on",
  );
  expect(await screen.text(id(testIds.headAll)), "the header offers to pause everything").toMatch(
    /^Pause everything/,
  );
  await screen.contains(
    id(testIds.pushToggle),
    "Pause the push",
    "the chat card offers to pause the push",
  );
}

async function memoryShowsPush(
  screen: CoordinatorScreen,
  paused: boolean,
  running: string[],
): Promise<void> {
  await screen.nav("memory");
  await screen.shows(
    id(testIds.memoryHandoff),
    "the Memory page shows how much to do without asking",
  );
  const chosen = paused ? "Pause the push: ask me before starting any thread" : "Keep pushing";
  await eventually(
    `Memory shows the push ${paused ? "paused" : "on"}`,
    () => screen.page.aria(id(testIds.memoryHandoff)),
    (aria) => aria.split("\n").some((line) => line.includes(chosen) && line.includes("checked")),
  );
  const note = await screen.text(id(testIds.memoryPushNote));
  expect(note).toContain(paused ? "paused" : "on");
  for (const title of running) expect(note, `the Memory page names ${title}`).toContain(title);
  await screen.toChat();
}

atTest("AT-026.31", "the project chat is home with the catch-up and Tonight", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport }, async (screen) => {
        await screen.contains(
          id(testIds.catchUp),
          "While you were away",
          `${viewport}: the chat opens on the catch-up`,
        );
        await screen.contains(
          id(testIds.boardPush),
          "What I did on your boards",
          "the board card shows",
        );
        const rows = await pushRows(screen);
        const expected = [
          ["19:02", "Checked"],
          ["06:40", "Blocked", SIGN_UP],
          ["06:12", "Started", HOURS],
          ["06:11", "Filed", HOURS],
          ["Dec 10", "Moved", GOOGLE],
        ];
        expect(rows, "one entry for every board action since the last visit").toHaveLength(
          expected.length,
        );
        for (const [index, words] of expected.entries())
          for (const word of words) expect(rows[index], `entry ${index + 1}`).toContain(word);
        expect(await screen.count(id(testIds.pushThread)), "an entry about a thread links it").toBe(
          4,
        );
        expect(
          await screen.count(
            within(id(testIds.pushRow, { position: 0 }), { testId: testIds.pushThread }),
          ),
        ).toBe(0);

        await screen.page.click(id(testIds.headPush));
        const paused = await grows(screen, rows, 1);
        expect(paused[0]).toContain("Push paused");
        const withPause = await pushRows(screen);
        await screen.page.click(id(testIds.headPush));
        const resumed = await grows(screen, withPause, 1);
        expect(resumed[0]).toContain("Push on");

        await screen.contains(id(testIds.tonightPlan), "Tonight", "the ranked Tonight list shows");
        const plan = await screen.texts(id(testIds.planItem));
        expect(plan.length, "Tonight names what waits on the volunteer").toBeGreaterThanOrEqual(4);
        expect(plan[0], "the blocker comes first").toContain("Decide");
        expect(plan.some((item) => item.includes("Review the who is coming page"))).toBe(true);
        const started = plan.find((item) => item.includes(HOURS));
        expect(
          started,
          "Tonight names the thread the coordinator started on its own",
        ).toBeDefined();
        expect(started, "and says how to stop it").toContain("Stop it from its thread");

        await screen.page.click(
          within(id(testIds.planItem, { text: HOURS }), { testId: testIds.planAction }),
        );
        await screen.onThread(HOURS);
        await screen.toChat();
        await screen.page.click(id(testIds.pushThread, { text: SIGN_UP }));
        await screen.onThread(SIGN_UP);
      });
    }
  },
});

atTest("AT-026.32", "pausing the push shows everywhere and warns about running threads", UI, {
  default: async (ctx) => {
    const running = [REMINDERS, HOURS];
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport }, async (screen) => {
        await onEverywhere(screen);
        await screen.page.click(id(testIds.headPush));
        await pausedEverywhere(screen, running);
        await screen.says(
          "Push paused. I start nothing new until you resume it.",
          "the coordinator answers that it starts nothing new",
        );
        await screen.says(
          `Still running and using credits: ${running.join(", ")}`,
          "the answer names each running thread",
        );
        await screen.contains(
          id(testIds.tonightPlan),
          "Still running and using credits",
          "the running threads stay listed with a warning",
        );
        await screen.contains(
          id(testIds.pushAll),
          "Pause running threads too",
          "the chat card offers to pause the running threads",
        );
        await memoryShowsPush(screen, true, running);
        await screen.toThreads();
        await screen.contains(
          id(testIds.threadsGroup, { text: "Working" }),
          "Working · 2",
          "a running thread stays listed as working",
        );
        await screen.toChat();

        await screen.say("keep the push off");
        await screen.says("The push stays paused", "a typed hold keeps the push paused");
        await pausedEverywhere(screen, running);

        await screen.nav("memory");
        await screen.page.click(id(testIds.handoffOption, { position: 0 }));
        await screen.toChat();
        await onEverywhere(screen);
        await memoryShowsPush(screen, false, []);

        await screen.say("pause the push");
        await pausedEverywhere(screen, running);
        await screen.page.click(id(testIds.pushToggle));
        await onEverywhere(screen);
        await screen.page.click(id(testIds.pushToggle));
        await pausedEverywhere(screen, running);

        if (viewport === "desktop") await screen.page.click(id(testIds.pushAll));
        else await screen.say("stop all");
        await screen.says("I paused every running thread", "stop all pauses every running thread");
        await pausedEverywhere(screen, []);

        await screen.page.click(id(testIds.decisionOption, { text: WARN }));
        await screen.contains(
          id(testIds.decisionCard),
          "stays paused until you resume it",
          "an answer given meanwhile is recorded and starts nothing",
        );

        await screen.page.click(id(testIds.pushToggle));
        await onEverywhere(screen);
        await screen.says(
          `Still paused by you: ${SIGN_UP}, ${REMINDERS}, ${ROLES}, ${HOURS}`,
          "the paused threads stay paused and are named",
        );
        await screen.contains(
          id(testIds.pushAll),
          "Resume paused threads",
          "one button resumes them",
        );
        await screen.page.click(id(testIds.pushAll));
        await screen.gone(id(testIds.pushAll), "nothing is left paused");
        await screen.toThreads();
        await screen.shows(
          id(testIds.threadsRow, { text: REMINDERS }),
          "the resumed thread is listed",
        );
        await screen.gone(id(testIds.threadsGroup, { text: "Paused" }), "no thread is left paused");

        const runningNow = [SIGN_UP, REMINDERS, HOURS];
        await screen.toChat();
        await screen.page.click(id(testIds.pushToggle));
        await pausedEverywhere(screen, runningNow);
        await screen.nav("questions");
        await screen.says(
          "Other threads go on meanwhile.",
          "Questions says other threads go on while some run",
        );
        await screen.toChat();
        if (viewport === "desktop") await screen.page.click(id(testIds.pushAll));
        else await screen.say("stop all");
        await pausedEverywhere(screen, []);
        await screen.nav("questions");
        await screen.says("No thread is running now.", "Questions says nothing runs");
        await screen.saysNot(
          "Other threads go on meanwhile",
          "Questions never says threads go on when none runs",
        );
        await screen.toChat();

        await screen.say("Resume all paused threads");
        await screen.says(
          `I resumed ${SIGN_UP}, ${REMINDERS}, ${ROLES}, ${HOURS}. The push stays paused, so nothing new starts.`,
          "a typed resume of the threads resumes the threads only",
        );
        await pausedEverywhere(screen, runningNow);
        await screen.say("Resume all paused threads");
        await screen.says(
          "No thread is paused, so I changed nothing. The push stays paused",
          "with no paused thread it says so and changes nothing",
        );
        await pausedEverywhere(screen, runningNow);
      });
    }

    for (const viewport of SIZES)
      await withCoordinator(ctx, { viewport }, async (screen) => {
        const row = screen.phone ? id(testIds.headRow) : [{ role: "banner" }];
        await screen.shows(
          within(row, { testId: testIds.headAll }),
          `${viewport}: Pause everything sits with the push pill`,
        );
        if (screen.phone)
          expect(
            await screen.top(id(testIds.headRow)),
            "on the phone the push buttons get their own row under the header",
          ).toBeGreaterThan(await screen.top(id(testIds.creditsChip)));
        await screen.page.click(id(testIds.headAll));
        await screen.says("I paused every running thread", "one press pauses the push and all");
        await pausedEverywhere(screen, []);
        await screen.page.click(id(testIds.headAll));
        await screen.says("Push is on and I resumed", "Resume all brings both back");
        await onEverywhere(screen);
        await screen.toThreads();
        await screen.gone(id(testIds.threadsGroup, { text: "Paused" }), "no thread is left paused");
      });

    await withCoordinator(ctx, { viewport: "desktop", scenario: "push" }, async (screen) => {
      await screen.say("Resume all paused threads");
      await screen.says(
        "No thread is paused, so I changed nothing. The push stays off",
        "before the first push a typed resume of the threads leaves the push off",
      );
      expect(await screen.pushPill(), "the push stays off").not.toBe("Push on");
      expect(
        await screen.count(id(testIds.threadNav, { text: HOURS })),
        "Hours export did not start",
      ).toBe(0);
      await screen.say("resume all");
      await onEverywhere(screen);
      await screen.contains(
        id(testIds.threadNav, { text: HOURS }),
        HOURS,
        "a typed resume of everything starts the waiting unblocked work, as the button does",
      );
    });
  },
});

atTest("AT-026.33", "answering a paused thread resumes it", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport }, async (screen) => {
        const rows = await pushRows(screen);
        await screen.page.click(id(testIds.decisionOption, { text: WARN }));
        await screen.contains(
          id(testIds.decisionCard),
          `You chose: ${WARN}. The thread resumed.`,
          `${viewport}: the card records the answer`,
        );
        expect((await grows(screen, rows, 1))[0], "the catch-up log adds a resumed row").toContain(
          "Resumed",
        );
        await screen.nav("questions");
        await screen.contains(
          id(testIds.questionsGroup, { text: "Settled" }),
          WARN,
          "the question moves to Settled",
        );
        await screen.lacks(
          id(testIds.questionsGroup, { text: "Waiting on you" }),
          OVERLAP,
          "it leaves Waiting on you",
        );
        await screen.openThread("t1", SIGN_UP);
        await screen.contains(id(testIds.threadHeader), "Working", "the thread resumed");
      });
    }

    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t1" },
      async (screen) => {
        await screen.page.click(id(testIds.threadOption, { text: BLOCK }));
        await screen.gone(
          id(testIds.threadAsk),
          "the thread records the answer picked in the thread",
        );
        await screen.contains(id(testIds.threadHeader), "Working", "and resumes");
      },
    );

    for (const [viewport, start] of [
      ["desktop", "chat"],
      ["phone", "thread"],
    ] as const)
      await withCoordinator(ctx, { viewport, start, tid: "t1" }, async (screen) => {
        if (start === "chat") await screen.say("warn them");
        else await screen.steer("warn them");
        await screen.checkReads(`I read that as your answer: "${WARN}"`);
        expect(
          await screen.texts(id(testIds.typedCheckChoice)),
          `${viewport}: the check offers the other choices`,
        ).toEqual([BLOCK, ALLOW]);
        await screen.page.click(id(testIds.typedCheckChoice, { text: ALLOW }));
        await screen.noCheck("one tap on another choice closes the check");
        await screen.nav("questions");
        await screen.contains(
          id(testIds.questionsGroup, { text: "Settled" }),
          ALLOW,
          "one tap records the corrected answer",
        );
      });

    await withCoordinator(ctx, { viewport: "desktop" }, async (screen) => {
      const rows = await pushRows(screen);
      await screen.say("warn them");
      await screen.checkReads(`I read that as your answer: "${WARN}"`);
      await screen.decline();
      expect(await screen.count(id(testIds.decisionOption)), "No records nothing").toBe(3);
      expect(await pushRows(screen)).toEqual(rows);

      await screen.say("not block");
      await screen.says(
        "Which one then",
        "a typed answer that rules out an option records nothing",
      );
      await screen.noCheck("ruling an option out shows no check");
      await screen.say("maybe block, not sure");
      await screen.says("I recorded nothing", "an unsure answer records nothing");
      await screen.noCheck("an unsure answer shows no check");
      expect(await screen.count(id(testIds.decisionOption))).toBe(3);

      await screen.say("warn them");
      await screen.confirm();
      await screen.contains(
        id(testIds.decisionCard),
        `You chose: ${WARN}`,
        "the confirm press records the typed answer",
      );

      await screen.say("block them");
      await screen.checkReads(`Change your answer from "${WARN}" to "${BLOCK}"?`);
      await screen.confirm();
      await screen.nav("questions");
      await screen.contains(
        id(testIds.questionsGroup, { text: "Settled" }),
        BLOCK,
        "Settled shows the new answer",
      );
      await screen.openThread("t1", SIGN_UP);
      await screen.says(BLOCK, "the thread shows the new answer");
    });

    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t1" },
      async (screen) => {
        await screen.steer("warn them");
        await screen.checkReads(`I read that as your answer: "${WARN}"`);
        await screen.confirm();
        await screen.gone(
          id(testIds.threadAsk),
          "a typed answer in the thread is recorded after the confirm press",
        );
      },
    );

    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t1" },
      async (screen) => {
        await screen.page.click(id(testIds.threadPause));
        await screen.contains(
          id(testIds.threadPause),
          "Resume",
          "the volunteer pauses the thread by hand",
        );
        await screen.page.click(id(testIds.threadOption, { text: WARN }));
        await screen.says(
          "The thread stays paused until you resume it",
          "a first answer to a thread paused by hand keeps it paused and says so",
        );
        await screen.contains(id(testIds.threadHeader), "Paused", "the thread stays paused");
      },
    );

    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t4", given: [mayaAnswers] },
      async (screen) => {
        await screen.contains(id(testIds.ngoAnswer), BOTH, "the thread shows the NGO's answer");
        await screen.contains(
          id(testIds.threadHeader),
          "Maya answered",
          "and waits for the volunteer",
        );
        await screen.page.click(id(testIds.useAnswer));
        await screen.says(
          "Got it. I am building it that way now.",
          "using the answer resumes the thread",
        );
        await screen.gone(id(testIds.ngoAnswer), "the answer is recorded");
        await screen.contains(id(testIds.threadHeader), "Working", "the thread works again");
      },
    );

    await withCoordinator(ctx, { viewport: "desktop" }, async (screen) => {
      await screen.say("warn them");
      await screen.checkReads(WARN);
      await screen.page.click(id(testIds.decisionOption, { text: ALLOW }));
      await screen.noCheck("an answer picked on the card removes the unconfirmed check");
    });
    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t1" },
      async (screen) => {
        await screen.steer("warn them");
        await screen.checkReads(WARN);
        await screen.page.click(id(testIds.threadStop));
        await screen.page.click(id(testIds.threadStop));
        await screen.contains(id(testIds.threadHeader), "Stopped", "the question is stopped");
        await screen.noCheck("stopping the question removes the unconfirmed check");
      },
    );
    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t1" },
      async (screen) => {
        await screen.steer("warn them");
        await screen.checkReads(WARN);
        await screen.page.click(id(testIds.askNgoFromThread));
        await screen.sendToNgo(id(testIds.ngoQuestionPost));
        await screen.contains(
          id(testIds.threadHeader),
          "Waiting on Maya",
          "the question goes to the NGO",
        );
        await screen.noCheck("sending the question to the NGO removes the unconfirmed check");
      },
    );
  },
});

atTest("AT-026.34", "the Threads pane groups, folds and searches", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport }, async (screen) => {
        await screen.toThreads();
        const groups = await screen.texts(id(testIds.threadsGroup));
        expect(
          groups.map((g) => g.replace(/[⌄\s]+$/, "")),
          `${viewport}: threads are grouped by state`,
        ).toEqual([
          "Ready for review · 1",
          "Waiting on you · 1",
          "Waiting on Maya · 1",
          "Working · 2",
          "Done or stopped · 1",
        ]);
        const working = id(testIds.threadsGroup, { text: "Working" });
        expect(await screen.page.attribute(working, "aria-expanded")).toBe("true");
        await screen.page.click(working);
        expect(await screen.page.attribute(working, "aria-expanded")).toBe("false");
        await screen.gone(
          id(testIds.threadsRow, { text: REMINDERS }),
          "a folded group hides its rows",
        );
        await screen.page.click(working);
        await screen.shows(
          id(testIds.threadsRow, { text: REMINDERS }),
          "an unfolded group shows its rows",
        );

        const review = id(testIds.threadsRow, { text: WHO });
        const row = await screen.text(review);
        expect(row, "a row shows its last update").toContain(
          "Pull request #12 is ready with a preview.",
        );
        expect(row).toContain("yest");
        await screen.contains(
          within(review, { testId: testIds.prChip }),
          "#12",
          "a row shows its pull request chip",
        );
        expect(await screen.page.aria(review), "an unseen update is marked").toContain(
          "New update",
        );
        expect(await screen.page.aria(id(testIds.threadsRow, { text: REMINDERS }))).not.toContain(
          "New update",
        );
        await screen.page.click(review);
        await screen.onThread(WHO);
        await screen.toThreads();
        expect(
          await screen.page.aria(id(testIds.threadsRow, { text: WHO })),
          "an opened thread is no longer marked",
        ).not.toContain("New update");

        await screen.page.click(id(testIds.threadsSearchBtn));
        await eventually(
          "search takes the cursor at once",
          () => screen.page.focused(id(testIds.threadsSearch)),
          (focused) => focused,
        );
        for (const [query, title] of [
          ["overlap", SIGN_UP],
          ["scheduling the sends", REMINDERS],
          ["#12", WHO],
          ["PR 12", WHO],
          ["pr12", WHO],
        ] as const) {
          await screen.page.fill(id(testIds.threadsSearch), query);
          const titles = await eventually(
            `searching "${query}" finds ${title}`,
            () => screen.texts(id(testIds.threadsRow)),
            (rows) => rows.length === 1 && rows[0].includes(title),
          );
          expect(titles).toHaveLength(1);
        }
        await screen.page.fill(id(testIds.threadsSearch), "zebra");
        await screen.contains(
          id(testIds.threadsNone),
          'No thread matches "zebra".',
          "search says when nothing matches",
        );
        expect(await screen.count(id(testIds.threadsRow))).toBe(0);
      });
    }

    for (const viewport of SIZES) {
      await withCoordinator(
        ctx,
        { viewport, given: [typed("chat", "stop all"), asVolunteer({ type: "stop", tid: "t4" })] },
        async (screen) => {
          const badge = await screen.navText("overview");
          expect(
            badge,
            `${viewport}: the Overview badge counts the decision and the review`,
          ).toContain("2");
          await screen.nav("overview");
          const groups = await screen.texts(id(testIds.overviewGroup));
          expect(groups.map((g) => g.split(" · ")[0])).toEqual([
            "Waiting on you",
            "Waiting on Maya",
            "Working",
            "Paused",
            "Ready for review",
            "Done or stopped",
          ]);
          await screen.contains(
            id(testIds.overviewGroup, { text: "Waiting on you" }),
            "A decision · paused by you",
            "a thread paused by hand still says who owes the answer",
          );
          await screen.contains(
            await screen.keyed(testIds.overviewGroup, "paused"),
            REMINDERS,
            "paused threads are listed",
          );
          await screen.page.click(id(testIds.overviewOpen, { text: WHO }));
          await screen.onThread(WHO);

          await screen.nav("pm");
          const requirement = await screen.keyed(testIds.boardCard, "R-1");
          const card = await screen.text(requirement);
          for (const item of ["D-4", "D-5", "D-7"])
            expect(card, "the requirement names its dev items").toContain(item);
          expect(card, "and says which threads are paused").toContain("sign-up form (paused)");
          expect(card, "and which are stopped").toContain("shift roles (stopped by Priya)");
          await screen.page.click(
            within(requirement, { role: "button", name: "Dev items: D-4, D-5, D-7", exact: false }),
          );
          await screen.shows(
            [{ role: "heading", name: "Dev board" }],
            "the dev items open on the dev board",
          );
          await screen.inView(
            await screen.keyed(testIds.boardCard, "D-4"),
            "the first dev item is brought into view",
          );
        },
      );
    }
  },
});

atTest("AT-026.35", "the thread page step badges and confirm presses", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport, start: "thread", tid: "t1" }, async (screen) => {
        await screen.onThread(SIGN_UP);
        expect(await screen.count(id(testIds.stepBadge)), `${viewport}: one badge per step`).toBe(
          4,
        );
        expect(await screen.count(id(testIds.threadStep))).toBe(4);
        expect(
          await screen.text(id(testIds.stepBadge, { position: 0 })),
          "a badge carries the full step name",
        ).toContain("Read the requirement and acceptance checks");
        expect(
          await screen.text(id(testIds.projectName)),
          "the header carries the full project name",
        ).toBe("Harbor Community Kitchen · Volunteer scheduling");
        if (screen.phone)
          expect(
            await screen.page.style(id(testIds.projectName), "text-overflow"),
            "on the phone the project name is never cut",
          ).not.toBe("ellipsis");
        await screen.scrollMain(100_000);
        const pinned = await screen.page.box(id(testIds.stepBadges));
        expect(pinned?.y ?? -1, "the step badges stay pinned at the top").toBeGreaterThanOrEqual(0);
        expect(pinned?.y ?? 1_000, "the step badges stay pinned at the top").toBeLessThan(200);
        await screen.page.click(id(testIds.stepBadge, { position: 0 }));
        await screen.inView(
          id(testIds.threadStep, { position: 0 }),
          "a done step's badge moves to its step",
        );
        await screen.scrollMain(0);
        await screen.page.click(id(testIds.stepBadge, { position: 2 }));
        await screen.inView(
          id(testIds.threadAsk),
          "the current step's badge moves to its open question",
        );
      });
    }

    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t2" },
      async (screen) => {
        await screen.page.click(id(testIds.threadStop));
        await screen.contains(
          id(testIds.threadStop),
          "Confirm stop",
          "Stop asks for a second press",
        );
        await screen.contains(id(testIds.threadHeader), "Working", "one press stops nothing");
        await screen.page.click(id(testIds.threadCancel));
        await screen.gone(id(testIds.threadCancel), "Cancel keeps the thread");
        await screen.contains(id(testIds.threadStop), "Stop", "Stop is back");
        await screen.contains(id(testIds.threadHeader), "Working", "the thread still works");
        await screen.page.click(id(testIds.threadStop));
        await screen.page.click(id(testIds.threadStop));
        await screen.contains(
          id(testIds.threadHeader),
          "Stopped",
          "the second press stops the thread",
        );
        await screen.absent("a stopped thread", testIds.threadInvite);
        await screen.toChat();
        await screen.page.click(id(testIds.headPush));
        await screen.page.click(id(testIds.headPush));
        await screen.openThread("t2", REMINDERS);
        await screen.contains(
          id(testIds.threadHeader),
          "Stopped",
          "the push never restarts a stopped thread",
        );
      },
    );

    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t3" },
      async (screen) => {
        await screen.page.click(id(testIds.threadMerge));
        await screen.contains(
          id(testIds.threadMerge),
          "Confirm merge",
          "Approve and merge asks for a second press",
        );
        await screen.shows(id(testIds.threadCancel), "and offers Cancel");
        await screen.page.click(id(testIds.threadCancel));
        await screen.contains(
          id(testIds.threadMerge),
          "Approve and merge",
          "Cancel keeps the pull request open",
        );
        await screen.steer("stop this thread");
        await screen.says(
          "Press Confirm stop at the top",
          "a thread ready for review can be stopped in words",
        );
        await screen.contains(
          id(testIds.threadStop),
          "Confirm stop",
          "the words ask for the same second press",
        );
        await screen.shows(id(testIds.threadCancel), "with Cancel");
        await screen.contains(
          id(testIds.threadHeader),
          "Ready for review",
          "the words alone stop nothing",
        );
        await screen.page.click(id(testIds.threadStop));
        await screen.contains(id(testIds.threadHeader), "Stopped", "the press stops it");
      },
    );

    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t3" },
      async (screen) => {
        await screen.page.click(id(testIds.threadMerge));
        await screen.page.click(id(testIds.threadMerge));
        await screen.contains(id(testIds.threadHeader), "Done", "the second press merges");
        await screen.absent("a merged thread", testIds.threadInvite, testIds.threadMerge);
      },
    );

    await withCoordinator(
      ctx,
      {
        viewport: "desktop",
        start: "dev",
        given: [answerWarn, asVolunteer({ type: "stop", tid: "t1" })],
      },
      async (screen) => {
        await screen.page.click(
          within(await screen.keyed(testIds.boardCard, "D-4"), { testId: testIds.pullStart }),
        );
        await screen.openThread("t1", SIGN_UP);
        await screen.contains(
          id(testIds.threadHeader),
          "Working",
          "starting again keeps the recorded answer",
        );
        await screen.absent("an answered question stays answered", testIds.threadAsk);
      },
    );
    await withCoordinator(
      ctx,
      { viewport: "phone", start: "dev", given: [asVolunteer({ type: "stop", tid: "t1" })] },
      async (screen) => {
        await screen.page.click(
          within(await screen.keyed(testIds.boardCard, "D-4"), { testId: testIds.pullStart }),
        );
        await screen.openThread("t1", SIGN_UP);
        await screen.shows(
          id(testIds.threadAsk),
          "starting again reopens the question its stop withdrew",
        );
      },
    );

    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t4" },
      async (screen) => {
        await screen.steer("go ahead with roles");
        await screen.says(
          "nothing starts and nothing is spent",
          "a reply in a waiting thread says nothing starts yet",
        );
      },
    );
    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t2" },
      async (screen) => {
        await screen.page.click(id(testIds.threadPause));
        await screen.steer("use a nicer subject line");
        await screen.says(
          "I stay paused and spend nothing",
          "a reply in a paused thread says nothing starts yet",
        );
      },
    );
    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t5" },
      async (screen) => {
        await screen.absent("a merged thread offers no invitation", testIds.threadInvite);
      },
    );

    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t3" },
      async (screen) => {
        await screen.absent("before the invitation", testIds.threadPeople);
        await screen.sendToNgo(id(testIds.threadInvite));
        await screen.contains(id(testIds.threadPeople), "Maya", "the thread names who is in it");
        await screen.absent("after the invitation", testIds.threadInvite);
      },
    );
    const invited = asVolunteer({ type: "invite", tid: "t3" });
    await withCoordinator(
      ctx,
      { viewport: "phone", viewer: "ngo", given: [invited] },
      async (screen) => {
        await screen.contains(
          id(testIds.ngoInvite, { text: WHO }),
          WHO,
          "the NGO finds the discussion on its home page",
        );
        await screen.page.click(
          within(id(testIds.ngoInvite, { text: WHO }), { testId: testIds.ngoInviteOpen }),
        );
        await screen.onThread(WHO);
        await screen.says(
          "Maya sees it in plain words",
          "the NGO sees the discussion in plain words",
        );
        await screen.says("Send it to Priya to check", "the steps are in plain words");
        await screen.absent("the NGO sees no pull request", testIds.prChip);
        await screen.steer("Could the page also show who is driving?");
        await screen.says(
          "Nothing changes in the work until she decides with you",
          "the NGO's ask starts nothing",
        );
      },
    );
    await withCoordinator(
      ctx,
      {
        viewport: "desktop",
        given: [
          invited,
          ["ngo", { type: "say", place: "t3", text: "Could the page also show who is driving?" }],
        ],
      },
      async (screen) => {
        await screen.contains(
          id(testIds.planItem, { text: "who is driving" }),
          "Maya asked",
          "the NGO's ask becomes an idea for the volunteer",
        );
        await screen.contains(id(testIds.switchThreads), "Threads · 6", "and starts no thread");
      },
    );
  },
});

atTest("AT-026.36", "asking the NGO from a thread", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport, start: "thread", tid: "t1" }, async (screen) => {
        await screen.page.click(id(testIds.askNgoFromThread));
        await screen.shows(id(testIds.ngoQuestionDraft), `${viewport}: a draft opens`);
        expect(
          await screen.page.value(id(testIds.ngoQuestionText)),
          "the draft asks in plain words",
        ).toContain("overlap");
        const choices = await screen.text(id(testIds.ngoQuestionDraft));
        for (const choice of ["Stop them", "Warn them, then let them choose", "Let it through"])
          expect(choices, "the draft shows the choices the NGO will see").toContain(choice);

        const words =
          "If one volunteer signs up for two shifts at the same time, what should happen?";
        await screen.page.fill(id(testIds.ngoQuestionText), words);
        await screen.nav("memory");
        await screen.openThread("t1", SIGN_UP);
        expect(
          await screen.page.value(id(testIds.ngoQuestionText)),
          "the draft keeps its words",
        ).toBe(words);

        await screen.page.click(id(testIds.ngoQuestionPost));
        const box = await screen.contains(
          id(testIds.sendBox),
          words,
          `${viewport}: the first press shows the exact words before they go`,
        );
        expect(box, "who can see them").toContain("Maya sees it");
        expect(box, "and when Maya gets them, in her time zone").toContain(
          "Maya gets it now, at 19:10 Toronto time",
        );
        await screen.page.click(id(testIds.sendBoxCancel));
        await screen.gone(id(testIds.sendBox), "Cancel closes the box");
        await screen.contains(id(testIds.threadHeader), "Waiting on you", "and sends nothing");

        await screen.sendToNgo(id(testIds.ngoQuestionPost));
        await screen.contains(
          id(testIds.threadHeader),
          "Waiting on Maya",
          "posting moves the thread to waiting on the NGO",
        );
        await screen.says("Nothing is spent while I wait", "and says nothing is spent");
        await screen.nav("questions");
        await screen.contains(
          id(testIds.questionsGroup, { text: "Waiting on Maya" }),
          words,
          "the question is listed under Waiting on the NGO",
        );
      });
    }

    await withCoordinator(ctx, { viewport: "desktop" }, async (screen) => {
      await screen.page.click(id(testIds.askNgoFromCard));
      await screen.shows(id(testIds.ngoQuestionDraft), "asking from the card opens the same draft");
    });

    for (const viewport of SIZES)
      await withCoordinator(ctx, { viewport }, async (screen) => {
        await screen.page.click(id(testIds.askNgoFromCard));
        await screen.shows(id(testIds.ngoQuestionDraft), `${viewport}: the draft opens from chat`);
        await screen.toChat();
        await screen.page.click(id(testIds.decisionOption, { text: WARN }));
        await screen.says("resumed with your answer", "the volunteer answers the question herself");
        await screen.openThread("t1", SIGN_UP);
        await screen.absent(
          "a draft whose question is answered goes away and cannot be posted",
          testIds.ngoQuestionDraft,
          testIds.ngoQuestionPost,
        );
        await screen.toChat();
        await screen.say("ask Maya about the overlap question");
        await screen.says(
          "You already answered the overlapping shifts question",
          "a settled question is not asked again from the chat",
        );
        await screen.absent("nothing waits for a confirm press", testIds.typedCheck);
        await screen.nav("questions");
        await screen.lacks(
          id(testIds.questionsGroup, { text: "Waiting on Maya" }),
          "overlap",
          "nothing about the settled question goes to Maya",
        );
      });

    await withCoordinator(ctx, { viewport: "phone" }, async (screen) => {
      await screen.say("ask Maya how many cooks a shift needs");
      await screen.checkReads('Send this to Maya? "How many cooks a shift needs?"');
      await screen.nav("questions");
      await screen.lacks(
        id(testIds.questionsGroup, { text: "Waiting on Maya" }),
        "How many cooks",
        "nothing is posted before the confirm press",
      );
      await screen.toChat();
      await screen.confirm();
      await screen.says(
        'I asked Maya: "How many cooks a shift needs?"',
        "the confirm press posts it",
      );
      await screen.nav("questions");
      await screen.contains(
        id(testIds.questionsGroup, { text: "Waiting on Maya" }),
        "How many cooks a shift needs?",
        "it is posted after the confirm press",
      );
    });

    for (const rule of ["Never message Maya after 19:00", "Never message Maya after 7 pm"]) {
      await withCoordinator(
        ctx,
        {
          viewport: "desktop",
          start: "thread",
          tid: "t1",
          given: [asVolunteer({ type: "memory-add", text: rule })],
        },
        async (screen) => {
          await screen.page.click(id(testIds.askNgoFromThread));
          await screen.sendToNgo(id(testIds.ngoQuestionPost), "at 08:00 tomorrow, Toronto time");
          await screen.says(
            "she sees it at 08:00 tomorrow",
            `"${rule}": the post waits until the morning and says so`,
          );
          await screen.toChat();
          await screen.sendToNgo(
            within(id(testIds.planItem, { text: "Maya has not answered" }), {
              testId: testIds.planAction,
            }),
          );
          await screen.says(
            "the reminder waits until tomorrow 08:00",
            `"${rule}": the reminder waits and says so`,
          );
        },
      );
    }

    for (const rule of ["Never message Maya before 19:30", "Never message Maya before 7.30 pm"]) {
      const given = [asVolunteer({ type: "memory-add", text: rule })];
      await withCoordinator(
        ctx,
        { viewport: "desktop", start: "thread", tid: "t1", given },
        async (screen) => {
          await screen.page.click(id(testIds.askNgoFromThread));
          await screen.sendToNgo(id(testIds.ngoQuestionPost), "at 19:30 today, Toronto time");
          await screen.says(
            "she sees it at 19:30 today",
            `"${rule}": the post waits until the hour and says so`,
          );
          await screen.toChat();
          await screen.sendToNgo(
            within(id(testIds.planItem, { text: "Maya has not answered" }), {
              testId: testIds.planAction,
            }),
          );
          await screen.says(
            "the reminder waits until today 19:30",
            `"${rule}": the reminder at 19:10 waits and says so`,
          );
          await screen.saysNot("Done. I sent Maya a reminder", `"${rule}": nothing is sent early`);
        },
      );
      await withCoordinator(
        ctx,
        { viewport: "desktop", start: "thread", tid: "t3", given },
        async (screen) => {
          await screen.sendToNgo(id(testIds.threadInvite));
          await screen.says(
            "she gets the invitation at 19:30 today",
            `"${rule}": the invitation waits until the hour and says so`,
          );
        },
      );
    }

    const never = asVolunteer({ type: "memory-add", text: "Never message Maya" });
    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t3", given: [never] },
      async (screen) => {
        await screen.sendToNgo(id(testIds.threadInvite), "If you send, I ask you first");
        await screen.says("so I did not invite her", "the invitation is held with the reason");
        await screen.absent("a held invitation", testIds.threadPeople);
        await screen.sendToNgo(id(testIds.threadInvite), "Sending makes one exception");
        await screen.shows(id(testIds.threadPeople), "a second press makes one exception");
      },
    );
    for (const viewport of SIZES)
      await withCoordinator(
        ctx,
        {
          viewport,
          start: "thread",
          tid: "t3",
          given: [asVolunteer({ type: "memory-add", text: "Never invite Maya to a thread" })],
        },
        async (screen) => {
          await screen.sendToNgo(id(testIds.threadInvite));
          await screen.says(
            "not to invite Maya, so I did not invite her",
            `${viewport}: a rule against inviting the NGO holds the invitation with the reason`,
          );
          await screen.absent("a held invitation", testIds.threadPeople);
          await screen.sendToNgo(id(testIds.threadInvite));
          await screen.shows(id(testIds.threadPeople), "a second press makes one exception");
        },
      );
    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t1", given: [never] },
      async (screen) => {
        await screen.page.click(id(testIds.askNgoFromThread));
        await screen.sendToNgo(id(testIds.ngoQuestionPost));
        await screen.says("so I did not post it", "the post is held with the reason");
        await screen.contains(
          id(testIds.threadHeader),
          "Waiting on you",
          "nothing goes to the NGO",
        );
      },
    );
    await withCoordinator(ctx, { viewport: "desktop", given: [never] }, async (screen) => {
      await screen.sendToNgo(
        within(id(testIds.planItem, { text: "Maya has not answered" }), {
          testId: testIds.planAction,
        }),
      );
      await screen.says("so I did not send it", "the reminder is held with the reason");
      await screen.say("tell Maya the form is ready");
      await screen.says(
        "so I told her nothing",
        "a typed message to the NGO is held with the reason",
      );
    });
    await withCoordinator(
      ctx,
      {
        viewport: "desktop",
        start: "pm",
        given: [never, asVolunteer({ type: "add-idea", index: 0 })],
      },
      async (screen) => {
        const idea = await screen.keyed(testIds.boardCard, "S-1");
        await screen.sendToNgo(within(idea, { testId: testIds.suggestionAccept }));
        await screen.contains(
          idea,
          "Not accepted yet",
          "the acceptance posted in the NGO's discussion is held with the reason",
        );
      },
    );

    const evening = asVolunteer({ type: "memory-add", text: "Never message Maya after 19:00" });
    const remindMaya = asVolunteer({ type: "remind" });
    for (const viewport of SIZES)
      await withCoordinator(ctx, { viewport, given: [evening, remindMaya] }, async (screen) => {
        await screen.contains(
          id(testIds.catchUp),
          "your reminder about D-5, at 08:00 tomorrow",
          `${viewport}: the catch-up names when the held reminder goes`,
        );
        const before = await pushRows(screen);
        await screen.say("Never message Maya before 10:00");
        await screen.contains(
          id(testIds.catchUp),
          "your reminder about D-5, at 10:00 tomorrow",
          "a later rule moves the time in the catch-up",
        );
        await screen.lacks(id(testIds.catchUp), "08:00", "the catch-up keeps no old time");
        await screen.shows(
          id(testIds.planItem, { text: "Reminder to Maya goes at 10:00 tomorrow" }),
          "Tonight names the new time",
        );
        await screen.shows(
          id(testIds.chatAction, { text: "Reminder at 10:00" }),
          "the reminder button names the new time",
        );
        const added = await grows(screen, before, 1);
        expect(added[0], "one log entry names the new time").toContain("10:00 tomorrow");
        await screen.nav("questions");
        await screen.contains(
          id(testIds.questionsGroup, { text: "Waiting on Maya" }),
          "reminder at 10:00 tomorrow",
          "Questions names the new time",
        );
      });
  },
});

atTest("AT-026.37", "the Memory page and rules that govern replies", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport, start: "memory" }, async (screen) => {
        await screen.shows(id(testIds.memoryRules), `${viewport}: the Memory page shows its rules`);
        await screen.shows(id(testIds.memoryState), "its facts");
        await screen.shows(id(testIds.memoryAsks), "and its open asks");

        await screen.page.click(id(testIds.memoryEdit, { position: 0 }));
        await screen.page.fill(id(testIds.memoryEditInput), "   ");
        expect(
          await screen.page.attribute(id(testIds.memorySave), "disabled"),
          "an empty edit cannot be saved",
        ).not.toBeNull();
        await screen.page.fill(id(testIds.memoryEditInput), "Short names for every item");
        await screen.page.click(id(testIds.factEdit, { position: 0 }));
        await screen.contains(
          id(testIds.memoryRules),
          "your unsaved change is kept",
          "the rule says its unsaved change is kept",
        );
        expect(await screen.count(id(testIds.memoryEditInput))).toBe(1);
        await screen.page.click(id(testIds.memoryEdit, { position: 0 }));
        expect(
          await screen.page.value(id(testIds.memoryEditInput)),
          "an unsaved edit is kept when another edit opens",
        ).toBe("Short names for every item");
        await screen.page.click(id(testIds.memorySave));
        await screen.contains(
          id(testIds.memoryRules),
          "Short names for every item",
          "the edit shows at once",
        );

        await screen.page.click(id(testIds.factEdit, { position: 1 }));
        await screen.page.fill(
          id(testIds.memoryEditInput),
          "Pull request #9, sign in with Google, merged.",
        );
        await screen.page.click(id(testIds.memorySave));
        await screen.contains(
          id(testIds.memoryState),
          "sign in with Google, merged",
          "a fact edit shows at once",
        );

        await screen.page.fill(id(testIds.ruleInput), "Never start work after 23:00");
        await screen.page.click(id(testIds.ruleAdd));
        await screen.contains(
          id(testIds.memoryRules),
          "Never start work after 23:00",
          "an added rule shows at once",
        );

        await screen.page.click(id(testIds.ruleRemove, { position: 0 }));
        await screen.lacks(
          id(testIds.memoryRules),
          "Short names for every item",
          "a removed rule goes at once",
        );
        await screen.page.click(id(testIds.memoryUndo));
        await screen.contains(
          id(testIds.memoryRules),
          "Short names for every item",
          "Undo puts it back",
        );
        await screen.page.click(id(testIds.factRemove, { position: 0 }));
        await screen.lacks(
          id(testIds.memoryState),
          "no passwords please",
          "a removed fact goes at once",
        );
        await screen.shows(id(testIds.memoryUndo), "Undo is offered");
        await screen.nav("questions");
        await screen.nav("memory");
        await screen.absent("Undo lasts until the volunteer leaves the page", testIds.memoryUndo);
        await screen.lacks(
          id(testIds.memoryState),
          "no passwords please",
          "the removed fact stays removed",
        );
      });
    }

    await withCoordinator(ctx, { viewport: "desktop" }, async (screen) => {
      await screen.say("Rule: never start work after 23:00");
      await screen.says("Saved as a rule in your words", "a rule typed in the chat is saved");
      await eventually(
        "the push stays on for a rule about a time of day",
        () => screen.pushPill(),
        (t) => t === "Push on",
      );
      await screen.say("what is next?");
      await screen.says(
        'Your rule still holds: "Never start work after 23:00"',
        "the next-work answer names the rule",
      );
      await screen.nav("memory");
      await screen.contains(
        id(testIds.memoryRules),
        "Never start work after 23:00",
        "the rule is kept in the volunteer's words",
      );
    });

    await withCoordinator(ctx, { viewport: "phone" }, async (screen) => {
      await screen.say("Rule: spend no credits until I agree");
      await screen.says(
        "I paused the push to match it",
        "a typed rule that holds back work pauses the push and says so",
      );
      await eventually(
        "the pill shows the push paused",
        () => screen.pushPill(),
        (t) => /paused/i.test(t),
      );
    });
    await withCoordinator(ctx, { viewport: "desktop", start: "memory" }, async (screen) => {
      await screen.page.fill(id(testIds.ruleInput), "Spend no credits until I agree");
      await screen.page.click(id(testIds.ruleAdd));
      await screen.contains(
        id(testIds.memoryPushNote),
        "paused",
        "a rule added on the page pauses the push",
      );
      await eventually(
        "the pill shows the push paused",
        () => screen.pushPill(),
        (t) => /paused/i.test(t),
      );
    });
    await withCoordinator(ctx, { viewport: "phone", start: "memory" }, async (screen) => {
      await screen.page.click(id(testIds.memoryEdit, { position: 0 }));
      await screen.page.fill(id(testIds.memoryEditInput), "Spend no credits until I agree");
      await screen.page.click(id(testIds.memorySave));
      await screen.contains(
        id(testIds.memoryPushNote),
        "paused",
        "a rule edited on the page pauses the push",
      );
    });
    await withCoordinator(ctx, { viewport: "desktop", start: "memory" }, async (screen) => {
      await screen.page.click(id(testIds.memoryEdit, { position: 0 }));
      await screen.page.fill(id(testIds.memoryEditInput), "Start nothing until I agree");
      await screen.page.click(id(testIds.memorySave));
      await screen.contains(
        id(testIds.memoryPushNote),
        "I am not sure if your rule",
        "an unclear rule says so",
      );
      await screen.contains(
        id(testIds.memoryPushNote),
        "Pause the push if it does",
        "and offers to pause the push",
      );
      await eventually(
        "the push stays on",
        () => screen.pushPill(),
        (t) => t === "Push on",
      );
    });

    await withCoordinator(
      ctx,
      {
        viewport: "desktop",
        scenario: "push",
        given: [asVolunteer({ type: "memory-add", text: "Never start work after 18:00" })],
      },
      async (screen) => {
        await screen.page.click(id(testIds.pushToggle));
        await screen.says(
          '"Never start work after 18:00" holds new starts now, so I started nothing',
          "turning the push on at 19:10 obeys a start-time rule and says so",
        );
        await eventually(
          "the push is on",
          () => screen.pushPill(),
          (t) => t === "Push on",
        );
        expect(
          await screen.count(id(testIds.threadNav, { text: HOURS })),
          "Hours export did not start",
        ).toBe(0);
      },
    );
    await withCoordinator(ctx, { viewport: "desktop", scenario: "push" }, async (screen) => {
      await screen.say("Remember: ask me before starting any export");
      await screen.says(
        "Saved as a rule in your words",
        "a Remember message that says how to act is saved as a rule",
      );
      await screen.says(
        "I will not start D-9 Hours export until you say so",
        "the reply names the work the rule holds",
      );
      await screen.page.click(id(testIds.pushToggle));
      await screen.says(
        "so I did not start D-9 Hours export",
        "the push does not start the work the rule names",
      );
      expect(
        await screen.count(id(testIds.threadNav, { text: HOURS })),
        "Hours export did not start",
      ).toBe(0);
      await screen.nav("memory");
      await screen.contains(
        id(testIds.memoryRules),
        "Ask me before starting any export",
        "the rule is kept in the volunteer's words",
      );
      await screen.lacks(
        id(testIds.memoryState),
        "before starting any export",
        "and is not filed as a fact",
      );
    });
    await withCoordinator(ctx, { viewport: "phone" }, async (screen) => {
      await screen.say("Remember: ask me before starting any export");
      await screen.says(
        "I am not sure if this rule holds back the work I start now",
        "a rule the coordinator cannot apply exactly says so",
      );
      await screen.contains(
        id(testIds.typedCheck),
        "pause the push",
        "and offers to pause the push",
      );
    });
    await withCoordinator(ctx, { viewport: "desktop", scenario: "push" }, async (screen) => {
      await screen.page.click(id(testIds.pushToggle));
      await screen.contains(
        id(testIds.threadNav, { text: HOURS }),
        HOURS,
        "with no start rule the push starts Hours export",
      );
      const rows = (await pushRows(screen)).join("\n");
      expect(rows, "the push starts the D-9 already on the board").toContain(
        "D-9 Hours export was already in the backlog",
      );
      expect(rows, "and never claims to file it").not.toContain("had no build items");
    });

    await withCoordinator(ctx, { viewport: "desktop", start: "memory" }, async (screen) => {
      await screen.contains(
        id(testIds.memoryRules),
        "Never message Maya after 20:00",
        "the time rule is the third rule",
      );
      await screen.page.click(id(testIds.ruleRemove, { position: 2 }));
      await screen.lacks(id(testIds.memoryRules), "20:00", "the time rule is removed");
      await screen.toChat();
      await screen.sendToNgo(
        within(id(testIds.planItem, { text: "Maya has not answered" }), {
          testId: testIds.planAction,
        }),
      );
      await screen.says("Done. I sent Maya a reminder", "the reminder goes");
      await screen.saysNot("20:00 limit", "a removed rule is no longer cited");
    });

    await withCoordinator(
      ctx,
      {
        viewport: "phone",
        given: [asVolunteer({ type: "memory-add", text: "Never remind Maya" })],
      },
      async (screen) => {
        const remind = within(id(testIds.planItem, { text: "Maya has not answered" }), {
          testId: testIds.planAction,
        });
        await screen.sendToNgo(remind);
        await screen.says("so I did not send it", "a never-remind rule holds the reminder");
        await screen.sendToNgo(remind);
        await screen.says("Done. I sent Maya a reminder", "a second press makes one exception");
        await screen.openThread("t1", SIGN_UP);
        await screen.page.click(id(testIds.askNgoFromThread));
        await screen.sendToNgo(id(testIds.ngoQuestionPost));
        await screen.contains(
          id(testIds.threadHeader),
          "Waiting on Maya",
          "the rule stops nothing else",
        );
      },
    );

    const evening = asVolunteer({ type: "memory-add", text: "Never message Maya after 19:00" });
    const remindMaya = asVolunteer({ type: "remind" });
    const never = asVolunteer({ type: "memory-add", text: "Never message Maya" });
    for (const viewport of SIZES)
      await withCoordinator(
        ctx,
        { viewport, start: "memory", given: [evening, remindMaya, never] },
        async (screen) => {
          await screen.page.click(id(testIds.ruleRemove, { position: 3 }));
          await screen.lacks(id(testIds.memoryRules), "after 19:00", "the evening rule goes");
          await screen.contains(
            id(testIds.memoryRules),
            "Never message Maya",
            "the rule against messages stays",
          );
          await screen.toChat();
          await screen.saysNot("Sent. Maya got", `${viewport}: the remaining rule still holds it`);
          await screen.saysNot("No rule holds", "and the reply never says that no rule applies");
          await screen.shows(
            id(testIds.planItem, { text: "Your reminder to Maya is held by your rule" }),
            "Tonight says the remaining rule holds it",
          );
          await screen.contains(
            id(testIds.catchUp),
            'held by your rule "Never message Maya"',
            "the catch-up names the rule that holds it",
          );
        },
      );

    for (const viewport of SIZES)
      await withCoordinator(
        ctx,
        { viewport, start: "memory", given: [evening, remindMaya] },
        async (screen) => {
          await screen.page.click(id(testIds.ruleRemove, { position: 3 }));
          await screen.page.click(id(testIds.memoryUndo));
          await screen.contains(id(testIds.memoryRules), "after 19:00", "Undo puts the rule back");
          await screen.toChat();
          await screen.shows(
            id(testIds.planItem, { text: "Reminder to Maya goes at 08:00 tomorrow" }),
            `${viewport}: after Undo the rule holds the reminder again`,
          );
          await screen.saysNot("Sent. Maya got", "nothing was sent");
          await screen.absent("the offer to send went away with the hold back", testIds.typedCheck);

          await screen.nav("memory");
          await screen.page.click(id(testIds.ruleRemove, { position: 3 }));
          await screen.toChat();
          await screen.saysNot("Sent. Maya got", "removing a rule sends nothing by itself");
          await screen.checkReads(
            "No rule holds your reminder about D-5 now. Send it to Maya now?",
          );
          await screen.confirm();
          await screen.says(
            "Sent. Maya got your reminder about D-5 at 19:10.",
            "one press sends it",
          );
        },
      );
  },
});

atTest("AT-026.38", "the credits page is one project-wide bar", UI, {
  default: async (ctx) => {
    for (const [viewer, viewport] of [
      ["volunteer", "desktop"],
      ["volunteer", "phone"],
      ["ngo", "phone"],
    ] as const) {
      await withCoordinator(
        ctx,
        { viewer, viewport, start: viewer === "ngo" ? "pm" : "memory" },
        async (screen) => {
          const where = `${viewer} on ${viewport}`;
          const anchor = viewer === "ngo" ? id(testIds.ngoProgress) : id(testIds.memoryAsks);
          await screen.shows(anchor, `${where}: the page shows`);
          await screen.scrollMain(120);
          const before = await screen.top(anchor);

          await screen.page.click(id(testIds.creditsChip));
          const gauge = await screen.contains(
            id(testIds.creditsGauge),
            "plenty left",
            `${where}: one project-wide bar with words`,
          );
          expect(await screen.count(id(testIds.creditsGauge))).toBe(1);
          expect(gauge, "green while more than 20% is left").toContain("Green");
          expect(gauge, "yellow warns early").toContain(
            viewer === "ngo"
              ? "Yellow: getting low, you are told early"
              : "Yellow: getting low, the NGO is told early",
          );
          expect(gauge, "work stops at zero").toContain("At zero, work stops");
          expect(gauge, "the time the credits last at this pace").toContain(
            "lasts about 3 more weeks",
          );
          expect(gauge, "the pilot words").toContain("ai4good gives");
          const used = await screen.text(id(testIds.creditsUsedBy));
          if (viewer === "ngo") {
            expect(used, "per requirement for the NGO").toContain("Volunteers sign up for shifts");
            expect(used, "never finer").not.toContain(SIGN_UP);
            expect(
              await screen.text(id(testIds.creditsOrder)),
              "the NGO reads how the list is ordered",
            ).toBe("Most first. A longer bar means that it used more credits.");
          } else {
            for (const title of [SIGN_UP, REMINDERS, WHO, HOURS])
              expect(used, "per piece of work for the volunteer").toContain(title);
          }
          const page = await screen.main();
          expect(page, "no money amounts").not.toMatch(/[$€£]/);
          expect(page.toLowerCase(), "no per-thread budget").not.toContain("budget");

          await screen.page.click(id(testIds.creditsBack));
          await screen.shows(anchor, "Back returns to the page it came from");
          await eventually(
            "Back restores the scroll position",
            () => screen.top(anchor),
            (y) => Math.abs(y - before) < 2,
          );

          await screen.page.click(id(testIds.creditsChip));
          await screen.shows(id(testIds.creditsGauge), "the credits chip opens the credits page");
          await screen.page.click(id(testIds.creditsChip));
          await screen.shows(anchor, "a second press of the chip returns");
          await eventually(
            "and restores the scroll position",
            () => screen.top(anchor),
            (y) => Math.abs(y - before) < 2,
          );

          const other =
            viewer === "ngo"
              ? { key: "ngohome" as const, anchor: id(testIds.weeklyUpdate) }
              : { key: "questions" as const, anchor: id(testIds.questionsGroup) };
          await screen.nav(other.key);
          await screen.shows(other.anchor, `${where}: another page shows`);
          if (screen.phone) {
            await screen.openMenu();
            await screen.page.back();
            await screen.gone(id(testIds.navBackdrop), `${where}: Back closes the open menu`);
            await screen.shows(other.anchor, `${where}: and stays on the page`);
          }
          await screen.openMenu();
          await screen.page.click(id(testIds.creditsChip));
          await screen.shows(id(testIds.creditsGauge), `${where}: the chip opens the credits page`);
          if (screen.phone)
            await screen.gone(id(testIds.navBackdrop), "the menu closes on a page change");
          await screen.page.click(id(testIds.creditsBack));
          await screen.shows(other.anchor, `${where}: Back returns to the page it came from`);
          expect(await screen.count(id(testIds.navBackdrop)), "the menu stays closed").toBe(0);
          await screen.page.back();
          await screen.shows(anchor, `${where}: the browser's Back then goes further back`);
          expect(
            await screen.count(id(testIds.creditsGauge)),
            "the browser's Back after Back never opens the credits page again",
          ).toBe(0);
          await eventually(
            `${where}: the browser's Back restores the scroll position of any page`,
            () => screen.top(anchor),
            (y) => Math.abs(y - before) < 2,
          );

          if (viewer === "ngo") {
            const open = within(await screen.keyed(testIds.boardCard, "R-2"), {
              role: "button",
              name: "Open the discussion",
            });
            await screen.page.scrollIntoView(open);
            const shown = await screen.top(anchor);
            expect(shown, "the discussion link sits below the top of the page").toBeLessThan(
              before - 100,
            );
            await screen.page.click(open);
            await screen.gone(anchor, "the discussion opens");
            await screen.page.back();
            await screen.shows(anchor, "Back from a discussion returns to the page");
            await eventually(
              "at the scroll position it was opened from",
              () => screen.top(anchor),
              (y) => Math.abs(y - shown) < 2,
            );
          }
        },
      );
    }
  },
});

atTest("AT-026.39", "the Questions page and PM board suggestions", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport, start: "questions" }, async (screen) => {
        await screen.shows(id(testIds.questionsGroup), `${viewport}: the Questions page shows`);
        const groups = await screen.texts(id(testIds.questionsGroup));
        expect(
          groups.map((g) => g.split(" · ")[0]),
          `${viewport}: three groups`,
        ).toEqual(["Waiting on you", "Waiting on Maya", "Settled"]);

        await screen.page.click(
          within(id(testIds.questionRow, { text: OVERLAP }), {
            testId: testIds.questionOpenThread,
          }),
        );
        await screen.onThread(SIGN_UP);
        await screen.nav("questions");
        await screen.page.click(
          within(id(testIds.questionRow, { text: ROLES_Q }), { testId: testIds.questionOpenChat }),
        );
        await screen.contains(
          id(testIds.chatAbout),
          `the ${ROLES} question`,
          "a chat about it shows its topic above the message box",
        );
        await screen.nav("questions");

        const idea = id(testIds.questionRow, { text: "WhatsApp" });
        await screen.page.click(within(idea, { testId: testIds.questionAct }));
        await screen.contains(
          id(testIds.questionsGroup, { text: "Waiting on you" }),
          "S-1",
          "the suggestion stays under Waiting on you",
        );
        await screen.toChat();
        await screen.says("I have not told Maya", "adding the idea tells the NGO nothing");

        await screen.nav("pm");
        const card = await screen.keyed(testIds.boardCard, "S-1");
        await screen.sendToNgo(within(card, { testId: testIds.suggestionAccept }));
        await screen.contains(
          card,
          "Accepted by Priya",
          "Accept makes it a requirement in the volunteer's name",
        );
        await screen.contains(
          card,
          "files them on the dev board at the 20:02 check, not before",
          "before any work starts",
        );
        await screen.toChat();
        await screen.contains(id(testIds.switchThreads), "Threads · 6", "no thread starts");
        await screen.openThread("t2", REMINDERS);
        await screen.says(
          "I accept this as new work",
          "the acceptance is in the discussion the idea came from",
        );
        await screen.nav("questions");
        await screen.contains(
          id(testIds.questionsGroup, { text: "Settled" }),
          "S-1",
          "the accepted idea moves to Settled",
        );
      });
    }

    await withCoordinator(
      ctx,
      {
        viewport: "desktop",
        start: "pm",
        given: [
          asVolunteer({ type: "memory-add", text: "Never message Maya" }),
          asVolunteer({ type: "add-idea", index: 0 }),
        ],
      },
      async (screen) => {
        const card = await screen.keyed(testIds.boardCard, "S-1");
        await screen.sendToNgo(within(card, { testId: testIds.suggestionAccept }));
        await screen.contains(
          card,
          "Not accepted yet. Your rule in Memory says not to message Maya",
          "the first press accepts nothing and says why",
        );
        await screen.sendToNgo(within(card, { testId: testIds.suggestionAccept }));
        await screen.contains(card, "Accepted by Priya", "a second press makes one exception");
      },
    );

    await withCoordinator(
      ctx,
      { viewport: "phone", start: "pm", given: [asVolunteer({ type: "add-idea", index: 0 })] },
      async (screen) => {
        const card = await screen.keyed(testIds.boardCard, "S-1");
        await screen.page.click(within(card, { testId: testIds.suggestionDismiss }));
        await screen.gone(id(testIds.suggestionDismiss), "Dismiss sets the idea aside");
        await screen.nav("questions");
        await screen.contains(
          id(testIds.questionsGroup, { text: "Settled" }),
          "S-1",
          "the dismissed idea moves to Settled",
        );
        await screen.lacks(
          id(testIds.questionsGroup, { text: "Waiting on you" }),
          "S-1",
          "and leaves Waiting on you",
        );
      },
    );
  },
});

async function ngoBadge(screen: CoordinatorScreen): Promise<string | null> {
  return (await screen.count(id(testIds.menuBadge))) > 0
    ? screen.text(id(testIds.menuBadge))
    : null;
}

atTest("AT-026.40", "the NGO phone home", UI, {
  default: async (ctx) => {
    await withCoordinator(ctx, { viewer: "ngo", viewport: "phone" }, async (screen) => {
      await screen.shows(id(testIds.ngoQuestion), "the NGO's home page opens");
      await screen.absent("the NGO has no push", testIds.headPush, testIds.headAll);
      expect(await screen.text(id(testIds.menu)), "the menu button says Menu").toContain("Menu");
      expect(
        await screen.text(id(testIds.projectName)),
        "the full project name has its own line under the header",
      ).toBe("Harbor Community Kitchen · Volunteer scheduling");
      expect(
        await screen.page.style(id(testIds.projectName), "text-overflow"),
        "and is never cut",
      ).not.toBe("ellipsis");
      expect(await ngoBadge(screen), "the menu button counts the open questions").toBe("1");
      expect(await screen.page.attribute(id(testIds.menu), "aria-label")).toContain(
        "1 question from Priya waits for you",
      );
      const question = await screen.text(id(testIds.ngoQuestion));
      expect(question, "who asked and since when").toContain("Asked by Priya 2 days ago");
      expect(question, "what it holds up").toContain("it holds up choosing roles at sign-up");
      expect(
        await screen.text(id(testIds.ngoOption, { text: BOTH })),
        "the volunteer's suggestion",
      ).toContain("Priya's suggestion");
      await screen.contains(
        id(testIds.ngoInvite),
        REMINDERS,
        "the discussion the NGO was invited to",
      );
      await screen.contains(
        id(testIds.weeklyUpdate),
        "What changed this week",
        "the weekly update",
      );

      await screen.page.click(id(testIds.ngoOption, { text: BOTH }));
      await screen.page.fill(id(testIds.ngoNote), "Drivers need a licence");
      await screen.page.click(id(testIds.ngoOpenChat));
      await screen.contains(
        id(testIds.chatAbout),
        "roles",
        "the chat opens with the question as its topic",
      );
      await screen.page.fill(id(testIds.chatInput), "What is a role here?");
      await screen.nav("ngohome");
      expect(
        await screen.page.value(id(testIds.ngoNote)),
        "the NGO's note on the answer is kept",
      ).toBe("Drivers need a licence");
      await screen.page.click(id(testIds.ngoOpenChat));
      expect(await screen.page.value(id(testIds.chatInput)), "an unsent message is kept").toBe(
        "What is a role here?",
      );
      await screen.nav("ngohome");

      await screen.page.click(id(testIds.ngoSend));
      await screen.gone(id(testIds.ngoQuestion), "the answer is sent");
      await screen.says(
        `your answer: ${BOTH} (Drivers need a licence)`,
        "the sent answer shows with the note",
      );
      expect(await ngoBadge(screen), "no question waits").toBeNull();

      await screen.page.click(id(testIds.ngoChange));
      await screen.shows(id(testIds.ngoKeep), "the NGO can change the answer");
      expect(await ngoBadge(screen), "opening it for a change is not an open question").toBeNull();
      await screen.page.click(id(testIds.ngoKeep));
      await screen.gone(id(testIds.ngoQuestion), "Keep my old answer goes back to it");
      await screen.says(`your answer: ${BOTH}`, "the old answer stands");

      await screen.page.click(id(testIds.ngoChange));
      await screen.page.click(
        id(testIds.ngoOption, { text: "The coordinator assigns roles later" }),
      );
      await screen.page.click(id(testIds.ngoSend));
      await screen.says(
        "your answer: The coordinator assigns roles later",
        "the changed answer is sent",
      );
    });

    await withCoordinator(
      ctx,
      {
        viewport: "phone",
        start: "thread",
        tid: "t4",
        given: [mayaAnswers, asNgo({ type: "ngo-change", askId: "a1" })],
      },
      async (screen) => {
        await screen.contains(
          id(testIds.ngoAnswer),
          BOTH,
          "the volunteer still sees the sent answer while the NGO changes it",
        );
      },
    );
    await withCoordinator(
      ctx,
      {
        viewport: "phone",
        start: "thread",
        tid: "t4",
        given: [
          mayaAnswers,
          asNgo({ type: "ngo-change", askId: "a1" }),
          asNgo({ type: "ngo-answer", askId: "a1", pick: 1, words: "" }),
        ],
      },
      async (screen) => {
        await screen.contains(
          id(testIds.ngoAnswer),
          "The coordinator assigns roles later",
          "the new answer reaches the volunteer once sent",
        );
      },
    );
    await withCoordinator(
      ctx,
      {
        viewer: "ngo",
        viewport: "phone",
        given: [mayaAnswers, asVolunteer({ type: "use-answer", tid: "t4" })],
      },
      async (screen) => {
        await screen.says(`your answer: ${BOTH}`, "the used answer shows");
        await screen.absent("a used answer can no longer change", testIds.ngoChange);
      },
    );
    await withCoordinator(ctx, { viewer: "ngo", viewport: "phone" }, async (screen) => {
      await screen.page.click(id(testIds.ngoOpenChat));
      await screen.contains(id(testIds.chatAbout), "roles", "the chat opens on the question");
      await screen.say("What does this mean?");
      const topic = 'about her question "When a volunteer signs up, do they pick a role';
      await screen.says(
        `Say yes and I send her this: "What does this mean?", ${topic}`,
        "the offer to ask Priya shows what goes to her, the question it is about included",
      );
      await screen.saysNot("I sent your question to Priya", "nothing goes before the yes");
      await screen.say("yes");
      await screen.says(
        `I sent your question to Priya: "What does this mean?", ${topic}`,
        "what is sent carries the topic",
      );
    });
  },
});

atTest("AT-026.41", "the NGO progress card", UI, {
  default: async (ctx) => {
    await withCoordinator(
      ctx,
      { viewer: "ngo", viewport: "phone", start: "pm" },
      async (screen) => {
        const card = await screen.contains(
          id(testIds.ngoProgress),
          "Your app so far",
          "the progress card shows",
        );
        expect(card, "one percentage").toContain("40%");
        expect(card, "against a fixed 100%").toContain("10 of 25 steps done");
        expect(card).toContain("100% is the 5 things you asked for");
        expect(card).toContain("7 parts and 25 steps");
        const parts = [
          /(\d+) parts? done/,
          /(\d+) parts? being built/,
          /(\d+) parts? waiting/,
          /(\d+) parts? not started/,
        ].map((pattern) => Number(pattern.exec(card)?.[1] ?? Number.NaN));
        expect(parts, "the parts done, being built, waiting and not started").toEqual([1, 3, 2, 1]);
        expect(
          parts.reduce((a, b) => a + b, 0),
          "add up to the total",
        ).toBe(7);
        expect(card, "the answers owed by each side").toContain(
          "Waiting on answers: 1 from you, 1 from Priya.",
        );
        expect(card, "the steps done per week").toContain("Steps done each week");
        expect(card).toContain("This week");
        const r1 = await screen.text(await screen.keyed(testIds.boardCard, "R-1"));
        expect(r1, "each part says whose answer it waits on").toContain(
          "waiting on your answer and on Priya",
        );
        expect(r1, "with no second answer button").not.toContain("Answer Priya");
        expect(
          await screen.text(id(testIds.ngoProgressQuestions)),
          "the answer button sits beside the count",
        ).toBe("Answer Priya’s question");
        await screen.page.click(id(testIds.ngoProgressQuestions));
        await screen.shows(id(testIds.ngoQuestion), "the NGO's count links to its questions");
      },
    );

    await withCoordinator(
      ctx,
      { viewer: "ngo", viewport: "phone", start: "pm", given: [answerWarn, mayaAnswers] },
      async (screen) => {
        const card = await screen.contains(
          id(testIds.ngoProgress),
          "0 from you",
          "no answer button once no question is open",
        );
        await screen.absent("no open question", testIds.ngoProgressQuestions);
        expect(card, "the 100% stays fixed while the work moves").toContain("of 25 steps done");
        expect(card).toContain("100% is the 5 things you asked for");
      },
    );
  },
});

atTest("AT-026.42", "chat answers agree with the boards", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withCoordinator(ctx, { viewport }, async (screen) => {
        await screen.say("what happened while I was away?");
        await screen.says(
          "at 06:12 I started a thread for it under your push",
          `${viewport}: what happened agrees with the board log`,
        );
        await screen.contains(
          id(testIds.pushRow, { text: "06:12" }),
          "Started",
          "the board log has the same start",
        );
        await screen.say("what waits on me?");
        await screen.says(
          "Pull request #12 waits for your review",
          "what waits agrees with Tonight",
        );
        await screen.contains(
          id(testIds.planItem, { text: "Review" }),
          "Pull request #12",
          "Tonight names the same review",
        );
        await screen.say("how many credits are left?");
        await screen.says("Credits: plenty left", "credits agree with the credits chip");
        expect(await screen.page.attribute(id(testIds.creditsChip), "aria-label")).toContain(
          "plenty left",
        );
        await screen.say("how far along is the project?");
        await screen.says(
          "Reminder emails is being built, with 2 of 5 steps done",
          "progress agrees with the thread pages",
        );
        await screen.say("what does pull request mean?");
        await screen.says(
          "A pull request is a thread’s finished work",
          "a technical word is explained in plain words",
        );
        await screen.noCheck("answers need no confirm press");
      });
    }

    await withCoordinator(ctx, { viewer: "ngo", viewport: "phone" }, async (screen) => {
      await screen.page.click(id(testIds.ngoOpenChat));
      await screen.say("does Both mean I can move someone after sign-up?");
      await screen.says(
        "“Both” means they pick, and the coordinator can change it",
        "the NGO's question about an option is explained from the question",
      );
      await screen.says("I sent nothing to Priya", "an explanation sends nothing to Priya");
      await screen.say("what is a webhook?");
      await screen.says(
        "Do you want me to ask her? Say yes",
        "with no answer the helper offers to ask Priya",
      );
      await screen.say("no");
      await screen.says("I sent nothing to Priya.", "No sends nothing");
      const newest = [
        { role: "main" },
        { text: "I sent nothing to Priya.", position: "last" as const },
      ];
      await eventually(
        "the newest reply is in sight above the message box",
        async () => [await screen.page.box(newest), await screen.page.box(id(testIds.chatInput))],
        ([reply, input]) =>
          reply !== null && input !== null && reply.y >= 0 && reply.y + reply.height <= input.y,
      );
      await screen.saysNot("I sent your question to Priya", "nothing goes to Priya without a yes");
    });

    await withCoordinator(ctx, { viewport: "desktop" }, async (screen) => {
      await screen.openThread("t2", REMINDERS);
      await screen.contains(
        id(testIds.threadHeader),
        "2 of 5 steps",
        "the thread page shows the same progress",
      );
      await screen.toChat();

      await screen.say("don't merge it");
      await screen.says("Nothing is merged", "a refusal is never an approval");
      await screen.say("merge the who is coming page");
      await screen.onThread(WHO);
      await screen.contains(
        id(testIds.threadMerge),
        "Confirm merge",
        "the coordinator opens the thread and asks for the confirm press",
      );
      await screen.contains(
        id(testIds.threadHeader),
        "Ready for review",
        "nothing is merged before the press",
      );
      await screen.page.click(id(testIds.threadCancel));
      await screen.contains(id(testIds.threadHeader), "Ready for review", "Cancel merges nothing");

      await screen.steer("does it work on phones?");
      await screen.says("I changed nothing", "a question in a review thread changes nothing");
      await screen.steer("looks good to me");
      await screen.says(
        "I never merge from a message alone",
        "an approval typed in a review thread changes nothing",
      );
      await screen.steer("use Twilio to send SMS");
      await screen.says(
        "I never start one from a message in a thread",
        "a message in a thread never adds a paid service",
      );
      await screen.steer("pause the push");
      await screen.says(
        "Say it in Project chat",
        "a thread message about the push points to Project chat",
      );
      await screen.noCheck("none of these is read as a change");
      await screen.contains(
        id(testIds.threadHeader),
        "Ready for review",
        "the review thread is unchanged",
      );
      await eventually(
        "the push is unchanged",
        () => screen.pushPill(),
        (t) => t === "Push on",
      );
    });

    await withCoordinator(ctx, { viewport: "phone" }, async (screen) => {
      await screen.say("add a dark mode");
      await screen.checkReads('I read that as new work: "add a dark mode"');
      await screen.decline();
      await screen.nav("pm");
      await screen.saysNot("add a dark mode", "No adds nothing");
      await screen.toChat();
      await screen.say("add a dark mode");
      await screen.confirm();
      await screen.nav("pm");
      await screen.says("add a dark mode", "the confirm press adds the work as a suggestion");

      await screen.toChat();
      for (const words of [
        "pause the push tomorrow",
        "pause the push if credits drop below half",
      ]) {
        await screen.say(words);
        await screen.says(
          "I changed nothing. I cannot do it at a later time or on a condition",
          `"${words}" changes nothing and says so`,
        );
      }
      await screen.say("maybe we should add SMS someday");
      await screen.says("I did nothing with that", "a thought changes nothing and says so");
      await eventually(
        "the push is unchanged",
        () => screen.pushPill(),
        (t) => t === "Push on",
      );

      await screen.say("Rule: start nothing without my yes");
      await screen.checkReads("Do you want me to pause the push?");
      await screen.page.click(id(testIds.headPush));
      await screen.noCheck("a pause check goes away once the push is already paused");
    });

    await withCoordinator(
      ctx,
      { viewport: "desktop", start: "thread", tid: "t2" },
      async (screen) => {
        await screen.steer("use a nicer subject line");
        await screen.checkReads('I read that as a change to this work: "use a nicer subject line"');
        await screen.page.click(id(testIds.threadPause));
        await screen.noCheck("a change check goes away once the thread is paused");
      },
    );
    await withCoordinator(
      ctx,
      { viewport: "phone", start: "thread", tid: "t2" },
      async (screen) => {
        await screen.steer("use a nicer subject line");
        await screen.confirm();
        await screen.says(
          "I added this to the current step",
          "a change to a thread's work acts after the confirm press",
        );
      },
    );
  },
});
