import { expect } from "vitest";
import type { LocatorStep, Viewport } from "../../harness/screen.ts";
import {
  addDays,
  ANSWER_DAYS,
  EXPIRED_INVITED_ON,
  INVITATION,
  INVITATION_COORDINATOR,
  INVITATION_FILES,
  INVITATION_TERMS,
} from "../../../../design/astra/src/volunteer-invitation-fixture-data.ts";
import {
  formatDate,
  formatShortDate,
  REASON_LABEL,
} from "../../../../src/components/volunteer-invitation/model.ts";
import { TIER } from "../../harness/registry.ts";
import { AtPending, atTest } from "./_bind.ts";
import {
  checkAnswerBySetAtFirstRead,
  endSessions,
  id,
  invitationScreens,
  signInAgain,
  testIds,
  TOUCH,
  type InvitationPage,
} from "./_screen.ts";

const withInvitation = invitationScreens();
const SIZES: readonly Viewport[] = ["phone", "desktop"];
const UI = { surface: "ui", timeoutMs: { loop: 180_000, integration: 600_000 } } as const;
const SAVED_MS = 8_000;

const ACCEPTED = "Accepted · writing the requirements (PRD)";
const reason = (label: string): LocatorStep[] => [{ testId: testIds.declineReason, text: label }];
const radio = (label: string): LocatorStep[] => [...reason(label), { role: "radio" }];
const fileButton = (name: string): LocatorStep[] => [
  { testId: testIds.referenceFileItem, text: name },
  { testId: testIds.referenceFileDownload },
];

async function status(screen: InvitationPage): Promise<string> {
  return (await screen.page.text(id(testIds.invitationStatus))).trim();
}

async function checked(screen: InvitationPage, chain: LocatorStep[]): Promise<string | null> {
  return screen.page.attribute(chain, "aria-checked");
}

async function openTerms(screen: InvitationPage): Promise<void> {
  await screen.page.click(id(testIds.consentAcceptButton));
  await screen.shows(id(testIds.termsDialog), "the terms dialog opens");
}

async function openDecline(screen: InvitationPage): Promise<void> {
  await screen.page.click(id(testIds.consentDeclineButton));
  await screen.shows(id(testIds.declineDialog), "the decline dialog opens");
}

async function closedTo(
  screen: InvitationPage,
  dialog: typeof testIds.termsDialog | typeof testIds.declineDialog | typeof testIds.accountDialog,
  opener: Parameters<typeof id>[0],
  how: string,
) {
  await screen.gone(id(dialog), `${how} closes ${dialog}`);
  await screen.isFocused(id(opener), `${how}: focus returns to ${opener}`);
}

async function opensPlaceholder(
  screen: InvitationPage,
  opener: LocatorStep[],
  title: string,
): Promise<void> {
  await screen.page.click(opener);
  await screen.shows(id(testIds.placeholderPage), `${title} opens`);
  expect(await screen.page.text(id(testIds.placeholderPage))).toContain(title);
  await screen.page.click(id(testIds.placeholderBack));
  await screen.gone(id(testIds.placeholderPage), `back from ${title}`);
  await screen.isFocused(opener, `back from ${title} returns focus to its opener`);
}

async function fitsAt390(screen: InvitationPage, where: string): Promise<void> {
  const main =
    (await screen.page.count([{ role: "main" }])) > 0
      ? await screen.page.box([{ role: "main" }])
      : null;
  if (main)
    expect(main.x + main.width, `${where}: the page fits 390 px`).toBeLessThanOrEqual(390.5);
  const total = await screen.page.count([{ role: "button" }]);
  expect(total, `${where}: buttons are present`).toBeGreaterThan(0);
  for (let index = 0; index < total; index += 1) {
    const box = await screen.page.box([{ role: "button", position: index }]);
    if (!box) continue;
    const name = await screen.page.text([{ role: "button", position: index }]);
    expect(box.x, `${where}: "${name}" starts on the screen`).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width, `${where}: "${name}" ends inside 390 px`).toBeLessThanOrEqual(390.5);
    expect(box.height, `${where}: "${name}" is a 44 px tap target`).toBeGreaterThanOrEqual(TOUCH);
  }
}

async function labelsTall(
  screen: InvitationPage,
  testId: typeof testIds.termsAgree | typeof testIds.declineReason,
  where: string,
) {
  const total = await screen.page.count(id(testId));
  expect(total, `${where}: ${testId} is shown`).toBeGreaterThan(0);
  for (let index = 0; index < total; index += 1) {
    const box = await screen.page.box(id(testId, { position: index }));
    expect(
      box?.height ?? 0,
      `${where}: ${testId} ${index} is a 44 px tap target`,
    ).toBeGreaterThanOrEqual(TOUCH);
    expect(
      (box?.x ?? 0) + (box?.width ?? 0),
      `${where}: ${testId} ${index} fits 390 px`,
    ).toBeLessThanOrEqual(390.5);
  }
}

atTest("AT-007.33", "the invitation shows the brief and keeps files locked", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withInvitation(ctx, { scenario: "invitation-first", viewport }, async (screen) => {
        const page = screen.page;
        await screen.isFocused(id(testIds.projectTitle), `${viewport}: focus starts on the title`);
        expect(await status(screen)).toBe("Invitation · waiting for your answer");
        expect(await page.text(id(testIds.projectTitle))).toBe(INVITATION.projectTitle);
        expect(await page.text(id(testIds.ngoName))).toBe(INVITATION.ngoName);
        const answerBy = formatDate(screen.answerBy);
        if (TIER === "loop") expect(answerBy).toBe("17 December 2026");
        expect(await page.text(id(testIds.invitationAnswerBy))).toBe(`by ${answerBy}`);
        expect(await page.text(id(testIds.invitationCutoff)), "the cutoff and what follows").toBe(
          `Answer by 23:59 your time on ${answerBy.replace(/ \d{4}$/, "")}. After that the invitation ends, and ai4good may match the project with another volunteer.`,
        );

        const sections = INVITATION.brief.sections;
        expect(await page.count(id(testIds.briefSection))).toBe(sections.length);
        for (const section of sections) {
          const text = await page.text([{ testId: testIds.briefSection, text: section.heading }]);
          expect(text, `${viewport}: ${section.key}`).toContain(section.text);
        }
        const questions = INVITATION.brief.openQuestions;
        expect(await page.count(id(testIds.briefOpenQuestion))).toBe(questions.length);
        for (const question of questions) {
          const text = await page.text([
            { testId: testIds.briefOpenQuestion, text: question.question },
          ]);
          expect(text).toContain(`Still to decide · ${question.importance} importance`);
        }
        expect(await page.text(id(testIds.projectTier))).toBe(INVITATION.facts.tier);
        expect(await page.text(id(testIds.projectSkills))).toBe(INVITATION.facts.skills.join(", "));
        expect(await page.text(id(testIds.projectCauses))).toBe(INVITATION.facts.causes.join(", "));
        expect(await page.text(id(testIds.projectDataTier))).toBe(INVITATION.facts.dataTier);

        const locked = await page.text(id(testIds.briefFilesLocked));
        expect(locked).toContain("After you accept, you see the coordinator's name.");
        expect(locked).toContain(`${INVITATION.fileCount} reference files`);
        expect(locked).toContain("Once the project starts");
        expect(await page.count(id(testIds.referenceFileList))).toBe(0);
        const whole = await page.text([{ role: "main" }]);
        expect(whole, `${viewport}: no coordinator name`).not.toContain(
          INVITATION_COORDINATOR.name,
        );
        for (const file of INVITATION_FILES)
          expect(whole, `${viewport}: no file ${file.name}`).not.toContain(file.name);
        expect(await page.count(id(testIds.projectPageLink)), "no project messages").toBe(0);
      });
    }
    if (TIER === "integration") await checkAnswerBySetAtFirstRead(ctx);
  },
});

atTest("AT-007.34", "the first accept asks for the volunteer terms", UI, {
  default: async (ctx) => {
    await withInvitation(
      ctx,
      { scenario: "invitation-first", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        await openTerms(screen);
        expect(await page.count(id(testIds.termsPoint))).toBe(INVITATION_TERMS.points.length);
        for (const point of INVITATION_TERMS.points)
          expect(await page.text(id(testIds.termsDialog))).toContain(point.text);
        expect(await page.text(id(testIds.termsDialog))).toContain(
          "Volunteer terms, version 3, 1 December 2026.",
        );
        expect(await checked(screen, id(testIds.termsAgreeCheckbox))).toBe("false");

        await page.click(id(testIds.termsSubmitButton));
        await screen.shows(id(testIds.termsError), "the unticked submit shows the error");
        expect(await page.text(id(testIds.termsError))).toBe(
          "Tick the box to agree before you accept.",
        );
        await screen.isFocused(id(testIds.termsAgreeCheckbox), "focus moves to the checkbox");
        expect(await screen.calls(), "nothing is stored").toEqual([]);
        expect(await status(screen)).toBe("Invitation · waiting for your answer");

        await page.click(id(testIds.termsAgree));
        expect(await checked(screen, id(testIds.termsAgreeCheckbox))).toBe("true");
        await page.click(id(testIds.termsSubmitButton));
        await screen.shows(id(testIds.consentConfirmed), "the consent is confirmed", SAVED_MS);
        expect(await screen.calls(), "the terms record is stored before the consent").toEqual([
          { event: "terms-agreed", version: INVITATION_TERMS.version },
          { event: "consented" },
        ]);
        await screen.shows(id(testIds.nextStepsList), "the next steps show");
        expect(await page.text(id(testIds.nextStepsList))).toContain(
          "you agreed to the volunteer terms and accepted.",
        );
        expect(await status(screen)).toBe(ACCEPTED);
        await screen.isFocused(
          id(testIds.projectTitle),
          "focus moves to the title after accepting",
        );
      },
    );
  },
});

atTest("AT-007.35", "leaving the terms stores nothing", UI, {
  default: async (ctx) => {
    await withInvitation(
      ctx,
      { scenario: "invitation-first", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        await openTerms(screen);
        await page.click(id(testIds.termsAgree));
        expect(await checked(screen, id(testIds.termsAgreeCheckbox))).toBe("true");
        await page.click(id(testIds.termsCancelButton));
        await closedTo(screen, testIds.termsDialog, testIds.consentAcceptButton, "Not now");

        await openTerms(screen);
        expect(await checked(screen, id(testIds.termsAgreeCheckbox)), "unticked again").toBe(
          "false",
        );
        await page.click(id(testIds.termsAgree));
        await page.press(id(testIds.termsAgreeCheckbox), "Escape");
        await closedTo(screen, testIds.termsDialog, testIds.consentAcceptButton, "Escape");

        await openTerms(screen);
        expect(await checked(screen, id(testIds.termsAgreeCheckbox)), "unticked again").toBe(
          "false",
        );
        expect(await screen.calls(), "no terms record and no consent").toEqual([]);
        expect(await status(screen)).toBe("Invitation · waiting for your answer");
      },
    );
  },
});

atTest("AT-007.36", "accepting after agreeing earlier takes one step", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withInvitation(ctx, { scenario: "invitation-signed", viewport }, async (screen) => {
        const page = screen.page;
        const note = await page.text(id(testIds.termsNote));
        expect(note).toContain(
          viewport === "phone"
            ? "Terms agreed 4 Dec 2026"
            : "You agreed to the volunteer terms on 4 December 2026",
        );
        expect(note).toContain("the kitchen is told at once");
        if (viewport === "phone")
          expect(await page.text(id(testIds.barAnswerBy)), "the bar keeps the answer-by date").toBe(
            `Answer by ${formatShortDate(screen.answerBy)}`,
          );
        await page.click(id(testIds.consentAcceptButton));
        expect(await page.count(id(testIds.termsDialog)), `${viewport}: no terms dialog`).toBe(0);
        await screen.shows(id(testIds.consentConfirmed), "the consent is confirmed", SAVED_MS);
        expect(await page.count(id(testIds.termsDialog))).toBe(0);
        expect(await screen.calls(), "one consent, no new terms record").toEqual([
          { event: "consented" },
        ]);
        expect(await status(screen)).toBe(ACCEPTED);
      });
    }
  },
});

atTest("AT-007.37", "changed terms are agreed again before accepting", UI, {
  default: async (ctx) => {
    await withInvitation(
      ctx,
      { scenario: "invitation-changed", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        await openTerms(screen);
        const change = await page.text(id(testIds.termsChangedNote));
        expect(change).toContain(
          "What changed in version 3 (1 December 2026) since you agreed on 18 November 2026:",
        );
        expect(change).toContain("point 5 now also covers the photos and files an NGO uploads.");
        for (const point of INVITATION_TERMS.points) {
          const text = await page.text([{ testId: testIds.termsPoint, text: point.text }]);
          if (point.id === "sample-data")
            expect(text, "the changed point is marked").toContain("Changed");
          else expect(text, `${point.id} is not marked`).not.toContain("Changed");
        }
        expect(await checked(screen, id(testIds.termsAgreeCheckbox))).toBe("false");
        await page.click(id(testIds.termsSubmitButton));
        await screen.shows(id(testIds.termsError), "consent waits for the tick");
        expect(await screen.calls()).toEqual([]);

        await page.click(id(testIds.termsAgree));
        await page.click(id(testIds.termsSubmitButton));
        await screen.shows(id(testIds.consentConfirmed), "the consent is confirmed", SAVED_MS);
        expect(await screen.calls()).toEqual([
          { event: "terms-agreed", version: INVITATION_TERMS.version },
          { event: "consented" },
        ]);
        expect(await page.text(id(testIds.nextStepsList))).toContain(
          "you agreed to version 3 of the volunteer terms and accepted.",
        );
      },
    );
  },
});

atTest("AT-007.38", "a decline needs a reason and stays with ai4good", UI, {
  default: async (ctx) => {
    await withInvitation(
      ctx,
      { scenario: "invitation-first", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        await openDecline(screen);
        expect(await page.count(id(testIds.declineReason))).toBe(4);
        for (const label of [
          "I do not have time right now",
          "My skills do not fit this project",
          "The project is not for me",
          "Something else",
        ])
          expect(await page.count(reason(label)), label).toBe(1);
        expect(await page.text(id(testIds.declineDialog))).toContain("The kitchen never sees it.");
        expect(await page.text(id(testIds.declineNoteCount))).toBe("0 of 300 characters");
        await page.fill(id(testIds.declineNote), "x".repeat(320));
        expect((await page.value(id(testIds.declineNote))).length, "the note stops at 300").toBe(
          300,
        );
        expect(await page.text(id(testIds.declineNoteCount))).toBe("300 of 300 characters");
        await page.fill(id(testIds.declineNote), "");

        await page.click(id(testIds.declineSubmitButton));
        await screen.shows(id(testIds.declineError), "no reason shows the error");
        expect(await page.text(id(testIds.declineError))).toBe("Choose a reason to decline.");
        expect(await screen.calls(), "nothing is recorded").toEqual([]);

        await page.click(reason("Something else"));
        await page.click(id(testIds.declineSubmitButton));
        await screen.shows(id(testIds.declineNoteError), "Something else needs a note");
        expect(await page.text(id(testIds.declineNoteError))).toBe(
          'You chose "Something else": add a few words so the team understands.',
        );
        await screen.isFocused(id(testIds.declineNote), "focus moves to the note");
        expect(await screen.calls()).toEqual([]);

        const note = "I am moving house this month.";
        await page.fill(id(testIds.declineNote), note);
        await page.click(id(testIds.declineSubmitButton));
        await screen.shows(id(testIds.invitationDeclined), "the decline is shown", SAVED_MS);
        expect(await screen.calls(), "the log records the reason and note").toEqual([
          { event: "declined", reason: "other", note },
        ]);
        expect(await page.text(id(testIds.declinedReason))).toBe("Something else");
        expect(await page.text(id(testIds.declinedNote))).toContain(note);
        expect(await page.text(id(testIds.invitationDeclined))).toContain(
          "Only the ai4good team sees your reason and note; the kitchen never does.",
        );
        await screen.shows(id(testIds.browsePublicButton), "See other public projects shows");
        await screen.shows(id(testIds.helpOpen), "Contact shows");
        expect(await status(screen)).toBe("Declined");
        expect(await page.count(id(testIds.consentAcceptButton))).toBe(0);
      },
    );
  },
});

atTest("AT-007.39", "leaving the decline records nothing", UI, {
  default: async (ctx) => {
    await withInvitation(
      ctx,
      { scenario: "invitation-first", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        const skills = "My skills do not fit this project";
        await openDecline(screen);
        expect(
          await page.count(id(testIds.declineDraftKept)),
          "a first opening has no kept draft",
        ).toBe(0);
        await page.click(reason(skills));
        await page.fill(id(testIds.declineNote), "Mostly mobile work.");
        await page.click(id(testIds.declineCancelButton));
        await closedTo(
          screen,
          testIds.declineDialog,
          testIds.consentDeclineButton,
          "Keep the invitation",
        );

        await openDecline(screen);
        expect(await checked(screen, radio(skills)), "the reason is kept").toBe("true");
        expect(await page.value(id(testIds.declineNote)), "the note is kept").toBe(
          "Mostly mobile work.",
        );
        await page.press(id(testIds.declineNote), "Escape");
        await closedTo(screen, testIds.declineDialog, testIds.consentDeclineButton, "Escape");

        await openDecline(screen);
        expect(await checked(screen, radio(skills))).toBe("true");
        expect(await page.value(id(testIds.declineNote))).toBe("Mostly mobile work.");
        expect(await page.text(id(testIds.declineDraftKept))).toContain(
          "We kept your draft from before.",
        );
        await page.click(id(testIds.declineDraftClear));
        expect(await checked(screen, radio(skills)), "Clear empties the reason").toBe("false");
        expect(await page.value(id(testIds.declineNote)), "Clear empties the note").toBe("");
        expect(await page.count(id(testIds.declineDraftKept)), "the kept line goes").toBe(0);
        await screen.isFocused(
          radio("I do not have time right now"),
          "focus moves to the first reason",
        );
        expect(await screen.calls(), "nothing is recorded").toEqual([]);
        expect(await status(screen)).toBe("Invitation · waiting for your answer");
      },
    );
  },
});

atTest("AT-007.40", "the accepted view opens files and the PRD workspace", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withInvitation(ctx, { scenario: "invitation-started", viewport }, async (screen) => {
        const page = screen.page;
        expect(await status(screen)).toBe(ACCEPTED);
        expect(await page.text(id(testIds.consentConfirmed))).toContain(
          INVITATION_COORDINATOR.name,
        );
        expect(await page.count(id(testIds.referenceFileItem))).toBe(INVITATION_FILES.length);
        for (const file of INVITATION_FILES) {
          expect(await page.attribute(fileButton(file.name), "aria-label")).toBe(
            `Open ${file.name}`,
          );
          await opensPlaceholder(screen, fileButton(file.name), `Reference file: ${file.name}`);
        }
        await opensPlaceholder(screen, id(testIds.prdWorkspaceOpen), "PRD workspace");
        await opensPlaceholder(screen, id(testIds.projectPageLink), "Project page");
        for (const absent of [testIds.consentStepBack, testIds.helpOpen])
          expect(await page.count(id(absent)), `no ${absent} in the pilot`).toBe(0);
        expect(await page.count(id(testIds.consentAcceptButton))).toBe(0);
        expect(await page.count(id(testIds.consentDeclineButton))).toBe(0);
      });
    }
  },
});

atTest("AT-007.41", "an unanswered invitation expires", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withInvitation(ctx, { scenario: "invitation-expired", viewport }, async (screen) => {
        const page = screen.page;
        expect(await status(screen)).toBe("Invitation ended");
        const answerBy = formatDate(addDays(EXPIRED_INVITED_ON, ANSWER_DAYS));
        const text = await page.text(id(testIds.invitationExpired));
        expect(text).toContain(`You did not answer by ${answerBy}`);
        expect(text).toContain("Missing the date does not count against you.");
        await screen.shows(id(testIds.browsePublicButton), "See other public projects shows");
        await screen.shows(id(testIds.helpOpen), "Contact shows");
        for (const absent of [
          testIds.brief,
          testIds.consentAcceptButton,
          testIds.consentDeclineButton,
        ])
          expect(await page.count(id(absent)), `${viewport}: no ${absent}`).toBe(0);
      });
    }
  },
});

atTest("AT-007.58", "a stopped project says so and can still be declined", UI, {
  default: async (ctx) => {
    const stoppedPage = async (screen: InvitationPage) => {
      const { page } = screen;
      await screen.shows(id(testIds.invitationStopped), "the notice shows", SAVED_MS);
      expect(await status(screen)).toBe("Invitation · project not going ahead");
      expect(await page.text(id(testIds.invitationStopped))).toContain(
        `You can no longer accept this invitation. It is not because of you. You do not have to do anything: the invitation ends by itself on ${formatDate(screen.answerBy)}. You can decline it now if you want it closed. ai4good can still invite you to other projects.`,
      );
      expect(await page.text(id(testIds.invitationStopped))).toContain(
        "This project is not going ahead",
      );
      for (const shown of [
        testIds.browsePublicButton,
        testIds.consentDeclineButton,
        testIds.helpOpen,
      ])
        expect(await page.count(id(shown)), shown).toBe(1);
      for (const absent of [
        testIds.brief,
        testIds.consentAcceptButton,
        testIds.invitationCutoff,
        testIds.answerError,
        testIds.termsDialog,
      ])
        expect(await page.count(id(absent)), `no ${absent}`).toBe(0);
    };
    const declines = async (screen: InvitationPage) => {
      const { page } = screen;
      await page.click(reason("I do not have time right now"));
      await page.click(id(testIds.declineSubmitButton));
      await screen.shows(id(testIds.invitationDeclined), "the decline is shown", SAVED_MS);
      const declined = await page.text(id(testIds.invitationDeclined));
      expect(declined).toContain("This project is not going ahead.");
      expect(declined).not.toContain("offer the project to someone else");
      expect(await screen.calls()).toEqual([{ event: "declined", reason: "no-time", note: null }]);
    };
    for (const viewport of SIZES) {
      await withInvitation(ctx, { scenario: "invitation-stopped", viewport }, async (screen) => {
        const { page } = screen;
        await stoppedPage(screen);
        await openDecline(screen);
        await page.click(id(testIds.declineCancelButton));
        await closedTo(screen, testIds.declineDialog, testIds.consentDeclineButton, "Keep");
        await openDecline(screen);
        await declines(screen);
      });
    }
    await withInvitation(
      ctx,
      { scenario: "invitation-stops-later", viewport: "phone" },
      async (screen) => {
        const { page } = screen;
        await page.click(id(testIds.consentAcceptButton));
        await page.click(id(testIds.termsAgreeCheckbox));
        await screen.stopProject();
        await page.click(id(testIds.termsSubmitButton));
        await stoppedPage(screen);
        await screen.isFocused(id(testIds.projectTitle), "focus moves to the title");
        expect(await screen.calls(), "no terms and no consent are stored").toEqual([]);
      },
    );
    await withInvitation(
      ctx,
      { scenario: "invitation-stops-later", viewport: "phone" },
      async (screen) => {
        await openDecline(screen);
        await screen.stopProject();
        await declines(screen);
      },
    );
  },
});

atTest("AT-007.42", "the terms can be read before accepting", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withInvitation(ctx, { scenario: "invitation-first", viewport }, async (screen) => {
        const page = screen.page;
        const open = async () => {
          await page.click(id(testIds.termsReadButton));
          await screen.shows(id(testIds.termsDialog), "the read-only terms open");
        };
        await open();
        expect(await page.count(id(testIds.termsPoint))).toBe(INVITATION_TERMS.points.length);
        await screen.shows(id(testIds.termsCloseButton), "Close shows");
        expect(await page.count(id(testIds.termsAgreeCheckbox)), "no checkbox").toBe(0);
        expect(await page.count(id(testIds.termsSubmitButton))).toBe(0);
        await page.click(id(testIds.termsCloseButton));
        await closedTo(screen, testIds.termsDialog, testIds.termsReadButton, "Close");
        await open();
        await page.press(id(testIds.termsCloseButton), "Escape");
        await closedTo(screen, testIds.termsDialog, testIds.termsReadButton, "Escape");
        await open();
        await screen.tapOutside();
        await closedTo(screen, testIds.termsDialog, testIds.termsReadButton, "A tap outside");
        expect(await screen.calls()).toEqual([]);
      });
    }
  },
});

atTest("AT-007.43", "dialogs keep focus and block double answers", UI, {
  default: async (ctx) => {
    await withInvitation(
      ctx,
      { scenario: "invitation-first", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        await fitsAt390(screen, "the invitation");

        await openTerms(screen);
        await screen.isFocused(id(testIds.termsDialog), "focus moves into the terms dialog");
        await labelsTall(screen, testIds.termsAgree, "the terms");
        await fitsAt390(screen, "the terms");
        await page.press(id(testIds.termsCancelButton), "Tab");
        await screen.isFocused(id(testIds.termsAgreeCheckbox), "Tab wraps to the checkbox");
        await page.press(id(testIds.termsAgreeCheckbox), "Shift+Tab");
        await screen.isFocused(id(testIds.termsCancelButton), "Shift+Tab wraps to Not now");
        await screen.tapOutside();
        await closedTo(screen, testIds.termsDialog, testIds.consentAcceptButton, "A tap outside");

        const noTime = "I do not have time right now";
        await openDecline(screen);
        await screen.isFocused(id(testIds.declineDialog), "focus moves into the decline dialog");
        await labelsTall(screen, testIds.declineReason, "the decline");
        await fitsAt390(screen, "the decline");
        await page.click(reason(noTime));
        await page.press(radio(noTime), "Tab");
        await screen.isFocused(id(testIds.declineNote), "the radio group is one Tab stop");
        await page.press(id(testIds.declineNote), "Shift+Tab");
        await screen.isFocused(radio(noTime), "Shift+Tab returns to the chosen reason");
        await page.press(radio(noTime), "Shift+Tab");
        await screen.isFocused(
          id(testIds.declineCancelButton),
          "Shift+Tab wraps to Keep the invitation",
        );
        await page.press(id(testIds.declineCancelButton), "Tab");
        await screen.isFocused(radio(noTime), "Tab wraps to the reasons");
        await screen.tapOutside();
        await closedTo(
          screen,
          testIds.declineDialog,
          testIds.consentDeclineButton,
          "A tap outside",
        );

        await page.click(id(testIds.accountButton));
        await screen.shows(id(testIds.accountDialog), "the Account dialog opens");
        await screen.isFocused(id(testIds.accountClose), "focus moves into the Account dialog");
        await page.press(id(testIds.accountClose), "Tab");
        await screen.isFocused(id(testIds.accountProfile), "Tab moves to Your profile");
        await page.press(id(testIds.accountClose), "Shift+Tab");
        await screen.isFocused(id(testIds.accountSignOut), "Shift+Tab from Back wraps to Sign out");
        await page.press(id(testIds.accountSignOut), "Tab");
        await screen.isFocused(id(testIds.accountClose), "Tab from Sign out wraps to Back");
        await page.click(id(testIds.accountClose));
        await closedTo(screen, testIds.accountDialog, testIds.accountButton, "Back");
        await page.click(id(testIds.accountButton));
        await screen.shows(id(testIds.accountDialog), "the Account dialog opens again");
        await page.press(id(testIds.accountClose), "Escape");
        await closedTo(screen, testIds.accountDialog, testIds.accountButton, "Escape");

        await openDecline(screen);
        expect(await checked(screen, radio(noTime)), "the chosen reason is kept").toBe("true");
        await page.installClock();
        await page.click(id(testIds.declineSubmitButton));
        await screen.shows(
          id(testIds.declineSubmitButton, { text: "Declining…" }),
          "Declining shows",
        );
        for (const locked of [
          testIds.declineSubmitButton,
          testIds.declineCancelButton,
          testIds.consentAcceptButton,
          testIds.consentDeclineButton,
          testIds.termsReadButton,
        ])
          expect(
            await page.attribute(id(locked), "disabled"),
            `${locked} is locked`,
          ).not.toBeNull();
        await screen.isFocused(
          id(testIds.declineDialog),
          "focus stays in the decline dialog while saving",
        );
        for (const key of ["Tab", "Shift+Tab"]) {
          await page.press(id(testIds.declineDialog), key);
          await screen.isFocused(
            id(testIds.declineDialog),
            `${key} stays in the decline dialog while saving`,
          );
        }
        await page.press(id(testIds.declineDialog), "Escape");
        await screen.tapOutside();
        expect(await page.count(id(testIds.declineDialog)), "the decline stays open").toBe(1);
        await page.fastForward(2_000);
        await screen.shows(id(testIds.invitationDeclined), "the decline is shown", SAVED_MS);
        expect(await screen.calls(), "one press records one answer").toEqual([
          { event: "declined", reason: "no-time", note: null },
        ]);
        await fitsAt390(screen, "the declined page");
      },
    );

    await withInvitation(
      ctx,
      { scenario: "invitation-first", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        await openTerms(screen);
        await page.click(id(testIds.termsAgree));
        await page.installClock();
        await page.click(id(testIds.termsSubmitButton));
        await screen.shows(
          id(testIds.termsSubmitButton, { text: "Accepting…" }),
          "Accepting shows",
        );
        for (const locked of [
          testIds.termsSubmitButton,
          testIds.termsCancelButton,
          testIds.consentAcceptButton,
          testIds.consentDeclineButton,
          testIds.termsReadButton,
        ])
          expect(
            await page.attribute(id(locked), "disabled"),
            `${locked} is locked`,
          ).not.toBeNull();
        await screen.isFocused(
          id(testIds.termsDialog),
          "focus stays in the terms dialog while saving",
        );
        for (const key of ["Tab", "Shift+Tab"]) {
          await page.press(id(testIds.termsDialog), key);
          await screen.isFocused(
            id(testIds.termsDialog),
            `${key} stays in the terms dialog while saving`,
          );
        }
        await page.press(id(testIds.termsDialog), "Escape");
        await screen.tapOutside();
        expect(await page.count(id(testIds.termsDialog)), "the terms stay open").toBe(1);
        await page.fastForward(2_000);
        await screen.shows(id(testIds.consentConfirmed), "the consent is confirmed", SAVED_MS);
        expect(await screen.calls()).toEqual([
          { event: "terms-agreed", version: INVITATION_TERMS.version },
          { event: "consented" },
        ]);
        await fitsAt390(screen, "the accepted page");
      },
    );

    await withInvitation(
      ctx,
      { scenario: "invitation-signed", viewport: "phone" },
      async (screen) => {
        const page = screen.page;
        await page.installClock();
        await page.click(id(testIds.consentAcceptButton));
        await screen.shows(
          id(testIds.consentAcceptButton, { text: "Accepting…" }),
          "Accepting shows",
        );
        for (const locked of [
          testIds.consentAcceptButton,
          testIds.consentDeclineButton,
          testIds.termsReadButton,
        ])
          expect(
            await page.attribute(id(locked), "disabled"),
            `${locked} is locked`,
          ).not.toBeNull();
        await page.fastForward(2_000);
        await screen.shows(id(testIds.consentConfirmed), "the consent is confirmed", SAVED_MS);
        expect(await screen.calls(), "one press records one answer").toEqual([
          { event: "consented" },
        ]);
      },
    );

    for (const scenario of ["invitation-started", "invitation-expired"] as const)
      await withInvitation(ctx, { scenario, viewport: "phone" }, (screen) =>
        fitsAt390(screen, scenario),
      );
  },
});

atTest("AT-007.55", "a decline note survives a session that ends", UI, {
  default: async (ctx) => {
    if (TIER !== "integration")
      throw new AtPending(ctx.atId, "sut-missing", "an ended session needs the real stack");
    const note = "I start a new job on Monday.";
    const label = REASON_LABEL["no-time"];
    for (const how of ["the session ends", "another tab signs out"] as const)
      await withInvitation(
        ctx,
        { scenario: "invitation-first", viewport: "phone" },
        async (screen) => {
          const page = screen.page;
          const { id: accountId, email } = screen.volunteer!;
          await openDecline(screen);
          await page.click(radio(label));
          await page.fill(id(testIds.declineNote), note);
          if (how === "the session ends") {
            await endSessions(accountId);
            await page.click(id(testIds.declineSubmitButton));
          } else {
            const second = await page.tab(await page.url());
            await second.click(id(testIds.accountButton));
            await second.click(id(testIds.accountSignOut));
          }
          await screen.shows(id(testIds.signedOut), `${how}: the page says so`, SAVED_MS);
          expect(await page.count(id(testIds.projectTitle)), `${how}: no invitation`).toBe(0);
          await signInAgain(page, email);
          await screen.shows(id(testIds.declineDialog), `${how}: the dialog is back`, 15_000);
          expect(await page.value(id(testIds.declineNote))).toBe(note);
          expect(await checked(screen, radio(label))).toBe("true");
          expect(await screen.calls(), `${how}: nothing was answered yet`).toEqual([]);
          await page.click(id(testIds.declineSubmitButton));
          await screen.shows(id(testIds.invitationDeclined), `${how}: declined`, SAVED_MS);
          expect(await screen.calls()).toEqual([{ event: "declined", reason: "no-time", note }]);
        },
      );
  },
});
