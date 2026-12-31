import { expect } from "vitest";
import { eventually } from "../../harness/screen.ts";
import { atTest } from "./_bind.ts";
import { id, testIds, UI } from "./_screens.ts";
import { APP_URL, t, trialScreens, type TrialScreen } from "./_trial.ts";

const withTrial = trialScreens();

const BUILT = ["Shift sign-up form", "Reminder emails", "Who is coming", "Google sign-in"];
const BACK_NOTE = "The sign-up button does nothing on my phone, so volunteers cannot sign up.";
const TIME = /\d{2}:\d{2}/;

async function opensApp(screen: TrialScreen, key: "tryApp" | "fixedTry", chain = t(key)) {
  expect(await screen.page.attribute(chain, "href"), "the app's address").toBe(APP_URL);
  expect(await screen.page.attribute(chain, "target"), "in a new tab").toBe("_blank");
  const before = await screen.page.popups();
  await screen.page.click(chain);
  await eventually(
    "a new tab opens",
    () => screen.page.popups(),
    (n) => n === before + 1,
  );
}

atTest("AT-026.43", "the NGO trial card and the building card", UI, {
  default: async (ctx) => {
    await withTrial(ctx, { trial: "trial" }, async (screen) => {
      await screen.shows(t("card"), "the trial card shows on the NGO's home");
      expect(await screen.text(t("stageLine"))).toBe("With you to try · not online yet");
      await screen.none("before a tap", "opened");
      await opensApp(screen, "tryApp");
      await screen.contains(t("opened"), "Your app opened in a new tab", "the page says so");
      expect(await screen.texts(t("part")), "the built parts").toEqual(BUILT);
      expect(await screen.text(t("card")), "the parts not yet built are named").toContain(
        "Not ready yet: Shift roles, Hours export.",
      );
      expect(await screen.text(t("reportOpen"))).toBe("This doesn't work");
      expect(await screen.text(t("worksOpen"))).toBe("This works for us");
      expect(await screen.text(t("notOnline"))).toBe("Neither answer puts your app online.");
      await screen.none("no building card during the trial", "buildingCard");
    });

    await withTrial(ctx, { trial: "building" }, async (screen) => {
      const card = await screen.contains(
        t("buildingCard"),
        "Priya sends the app to you to try",
        "the building card says the volunteer sends the app when it is ready",
      );
      expect(card).toContain("Priya is building your app");
      await screen.none("no trial while building", "card", "backNote", "reportOpen");
    });

    await withTrial(ctx, { trial: "sentBack" }, async (screen) => {
      await screen.shows(t("buildingCard"), "the building card shows after a send-back");
      expect(await screen.text(t("buildingCard"))).toContain("Back with Priya to fix");
      expect(await screen.text(t("backNote")), "the NGO's note is repeated").toBe(
        `Your note: “${BACK_NOTE}”`,
      );
      await screen.none("no trial card", "card", "reportOpen", "worksOpen");
    });
  },
});

atTest("AT-026.44", "the NGO reports a problem or sends the app back", UI, {
  default: async (ctx) => {
    await withTrial(ctx, { trial: "trial" }, async (screen) => {
      await screen.openReport();
      const send = t("reportSend");
      const disabled = async () => (await screen.page.attribute(send, "disabled")) !== null;
      expect(await disabled(), "nothing picked or typed").toBe(true);
      expect(await screen.text(t("reportMissing"))).toBe(
        "Pick a part and say what happened to send.",
      );
      expect(await screen.texts(t("reportPart")), "one built part or Something else").toEqual([
        ...BUILT,
        "Something else",
      ]);
      await screen.pick("signup");
      await screen.contains(
        t("reportMissing"),
        "Say what happened to send.",
        "the text is missing",
      );
      expect(await disabled()).toBe(true);
      await screen.page.fill(t("reportText"), "");
      await screen.pick("else");
      await screen.write("Saturday shows twice");
      await screen.gone(t("reportMissing"), "nothing is missing");
      expect(await disabled()).toBe(false);
      await screen.pick("signup");
      expect(await screen.page.attribute(t("reportKeep"), "aria-pressed")).toBe("true");
      expect(await screen.text(send)).toBe("Send to Priya");
      await screen.sendReport();
      await screen.contains(t("flash"), "Sent to Priya", "the NGO is told the report went");
      const [first] = await screen.keys("report");
      const report = await screen.report(first);
      expect(report).toContain("Shift sign-up form");
      expect(report).toContain("Saturday shows twice");
      expect(await screen.status(first), "the report reached the volunteer").toBe(
        "Sent to Priya · not looked at yet",
      );
      expect(await screen.text(t("stageLine")), "the stage stays").toContain("With you to try");

      await screen.openReport();
      await screen.pick("coming");
      await screen.write("Names missing");
      await screen.leave();
      await screen.shows(t("draft"), "the unsent report shows on the home page");
      await screen.none("the form is closed", "reportForm");
      await screen.page.click(t("draftDiscard"));
      await screen.shows(t("discardAsk"), "the strip's Discard asks first when something is typed");
      await screen.page.click(t("discardNo"));
      await screen.gone(t("discardAsk"), "Keep it keeps the unsent report");
      await screen.shows(t("draft"), "the unsent report is still offered");
      await screen.page.click(t("draftContinue"));
      expect(await screen.page.value(t("reportText")), "the unsent text is kept").toBe(
        "Names missing",
      );
      await screen.page.click(t("reportCancel"));
      await screen.shows(t("discardAsk"), "Discard asks first when something is typed");
      await screen.page.click(t("discardNo"));
      await screen.gone(t("discardAsk"), "Keep writing keeps the report");
      expect(await screen.page.value(t("reportText"))).toBe("Names missing");
      await screen.page.click(t("reportCancel"));
      await screen.page.click(t("discardYes"));
      await screen.gone(t("reportForm"), "Discard drops the open report");
      await screen.none("nothing is kept", "draft");
      expect(await screen.keys("report"), "nothing was sent").toHaveLength(1);

      await screen.openReport();
      await screen.page.click(t("reportCancel"));
      await screen.gone(t("reportForm"), "an empty report closes without a question");

      await screen.page.click(t("worksOpen"));
      await screen.page.click(t("worksConfirm"));
      await screen.shows(t("worksDone"), "the NGO said it works");

      await screen.openReport();
      expect(await screen.text(t("reportBlocks")), "says beforehand").toContain(
        "The app goes back to Priya with this report.",
      );
      await screen.page.click(t("reportBlocks"));
      expect(await screen.text(send)).toBe("Send the app back to Priya");
      await screen.pick("google");
      await screen.write("Sign-in loops forever");
      await screen.sendReport();
      await screen.shows(t("buildingCard"), "the app went back to the volunteer");
      expect(await screen.text(t("backNote")), "with the report as its note").toBe(
        "Your note: “Sign-in loops forever”",
      );
      await screen.none("the trial is over", "card", "reportOpen", "draft", "followDraft");
      expect(await screen.text(t("worksDone")), "the earlier statement stays on record").toContain(
        "Before you sent the app back, you told Priya it works for you",
      );
    });

    await withTrial(ctx, { trial: "reports" }, async (screen) => {
      await screen.page.click(t("fixedAgain"));
      await screen.write("Still cannot pick Saturday");
      await screen.leave();
      await screen.contains(
        t("followDraft"),
        "your check of the fix for Shift sign-up form",
        "the unsent check of a fix shows on the home page",
      );
      await screen.openReport();
      await screen.shows(t("reportPart"), "a new report is not locked to the fix's part");
      await screen.pick("coming");
      await screen.write("Names missing");
      await screen.leave();
      await screen.shows(t("draft"), "the new report is kept");
      await screen.shows(t("followDraft"), "and does not replace the unsent check");

      await screen.page.click(t("fixedOk"));
      await screen.gone(t("followDraft"), "marking the fix as working drops its unsent check");
      await screen.shows(t("draft"), "the new report stays");

      await screen.page.click(t("draftContinue"));
      await screen.page.click(t("reportBlocks"));
      await screen.sendReport();
      await screen.shows(t("buildingCard"), "the app went back");
      await screen.none(
        "no report can be sent or continued while building",
        "reportOpen",
        "draft",
        "followDraft",
        "fixedAgain",
      );
    });
  },
});

atTest("AT-026.45", "the NGO says the app works for it", UI, {
  default: async (ctx) => {
    await withTrial(ctx, { trial: "reports" }, async (screen) => {
      await screen.page.click(t("worksOpen"));
      const ask = await screen.contains(
        t("worksAsk"),
        "Priya and ai4good will see",
        "the question says who sees the answer",
      );
      expect(ask).toContain("This does not put your app online.");
      expect(await screen.text(t("worksOpenReports")), "the reports still open").toBe(
        "3 reports are still open: Who is coming, Reminder emails, Shift sign-up form. Saying it works does not close them.",
      );
      await screen.page.click(t("worksCancel"));
      await screen.gone(t("worksAsk"), "Not yet closes the question");
      await screen.none("Not yet records nothing", "worksDone");

      await screen.page.click(t("worksOpen"));
      await screen.page.click(t("worksConfirm"));
      const done = await screen.contains(
        t("worksDone"),
        "You told Priya it works for you",
        "the statement is shown",
      );
      expect(done, "with its time").toMatch(TIME);
      await screen.contains(t("flash"), "Priya and ai4good see", "recorded for both");
      expect(await screen.text(t("stageLine")), "the stage stays").toBe(
        "With you to try · not online yet",
      );
      await screen.none("said once", "worksOpen");
      await screen.openReport();
      await screen.page.click(t("reportCancel"));
      await screen.gone(t("reportForm"), "the NGO can still report a problem");

      await screen.page.click(t("worksUndo"));
      await screen.gone(t("worksDone"), "Undo removes the statement");
      await screen.contains(t("flash"), "Taken back", "Undo says what happened");
      await screen.shows(t("worksOpen"), "the NGO can say it again");
    });

    await withTrial(ctx, { trial: "worked" }, async (screen) => {
      await screen.leave();
      await screen.shows(t("worksUndo"), "Undo lasts for the trial, not for the visit");
    });
  },
});

atTest("AT-026.46", "the NGO's reports and their states", UI, {
  default: async (ctx) => {
    await withTrial(ctx, { trial: "reports" }, async (screen) => {
      await screen.shows(t("reports"), "the NGO's reports show");
      expect(await screen.keys("report"), "fixes waiting for a check come first").toEqual([
        "r1",
        "r3",
        "r2",
        "r0",
      ]);
      const r1 = await screen.report("r1");
      for (const words of ["Shift sign-up form", "I could not pick Saturday.", "Mon 09:12"])
        expect(r1, "part, text and time").toContain(words);
      expect(await screen.status("r1")).toBe("Fixed · please try it again");
      expect(await screen.status("r3")).toBe("Sent to Priya · not looked at yet");
      expect(await screen.status("r2")).toBe("Priya is fixing it");
      expect(await screen.status("r0")).toBe("Priya did not change the app");
      expect(await screen.report("r0"), "with the volunteer's reason").toContain(
        "Priya: “This is a new wish, not a fault.",
      );
      expect(await screen.report("r0")).toContain("Something else");

      expect(await screen.text(t("fixReady"))).toBe("1 fix is ready to try again");
      await screen.scrollMain(0);
      await screen.page.click(t("fixReady"));
      await screen.inView(await screen.keyedTrial("report", "r1"), "the link moves to the fix");

      await opensApp(screen, "fixedTry");
      await screen.shows(t("fixedOpened"), "the app opened beside the fix");
      await screen.none("only beside the button tapped", "opened");

      await screen.page.click(t("fixedAgain"));
      expect(await screen.text(t("reportFixedPart")), "the report keeps its part").toBe(
        "Part: Shift sign-up form",
      );
      expect(await screen.text(t("reportAbout"))).toContain("“I could not pick Saturday.”");
      await screen.none("the part is not asked again", "reportPart");
      await screen.page.click(t("reportCancel"));
      await screen.gone(t("reportForm"), "Discard closes the report");
      await screen.inView(await screen.keyedTrial("report", "r1"), "and returns to the old report");

      await screen.page.click(t("fixedAgain"));
      await screen.write("Saturday is still grey");
      await screen.leave();
      await screen.shows(t("followDraft"), "the unsent check is kept");
      expect(await screen.text(t("fixedOk"))).toBe("Shift sign-up form works now");
      await screen.page.click(t("fixedOk"));
      await eventually(
        "the fix is marked as working",
        () => screen.status("r1"),
        (s) => s === "Fixed · you said it works now",
      );
      expect((await screen.keys("report"))[0], "it stays first while Undo applies").toBe("r1");
      await screen.gone(t("followDraft"), "its unsent check is dropped");
      await screen.page.click(t("fixedUndo"));
      await eventually(
        "Undo",
        () => screen.status("r1"),
        (s) => s === "Fixed · please try it again",
      );
      await screen.shows(t("followDraft"), "Undo brings back the unsent check");

      await screen.page.click(t("followContinue"));
      expect(await screen.page.value(t("reportText"))).toBe("Saturday is still grey");
      await screen.sendReport();
      await eventually(
        "the old report is still not working",
        () => screen.status("r1"),
        (s) => s.startsWith("Fixed, but you said it still does not work"),
      );
      const [newest] = (await screen.keys("report")).filter((key) => !/^r\d$/.test(key));
      expect(await screen.report(newest)).toContain("Shift sign-up form");
      expect(await screen.report(newest)).toContain("Saturday is still grey");
      expect(await screen.status(newest)).toBe("Sent to Priya · not looked at yet");
      await screen.none("no fix waits for a check", "fixReady", "fixedOk");
    });

    await withTrial(ctx, { trial: "reports" }, async (screen) => {
      await screen.openReport();
      await screen.pick("google");
      await screen.write("Sign-in loops");
      await screen.page.click(t("reportBlocks"));
      await screen.sendReport();
      await screen.shows(t("buildingCard"), "the app is back in building");
      expect(await screen.status("r1"), "a fix waits for the app to come back").toBe(
        "Fixed · check it when Priya sends the app back",
      );
      await screen.none("no check while building", "fixedOk", "fixedTry", "fixedAgain", "fixReady");
    });
  },
});

async function stageTags(screen: TrialScreen): Promise<string[]> {
  const steps = await screen.texts(t("stageStep"));
  expect(steps, "four build stages").toHaveLength(4);
  return steps;
}

async function now(screen: TrialScreen): Promise<string | null> {
  for (const key of await screen.keys("stageStep"))
    if (
      (await screen.page.attribute(await screen.keyedTrial("stageStep", key), "aria-current")) ===
      "step"
    )
      return key;
  return null;
}

atTest("AT-026.47", "the build stages on the NGO progress page", UI, {
  default: async (ctx) => {
    await withTrial(ctx, { trial: "building", start: "pm" }, async (screen) => {
      await screen.shows(t("stage"), "the build stages show");
      const card = await screen.text(id(testIds.ngoProgress));
      for (const kept of [
        "40%",
        "10 of 25 steps done",
        "Waiting on answers",
        "Steps done each week",
      ])
        expect(card, "the progress card keeps its measures").toContain(kept);
      expect(await screen.keys("stageStep")).toEqual([
        "building",
        "ngo_trial",
        "online",
        "complete",
      ]);
      expect(await now(screen)).toBe("building");
      expect((await stageTags(screen))[0]).toContain("Priya builds a version to try");
      const parts = await screen.text(t("parts"));
      expect(parts, "built against all the project's parts").toContain("4 of 6");
      expect(parts).toContain("Shift roles · being built");
      expect(parts).toContain("Shift sign-up form · built");
      expect(await screen.text(t("progressPretrial"))).toBe(
        "Priya checks the built parts before she sends the app to you to try.",
      );
    });

    await withTrial(ctx, { trial: "reports", start: "pm" }, async (screen) => {
      await screen.shows(t("stage"), "the build stages show");
      expect(await now(screen)).toBe("ngo_trial");
      const tags = await stageTags(screen);
      expect(tags[0], "the stage before is done").toContain("Done");
      expect(tags[1]).toContain("Now");
      const parts = await screen.text(t("parts"));
      for (const line of [
        "Who is coming · built · you reported a problem",
        "Reminder emails · built · Priya is fixing a problem",
        "Shift sign-up form · built · fixed, try it again",
        "Google sign-in · built · ready to try",
        "Hours export · being built",
      ])
        expect(parts).toContain(line);
      await screen.none("not before the trial", "progressPretrial", "progressBack");
    });

    await withTrial(ctx, { trial: "reports" }, async (screen) => {
      await screen.page.click(t("fixedOk"));
      await screen.shows(t("fixedUndo"), "the fix is marked as working");
      await screen.page.click(t("seeProgress"));
      await screen.shows(t("stage"), "the build stages show");
      expect(await screen.text(t("parts")), "the part follows the NGO's answer").toContain(
        "Shift sign-up form · built · you said it works now",
      );
    });

    await withTrial(ctx, { trial: "sentBack", start: "pm" }, async (screen) => {
      await screen.shows(t("stage"), "the build stages show");
      expect(await now(screen)).toBe("building");
      expect((await stageTags(screen))[0]).toContain("Back with Priya to fix");
      expect(await screen.text(t("progressBack"))).toBe(
        "Shift sign-up form went back to Priya to fix, so it is not counted as built. Nothing you made is lost.",
      );
      const parts = await screen.text(t("parts"));
      expect(parts, "the part that went back is not counted").toContain("3 of 6");
      expect(parts).toContain("Shift sign-up form · back with Priya to fix");
      await screen.none("the app was tried", "progressPretrial");
    });

    await withTrial(ctx, { trial: "trial" }, async (screen) => {
      await screen.openReport();
      await screen.pick("else");
      await screen.write("Everything is in English only");
      await screen.page.click(t("reportBlocks"));
      await screen.sendReport();
      await screen.shows(t("buildingCard"), "the app went back");
      await screen.progress();
      expect(await screen.text(t("progressBack")), "a note with no part is repeated").toBe(
        "You sent the app back to Priya: “Everything is in English only”",
      );
      expect(await screen.text(t("parts"))).toContain("4 of 6");
    });
  },
});
