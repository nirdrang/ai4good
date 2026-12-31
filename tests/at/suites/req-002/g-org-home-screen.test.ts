import { expect } from "vitest";
import { eventually, type LocatorStep, type Viewport } from "../../harness/screen.ts";
import {
  ORG_HOME_NAME,
  ORG_HOME_PERSON,
  ORG_HOME_PROFILE,
  ORG_HOME_SECOND_MATCHED,
} from "../../../../design/astra/src/org-home-fixture-data.ts";
import type { OrgHomeScenario } from "../../../../design/astra/src/org-home-givens.ts";
import { atTest, TIER } from "./_bind.ts";
import {
  DRAFT_TITLE,
  IMAGES,
  LOGO_STORED_MAX_BYTES,
  id,
  inCard,
  orgHomeScreens,
  testIds,
  TOUCH,
  answerQuestions,
  signInWithPassword,
  type OrgHomePage,
} from "./_screen.ts";

const withOrgHome = orgHomeScreens();
const SIZES: readonly Viewport[] = ["phone", "desktop"];
const UI = { surface: "ui", timeoutMs: { loop: 120_000, integration: 600_000 } } as const;
const MISSION = "We run a weekly legal advice evening for refugees in Leeds.";
const LONG_NAME = "H".repeat(120);

async function landOnHome(screen: OrgHomePage): Promise<void> {
  await screen.fillProfile({ mission: MISSION, country: "Belgium" });
  await screen.saveAndLand(testIds.homeHeading);
}

atTest(
  "AT-002.32",
  "the first sign-in opens the profile with the name from sign-up, later sign-ins open Your projects",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withOrgHome(ctx, { scenario: "first-sign-in", viewport }, async (screen) => {
          const page = screen.page;
          expect(
            await page.visible(id(testIds.orgProfileForm)),
            `${viewport}: the profile form opens`,
          ).toBe(true);
          expect(
            await page.count(id(testIds.homeHeading)),
            `${viewport}: Your projects waits for the profile`,
          ).toBe(0);
          expect(
            await page.value(id(testIds.orgName)),
            `${viewport}: the name from sign-up is filled in`,
          ).toBe(ORG_HOME_NAME);
          for (const empty of [
            testIds.orgMission,
            testIds.orgCountry,
            testIds.orgWebsite,
            testIds.orgLogoInput,
          ]) {
            expect(await page.value(id(empty)), `${viewport}: ${empty} starts empty`).toBe("");
          }
          const note = await page.text(id(testIds.orgPublicNote));
          for (const field of ["name", "what it does", "country", "website", "logo"]) {
            expect(note, `${viewport}: the public note names the ${field}`).toContain(field);
          }
          expect(note, `${viewport}: the admin's own details stay private`).toContain(
            "Your own name and email stay private",
          );
        });
        await withOrgHome(ctx, { scenario: "home-projects", viewport }, async (screen) => {
          expect(
            await screen.page.visible(id(testIds.homeHeading)),
            `${viewport}: Your projects opens`,
          ).toBe(true);
          expect(
            await screen.page.count(id(testIds.orgProfileForm)),
            `${viewport}: no profile form`,
          ).toBe(0);
        });
      }
    },
  },
);

atTest(
  "AT-002.33",
  "missing, too long or malformed fields stop the save with a focused summary; website and logo are optional",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withOrgHome(ctx, { scenario: "first-sign-in", viewport }, async (screen) => {
          const page = screen.page;
          for (const [field, label] of [
            ["org-name", "Organisation name"],
            ["org-mission", "What your organisation does"],
            ["org-country", "Country"],
          ] as const) {
            expect(
              await page.attribute([{ testId: field }], "aria-required"),
              `${label} is required`,
            ).toBe("true");
          }
          const form = await page.text(id(testIds.orgProfileForm));
          for (const label of [
            "Organisation name (required)",
            "What your organisation does (required)",
            "Country (required)",
          ]) {
            expect(form, `${viewport}: the label reads "${label}"`).toContain(label);
          }
          expect(form, `${viewport}: the name has a live counter`).toContain(
            `${ORG_HOME_NAME.length} of 120 characters`,
          );

          await screen.fillProfile({ name: "   ", mission: "  ", website: "www.bridgelegal" });
          await screen.save();
          await screen.shows(
            id(testIds.orgProfileErrorSummary),
            `${viewport}: the error summary shows`,
          );
          await screen.isFocused(
            id(testIds.orgProfileErrorSummary),
            `${viewport}: the error summary takes focus`,
          );
          const summary = await page.text(id(testIds.orgProfileErrorSummary));
          expect(summary, `${viewport}: four problems are counted`).toContain(
            "There are 4 problems to fix",
          );
          expect(await page.text(id(testIds.orgNameError))).toContain(
            "Add your organisation's name",
          );
          expect(await page.text(id(testIds.orgMissionError))).toContain(
            "Say what your organisation does",
          );
          expect(await page.text(id(testIds.orgCountryError))).toContain("Choose a country");
          expect(await page.text(id(testIds.orgWebsiteError))).toContain("Enter a web address");
          for (const message of [
            "Add your organisation's name.",
            "Say what your organisation does.",
            "Choose a country.",
          ]) {
            expect(summary, `${viewport}: the summary names "${message}"`).toContain(message);
          }

          await page.click([
            { testId: testIds.orgProfileErrorSummary },
            { role: "button", name: "Choose a country." },
          ]);
          await screen.isFocused(
            id(testIds.orgCountry),
            `${viewport}: the summary link moves to the country`,
          );

          await screen.fillProfile({
            name: "N".repeat(121),
            mission: "M".repeat(601),
            website: "harbor kitchen.org",
          });
          await screen.chooseCountry("Belgium");
          await screen.save();
          await screen.isFocused(
            id(testIds.orgProfileErrorSummary),
            `${viewport}: the summary takes focus again`,
          );
          expect(await page.text(id(testIds.orgNameError))).toContain(
            "120 characters or fewer. It has 121.",
          );
          expect(
            await page.text(id(testIds.orgProfileForm)),
            `${viewport}: the name counter follows the typing`,
          ).toContain("121 of 120 characters");
          expect(await page.text(id(testIds.orgMissionError))).toContain(
            "600 characters or fewer. It has 601.",
          );
          expect(await page.text(id(testIds.orgWebsiteError))).toContain("Enter a web address");
          expect(
            await page.count(id(testIds.orgCountryError)),
            `${viewport}: a chosen country is fine`,
          ).toBe(0);
          await new Promise((resolve) => setTimeout(resolve, 900));
          expect(await page.count(id(testIds.homeHeading)), `${viewport}: nothing was saved`).toBe(
            0,
          );

          await screen.fillProfile({ name: ORG_HOME_NAME, mission: MISSION, website: "" });
          await screen.saveAndLand(testIds.homeHeading);
          expect(
            await screen.orgCardText(),
            `${viewport}: no website and no logo still saves`,
          ).toContain(MISSION);
        });
      }

      await withOrgHome(ctx, { scenario: "home-empty", viewport: "desktop" }, async (screen) => {
        for (const website of [
          "harborkitchen.org.uk/about-us",
          "https://harborkitchen.org.uk/?lang=en",
          "harborkitchen.org.uk:8080",
          "кухня-гавань.рф",
          "https://例え.jp/台所",
          "ตัวอย่าง.ไทย/โครงการ",
          "उदाहरण.भारत",
        ]) {
          await screen.openEdit();
          await screen.page.fill(id(testIds.orgWebsite), website);
          await screen.saveAndLand(testIds.profileSavedBanner);
          expect(await screen.orgCardText(), `${website} is accepted and saved`).toContain(website);
        }
        await screen.openEdit();
        await screen.page.fill(id(testIds.orgWebsite), "harborkitchen.org.uk:65536/projects");
        await screen.save();
        await screen.shows(id(testIds.orgWebsiteError), "a port above 65535 is refused");
        expect(await screen.page.text(id(testIds.orgWebsiteError))).toContain(
          "Enter a web address",
        );
      });
    },
  },
);

atTest(
  "AT-002.34",
  "the logo takes a PNG, JPEG or WebP image of any size and shrinks it, a refused image is not added and does not stop the save, and initials stand in",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withOrgHome(ctx, { scenario: "first-sign-in", viewport }, async (screen) => {
          const page = screen.page;
          for (const image of [IMAGES.png, IMAGES.jpeg, IMAGES.webp]) {
            await page.setFiles(id(testIds.orgLogoInput), [image]);
            await screen.shows(id(testIds.orgLogoPreview), `${viewport}: ${image.name} shows`);
            expect(await page.attribute(id(testIds.orgLogoPreview), "src")).toMatch(
              /^data:image\/(?:webp|png);base64,/,
            );
            if (viewport === "desktop") {
              expect(
                await page.text(id(testIds.orgCardPreview)),
                "the card preview shows the logo in place of the initials",
              ).not.toContain("HC");
            }
            await page.click(id(testIds.orgLogoRemove));
            await screen.gone(
              id(testIds.orgLogoPreview),
              `${viewport}: Remove takes ${image.name} away`,
            );
            if (viewport === "desktop") {
              expect(
                await page.text(id(testIds.orgCardPreview)),
                "the initials come back",
              ).toContain("HC");
            }
          }

          await page.setFiles(id(testIds.orgLogoInput), [IMAGES.large]);
          await screen.shows(
            id(testIds.orgLogoPreview),
            `${viewport}: an image over 2 MB is added`,
          );
          const shrunk = (await page.attribute(id(testIds.orgLogoPreview), "src")) ?? "";
          expect(shrunk, `${viewport}: the large image is stored as PNG or WebP`).toMatch(
            /^data:image\/(?:webp|png);base64,/,
          );
          expect(
            Buffer.from(shrunk.slice(shrunk.indexOf(",") + 1), "base64").length,
            `${viewport}: the shrunk logo is under 2 MB`,
          ).toBeLessThan(LOGO_STORED_MAX_BYTES);
          expect(await page.count(id(testIds.orgLogoError)), `${viewport}: no error`).toBe(0);
          await page.click(id(testIds.orgLogoRemove));
          await screen.gone(
            id(testIds.orgLogoPreview),
            `${viewport}: Remove takes the large image away`,
          );

          await page.setFiles(id(testIds.orgLogoInput), [IMAGES.gif]);
          await screen.shows(id(testIds.orgLogoError), `${viewport}: another file type is refused`);
          let error = await page.text(id(testIds.orgLogoError));
          expect(error).toContain("It was not added, so your initials show.");
          expect(
            await page.count(id(testIds.orgLogoPreview)),
            `${viewport}: the initials stay`,
          ).toBe(0);

          await page.setFiles(id(testIds.orgLogoInput), [IMAGES.png]);
          await screen.gone(id(testIds.orgLogoError), `${viewport}: a good image clears the error`);
          const kept = await page.attribute(id(testIds.orgLogoPreview), "src");

          await page.setFiles(id(testIds.orgLogoInput), [IMAGES.gif]);
          await screen.shows(id(testIds.orgLogoError), `${viewport}: another file type is refused`);
          error = await page.text(id(testIds.orgLogoError));
          expect(error).toContain(
            'Choose a PNG, JPEG or WebP image. "harbor-logo.gif" is not one.',
          );
          expect(error).toContain("It was not added, so your current logo stays.");
          expect(
            await page.attribute(id(testIds.orgLogoPreview), "src"),
            `${viewport}: the logo stays`,
          ).toBe(kept);

          await page.setFiles(id(testIds.orgLogoInput), [IMAGES.gifNamedPng]);
          await screen.shows(
            [{ testId: testIds.orgLogoError, text: "not a picture that can be opened" }],
            `${viewport}: a GIF named logo.png is refused`,
          );
          expect(
            await page.attribute(id(testIds.orgLogoPreview), "src"),
            `${viewport}: the renamed GIF is not added`,
          ).toBe(kept);
          await page.setFiles(id(testIds.orgLogoInput), [IMAGES.png]);
          await screen.gone(id(testIds.orgLogoError), `${viewport}: the PNG clears the error`);

          await page.setFiles(id(testIds.orgLogoInput), [IMAGES.notAPicture]);
          await screen.shows(
            [{ testId: testIds.orgLogoError, text: "not a picture that can be opened" }],
            `${viewport}: a file that does not open as a picture is refused`,
          );
          error = await page.text(id(testIds.orgLogoError));
          expect(error).toContain("not a picture that can be opened");
          expect(
            await page.attribute(id(testIds.orgLogoPreview), "src"),
            `${viewport}: no broken image`,
          ).toBe(kept);

          await landOnHome(screen);
          const banner = await page.text(id(testIds.profileSavedBanner));
          expect(banner, `${viewport}: the save went ahead`).toContain(
            "Your organisation profile is saved.",
          );
          expect(banner, `${viewport}: the banner says the last logo was not added`).toContain(
            "The logo you chose last was not added.",
          );
        });
      }

      await withOrgHome(ctx, { scenario: "first-sign-in", viewport: "desktop" }, async (screen) => {
        for (const [name, initials] of [
          ["Harbor Community Kitchen", "HC"],
          ["Кухня Гавань", "КГ"],
          ["مطبخ الميناء", "ما"],
          ["港 キッチン", "港キ"],
          ["हिन्दी सेवा", "हिसे"],
        ] as const) {
          await screen.page.fill(id(testIds.orgName), name);
          expect(
            await screen.page.text(id(testIds.orgCardPreview)),
            `${name} shows ${initials}`,
          ).toContain(initials);
        }
        await screen.page.fill(id(testIds.orgName), "「みんなの台所」");
        expect(
          await screen.page.text(id(testIds.orgCardPreview)),
          "a name in quotes shows the first letter inside them",
        ).toMatch(/^\s*み\s*「みんなの台所」/u);
      });
      await withOrgHome(ctx, { scenario: "first-sign-in", viewport: "phone" }, async (screen) => {
        await screen.fillProfile({ name: "Кухня Гавань" });
        await landOnHome(screen);
        expect(
          await screen.page.text(id(testIds.orgCard)),
          "the phone card shows Cyrillic initials",
        ).toContain("КГ");
      });
    },
  },
);

atTest(
  "AT-002.35",
  "the first save runs once and opens Your projects with the organisation card and an empty project list",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withOrgHome(ctx, { scenario: "first-sign-in", viewport }, async (screen) => {
          const page = screen.page;
          await screen.fillProfile({
            mission: ORG_HOME_PROFILE.mission,
            country: "United Kingdom",
            website: "harborkitchen.org.uk",
          });
          await screen.save();
          expect(
            await page.attribute(id(testIds.orgProfileSave), "aria-disabled"),
            `${viewport}: save is off while saving`,
          ).toBe("true");
          expect(await page.text(id(testIds.orgProfileSave))).toBe("Saving…");
          expect(
            await page.attribute(id(testIds.orgName), "disabled"),
            `${viewport}: fields wait for the save`,
          ).not.toBeNull();
          await screen.shows(id(testIds.homeHeading), `${viewport}: Your projects opens`, 8_000);
          expect(await page.count(id(testIds.profileSavedBanner)), `${viewport}: one banner`).toBe(
            1,
          );
          expect(await page.text(id(testIds.profileSavedBanner))).toContain(
            "Your organisation profile is saved.",
          );
          const card = await screen.orgCardText();
          for (const value of [
            ORG_HOME_NAME,
            ORG_HOME_PROFILE.mission,
            "United Kingdom",
            "harborkitchen.org.uk",
          ]) {
            expect(card, `${viewport}: the card shows ${value}`).toContain(value);
          }
          if (screen.phone) {
            const details = await page.text(id(testIds.orgDetails));
            for (const value of [
              ORG_HOME_PROFILE.mission,
              "United Kingdom",
              "harborkitchen.org.uk",
            ]) {
              expect(details, `phone: ${value} sits inside the details`).toContain(value);
            }
          }
          expect(await page.text(id(testIds.orgVetting))).toBe("Not vetted yet");
          expect(card, `${viewport}: vetting is not a call`).not.toMatch(/\bcall/i);
          expect(card, `${viewport}: the not-vetted line says what vetting checks`).toContain(
            "registration details",
          );
          expect(
            await page.visible(id(testIds.projectsEmpty)),
            `${viewport}: the empty list shows`,
          ).toBe(true);
          expect(
            await page.text([
              { testId: testIds.projectsEmpty },
              { testId: testIds.projectsStartButton },
            ]),
          ).toBe("Start your first project");
        });
        await withOrgHome(ctx, { scenario: "home-vetted", viewport }, async (screen) => {
          expect(
            await screen.page.text(id(testIds.orgVetting)),
            `${viewport}: the label is exact`,
          ).toBe("Vetted by ai4good");
          if (screen.phone) {
            expect(
              await screen.page.text(id(testIds.orgCard)),
              "phone: the vetted line shows outside the closed panel",
            ).toContain("registration details");
            await screen.openOrgDetails();
            expect(
              await screen.page.text(id(testIds.orgDetails)),
              "phone: the vetted line is not repeated inside the panel",
            ).not.toContain("registration details");
          }
          expect(
            await screen.orgCardText(),
            `${viewport}: the vetted line names no call`,
          ).not.toMatch(/\bcall/i);
        });
      }
    },
  },
);

atTest(
  "AT-002.36",
  "editing the profile saves back to where it started and cancelling a change asks first",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withOrgHome(ctx, { scenario: "home-projects", viewport }, async (screen) => {
          const page = screen.page;
          await screen.openEdit();
          expect(await page.value(id(testIds.orgName))).toBe(ORG_HOME_NAME);
          expect(await page.value(id(testIds.orgMission))).toBe(ORG_HOME_PROFILE.mission);
          expect(await page.value(id(testIds.orgCountry))).toBe("United Kingdom");
          expect(await page.value(id(testIds.orgWebsite))).toBe("harborkitchen.org.uk");

          await page.click(id(testIds.orgProfileCancel));
          await screen.shows(
            id(testIds.homeHeading),
            `${viewport}: cancel without a change leaves at once`,
          );
          expect(await page.count(id(testIds.orgProfileCancelConfirm))).toBe(0);

          await screen.openEdit();
          await page.fill(id(testIds.orgMission), MISSION);
          await page.click(id(testIds.orgProfileCancel));
          await screen.shows(
            id(testIds.orgProfileCancelConfirm),
            `${viewport}: cancel after a change asks first`,
          );
          await screen.isFocused(
            id(testIds.orgProfileCancelNo),
            `${viewport}: focus starts on Keep editing`,
          );
          expect(
            await page.count(id(testIds.orgProfileSave)),
            `${viewport}: save hides while asking`,
          ).toBe(0);
          await page.press(id(testIds.orgProfileCancelNo), "Shift+Tab");
          await screen.gone(
            id(testIds.orgProfileCancelConfirm),
            `${viewport}: Shift+Tab out of the question keeps editing`,
          );
          expect(await page.count(id(testIds.orgProfileSave))).toBe(1);
          await page.click(id(testIds.orgProfileCancel));
          await screen.shows(id(testIds.orgProfileCancelConfirm), `${viewport}: asks again`);
          await page.press(id(testIds.orgProfileCancelNo), "Tab");
          await page.press(id(testIds.orgProfileCancelYes), "Tab");
          await screen.gone(
            id(testIds.orgProfileCancelConfirm),
            `${viewport}: Tab out of the question keeps editing`,
          );
          expect(await page.count(id(testIds.orgProfileSave))).toBe(1);
          expect(await page.value(id(testIds.orgMission))).toBe(MISSION);
          await page.click(id(testIds.orgProfileCancel));
          await screen.shows(id(testIds.orgProfileCancelConfirm), `${viewport}: asks once more`);
          await page.click(id(testIds.orgProfileCancelNo));
          await screen.gone(
            id(testIds.orgProfileCancelConfirm),
            `${viewport}: Keep editing closes the question`,
          );
          await screen.isFocused(
            id(testIds.orgProfileCancel),
            `${viewport}: focus returns to Cancel`,
          );
          expect(await page.value(id(testIds.orgMission)), `${viewport}: the change is kept`).toBe(
            MISSION,
          );
          expect(await page.count(id(testIds.orgProfileSave))).toBe(1);

          if (screen.phone) {
            await page.click(id(testIds.headerBack));
            await screen.shows(
              id(testIds.orgProfileCancelConfirm),
              "phone: Back after a change asks first",
            );
            await screen.isFocused(
              id(testIds.orgProfileCancelNo),
              "phone: focus starts on Keep editing",
            );
            await page.click(id(testIds.orgProfileCancelNo));
            await screen.isFocused(id(testIds.headerBack), "phone: focus returns to Back");
          } else {
            await page.click(id(testIds.orgProfileBack));
            await screen.shows(
              id(testIds.orgProfileCancelConfirm),
              "desktop: Back after a change asks first",
            );
            await screen.isFocused(
              id(testIds.orgProfileCancelNo),
              "desktop: focus starts on Keep editing",
            );
            await page.click(id(testIds.orgProfileCancelNo));
            await screen.isFocused(id(testIds.orgProfileBack), "desktop: focus returns to Back");
          }

          await page.click(id(testIds.orgProfileCancel));
          await page.click(id(testIds.orgProfileCancelYes));
          await screen.shows(id(testIds.homeHeading), `${viewport}: Discard changes leaves`);
          let card = await screen.orgCardText();
          expect(card, `${viewport}: nothing was saved`).toContain(ORG_HOME_PROFILE.mission);
          expect(card).not.toContain(MISSION);

          await screen.openEdit();
          await page.fill(id(testIds.orgMission), MISSION);
          await screen.saveAndLand(testIds.homeHeading);
          expect(await page.text(id(testIds.profileSavedBanner))).toContain(
            "Profile changes saved.",
          );
          card = await screen.orgCardText();
          expect(card, `${viewport}: the saved change shows on the card`).toContain(MISSION);

          if (TIER === "integration") {
            await screen.openAccount();
            await page.click(id(testIds.accountOrgProfile));
            await screen.shows(
              id(testIds.orgProfileForm),
              `${viewport}: the Account dialog opens the profile`,
            );
            expect(
              await page.value(id(testIds.orgMission)),
              `${viewport}: the form holds the saved values`,
            ).toBe(MISSION);
            await page.fill(id(testIds.orgWebsite), "harborkitchen.org.uk/volunteer");
            await screen.saveAndLand(testIds.homeHeading);
            expect(
              await page.text(id(testIds.profileSavedBanner)),
              `${viewport}: Your projects confirms`,
            ).toContain("Profile changes saved.");
            expect(await screen.orgCardText()).toContain("harborkitchen.org.uk/volunteer");
          } else {
            await page.click(inCard("Volunteer scheduling", testIds.projectContinueDiscovery));
            await screen.shows(id(testIds.nextScreen), `${viewport}: another screen opens`);
            await screen.openAccount();
            await page.click(id(testIds.accountOrgProfile));
            await screen.shows(
              id(testIds.orgProfileForm),
              `${viewport}: the Account dialog opens the profile`,
            );
            expect(
              await page.value(id(testIds.orgMission)),
              `${viewport}: the form holds the saved values`,
            ).toBe(MISSION);
            await page.fill(id(testIds.orgWebsite), "harborkitchen.org.uk/volunteer");
            await screen.saveAndLand(testIds.nextScreen);
            expect(
              await page.text(id(testIds.profileSavedBanner)),
              `${viewport}: the other screen confirms`,
            ).toContain("Profile changes saved.");
            expect(await page.text(id(testIds.nextScreen))).toContain(
              "The planning chat: Volunteer scheduling",
            );
          }
        });
      }
    },
  },
);

const MEAL_COUNTS = "Weekly meal counts report";
const ORDER = ["Volunteer scheduling", DRAFT_TITLE, MEAL_COUNTS, "Client case notes"] as const;
const STAGES: Record<
  (typeof ORDER)[number],
  { stage: string; action: (typeof testIds)[keyof typeof testIds] }
> = {
  "Volunteer scheduling": {
    stage: "Planning chat in progress",
    action: testIds.projectContinueDiscovery,
  },
  [DRAFT_TITLE]: { stage: "Draft · private", action: testIds.projectDraftContinue },
  "Weekly meal counts report": {
    stage: "Brief ready for review",
    action: testIds.projectReadBrief,
  },
  "Client case notes": { stage: "Not a fit", action: testIds.projectReadChat },
};
type BriefCard = {
  stage: string;
  line: string;
  action: (typeof testIds)[keyof typeof testIds];
  button: string;
  opens: string;
  when?: string;
  also?: (typeof testIds)[keyof typeof testIds];
};
const READ_BRIEF = {
  stage: "Brief ready for review",
  action: testIds.projectReadBrief,
  button: "Read the brief",
  opens: "The brief",
};
const CONTINUE_CHAT = {
  action: testIds.projectContinueDiscovery,
  button: "Continue the planning chat",
  opens: "The planning chat",
};
const OPEN_PAGE = {
  action: testIds.projectOpenPage,
  button: "Open the project page",
  opens: "The project page",
};
const ANSWER = { action: testIds.projectAnswerQuestions, opens: "The requirements" };
const BRIEF_CARD: Record<Exclude<OrgHomeScenario, "first-sign-in" | "home-empty">, BriefCard> = {
  "home-projects": {
    ...READ_BRIEF,
    line: "Nothing to do now. ai4good checks your organisation's registration details first. We will email you when you are vetted. Then you can publish the brief.",
  },
  "home-vetted": {
    ...READ_BRIEF,
    line: "Next: publish your brief. Press Read the brief, then Find a volunteer. Volunteers can read the brief after you publish it.",
  },
  "home-published": {
    ...READ_BRIEF,
    line: "Nothing to do now. We email you when a volunteer accepts.",
  },
  "home-published-changed": {
    ...CONTINUE_CHAT,
    stage: "Planning chat in progress",
    line: "Next: finish the planning chat again. You changed your brief after you published it. Volunteers still read the version you published, and ai4good cannot invite a volunteer until you finish.",
  },
  "home-matched": {
    ...OPEN_PAGE,
    stage: "Writing the requirements",
    line: "Nothing to do now. Maya accepted your project. Next, Maya writes the requirements, the list of what the tool must do.",
  },
  "home-matched-handle": {
    ...OPEN_PAGE,
    stage: "Writing the requirements",
    line: "Nothing to do now. meal-helper accepted your project. Next, meal-helper writes the requirements, the list of what the tool must do.",
  },
  "home-matched-unpublished": {
    ...OPEN_PAGE,
    stage: "Writing the requirements",
    line: "Nothing to do now. Maya accepted your project. Next, Maya writes the requirements, the list of what the tool must do.",
    also: testIds.projectReadBrief,
  },
  "home-matched-changed": {
    ...CONTINUE_CHAT,
    stage: "Writing the requirements",
    line: "Next: finish the planning chat again. You changed your brief. Finish before Maya starts the requirements, or your change is left out of them.",
    when: "Public card posted",
  },
  "home-requirements": {
    ...OPEN_PAGE,
    stage: "Writing the requirements",
    line: "Nothing to do now. Maya is writing the requirements, the list of what the tool must do. No question waits for your answer.",
  },
  "home-requirements-waiting": {
    ...ANSWER,
    stage: "Writing the requirements",
    line: "Next: answer Maya. 2 questions wait for your answer in the requirements.",
    button: "Answer Maya's 2 questions",
  },
  "home-requirements-unnamed": {
    ...ANSWER,
    stage: "Writing the requirements",
    line: "Next: answer the volunteer. 1 question waits for your answer in the requirements.",
    button: "Answer the volunteer's 1 question",
  },
  "home-screens": {
    ...OPEN_PAGE,
    stage: "Designing the screens",
    line: "Nothing to do now. Maya finished the requirements, the list of what the tool must do. Next, Maya designs the screens of your tool.",
  },
};
const BRIEF_SCENARIOS = Object.keys(BRIEF_CARD) as (keyof typeof BRIEF_CARD)[];
const ACTIONS = [
  ...Object.values(STAGES).map((item) => item.action),
  testIds.projectOpenPage,
  testIds.projectAnswerQuestions,
];
const UUID = "[0-9a-f-]{36}";
const PUBLIC_LIST = new RegExp(`/projects/${UUID}\\?view=list$`);
const DISCOVERY = `/discovery/${UUID}/${UUID}`;
const REAL_TARGETS: Record<string, { what: string; url: RegExp; shows: LocatorStep[] | null }> = {
  [testIds.projectReadBrief]: {
    what: "the brief",
    url: new RegExp(`${DISCOVERY}#review$`),
    shows: null,
  },
  [testIds.projectReadChat]: {
    what: "the past planning chat",
    url: new RegExp(`${DISCOVERY}$`),
    shows: null,
  },
  [testIds.projectContinueDiscovery]: {
    what: "the planning chat",
    url: new RegExp(`${DISCOVERY}$`),
    shows: null,
  },
  [testIds.projectOpenPage]: {
    what: "the project page",
    url: new RegExp(`/projects/${UUID}/${UUID}$`),
    shows: [{ testId: "project-title", text: MEAL_COUNTS }],
  },
  [testIds.projectAnswerQuestions]: {
    what: "the requirements",
    url: new RegExp(`/prd/${UUID}/${UUID}$`),
    shows: null,
  },
  [testIds.projectDraftContinue]: {
    what: "the request form with the saved draft",
    url: new RegExp(`/projects/${UUID}\\?view=form$`),
    shows: [{ testId: "project-title-input" }],
  },
  [testIds.projectCardLink]: {
    what: "the public project list",
    url: PUBLIC_LIST,
    shows: [{ testId: "public-intake-card" }],
  },
};

async function opensAndReturns(
  screen: OrgHomePage,
  title: string,
  action: (typeof testIds)[keyof typeof testIds],
  opens?: string,
): Promise<void> {
  const page = screen.page;
  const button = inCard(title, action);
  await page.scrollIntoView(button);
  const before = await page.box(button);
  await page.click(button);
  if (TIER === "integration") {
    const target = REAL_TARGETS[action];
    await eventually(
      `${screen.viewport}: ${title} opens ${target.what}`,
      () => page.url(),
      (url) => target.url.test(url),
    );
    await screen.gone(id(testIds.homeHeading), `${screen.viewport}: Your projects is left`);
    if (target.shows)
      await screen.shows(target.shows, `${screen.viewport}: ${target.what} shows`, 15_000);
    if (action === testIds.projectDraftContinue)
      expect(
        await page.value([{ testId: "project-title-input" }]),
        `${screen.viewport}: the form continues the saved draft`,
      ).toBe(DRAFT_TITLE);
    await page.back();
  } else {
    await screen.shows(
      id(testIds.nextScreen),
      `${screen.viewport}: ${title} opens its next screen`,
    );
    if (opens) expect(await page.text(id(testIds.nextScreen))).toContain(`${opens}: ${title}`);
    await page.click(screen.phone ? id(testIds.headerBack) : id(testIds.nextScreenBack));
  }
  await screen.shows(id(testIds.homeHeading), `${screen.viewport}: back returns to Your projects`);
  await screen.isFocused(button, `${screen.viewport}: focus returns to ${action} of ${title}`);
  const after = await page.box(button);
  expect(
    Math.abs((after?.y ?? -1) - (before?.y ?? 0)),
    `${screen.viewport}: the same scroll position`,
  ).toBeLessThanOrEqual(1);
}

atTest(
  "AT-002.37",
  "Your projects shows each project with its stage and one next action and keeps the place on return",
  UI,
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withOrgHome(ctx, { scenario: "home-projects", viewport }, async (screen) => {
          const page = screen.page;
          expect(
            await page.count(id(testIds.projectDraftCard)),
            `${viewport}: one draft card`,
          ).toBe(1);
          expect(
            await page.count(id(testIds.projectCard)),
            `${viewport}: three project cards`,
          ).toBe(3);
          const titles: string[] = [];
          for (let position = 0; position < ORDER.length; position += 1) {
            titles.push(await page.text([{ role: "article", position }, { role: "heading" }]));
          }
          expect(titles, `${viewport}: projects that need the admin come first`).toEqual([
            ...ORDER,
          ]);
          for (const title of ORDER) {
            const { stage, action } = STAGES[title];
            expect(await page.text(inCard(title, testIds.projectStage)), `${title} stage`).toBe(
              stage,
            );
            for (const other of ACTIONS) {
              expect(
                await page.count(inCard(title, other)),
                `${title} has ${other === action ? "its" : "no"} ${other}`,
              ).toBe(other === action ? 1 : 0);
            }
          }
          await page.click([
            { testId: testIds.projectDecline },
            { text: "Why it was declined and what to try next" },
          ]);
          const decline = await page.text(id(testIds.projectDecline));
          expect(decline).toContain("Why: a case-notes system holds sensitive records");
          expect(decline).toContain("What could fit: a simple form that books first appointments");

          for (const [title, action] of [
            ["Weekly meal counts report", testIds.projectReadBrief],
            ["Client case notes", testIds.projectReadChat],
            ["Volunteer scheduling", testIds.projectCardLink],
            ...(TIER === "integration"
              ? ([[DRAFT_TITLE, testIds.projectDraftContinue]] as const)
              : []),
          ] as const) {
            await opensAndReturns(screen, title, action);
          }
          expect(
            await page.attribute(id(testIds.projectDecline), "open"),
            `${viewport}: the reason stays open`,
          ).not.toBeNull();
        });
      }
      for (const scenario of BRIEF_SCENARIOS) {
        await withOrgHome(ctx, { scenario, viewport: "phone" }, async (screen) => {
          const page = screen.page;
          const { stage, line, action, button, opens, when, also } = BRIEF_CARD[scenario];
          expect
            .soft(
              await page.text(inCard(MEAL_COUNTS, testIds.projectStage)),
              `${scenario}: the card names the stage`,
            )
            .toBe(stage);
          expect
            .soft(
              await page.text([{ testId: testIds.projectCard, text: MEAL_COUNTS }]),
              `${scenario}: the card says what is true now and what comes next`,
            )
            .toContain(line);
          if (when) {
            const card = await page.text([{ testId: testIds.projectCard, text: MEAL_COUNTS }]);
            expect.soft(card, `${scenario}: the date above the line`).toContain(when);
            expect.soft(card, `${scenario}: no finished chat`).not.toContain("chat finished");
          }
          const shown: string[] = [];
          for (const other of ACTIONS)
            if ((await page.count(inCard(MEAL_COUNTS, other))) > 0) shown.push(other);
          expect
            .soft(shown, `${scenario}: the card has its next action`)
            .toEqual(ACTIONS.filter((item) => item === action || item === also));
          if (!shown.includes(action)) return;
          expect
            .soft(await page.text(inCard(MEAL_COUNTS, action)), `${scenario}: the button`)
            .toBe(button);
          await opensAndReturns(screen, MEAL_COUNTS, action, opens);
          if (also) await opensAndReturns(screen, MEAL_COUNTS, also);
        });
      }
      const quiet = ORG_HOME_SECOND_MATCHED.title;
      for (const [scenario, order] of [
        ["home-requirements-waiting", [MEAL_COUNTS, DRAFT_TITLE, quiet]],
        ["home-vetted", [DRAFT_TITLE, MEAL_COUNTS, quiet]],
      ] as const) {
        await withOrgHome(ctx, { scenario, viewport: "phone" }, async (screen) => {
          const titles: string[] = [];
          await screen.everyRole("article", async ([article]) => {
            titles.push(await screen.page.text([article!, { role: "heading" }]));
          });
          expect
            .soft(
              titles.filter((title) => (order as readonly string[]).includes(title)),
              `${scenario}: a project that needs the admin comes before one that needs nothing`,
            )
            .toEqual([...order]);
        });
      }
      if (TIER === "integration")
        await withOrgHome(
          ctx,
          { scenario: "home-requirements-waiting", viewport: "phone" },
          async (screen) => {
            await screen.page.click(inCard(MEAL_COUNTS, testIds.projectAnswerQuestions));
            const url = await eventually(
              "the requirements open",
              () => screen.page.url(),
              (at) => REAL_TARGETS[testIds.projectAnswerQuestions].url.test(at),
            );
            await screen.gone(id(testIds.homeHeading), "Your projects is left");
            await answerQuestions(url.split("/").at(-1)!);
            await screen.page.back();
            await screen.shows(
              inCard(MEAL_COUNTS, testIds.projectOpenPage),
              "no question waits any more",
              15_000,
            );
            await screen.isFocused(
              inCard(MEAL_COUNTS, testIds.projectOpenPage),
              "with every question answered, focus moves to the button that replaced it",
            );
          },
        );
    },
  },
);

async function controlsReachable(screen: OrgHomePage, where: string): Promise<void> {
  for (const role of ["button", "textbox", "combobox", "link"]) {
    await screen.everyRole(role, async (chain, index) => {
      const testId = await screen.page.attribute(chain, "data-testid");
      if (testId === testIds.orgLogoInput || !(await screen.page.visible(chain))) return;
      const box = await screen.page.box(chain);
      expect(
        box?.height ?? 0,
        `${where}: ${role} ${testId ?? index} is at least ${TOUCH} px high`,
      ).toBeGreaterThanOrEqual(TOUCH);
      await screen.withinWidth(chain, `${where}: ${role} ${testId ?? index}`);
    });
  }
  for (const testId of [testIds.orgLogoChoose, testIds.orgDetails]) {
    if ((await screen.page.count(id(testId))) === 0) continue;
    const box = await screen.page.box(
      testId === testIds.orgDetails ? [{ testId }, { text: "Organisation profile" }] : id(testId),
    );
    expect(
      box?.height ?? 0,
      `${where}: ${testId} is at least ${TOUCH} px high`,
    ).toBeGreaterThanOrEqual(TOUCH);
  }
  await screen.everyRole("heading", (chain) => screen.withinWidth(chain, `${where}: a heading`));
  await screen.withinWidth(id(testIds.accountButton), `${where}: Account`);
}

atTest("AT-002.39", "phone sizes, the Account dialog keyboard and signing out", UI, {
  default: async (ctx) => {
    await withOrgHome(ctx, { scenario: "first-sign-in", viewport: "phone" }, async (screen) => {
      await controlsReachable(screen, "the profile form");
      await screen.save();
      await screen.isFocused(id(testIds.orgProfileErrorSummary), "the summary shows");
      await controlsReachable(screen, "the profile form with errors");
      await screen.fillProfile({ name: LONG_NAME });
      await landOnHome(screen);
      await screen.openOrgDetails();
      await controlsReachable(screen, "Your projects with a 120-character name");
      await screen.withinWidth(id(testIds.orgCard), "the organisation card");
    });
    await withOrgHome(ctx, { scenario: "home-projects", viewport: "phone" }, async (screen) => {
      await screen.openOrgDetails();
      await controlsReachable(screen, "Your projects with four projects");
      await screen.page.click(id(testIds.projectDraftDiscard));
      await screen.shows(id(testIds.projectDraftDiscardConfirm), "the discard question shows");
      await controlsReachable(screen, "the discard question");
    });

    for (const viewport of SIZES) {
      await withOrgHome(ctx, { scenario: "home-projects", viewport }, async (screen) => {
        const page = screen.page;
        await screen.openAccount();
        await screen.isFocused(
          id(testIds.accountClose),
          `${viewport}: focus moves into the dialog`,
        );
        const dialog = await page.text(id(testIds.accountDialog));
        for (const value of [
          ORG_HOME_PERSON.name,
          ORG_HOME_PERSON.email,
          `${ORG_HOME_NAME} · Admin`,
        ]) {
          expect(dialog, `${viewport}: the dialog shows ${value}`).toContain(value);
        }
        expect(dialog, `${viewport}: Settings links to no other screen`).not.toContain(
          "Public projects",
        );
        await page.press(id(testIds.accountSignOut), "Tab");
        await screen.isFocused(id(testIds.accountClose), `${viewport}: Tab wraps to Back`);
        await page.press(id(testIds.accountClose), "Shift+Tab");
        await screen.isFocused(
          id(testIds.accountSignOut),
          `${viewport}: Shift+Tab wraps to Sign out`,
        );
        await page.click([{ testId: testIds.accountDialog }, { text: ORG_HOME_PERSON.email }]);
        await page.press(
          [{ testId: testIds.accountDialog }, { text: ORG_HOME_PERSON.email }],
          "Shift+Tab",
        );
        expect(
          await page.count(id(testIds.accountDialog)),
          `${viewport}: the dialog stays open`,
        ).toBe(1);
        expect(
          (await page.focused(id(testIds.accountClose))) ||
            (await page.focused(id(testIds.accountSignOut))) ||
            (await page.focused(id(testIds.accountOrgProfile))) ||
            (await page.focused(id(testIds.navPublicList))) ||
            (await page.focused(id(testIds.accountDialog))),
          `${viewport}: Shift+Tab after a click on the text stays inside`,
        ).toBe(true);
        await page.press(id(testIds.accountSignOut), "Escape");
        await screen.gone(id(testIds.accountDialog), `${viewport}: Escape closes the dialog`);
        await screen.isFocused(
          id(testIds.accountButton),
          `${viewport}: focus returns to Account after Escape`,
        );
        await screen.openAccount();
        await page.click(id(testIds.accountClose));
        await screen.gone(id(testIds.accountDialog), `${viewport}: Back closes the dialog`);
        await screen.isFocused(
          id(testIds.accountButton),
          `${viewport}: focus returns to Account after Back`,
        );
        if (screen.phone) {
          await page.click(id(testIds.navPublicList));
          if (TIER === "integration") {
            await eventually(
              "phone: Public projects opens the public list",
              () => page.url(),
              (url) => PUBLIC_LIST.test(url),
            );
            await screen.gone(id(testIds.homeHeading), "phone: Your projects is left");
            await screen.shows(
              [{ testId: "public-intake-card" }],
              "phone: the public list shows",
              15_000,
            );
            await page.back();
            await screen.shows(id(testIds.homeHeading), "phone: back returns to Your projects");
          } else {
            expect(
              await page.text(id(testIds.nextScreen)),
              "phone: Public projects opens",
            ).toContain("The public project list");
            await page.click(id(testIds.headerBack));
          }
          await screen.isFocused(
            id(testIds.navPublicList),
            "phone: back returns to Public projects",
          );
        }

        await screen.openEdit();
        await page.fill(id(testIds.orgName), "Harbor Kitchen Collective");
        await screen.openAccount();
        await screen.isFocused(
          id(testIds.accountClose),
          `${viewport}: with unsaved changes focus starts on Close`,
        );
        expect(await page.text(id(testIds.accountClose))).toBe("Keep editing");
        expect(await page.text(id(testIds.accountSignOut))).toBe("Discard changes and sign out");
        expect(await page.text(id(testIds.accountUnsavedNote))).toContain(
          "discards the changes you have not saved",
        );
        await page.click(id(testIds.accountSignOut));
        await screen.shows(id(testIds.signedOutSignIn), `${viewport}: the screen is signed out`);
        expect(
          await page.count([{ text: ORG_HOME_NAME, exact: false }]),
          `${viewport}: no organisation name`,
        ).toBe(0);
        expect(await page.count([{ text: "Harbor Kitchen Collective", exact: false }])).toBe(0);
        await page.click(id(testIds.signedOutSignIn));
        if (TIER === "integration") await signInWithPassword(screen);
        await screen.shows(
          id(testIds.homeHeading),
          `${viewport}: signing in again opens Your projects`,
        );
        expect(await screen.orgCardText(), `${viewport}: the unsaved name was dropped`).toContain(
          ORG_HOME_NAME,
        );
      });
      await withOrgHome(ctx, { scenario: "first-sign-in", viewport }, async (screen) => {
        const page = screen.page;
        await screen.openAccount();
        await screen.isFocused(
          id(testIds.accountClose),
          `${viewport}: during the first sign-in focus starts on Close`,
        );
        expect(await page.text(id(testIds.accountClose))).toBe("Back");
        await page.click(id(testIds.accountClose));
        await screen.gone(id(testIds.accountDialog), `${viewport}: Back closes the dialog`);
        await page.fill(id(testIds.orgMission), MISSION);
        await screen.openAccount();
        await screen.isFocused(
          id(testIds.accountClose),
          `${viewport}: with an unfinished profile typed in, focus starts on Close`,
        );
        expect(await page.text(id(testIds.accountClose))).toBe("Keep editing");
        expect(await page.text(id(testIds.accountSignOut))).toBe("Discard changes and sign out");
        expect(await page.text(id(testIds.accountUnsavedNote))).toContain(
          "discards the changes you have not saved",
        );
        await page.click(id(testIds.accountSignOut));
        await screen.shows(
          id(testIds.signedOutSignIn),
          `${viewport}: signed out before the profile is finished`,
        );
        await screen.shows(
          [{ text: "finish your organisation profile", exact: false }],
          `${viewport}: the signed-out screen speaks of finishing the profile`,
        );
        await page.click(id(testIds.signedOutSignIn));
        if (TIER === "integration") await signInWithPassword(screen);
        await screen.shows(
          id(testIds.orgProfileForm),
          `${viewport}: signing in opens the profile page again`,
        );
        expect(
          await page.value(id(testIds.orgMission)),
          `${viewport}: the typing was dropped`,
        ).toBe("");
      });
    }
  },
});
