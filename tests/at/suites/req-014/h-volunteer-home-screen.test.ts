import { expect } from "vitest";
import {
  INVITATION,
  NEWER_WAITING,
  OLDEST_WAITING,
  PROJECT_TITLE,
  REPO_URL,
  VOLUNTEER,
  VOLUNTEER_PROFILE,
} from "../../../../design/astra/src/volunteer-home-fixture-data.ts";
import { TIER } from "../../harness/registry.ts";
import { atTest } from "./_bind.ts";
import {
  dayMonth,
  HomePage,
  id,
  PLACEHOLDER,
  SIZES,
  testIds,
  volunteerHomeScreens,
} from "./_screen.ts";
import type { TestId } from "../../../../src/components/volunteer-home/testids.ts";

const withHome = volunteerHomeScreens();
const UI = { surface: "ui", timeoutMs: { loop: 120_000, integration: 600_000 } } as const;

const PRD_UNREAD =
  "2 new answers you have not read · 2 questions still waiting for the NGO. 2 of 4 answered.";

async function locked(screen: HomePage, what: string): Promise<void> {
  const button = id(testIds.projectOpenDesign);
  expect(
    await screen.page.attribute(button, "aria-disabled"),
    `${what}: announced as unavailable`,
  ).toBe("true");
  expect(await screen.page.attribute(button, "disabled"), `${what}: still focusable`).toBeNull();
}

atTest(
  "AT-014.08",
  "an open invitation shows as a card with its answer-by date and leads to the invitation page",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withHome(ctx, { scenario: "invited", viewport }, async (screen) => {
          const { page } = screen;
          const card = id(testIds.invitationCard);
          expect(
            await page.attribute(card, "data-testkey"),
            `${viewport}: keyed by the project`,
          ).toBe(`inv-${screen.projectId}`);
          const text = await page.text(card);
          for (const part of [
            INVITATION.title,
            INVITATION.ngoName,
            INVITATION.cause,
            INVITATION.summary,
            ...INVITATION.skills,
          ])
            expect(text, `${viewport}: the card shows "${part}"`).toContain(part);
          expect(await screen.text(testIds.invitationStatus)).toBe(
            "Invitation · waiting for your answer",
          );
          const { matchedOn, answerBy, daysLeft } = screen.invitation;
          if (TIER === "loop") {
            expect(dayMonth(answerBy, true)).toBe("17 December 2026");
            expect(daysLeft).toBe(6);
            expect(dayMonth(matchedOn)).toBe("10 December");
          }
          expect(await screen.text(testIds.invitationAnswerBy), `${viewport}: answer-by date`).toBe(
            `Read the brief and answer by ${dayMonth(answerBy, true)} (${daysLeft} days left).`,
          );
          expect(await screen.text(testIds.invitationCutoff), `${viewport}: the cutoff`).toBe(
            `Answer by 23:59 your time on ${dayMonth(answerBy)}. After that the invitation ends, and ai4good may match the project with another volunteer.`,
          );
          expect(text, `${viewport}: the match date`).toContain(
            `matched you on ${dayMonth(matchedOn)}`,
          );
          expect(
            await page.count([{ testId: testIds.invitationCard }, { role: "button" }]),
            `${viewport}: the card has one button`,
          ).toBe(1);
          for (const word of ["Accept", "Decline"])
            expect(
              await page.count([
                { testId: testIds.invitationCard },
                { role: "button", name: word, exact: false },
              ]),
              `${viewport}: no ${word} control on the card`,
            ).toBe(0);
          expect(await page.count(id(testIds.projectCard)), `${viewport}: no project yet`).toBe(0);
          expect(await page.count(id(testIds.homeEmpty)), `${viewport}: not the empty state`).toBe(
            0,
          );

          await screen.opensPlaceholder(
            id(testIds.invitationOpen),
            "Invitation and consent",
            `${viewport}: Read and answer`,
          );
          expect(await screen.answerable(), `${viewport}: accept lives on that page`).toBe(1);
        });
      }
    },
  },
);

atTest("AT-014.17", "the invitation of a stopped project stays and says so", UI, {
  default: async (ctx) => {
    for (const viewport of SIZES) {
      await withHome(ctx, { scenario: "stopped", viewport }, async (screen) => {
        const { page } = screen;
        const text = await page.text(id(testIds.invitationCard));
        expect(text).toContain(INVITATION.title);
        expect(text).toContain(INVITATION.ngoName);
        expect(text).toContain(
          "You can no longer accept this invitation. You do not have to do anything.",
        );
        expect(await screen.text(testIds.invitationStatus)).toBe(
          "Invitation · project not going ahead",
        );
        for (const absent of [
          testIds.invitationAnswerBy,
          testIds.invitationCutoff,
          testIds.homeEmpty,
        ])
          expect(await page.count(id(absent)), `${viewport}: no ${absent}`).toBe(0);
        await screen.opensPlaceholder(
          id(testIds.invitationOpen),
          "Invitation and consent",
          `${viewport}: Open the invitation`,
        );
      });
    }
  },
});

atTest(
  "AT-014.09",
  "after accept the home shows the project at the PRD step, after decline it shows no project",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withHome(ctx, { scenario: "invited", viewport }, async (screen) => {
          const { page } = screen;
          await screen.opensPlaceholder(
            id(testIds.invitationOpen),
            "Invitation and consent",
            viewport,
          );
          await screen.backHome(PLACEHOLDER.accept);
          await screen.gone(id(testIds.invitationCard), `${viewport}: the invitation card is gone`);
          await screen.shows(id(testIds.projectCard), `${viewport}: the project card shows`);
          expect(await page.text(id(testIds.projectCard))).toContain(PROJECT_TITLE);
          expect(await screen.text(testIds.homeBanner)).toContain("You accepted.");
          expect(
            await screen.isCurrent(testIds.projectStagePrd),
            `${viewport}: PRD step current`,
          ).toBe("step");
          const prd = id(testIds.projectOpenPrd);
          expect(
            await page.attribute(prd, "disabled"),
            `${viewport}: PRD workspace enabled`,
          ).toBeNull();
          expect(await page.attribute(prd, "aria-disabled")).toBeNull();
          expect(await screen.text(testIds.projectNgoQuestionsSummary)).toContain(
            "No questions yet",
          );
          expect(await screen.text(testIds.projectNext)).toContain("start writing the PRD");
          expect(await screen.text(testIds.projectRepoPending)).toContain(
            "the repository is created when you first open the PRD workspace",
          );
          expect(await page.count(id(testIds.projectRepoLink)), `${viewport}: no link yet`).toBe(0);

          await screen.opensPlaceholder(prd, "PRD workspace", `${viewport}: first open`);
          await screen.firstOpenMadeRepo();
          await screen.backHome();
          await screen.shows(
            id(testIds.projectRepoLink),
            `${viewport}: the repository link appears`,
          );
          expect(await page.count(id(testIds.projectRepoPending))).toBe(0);
          expect(await page.attribute(id(testIds.projectRepoLink), "href")).toBe(REPO_URL);
        });

        await withHome(ctx, { scenario: "invited", viewport }, async (screen) => {
          const { page } = screen;
          await screen.opensPlaceholder(
            id(testIds.invitationOpen),
            "Invitation and consent",
            viewport,
          );
          await screen.backHome(PLACEHOLDER.decline);
          await screen.shows(
            id(testIds.homeEmpty),
            `${viewport}: the empty state shows after decline`,
          );
          expect(await page.count(id(testIds.invitationCard))).toBe(0);
          expect(await page.count(id(testIds.projectCard))).toBe(0);
          expect(await screen.text(testIds.homeBanner)).toContain(
            "ai4good will look for another match",
          );
        });

        await withHome(ctx, { scenario: "invited", viewport }, async (screen) => {
          const { page } = screen;
          await screen.opensPlaceholder(
            id(testIds.invitationOpen),
            "Invitation and consent",
            viewport,
          );
          await page.reload();
          await screen.showsAway("Invitation and consent", `${viewport}: a reload keeps the page`);
          await screen.backHome();
          await screen.opensPlaceholder(
            id(testIds.invitationOpen),
            "Invitation and consent",
            `${viewport}: reopened after the reload`,
          );
          await screen.backHome(PLACEHOLDER.accept);
          await screen.shows(id(testIds.projectCard), `${viewport}: accepted after the reload`);
          expect(await screen.text(testIds.homeBanner)).toContain("You accepted.");

          await page.forward();
          await screen.showsAway(
            "Invitation and consent",
            `${viewport}: Forward to the invitation page`,
          );
          if (TIER === "loop")
            expect(await page.text(id(PLACEHOLDER.screen))).toContain(
              "You already answered this invitation.",
            );
          else
            expect(
              await screen.textOn("invitation-status"),
              `${viewport}: the invitation page shows the answer`,
            ).toBe("Accepted · writing the requirements (PRD)");
          expect(await screen.declinable(), `${viewport}: no second answer`).toBe(0);
          expect(await screen.answerable()).toBe(0);
          await screen.backHome();
          await screen.shows(id(testIds.projectCard), `${viewport}: the project stays`);
        });
      }
    },
  },
);

atTest(
  "AT-014.10",
  "the PRD workspace opens from the home and UI Design stays locked until the PRD is closed",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          expect(await screen.isCurrent(testIds.projectStagePrd)).toBe("step");
          expect(await screen.isCurrent(testIds.projectStageDesign)).toBeNull();
          await locked(screen, viewport);
          expect(await screen.text(testIds.projectDesignLocked)).toBe(
            "Opens when you close the PRD.",
          );

          await page.press(id(testIds.projectOpenDesign), "Enter");
          await screen.isFocused(
            id(testIds.projectOpenDesign),
            `${viewport}: the locked button takes focus`,
          );
          await screen.textBecomes(
            testIds.projectDesignLocked,
            "UI Design opens when you close the PRD. You close it in the PRD workspace.",
            `${viewport}: pressing it explains the rule`,
          );
          expect(await screen.away(), `${viewport}: it opens nothing`).toBe(false);

          const repo = id(testIds.projectRepoLink);
          expect(await page.attribute(repo, "href")).toBe(REPO_URL);
          expect(
            await page.attribute(repo, "target"),
            `${viewport}: the repository opens in a new tab`,
          ).toBe("_blank");
          await screen.opensPlaceholder(id(testIds.projectPageLink), "Project page", viewport);
          await screen.backHome();

          await screen.opensPlaceholder(id(testIds.projectOpenPrd), "PRD workspace", viewport);
          await screen.backHome(PLACEHOLDER.closePrd);
          expect(await screen.text(testIds.homeBanner)).toContain("You closed the PRD.");
          expect(
            await screen.isCurrent(testIds.projectStageDesign),
            `${viewport}: UI Design is current`,
          ).toBe("step");
          expect(await screen.isCurrent(testIds.projectStagePrd)).toBeNull();
          expect(await page.attribute(id(testIds.projectOpenDesign), "aria-disabled")).toBeNull();
          expect(await page.count(id(testIds.projectDesignLocked))).toBe(0);
          expect(await screen.text(testIds.projectOpenPrd)).toBe("Read the PRD");
          const design = await page.box(id(testIds.projectOpenDesign));
          const read = await page.box(id(testIds.projectOpenPrd));
          expect(design && read, "both buttons are on screen").toBeTruthy();
          if (design && read)
            expect(
              screen.phone ? design.y < read.y : design.x < read.x,
              `${viewport}: Open UI Design comes before Read the PRD`,
            ).toBe(true);
          expect(await page.attribute(repo, "target")).toBe("_blank");

          await screen.opensPlaceholder(id(testIds.projectOpenDesign), "UI Design", viewport);
          await screen.backHome();
          const readOnly = await screen.opensPlaceholder(
            id(testIds.projectOpenPrd),
            "PRD workspace",
            viewport,
          );
          if (TIER === "loop")
            expect(readOnly, `${viewport}: the PRD opens read-only`).toContain("read-only");
          else
            expect(
              await screen.textOn("prd-closed-banner"),
              `${viewport}: the PRD opens read-only`,
            ).toContain("PRD closed");
          await screen.backHome();
          await screen.opensPlaceholder(id(testIds.projectPageLink), "Project page", viewport);
        });
      }
    },
  },
);

atTest(
  "AT-014.11",
  "NGO question counts and the oldest waiting question, new answers clear once read",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          expect(
            await screen.text(testIds.projectNgoQuestionsSummary),
            `${viewport}: the counts`,
          ).toBe(PRD_UNREAD);
          const waiting = await screen.text(testIds.projectNgoQuestionWaiting);
          expect(waiting, `${viewport}: the oldest waiting question`).toContain(
            OLDEST_WAITING.text,
          );
          expect(waiting).toContain("Waiting since 9 December");
          expect(waiting, `${viewport}: only the oldest is quoted`).not.toContain(
            NEWER_WAITING.text,
          );
          expect(await screen.text(testIds.projectUnreadBadge)).toBe("2 unread answers");
          const badge = await page.box(id(testIds.projectUnreadBadge));
          expect(badge?.height, `${viewport}: the badge height`).toBe(screen.phone ? 44 : 32);
          expect(
            await screen.text(testIds.projectOpenPrd),
            `${viewport}: the main button leads to the new answers`,
          ).toBe("Read the 2 new answers");

          await screen.opensPlaceholder(
            id(testIds.projectUnreadBadge),
            "PRD workspace",
            `${viewport}: badge`,
          );
          await screen.backHome();
          await screen.opensPlaceholder(
            id(testIds.projectOpenPrd),
            "PRD workspace",
            `${viewport}: open`,
          );
          await screen.backHome();
          expect(
            await screen.text(testIds.projectNgoQuestionsSummary),
            `${viewport}: visiting without reading keeps the counts`,
          ).toBe(PRD_UNREAD);

          await screen.opensPlaceholder(
            id(testIds.projectNgoAnswersOpen),
            "PRD workspace",
            `${viewport}: link`,
          );
          const read = await screen.readAnswers();
          if (TIER === "loop") {
            await screen.gone(id(PLACEHOLDER.readAnswers), `${viewport}: the answers are read`);
            await screen.shows(id(PLACEHOLDER.answersRead), `${viewport}: the stand-in says so`);
          } else expect(read, `${viewport}: the two answers are marked read`).toBe(2);
          await screen.backHome();
          expect(
            await screen.text(testIds.projectNgoQuestionsSummary),
            `${viewport}: new answers cleared`,
          ).toBe("No unread answers · 2 questions still waiting for the NGO. 2 of 4 answered.");
          expect(await page.count(id(testIds.projectUnreadBadge))).toBe(0);
          expect(await page.count(id(testIds.projectNgoAnswersOpen))).toBe(0);
          expect(
            await screen.text(testIds.projectOpenPrd),
            `${viewport}: with nothing unread the main button opens the workspace`,
          ).toBe("Open the PRD workspace");
          expect(await screen.text(testIds.projectNgoQuestionWaiting)).toContain(
            OLDEST_WAITING.text,
          );
        });

        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          await screen.opensPlaceholder(id(testIds.projectOpenPrd), "PRD workspace", viewport);
          await screen.backHome(PLACEHOLDER.closePrd);
          expect(
            await screen.text(testIds.projectNgoQuestionsSummary),
            `${viewport}: closing the PRD keeps the counts`,
          ).toBe(
            "2 new answers you have not read · 2 questions not answered before the PRD closed. 2 of 4 answered.",
          );
          expect(await screen.text(testIds.projectNgoQuestionWaiting)).toContain(
            "Asked on 9 December, not answered before the PRD closed:",
          );
          expect(await screen.text(testIds.projectUnreadBadge)).toBe("2 unread answers");
        });

        if (TIER === "integration")
          await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
            await screen.opensPlaceholder(
              id(testIds.projectNgoAnswersOpen),
              "PRD workspace",
              `${viewport}: link`,
            );
            await screen.readAnswersAndGoBackAtOnce();
            expect(
              await screen.text(testIds.projectNgoQuestionsSummary),
              `${viewport}: Back before the answers are marked read still shows them read`,
            ).toBe("No unread answers · 2 questions still waiting for the NGO. 2 of 4 answered.");
          });
      }
    },
  },
);

atTest(
  "AT-014.12",
  "with no project the home explains the hand match and links to the profile",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withHome(ctx, { scenario: "new", viewport }, async (screen) => {
          const text = await screen.text(testIds.homeEmpty);
          expect(text, `${viewport}: matched by hand`).toContain("matches a volunteer by hand");
          expect(text, `${viewport}: the invitation shows here`).toContain(
            "the invitation shows here",
          );
          expect(text, `${viewport}: and arrives by email`).toContain(
            `we email you at ${VOLUNTEER.email}`,
          );
          expect(await screen.page.count(id(testIds.invitationCard))).toBe(0);
          expect(await screen.page.count(id(testIds.projectCard))).toBe(0);
          await screen.page.click(id(testIds.homeEmptyEditProfile));
          await screen.shows(
            id(testIds.profileForm),
            `${viewport}: Check your profile opens the editor`,
          );
        });
      }
    },
  },
);

atTest(
  "AT-014.13",
  "the private profile card shows the GitHub account, stats, skills, causes, hours and bio",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        for (const scenario of ["invited", "prd", "design", "new"] as const) {
          await withHome(ctx, { scenario, viewport }, async (screen) => {
            const { page } = screen;
            const what = `${viewport} ${scenario}`;
            expect(await page.text(id(testIds.profileCard)), `${what}: the name`).toContain(
              VOLUNTEER.name,
            );
            const github = id(testIds.profileGithub);
            expect(await page.attribute(github, "href")).toBe(VOLUNTEER.github.url);
            expect(await page.attribute(github, "target"), `${what}: GitHub opens a new tab`).toBe(
              "_blank",
            );
            const stats = await screen.text(testIds.profileGithubStats);
            for (const part of [
              "Public repositories",
              "42",
              "Recent GitHub activity",
              VOLUNTEER_PROFILE.github.recentActivity,
              "Top languages",
              "TypeScript, Python",
            ])
              expect(stats, `${what}: stats show "${part}"`).toContain(part);
            expect(await page.count(id(testIds.profileSkill)), `${what}: every skill`).toBe(
              VOLUNTEER_PROFILE.skills.length,
            );
            expect(await screen.text(testIds.profileSkills)).toContain("Accessibility");
            expect(await screen.text(testIds.profileCauses)).toBe("Food security, Education");
            expect(await screen.text(testIds.profileHours)).toBe("6 hours a week");
            expect(await screen.text(testIds.profileBio)).toBe(VOLUNTEER_PROFILE.bio);
            expect(await screen.text(testIds.profilePrivateNote)).toBe(
              "Only ai4good sees this profile. It is not public.",
            );
            expect(
              await page.count([{ testId: testIds.profileCard }, { role: "link" }]),
              `${what}: the only link on the card is GitHub, no public profile`,
            ).toBe(1);
            if (scenario === "new") {
              await screen.openEditor();
            }
          });
        }
      }
    },
  },
);

atTest(
  "AT-014.14",
  "editing the profile saves, refuses invalid values with a summary of links, and notes duplicates",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          await screen.openEditor();
          expect(await page.attribute(id(testIds.profileFormGithub), "href")).toBe(
            VOLUNTEER.github.url,
          );
          const form = await screen.text(testIds.profileForm);
          expect(form, `${viewport}: GitHub figures show read-only`).toContain(
            "42 repositories · 37 public GitHub activities in the last 30 days · TypeScript, Python",
          );
          expect(form).toContain("You change them on GitHub, not here.");
          await page.back();
          await screen.shows(id(testIds.homeHeading), `${viewport}: browser Back returns home`);
          await page.forward();
          await screen.shows(
            id(testIds.profileForm),
            `${viewport}: browser Forward reopens the editor`,
          );

          await page.fill(id(testIds.profileFormSkillInput), "Figma");
          await page.click(id(testIds.profileFormSkillAdd));
          await page.fill(id(testIds.profileFormSkillInput), "  Kotlin  ");
          await page.press(id(testIds.profileFormSkillInput), "Enter");
          await page.click([{ testId: testIds.profileFormSkillRemove, position: 2 }]);
          await page.click([{ testId: testIds.profileFormCause, text: "Housing" }]);
          await page.fill(id(testIds.profileFormHours), "10");
          await page.fill(id(testIds.profileFormBio), "I build booking tools.");
          expect(await screen.text(testIds.profileFormBioCount)).toBe("22 of 500 characters");
          await page.click(id(testIds.profileFormSave));
          await screen.shows(id(testIds.homeBanner), `${viewport}: the save returns home`);
          expect(await screen.text(testIds.homeBanner)).toBe("Your profile is saved.");
          const skills = await screen.text(testIds.profileSkills);
          for (const skill of ["TypeScript", "React", "Accessibility", "Figma", "Kotlin"])
            expect(skills, `${viewport}: the card has ${skill}`).toContain(skill);
          expect(skills, `${viewport}: the removed skill is gone`).not.toContain("Postgres");
          expect(await screen.text(testIds.profileCauses)).toBe(
            "Food security, Housing, Education",
          );
          expect(await screen.text(testIds.profileHours)).toBe("10 hours a week");
          expect(await screen.text(testIds.profileBio)).toBe("I build booking tools.");

          await page.forward();
          await screen.shows(
            id(testIds.profileForm),
            `${viewport}: the save took the editor's place in history, Forward reopens it`,
          );
          expect(await page.value(id(testIds.profileFormHours))).toBe("10");
          await page.back();
          await screen.shows(id(testIds.homeHeading), `${viewport}: Back returns home`);

          await screen.openEditor();
          expect(
            await page.count(id(testIds.profileFormSkill)),
            `${viewport}: reopened with 5 skills`,
          ).toBe(5);
          expect(
            await page.attribute(
              [{ testId: testIds.profileFormSkill, position: 4 }],
              "data-testkey",
            ),
          ).toBe("kotlin");
          expect(await page.value(id(testIds.profileFormHours))).toBe("10");
          expect(await page.value(id(testIds.profileFormBio))).toBe("I build booking tools.");
          expect(
            await page.attribute(
              [{ testId: testIds.profileFormCause, text: "Housing" }, { role: "checkbox" }],
              "aria-checked",
            ),
          ).toBe("true");
        });

        await withHome(ctx, { scenario: "profile", viewport }, async (screen) => {
          const { page } = screen;
          await page.fill(id(testIds.profileFormSkillInput), "typescript");
          await page.click(id(testIds.profileFormSkillAdd));
          expect(
            await screen.text(testIds.profileFormSkillNote),
            `${viewport}: duplicate noted`,
          ).toBe("You already have TypeScript.");
          expect(await page.count(id(testIds.profileFormSkill)), `${viewport}: not added`).toBe(4);

          await page.fill(id(testIds.profileFormHours), "12");
          await page.fill(id(testIds.profileFormSkillInput), "rEaCt");
          await page.click(id(testIds.profileFormSave));
          await screen.shows(
            id(testIds.homeBanner),
            `${viewport}: Save with a duplicate in the field saves`,
          );
          expect(await screen.text(testIds.homeBanner), `${viewport}: the banner names it`).toBe(
            "Profile saved. “React” was already in your skills, so it is listed once.",
          );
          expect(await screen.text(testIds.profileHours), `${viewport}: the rest saved`).toBe(
            "12 hours a week",
          );
          expect(await page.count(id(testIds.profileSkill)), `${viewport}: React once`).toBe(4);
          expect(
            await page.count([{ testId: testIds.profileSkill, text: "React" }]),
            `${viewport}: React is listed once`,
          ).toBe(1);

          await screen.openEditor();
          expect(await page.count(id(testIds.profileFormSkill))).toBe(4);

          for (let left = 4; left > 0; left -= 1)
            await page.click([{ testId: testIds.profileFormSkillRemove, position: 0 }]);
          await page.fill(id(testIds.profileFormHours), "0");
          await page.click(id(testIds.profileFormSave));
          await screen.isFocused(
            id(testIds.profileErrorSummary),
            `${viewport}: the summary takes focus`,
          );
          expect(await screen.text(testIds.profileErrorSummary)).toContain(
            "Fix 2 problems before you save:",
          );
          expect(await page.count(id(testIds.profileErrorLink))).toBe(2);
          await page.click([{ testId: testIds.profileErrorLink, text: "Hours a week" }]);
          await screen.isFocused(
            id(testIds.profileFormHours),
            `${viewport}: the hours link moves focus`,
          );
          await page.click([{ testId: testIds.profileErrorLink, text: "Add at least one skill" }]);
          await screen.isFocused(
            id(testIds.profileFormSkillInput),
            `${viewport}: the skills link moves focus`,
          );
          expect(await page.count(id(testIds.homeHeading)), `${viewport}: nothing saved`).toBe(0);

          await page.fill(id(testIds.profileFormHours), "2.5");
          await page.fill(id(testIds.profileFormSkillInput), "x".repeat(41));
          await page.click(id(testIds.profileFormSave));
          await screen.isFocused(id(testIds.profileErrorSummary), `${viewport}: refused again`);
          const summary = await screen.text(testIds.profileErrorSummary);
          expect(summary).toContain("Skills: Keep each skill to 40 characters.");
          expect(summary).toContain("Hours a week: Enter a whole number of hours from 1 to 40.");
          expect(
            await page.value(id(testIds.profileFormSkillInput)),
            `${viewport}: the long skill stays`,
          ).toBe("x".repeat(41));

          await page.fill(id(testIds.profileFormSkillInput), "Go");
          await page.fill(id(testIds.profileFormHours), "41");
          await page.click(id(testIds.profileFormSave));
          await screen.isFocused(
            id(testIds.profileErrorSummary),
            `${viewport}: 41 hours is refused`,
          );
          expect(await page.count(id(testIds.profileErrorLink))).toBe(1);

          await page.fill(id(testIds.profileFormBio), "b".repeat(510));
          expect(
            (await page.value(id(testIds.profileFormBio))).length,
            `${viewport}: the bio stops at 500`,
          ).toBe(500);
          expect(await screen.text(testIds.profileFormBioCount)).toBe("500 of 500 characters");
          await page.fill(id(testIds.profileFormHours), "40");
          await page.click(id(testIds.profileFormSave));
          await screen.shows(id(testIds.homeBanner), `${viewport}: valid values save`);
          expect(await screen.text(testIds.profileSkills)).toBe("Go");
          expect(await screen.text(testIds.profileHours)).toBe("40 hours a week");
        });
      }
    },
  },
);

async function backOn(screen: HomePage, control: TestId, what: string): Promise<void> {
  await screen.isFocused(id(control), `${what}: focus is back on ${control}`);
  const box = await screen.page.box(id(control));
  const bottom = screen.phone ? 844 : 800;
  expect(
    box && box.y >= 60 && box.y + box.height <= bottom,
    `${what}: ${control} is in view (${box?.y})`,
  ).toBe(true);
}

async function atTop(screen: HomePage, what: string): Promise<void> {
  await screen.isFocused(id(testIds.homeHeading), `${what}: focus is on the Your work heading`);
  const top = await screen.page.box(id(testIds.homeHeading));
  expect(top && top.y > 0 && top.y < 140, `${what}: the page is at its top (${top?.y})`).toBe(true);
}

async function editBio(screen: HomePage): Promise<void> {
  await screen.page.fill(id(testIds.profileFormBio), "A changed bio.");
}

async function asksFirst(screen: HomePage, what: string, says: string): Promise<void> {
  const { page } = screen;
  await screen.shows(id(testIds.profileFormDiscard), `${what}: the discard question opens`);
  expect(await page.attribute(id(testIds.profileFormDiscard), "role")).toBe("alertdialog");
  expect(await page.text(id(testIds.profileFormDiscard))).toContain(
    "Discard your profile changes?",
  );
  expect(await page.text(id(testIds.profileFormDiscard)), `${what}: names the move`).toContain(
    says,
  );
  await screen.isFocused(id(testIds.profileFormDiscardNo), `${what}: Keep editing takes focus`);
  await page.press(id(testIds.profileFormDiscardNo), "Tab");
  await screen.isFocused(id(testIds.profileFormDiscardYes), `${what}: Tab stays in the dialog`);
  await page.press(id(testIds.profileFormDiscardYes), "Shift+Tab");
  await screen.isFocused(
    id(testIds.profileFormDiscardNo),
    `${what}: Shift+Tab stays in the dialog`,
  );
}

async function keepsWithEscapeThenDiscards(
  screen: HomePage,
  trigger: () => Promise<void>,
  what: string,
  says: string,
  lands: TestId,
) {
  const { page } = screen;
  await editBio(screen);
  await trigger();
  await asksFirst(screen, what, says);
  await page.press(id(testIds.profileFormDiscardNo), "Escape");
  await screen.gone(id(testIds.profileFormDiscard), `${what}: Escape keeps editing`);
  expect(await page.value(id(testIds.profileFormBio)), `${what}: the edit is kept`).toBe(
    "A changed bio.",
  );
  await trigger();
  await screen.shows(id(testIds.profileFormDiscard), `${what}: asks again`);
  await page.click(id(testIds.profileFormDiscardNo));
  await screen.gone(id(testIds.profileFormDiscard), `${what}: Keep editing keeps editing`);
  expect(await page.value(id(testIds.profileFormBio))).toBe("A changed bio.");
  await trigger();
  await page.click(id(testIds.profileFormDiscardYes));
  await screen.shows(id(lands), `${what}: Discard completes the move`);
}

atTest(
  "AT-014.15",
  "unsaved profile edits are never dropped without asking, on every way out",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        const ways: [string, (screen: HomePage) => Promise<void>, string, TestId][] = [
          [
            "Cancel",
            (s) => s.page.click(id(testIds.profileFormCancel)),
            "You are leaving your profile.",
            testIds.homeHeading,
          ],
          viewport === "phone"
            ? [
                "the back link",
                (s) => s.page.click(id(testIds.profileBack)),
                "You are leaving your profile.",
                testIds.homeHeading,
              ]
            : [
                "Your work in the top bar",
                (s) => s.page.click(id(testIds.navWork)),
                "You are leaving your profile.",
                testIds.homeHeading,
              ],
          [
            "Account > Sign out",
            async (s) => {
              await s.openAccount();
              await s.page.click(id(testIds.accountSignOut));
            },
            "You are signing out.",
            testIds.signedOutSignIn,
          ],
        ];
        for (const [way, trigger, says, lands] of ways) {
          await withHome(ctx, { scenario: "profile", viewport }, async (screen) => {
            await keepsWithEscapeThenDiscards(
              screen,
              () => trigger(screen),
              `${viewport} ${way}`,
              says,
              lands,
            );
            if (lands === testIds.homeHeading)
              expect(
                await screen.text(testIds.profileBio),
                `${viewport} ${way}: the edit was dropped`,
              ).toBe(VOLUNTEER_PROFILE.bio);
          });
        }

        await withHome(ctx, { scenario: "profile", viewport }, async (screen) => {
          const { page } = screen;
          await editBio(screen);
          const openers: TestId[] = [
            testIds.profileFormCancel,
            screen.phone ? testIds.profileBack : testIds.navWork,
            testIds.headerHome,
          ];
          for (const opener of openers) {
            await page.press(id(opener), "Enter");
            await screen.shows(id(testIds.profileFormDiscard), `${viewport} ${opener}: asks`);
            await page.click(id(testIds.profileFormDiscardNo));
            await screen.gone(id(testIds.profileFormDiscard), `${viewport} ${opener}: kept`);
            await screen.isFocused(id(opener), `${viewport}: Keep editing returns to ${opener}`);
          }
          await screen.openAccount();
          expect(await page.count(id(testIds.accountUnsavedNote))).toBe(1);
          await page.click(id(testIds.accountSignOut));
          await page.click(id(testIds.profileFormDiscardNo));
          await screen.gone(id(testIds.profileFormDiscard), `${viewport} Account: kept`);
          await screen.isFocused(
            id(testIds.accountButton),
            `${viewport}: Keep editing after Account > Sign out returns to the Account button`,
          );
        });

        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          await screen.openEditor();
          await page.click(id(testIds.profileFormCancel));
          await screen.opensPlaceholder(id(testIds.projectOpenPrd), "PRD workspace", viewport);
          await screen.backHome();
          await page.back();
          await screen.shows(id(testIds.profileForm), `${viewport}: Back reopens the editor`);
          await editBio(screen);
          await page.go(2);
          await asksFirst(screen, `${viewport} a jump to the workspace`, "You are leaving");
          await page.click(id(testIds.profileFormDiscardNo));
          await screen.gone(id(testIds.profileFormDiscard), `${viewport}: kept after the jump`);
          expect(await screen.away()).toBe(false);
          expect(await page.value(id(testIds.profileFormBio))).toBe("A changed bio.");
          await page.go(2);
          await screen.shows(id(testIds.profileFormDiscard), `${viewport}: the jump asks again`);
          await page.click(id(testIds.profileFormDiscardYes));
          await screen.leftHome(`${viewport}: Discard completes the jump`);
        });

        if (TIER === "integration")
          await withHome(ctx, { scenario: "prd", viewport, viaSignIn: true }, async (screen) => {
            const { page } = screen;
            await screen.openEditor();
            await editBio(screen);
            await page.go(-2);
            await asksFirst(screen, `${viewport} a jump to the sign-in page`, "You are leaving");
            await page.click(id(testIds.profileFormDiscardNo));
            await screen.gone(id(testIds.profileFormDiscard), `${viewport}: kept after the jump`);
            expect(await screen.away()).toBe(false);
            expect(await page.value(id(testIds.profileFormBio))).toBe("A changed bio.");
            await page.go(-2);
            await screen.shows(id(testIds.profileFormDiscard), `${viewport}: the jump asks again`);
            await page.click(id(testIds.profileFormDiscardYes));
            await screen.gone(id(testIds.profileForm), `${viewport}: Discard completes the jump`);
          });

        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          await screen.openAccount();
          await page.click(id(testIds.accountSignOut));
          await screen.signInAgain();
          await screen.shows(id(testIds.homeHeading), `${viewport}: signed in again`, 10_000);
          await page.back();
          await screen.openEditor();
          await editBio(screen);
          await page.back();
          await asksFirst(screen, `${viewport} Back to the signed-out entry`, "You are leaving");
          await page.click(id(testIds.profileFormDiscardYes));
          await screen.gone(id(testIds.profileFormDiscard), `${viewport}: the question closes`);
          await screen.shows(id(testIds.homeHeading), `${viewport}: signed in, so the home shows`);
          expect(await screen.text(testIds.profileBio)).toBe(VOLUNTEER_PROFILE.bio);
          await page.forward();
          await screen.shows(id(testIds.profileForm), `${viewport}: Forward reopens the editor`);
          await editBio(screen);
          await page.click(id(testIds.profileFormSave));
          await screen.textBecomes(testIds.homeBanner, "Your profile is saved.", `${viewport}`);
          await screen.gone(id(testIds.profileForm), `${viewport}: Save stays on the home`);
          expect(await screen.text(testIds.profileBio)).toBe("A changed bio.");
        });

        const whileSaving: [string, (screen: HomePage) => Promise<void>, TestId][] = [
          ["Cancel", (s) => s.page.click(id(testIds.profileFormCancel)), testIds.homeHeading],
          ["browser Back", (s) => s.page.back(), testIds.homeHeading],
          [
            "Account > Sign out",
            async (s) => {
              await s.openAccount();
              await s.page.click(id(testIds.accountSignOut));
            },
            testIds.signedOutSignIn,
          ],
        ];
        for (const [way, leave, lands] of whileSaving) {
          await withHome(ctx, { scenario: "prd", viewport, pace: "demo" }, async (screen) => {
            const { page } = screen;
            const what = `${viewport} ${way} while saving`;
            await screen.openEditor();
            await editBio(screen);
            const release = await screen.holdSaves();
            await page.click(id(testIds.profileFormSave));
            await page.press(id(testIds.profileFormBio), "x");
            expect(await page.value(id(testIds.profileFormBio)), `${what}: fields locked`).toBe(
              "A changed bio.",
            );
            await leave(screen);
            expect(await page.count(id(testIds.profileFormDiscard)), `${what}: no question`).toBe(
              0,
            );
            await release();
            await screen.shows(id(lands), `${what}: leaves once the save is done`);
            if (lands === testIds.signedOutSignIn) {
              await screen.signInAgain();
              await screen.shows(id(testIds.homeHeading), `${what}: signed in again`, 10_000);
            } else
              expect(await screen.text(testIds.homeBanner), `${what}: says it saved`).toBe(
                "Your profile is saved.",
              );
            await screen.gone(id(testIds.profileForm), `${what}: the editor stays closed`);
            expect(await screen.text(testIds.profileBio), `${what}: the edit is saved`).toBe(
              "A changed bio.",
            );
          });
        }

        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          await screen.openEditor();
          await editBio(screen);
          await page.back();
          await asksFirst(screen, `${viewport} browser Back`, "You are leaving your profile.");
          await page.click(id(testIds.profileFormDiscardNo));
          await screen.gone(id(testIds.profileFormDiscard), `${viewport}: Keep editing after Back`);
          expect(await page.value(id(testIds.profileFormBio))).toBe("A changed bio.");
          await page.back();
          await screen.shows(id(testIds.profileFormDiscard), `${viewport}: Back asks again`);
          await page.click(id(testIds.profileFormDiscardYes));
          await screen.shows(id(testIds.homeHeading), `${viewport}: Back completes after discard`);
          expect(await screen.text(testIds.profileBio)).toBe(VOLUNTEER_PROFILE.bio);
          await page.forward();
          await screen.shows(
            id(testIds.profileForm),
            `${viewport}: Forward after the discard reopens the editor`,
          );
          expect(await page.value(id(testIds.profileFormBio))).toBe(VOLUNTEER_PROFILE.bio);
          await page.back();
          await screen.shows(id(testIds.homeHeading), `${viewport}: Back returns home again`);

          await screen.openEditor();
          await page.back();
          await screen.shows(
            id(testIds.homeHeading),
            `${viewport}: Back with no edits leaves at once`,
          );
          expect(await page.count(id(testIds.profileFormDiscard))).toBe(0);
        });

        await withHome(ctx, { scenario: "profile", viewport }, async (screen) => {
          const { page } = screen;
          await page.click(id(testIds.profileFormCancel));
          await screen.shows(id(testIds.homeHeading), `${viewport}: Cancel leaves the editor`);
          await page.back();
          await screen.shows(id(testIds.profileForm), `${viewport}: Back reopens the editor`);
          await editBio(screen);
          await page.forward();
          await asksFirst(screen, `${viewport} browser Forward`, "You are leaving your profile.");
          await page.click(id(testIds.profileFormDiscardNo));
          await screen.gone(
            id(testIds.profileFormDiscard),
            `${viewport}: Keep editing after Forward`,
          );
          expect(await page.value(id(testIds.profileFormBio))).toBe("A changed bio.");
          await page.forward();
          await screen.shows(id(testIds.profileFormDiscard), `${viewport}: Forward asks again`);
          await page.click(id(testIds.profileFormDiscardYes));
          await screen.shows(
            id(testIds.homeHeading),
            `${viewport}: Forward completes after discard`,
          );
          expect(await screen.text(testIds.profileBio)).toBe(VOLUNTEER_PROFILE.bio);
        });

        await withHome(ctx, { scenario: "profile", viewport }, async (screen) => {
          const { page } = screen;
          await page.click(id(testIds.profileFormCancel));
          await screen.shows(
            id(testIds.homeHeading),
            `${viewport}: no edits, Cancel leaves at once`,
          );
          await screen.openEditor();
          await editBio(screen);
          await page.fill(id(testIds.profileFormBio), VOLUNTEER_PROFILE.bio);
          await page.click([{ testId: testIds.profileFormCause, text: "Health" }]);
          await page.click([{ testId: testIds.profileFormCause, text: "Health" }]);
          if (screen.phone) await page.click(id(testIds.profileBack));
          else await page.click(id(testIds.navWork));
          await screen.shows(id(testIds.homeHeading), `${viewport}: edits put back leave at once`);
          expect(await page.count(id(testIds.profileFormDiscard))).toBe(0);
          await screen.openAccount();
          await page.click(id(testIds.accountSignOut));
          await screen.shows(
            id(testIds.signedOutSignIn),
            `${viewport}: sign out with no edits leaves at once`,
          );
        });
        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          await screen.openEditor();
          await page.click(id(testIds.profileFormCancel));
          await backOn(screen, testIds.profileEdit, `${viewport} Cancel`);

          await screen.openEditor();
          await editBio(screen);
          await page.click(id(testIds.profileFormCancel));
          await page.click(id(testIds.profileFormDiscardYes));
          await backOn(screen, testIds.profileEdit, `${viewport} Discard changes`);

          await screen.openEditor();
          await page.back();
          await backOn(screen, testIds.profileEdit, `${viewport} browser Back`);

          if (screen.phone) {
            await screen.openEditor();
            await page.click(id(testIds.profileBack));
            await backOn(screen, testIds.profileEdit, `${viewport} the back link`);
          }

          await screen.openEditor();
          await editBio(screen);
          await page.click(id(testIds.profileFormSave));
          await screen.textBecomes(testIds.homeBanner, "Your profile is saved.", viewport);
          await backOn(screen, testIds.profileEdit, `${viewport} Save`);

          await screen.openEditor();
          await page.click(id(testIds.headerHome));
          await atTop(screen, `${viewport} the logo`);

          await screen.openAccount();
          await page.click(id(testIds.accountProfile));
          await screen.shows(id(testIds.profileForm), `${viewport}: Account > Your profile`);
          await page.click(id(testIds.profileFormCancel));
          await atTop(screen, `${viewport} Cancel after Account > Your profile`);

          await screen.opensPlaceholder(id(testIds.projectOpenPrd), "PRD workspace", viewport);
          await screen.backHome();
          await backOn(screen, testIds.projectOpenPrd, `${viewport} Back to Your work`);

          await screen.opensPlaceholder(id(testIds.projectUnreadBadge), "PRD workspace", viewport);
          await page.back();
          await screen.shows(id(testIds.homeHeading), `${viewport}: browser Back from outside`);
          await backOn(screen, testIds.projectUnreadBadge, `${viewport} browser Back from outside`);
        });

        await withHome(ctx, { scenario: "new", viewport }, async (screen) => {
          await screen.page.click(id(testIds.homeEmptyEditProfile));
          await screen.shows(id(testIds.profileForm), `${viewport}: Check your profile`);
          await screen.page.click(id(testIds.profileFormCancel));
          await backOn(screen, testIds.homeEmptyEditProfile, `${viewport} Cancel`);
        });
      }
    },
  },
);

atTest(
  "AT-014.16",
  "the Account dialog keeps focus, closes three ways, and signing out and in returns to the home",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withHome(ctx, { scenario: "prd", viewport }, async (screen) => {
          const { page } = screen;
          await screen.openAccount();
          const dialog = await page.text(id(testIds.accountDialog));
          for (const part of [VOLUNTEER.name, VOLUNTEER.email, VOLUNTEER.github.login])
            expect(dialog, `${viewport}: the dialog shows ${part}`).toContain(part);
          for (const control of [testIds.accountProfile, testIds.accountSignOut])
            expect(await page.count(id(control)), `${viewport}: ${control}`).toBe(1);

          await screen.isFocused(
            id(testIds.accountClose),
            `${viewport}: focus starts in the dialog`,
          );
          await page.press(id(testIds.accountClose), "Shift+Tab");
          await screen.isFocused(
            id(testIds.accountSignOut),
            `${viewport}: Shift+Tab wraps to the last control`,
          );
          await page.press(id(testIds.accountSignOut), "Tab");
          await screen.isFocused(
            id(testIds.accountClose),
            `${viewport}: Tab wraps to the first control`,
          );

          await page.press(id(testIds.accountClose), "Escape");
          await screen.gone(id(testIds.accountDialog), `${viewport}: Escape closes it`);
          await screen.isFocused(
            id(testIds.accountButton),
            `${viewport}: focus returns after Escape`,
          );

          await screen.openAccount();
          await page.click(id(testIds.accountClose));
          await screen.gone(id(testIds.accountDialog), `${viewport}: Close closes it`);
          await screen.isFocused(
            id(testIds.accountButton),
            `${viewport}: focus returns after Close`,
          );

          await screen.openAccount();
          await page.click(id(testIds.accountProfile));
          await screen.shows(id(testIds.profileForm), `${viewport}: Your profile opens the editor`);
          await page.click(id(testIds.headerHome));
          await screen.shows(id(testIds.homeHeading), `${viewport}: the logo opens the home`);

          await screen.opensPlaceholder(
            id(testIds.projectNgoAnswersOpen),
            "PRD workspace",
            viewport,
          );
          await screen.readAnswers();
          await screen.backHome();
          const before = await screen.text(testIds.projectNgoQuestionsSummary);
          await screen.openAccount();
          await page.click(id(testIds.accountSignOut));
          await screen.shows(
            id(testIds.signedOutSignIn),
            `${viewport}: Sign out opens the signed-out page`,
          );
          expect(await page.count(id(testIds.accountButton))).toBe(0);
          await screen.signInAgain();
          await screen.shows(
            id(testIds.homeHeading),
            `${viewport}: Sign in returns to the home`,
            10_000,
          );
          expect(
            await screen.text(testIds.projectNgoQuestionsSummary),
            `${viewport}: in the same state`,
          ).toBe(before);
          expect(await page.attribute(id(testIds.projectCard), "data-testkey")).toBe(
            screen.projectId,
          );

          await screen.openEditor();
          await page.click(id(testIds.headerHome));
          await screen.shows(
            id(testIds.homeHeading),
            `${viewport}: the logo returns home from the editor`,
          );
          await page.scrollIntoView(id(testIds.profileEdit));
          await page.click(id(testIds.headerHome));
          await screen.isFocused(
            id(testIds.homeHeading),
            `${viewport}: the logo focuses the heading`,
          );
          const top = await page.box(id(testIds.homeHeading));
          expect(
            top && top.y > 0 && top.y < 140,
            `${viewport}: the logo scrolls to the top (${top?.y})`,
          ).toBe(true);

          if (!screen.phone) {
            expect(await screen.isCurrent(testIds.navWork), "Your work is marked current").toBe(
              "page",
            );
            expect(await screen.isCurrent(testIds.navProfile)).toBeNull();
            await page.click(id(testIds.navProfile));
            await screen.shows(
              id(testIds.profileForm),
              "Your profile in the top bar opens the editor",
            );
            expect(
              await screen.isCurrent(testIds.navProfile),
              "Your profile is marked current",
            ).toBe("page");
            expect(await screen.isCurrent(testIds.navWork)).toBeNull();
            await page.click(id(testIds.navWork));
            await screen.shows(id(testIds.homeHeading), "Your work in the top bar opens the home");
            expect(await screen.isCurrent(testIds.navWork)).toBe("page");
          }
        });
      }
    },
  },
);
