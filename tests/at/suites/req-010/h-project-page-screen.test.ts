import { expect } from "vitest";
import type { LocatorStep, Viewport } from "../../harness/screen.ts";
import { TIER } from "../../harness/registry.ts";
import {
  PROJECT_PAGE_AS_OF,
  PROJECT_PAGE_FILES,
  PROJECT_PAGE_IDENTITY,
  PROJECT_PAGE_REQUIREMENTS,
} from "../../../../design/astra/src/project-page-fixture-data.ts";
import {
  PROJECT_PAGE_GIVEN,
  PROJECT_PAGE_SCENARIOS,
  type ProjectPageGiven,
  type ProjectPageScenario,
} from "../../../../design/astra/src/project-page-givens.ts";
import { atTest } from "./_bind.ts";
import { DECLINE_REASON } from "./_page-seed.ts";
import { id, projectPageScreens, testIds, TOUCH, type ProjectPage } from "./_screen.ts";

const withPage = projectPageScreens();
const SIZES: readonly Viewport[] = ["phone", "desktop"];
const UI = { surface: "ui", timeoutMs: { loop: 180_000, integration: 300_000 } } as const;
const PARTICIPANTS: readonly ProjectPageScenario[] = ["ngo-prd", "volunteer-prd"];
const ALL_PARTICIPANTS: readonly ProjectPageScenario[] = [
  "ngo-prd",
  "ngo-prd-caught-up",
  "ngo-design",
  "ngo-design-caught-up",
  "ngo-looking",
  "ngo-chat-running",
  "ngo-brief-confirmed",
  "ngo-brief-unvetted",
  "ngo-declined",
  "volunteer-prd",
  "volunteer-design",
];
const OUTSIDERS: readonly ProjectPageScenario[] = [
  "public-prd",
  "public-design",
  "no-role-design",
  "other-ngo-design",
  "unassigned-volunteer-design",
];
const DESIGN_VIEWERS: readonly ProjectPageScenario[] = [
  "ngo-design",
  "volunteer-design",
  "public-design",
  "no-role-design",
  "other-ngo-design",
  "unassigned-volunteer-design",
  "platform-admin-design",
];
const PUBLIC_SCENARIOS = PROJECT_PAGE_SCENARIOS.filter(
  (scenario) => PROJECT_PAGE_GIVEN[scenario].who === "public",
);
const publicFacts = (given: ProjectPageGiven) =>
  JSON.stringify([
    given.stage,
    given.changeAsked,
    given.matchedBeforePublishing,
    given.unvetted,
    given.publishedBeforeDecline,
  ]);
const publicOf = (scenario: ProjectPageScenario): ProjectPageScenario => {
  const facts = publicFacts(PROJECT_PAGE_GIVEN[scenario]);
  const found = PUBLIC_SCENARIOS.find((item) => publicFacts(PROJECT_PAGE_GIVEN[item]) === facts);
  if (!found) throw new Error(`no public scenario shows the same project as ${scenario}`);
  return found;
};
const BRIEF_UNPUBLISHED: readonly ProjectPageScenario[] = [
  "public-chat-running",
  "ngo-brief-confirmed",
  "public-prd-unpublished",
  "public-declined",
];
const FILE_OPEN = PROJECT_PAGE_FILES.map((file) => `file-open-${file.id}`);
const MAIN: LocatorStep[] = [{ role: "main" }];

const flat = (text: string) => text.replace(/\s+/g, " ").trim();

async function mainText(screen: ProjectPage): Promise<string> {
  return flat(await screen.page.text(MAIN));
}

async function bodyWithoutPrivateParts(screen: ProjectPage, what: string): Promise<string> {
  let body = await mainText(screen);
  const cut = (part: string, replacement = "") => {
    expect(body, `${what}: the page holds ${part.slice(0, 40)}`).toContain(part);
    body = body.replace(part, replacement);
  };
  for (const file of PROJECT_PAGE_FILES) {
    if ((await screen.count(`file-open-${file.id}`)) === 0) continue;
    const row = flat(await screen.text(`file-${file.id}`));
    const open = flat(await screen.text(`file-open-${file.id}`));
    cut(row, row.replace(open, ""));
  }
  for (const testId of [
    testIds.workspaces,
    testIds.ngoWaitingJump,
    testIds.publicPreviewOpen,
    testIds.publicScopeNote,
    testIds.ngoNextStep,
  ])
    if ((await screen.count(testId)) > 0) cut(flat(await screen.text(testId)));
  return flat(body);
}

async function fileControls(screen: ProjectPage): Promise<number> {
  let total = 0;
  for (const role of ["button", "link"])
    total += await screen.page.count([{ testId: testIds.referenceFiles }, { role }]);
  return total;
}

async function privatePartsAbsent(screen: ProjectPage, what: string): Promise<void> {
  for (const testId of [
    testIds.workspaces,
    testIds.ngoWaitingJump,
    testIds.prdWorkspaceOpen,
    testIds.prdReadOpen,
    testIds.designWorkspaceOpen,
    testIds.ngoNextStep,
    ...FILE_OPEN,
  ])
    expect(await screen.count(testId), `${what}: no ${testId}`).toBe(0);
  expect(await fileControls(screen), `${what}: no control of any kind opens a file`).toBe(0);
}

atTest(
  "AT-010.24",
  "the workspaces panel shows only for the NGO admin and the assigned volunteer",
  UI,
  async (ctx) => {
    for (const scenario of PARTICIPANTS) {
      await withPage(ctx, { scenario, viewport: "desktop" }, async (screen) => {
        expect(await screen.count(testIds.workspaces), `${scenario}: the panel shows`).toBe(1);
        const panel = await screen.text(testIds.workspaces);
        expect(panel, `${scenario}: the panel is named`).toContain("Your workspaces");
        expect(await screen.count(testIds.wsPrd), `${scenario}: the PRD entry`).toBe(1);
        expect(await screen.count(testIds.wsDesign), `${scenario}: the UI Design entry`).toBe(1);
        for (const testId of [
          testIds.wsPrdState,
          testIds.wsDesignState,
          testIds.wsPrdLine,
          testIds.wsDesignLine,
        ])
          expect((await screen.text(testId)).trim(), `${scenario}: ${testId} has words`).not.toBe(
            "",
          );
        for (const open of FILE_OPEN)
          expect(await screen.count(open), `${scenario}: ${open} is present`).toBe(1);
      });
    }
    const publicBody: Partial<Record<ProjectPageScenario, string>> = {};
    const reference: Partial<Record<ProjectPageScenario, string>> = {};
    for (const scenario of PUBLIC_SCENARIOS)
      await withPage(ctx, { scenario, viewport: "desktop" }, async (screen) => {
        publicBody[scenario] = await mainText(screen);
        reference[scenario] = await bodyWithoutPrivateParts(screen, scenario);
      });
    for (const scenario of OUTSIDERS) {
      await withPage(ctx, { scenario, viewport: "desktop" }, async (screen) => {
        await privatePartsAbsent(screen, scenario);
        expect(await screen.count(testIds.publicPreviewOpen), `${scenario}: no preview`).toBe(0);
        expect(await mainText(screen), `${scenario}: the public page, word for word`).toBe(
          publicBody[publicOf(scenario)],
        );
      });
    }
    await withPage(
      ctx,
      { scenario: "platform-admin-design", viewport: "desktop" },
      async (screen) => {
        expect(await screen.count(testIds.workspaces), "platform admin: no panel").toBe(0);
        expect(
          await screen.count(testIds.ngoWaitingJump),
          "platform admin: no waiting control",
        ).toBe(0);
        for (const open of FILE_OPEN)
          expect(await screen.count(open), `platform admin: ${open} is present`).toBe(1);
      },
    );
    for (const scenario of PROJECT_PAGE_SCENARIOS) {
      await withPage(ctx, { scenario, viewport: "desktop" }, async (screen) => {
        expect(
          await bodyWithoutPrivateParts(screen, scenario),
          `${scenario}: every other section reads the same as for a visitor`,
        ).toBe(reference[publicOf(scenario)]);
      });
    }
  },
);

atTest(
  "AT-010.25",
  "during the PRD the NGO sees waiting questions and answers them from the page",
  UI,
  async (ctx) => {
    for (const viewport of SIZES) {
      await withPage(ctx, { scenario: "ngo-prd", viewport }, async (screen) => {
        expect(await screen.text(testIds.wsPrdState), `${viewport}: chip`).toBe("Waiting for you");
        const line = await screen.text(testIds.wsPrdLine);
        for (const part of ["4 of 9 topics are agreed", "2 questions", "2 days ago"])
          expect(line, `${viewport}: the PRD line says ${part}`).toContain(part);
        expect(await screen.text(testIds.prdWorkspaceOpen), `${viewport}: button`).toBe(
          "Answer Maya's 2 questions",
        );
        expect(await screen.text(testIds.ngoWaitingJump), `${viewport}: waiting control`).toContain(
          "Maya is waiting for 2 answers from you",
        );
        await screen.openPlaceholder(
          testIds.ngoWaitingJump,
          "The requirements workspace",
          `${viewport}: one tap on Answer now`,
        );
        await screen.openPlaceholder(
          testIds.prdWorkspaceOpen,
          "The requirements workspace",
          viewport,
        );
      });
    }
    await withPage(ctx, { scenario: "volunteer-prd", viewport: "phone" }, async (screen) => {
      expect(await screen.text(testIds.wsPrdState), "volunteer: chip").toBe("Now");
      const line = await screen.text(testIds.wsPrdLine);
      expect(line, "volunteer: questions waiting for the NGO").toContain(
        "2 of your questions wait for Dana",
      );
      expect(line, "volunteer: only the volunteer closes").toContain(
        "Only you can close the requirements",
      );
      expect(await screen.text(testIds.prdWorkspaceOpen), "volunteer: button").toBe(
        "Open the requirements workspace",
      );
      expect(await screen.count(testIds.ngoWaitingJump), "volunteer: no waiting control").toBe(0);
      await screen.openPlaceholder(
        testIds.prdWorkspaceOpen,
        "The requirements workspace",
        "volunteer",
      );
    });
    await withPage(ctx, { scenario: "ngo-prd-caught-up", viewport: "desktop" }, async (screen) => {
      expect(await screen.text(testIds.wsPrdState), "caught up: chip").toBe("Now");
      expect(await screen.text(testIds.wsPrdLine), "caught up: line").toContain(
        "No question waits for your answer",
      );
      expect(await screen.text(testIds.prdWorkspaceOpen), "caught up: button").toBe(
        "Open the requirements workspace",
      );
      expect(await screen.count(testIds.ngoWaitingJump), "caught up: no waiting control").toBe(0);
    });
  },
);

atTest(
  "AT-010.26",
  "UI Design stays locked with its reason until the PRD is closed, then opens",
  UI,
  async (ctx) => {
    for (const [scenario, closer] of [
      ["ngo-prd", "Maya closes the requirements"],
      ["volunteer-prd", "you close the requirements"],
    ] as const) {
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        expect(await screen.text(testIds.wsDesignState), `${scenario}: locked`).toBe("Locked");
        expect(await screen.text(testIds.wsDesignLine), `${scenario}: who opens it`).toContain(
          closer,
        );
        expect(
          await screen.page.attribute(id(testIds.designWorkspaceOpen), "disabled"),
          `${scenario}: the locked button stays focusable`,
        ).toBeNull();
        expect(await screen.count(testIds.wsDesignLockedNote), `${scenario}: no note yet`).toBe(0);
        await screen.page.click(id(testIds.designWorkspaceOpen));
        await screen.shows(id(testIds.wsDesignLockedNote), `${scenario}: pressing explains`);
        expect(await screen.text(testIds.wsDesignLockedNote), `${scenario}: the reason`).toContain(
          closer,
        );
        expect(await screen.count(testIds.placeholderDialog), `${scenario}: nothing opens`).toBe(0);
        expect(await screen.page.popups(), `${scenario}: no new tab or window opens`).toBe(0);
      });
    }
    for (const viewport of SIZES) {
      await withPage(ctx, { scenario: "ngo-design", viewport }, async (screen) => {
        const design = await screen.page.box(id(testIds.wsDesign));
        const prd = await screen.page.box(id(testIds.wsPrd));
        expect(design!.y, `${viewport}: UI Design comes first`).toBeLessThan(prd!.y);
        expect(await screen.text(testIds.wsDesignState), `${viewport}: chip`).toBe(
          "Waiting for you",
        );
        expect(await screen.text(testIds.wsDesignLine), `${viewport}: screens`).toContain(
          "2 of 6 screens are signed off",
        );
        expect(await screen.text(testIds.designWorkspaceOpen), `${viewport}: button`).toBe(
          "Review Maya's screens",
        );
        expect(await screen.text(testIds.ngoWaitingJump), `${viewport}: waiting control`).toContain(
          "about 1 screen",
        );
        expect(await screen.text(testIds.wsPrdState), `${viewport}: PRD closed`).toBe("Closed");
        expect(await screen.text(testIds.wsPrdLine), `${viewport}: close date`).toContain(
          "9 December",
        );
        await screen.openPlaceholder(
          testIds.ngoWaitingJump,
          "UI Design",
          `${viewport}: one tap on Answer now`,
        );
        await screen.openPlaceholder(testIds.designWorkspaceOpen, "UI Design", viewport);
        await screen.openPlaceholder(testIds.prdReadOpen, "The closed requirements", viewport);
      });
    }
    await withPage(
      ctx,
      { scenario: "ngo-design-caught-up", viewport: "desktop" },
      async (screen) => {
        expect(await screen.text(testIds.wsDesignState), "caught up: chip").toBe("Now");
        expect(await screen.count(testIds.ngoWaitingJump), "caught up: no control").toBe(0);
      },
    );
    await withPage(ctx, { scenario: "volunteer-design", viewport: "desktop" }, async (screen) => {
      expect(await screen.text(testIds.wsDesignState), "volunteer: chip").toBe("Now");
      expect(await screen.text(testIds.designWorkspaceOpen), "volunteer: button").toBe(
        "Open UI Design",
      );
      await screen.openPlaceholder(testIds.designWorkspaceOpen, "UI Design", "volunteer");
      await screen.openPlaceholder(testIds.prdReadOpen, "The closed requirements", "volunteer");
    });
  },
);

atTest(
  "AT-010.27",
  "before a match the page says no volunteer yet and offers no workspace",
  UI,
  async (ctx) => {
    for (const viewport of SIZES) {
      await withPage(ctx, { scenario: "ngo-looking", viewport }, async (screen) => {
        expect(await screen.text(testIds.projectVolunteer), `${viewport}: volunteer slot`).toBe(
          "Not matched yet",
        );
        expect(await screen.count(testIds.projectRepoEmpty), `${viewport}: repo empty`).toBe(1);
        expect(await screen.count(testIds.projectRepoLink), `${viewport}: no repo link`).toBe(0);
        for (const button of [
          testIds.prdWorkspaceOpen,
          testIds.prdReadOpen,
          testIds.designWorkspaceOpen,
        ])
          expect(await screen.count(button), `${viewport}: no ${button}`).toBe(0);
        expect(await screen.text(testIds.wsPrdState), `${viewport}: PRD state`).toBe("Not started");
        expect(await screen.text(testIds.wsPrdLine), `${viewport}: PRD line`).toContain(
          "when a volunteer accepts",
        );
        expect(await screen.text(testIds.wsDesignState), `${viewport}: design state`).toBe(
          "Locked",
        );
        expect(await screen.text(testIds.wsDesignLine), `${viewport}: design line`).toContain(
          "Opens when your volunteer closes the requirements",
        );
        expect(await screen.text(testIds.workspacesPrivateNote), `${viewport}: note`).toContain(
          "Only you see this part until a volunteer is matched",
        );
        expect(await screen.count(testIds.ngoWaitingJump), `${viewport}: no waiting`).toBe(0);
        expect(await screen.text(testIds.ngoNextStep), `${viewport}: nothing to do`).toBe(
          "Nothing to do now. We email you when a volunteer accepts.",
        );
        expect(await screen.count(testIds.projectVolunteerConsent), `${viewport}: no consent`).toBe(
          0,
        );
      });
      for (const [scenario, note] of [
        [
          "ngo-chat-running",
          "Next: finish the planning chat. Continue it from Your projects. Volunteers can read the brief after you publish it.",
        ],
        [
          "ngo-brief-confirmed",
          "Next: publish your brief. In Your projects, press Read the brief, then Find a volunteer. Volunteers can read the brief after you publish it.",
        ],
        [
          "ngo-brief-unvetted",
          "Nothing to do now. ai4good checks your organisation's registration details first. We will email you when you are vetted. Then you can publish the brief.",
        ],
      ] as const)
        await withPage(ctx, { scenario, viewport }, async (screen) => {
          const what = `${viewport} ${scenario}`;
          expect(await screen.text(testIds.ngoNextStep), `${what}: the NGO's next step`).toBe(note);
          expect(await screen.text(testIds.publicScopeNote), `${what}: scope note`).toBe(
            "This page is public. Anyone can see it, except Your workspaces, the note about your next step, and opening the files.",
          );
          expect(await screen.text(testIds.wsPrdState), `${what}: PRD state`).toBe("Not started");
        });
      await withPage(ctx, { scenario: "ngo-declined", viewport }, async (screen) => {
        expect(await screen.count(testIds.workspaces), `${viewport} declined: no workspaces`).toBe(
          0,
        );
        expect(
          await screen.count(testIds.publicPreviewOpen),
          `${viewport} declined: the NGO can still preview the public page`,
        ).toBe(1);
        expect(await screen.text(testIds.ngoNextStep), `${viewport} declined: the note`).toBe(
          "This request is not a fit for a volunteer-built tool. To see the reason, open Your projects and press “Why it was declined and what to try next”. A person at ai4good reads every decline and will contact you if it was wrong.",
        );
        expect(await screen.text(testIds.publicScopeNote), `${viewport} declined: scope note`).toBe(
          "This page is public. Anyone can see it, except the note about your next step and opening the files.",
        );
        await screen.page.click(id(testIds.accountButton));
        await screen.shows(id(testIds.accountDialog), `${viewport} declined: Account opens`);
        await screen.page.click(id(testIds.accountSignOut));
        await screen.shows(id(testIds.signedOutNotice), `${viewport} declined: signed out`);
        expect(
          await screen.text(testIds.signedOutNotice),
          `${viewport} declined: the notice promises no workspaces`,
        ).not.toContain("workspaces");
      });
    }
    await withPage(ctx, { scenario: "ngo-prd", viewport: "phone" }, async (screen) => {
      expect(await screen.count(testIds.ngoNextStep), "after a match: no next-step note").toBe(0);
    });
  },
);

const NOW_STEP = {
  chat: "discovery",
  "brief-written": "discovery",
  looking: "matched",
  prd: "prd",
  design: "design",
} as const;
const STEPS = ["posted", "discovery", "matched", "prd", "design", "build", "handoff"] as const;
const STATUS = {
  chat: "Planning chat in progress",
  "brief-written": "Brief written, not published",
  looking: "Looking for a volunteer",
  prd: "Writing the requirements",
  design: "Designing the screens",
} as const;

atTest(
  "AT-010.28",
  "the stage steps mark done, now and not yet for every viewer",
  UI,
  async (ctx) => {
    const runs: [ProjectPageScenario, keyof typeof NOW_STEP][] = [
      ["ngo-chat-running", "chat"],
      ["public-chat-running", "chat"],
      ["ngo-brief-confirmed", "brief-written"],
      ["public-brief-confirmed", "brief-written"],
      ["public-prd-unpublished", "prd"],
      ["ngo-looking", "looking"],
      ["public-looking", "looking"],
      ["ngo-prd", "prd"],
      ["volunteer-prd", "prd"],
      ["public-prd", "prd"],
      ["ngo-design", "design"],
      ["public-design", "design"],
    ];
    const nowLooks = new Set<string>();
    for (const [scenario, stage] of runs) {
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        const now = STEPS.indexOf(NOW_STEP[stage]);
        expect(
          await screen.page.count([{ testId: testIds.projectSteps }, { role: "listitem" }]),
          `${scenario}: seven steps`,
        ).toBe(7);
        let current = 0;
        const marks: Record<string, Set<string>> = {};
        for (const [index, step] of STEPS.entries()) {
          const chain = id(`step-${step}`);
          const words = index < now ? ", done" : index === now ? ", now" : ", not yet";
          expect(await screen.page.text(chain), `${scenario}: ${step} says${words}`).toContain(
            words,
          );
          expect(
            await screen.page.aria(chain),
            `${scenario}: a screen reader hears ${step}${words}`,
          ).toContain(words);
          const mark = id(`step-${step}-mark`);
          const state = index < now ? "done" : index === now ? "now" : "not yet";
          const look = [
            await screen.page.style(mark, "background-color"),
            await screen.page.style(mark, "border-color"),
          ].join(" ");
          (marks[state] ??= new Set()).add(look);
          if (state === "now") nowLooks.add(look);
          expect(
            (await screen.page.text(mark)).trim(),
            `${scenario}: ${step} mark shows ${state === "done" ? "a tick" : "its number"}`,
          ).toBe(state === "done" ? "" : String(index + 1));
          if ((await screen.page.attribute(chain, "aria-current")) === "step") current += 1;
        }
        expect(current, `${scenario}: exactly one current step`).toBe(1);
        const looks = Object.values(marks).map((set) => [...set]);
        for (const set of looks)
          expect(set.length, `${scenario}: one look per state ${looks.join(" | ")}`).toBe(1);
        expect(
          new Set(looks.flat()).size,
          `${scenario}: each state has its own mark ${looks.join(" | ")}`,
        ).toBe(looks.length);
        expect(
          await screen.page.attribute(id(`step-${NOW_STEP[stage]}`), "aria-current"),
          `${scenario}: the current step`,
        ).toBe("step");
        const matched = await screen.page.text(id("step-matched"));
        expect(matched, `${scenario}: the match step`).toContain(
          stage === "prd" || stage === "design" ? "Volunteer matched" : "Looking for a volunteer",
        );
        const ngo = PROJECT_PAGE_IDENTITY.ngo.name;
        expect(await screen.page.text(id("step-discovery")), `${scenario}: the brief`).toContain(
          stage === "chat"
            ? `${ngo} and the AI are writing the brief.`
            : stage === "brief-written" || scenario === "public-prd-unpublished"
              ? `The brief is written. ${ngo} has not published it.`
              : `${ngo} and the AI wrote the brief.`,
        );
        expect(await screen.text(testIds.projectStatus), `${scenario}: chip`).toBe(STATUS[stage]);
        expect(
          await screen.text(testIds.projectTier),
          `${scenario}: a live page shows the size`,
        ).toBe(PROJECT_PAGE_IDENTITY.size);
        expect(
          await screen.text(testIds.projectNeed),
          `${scenario}: a live page shows the urgency`,
        ).toContain(`Urgency: ${PROJECT_PAGE_IDENTITY.need.urgency}`);
      });
    }
    for (const [scenario, line] of [
      ["ngo-declined", "This project is not going ahead. The planning chat ended without a brief."],
      [
        "public-declined",
        "This project is not going ahead. The planning chat ended without a brief.",
      ],
      ["public-declined-published", "This project is not going ahead."],
    ] as const)
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        expect(await screen.text(testIds.projectStatus), `${scenario}: chip`).toBe(
          "Not going ahead",
        );
        expect(
          await screen.page.count([{ testId: testIds.projectSteps }, { role: "listitem" }]),
          `${scenario}: the list ends at the planning chat`,
        ).toBe(2);
        expect(await screen.page.text(id("step-posted")), `${scenario}: posted`).toContain(
          ", done",
        );
        const chat = flat(await screen.page.text(id("step-discovery")));
        expect(chat, `${scenario}: the planning chat line`).toContain(line);
        if (scenario === "public-declined-published")
          expect(chat, `${scenario}: a brief exists`).not.toContain("without a brief");
        expect(chat, `${scenario}: a screen reader hears that the chat ended`).toContain(", ended");
        expect(
          await screen.page.attribute(id("step-discovery"), "aria-current"),
          `${scenario}: the ended chat is not the current step`,
        ).toBeNull();
        const mark = id("step-discovery-mark");
        const look = [
          await screen.page.style(mark, "background-color"),
          await screen.page.style(mark, "border-color"),
        ].join(" ");
        expect(nowLooks.has(look), `${scenario}: the ended step does not look current`).toBe(false);
        for (const part of ["bar", "percent", "goal"])
          expect(await screen.count(`step-discovery-${part}`), `${scenario}: no ${part}`).toBe(0);
        expect(
          await screen.text(testIds.projectSteps),
          `${scenario}: no words about bars`,
        ).not.toContain("Each bar counts");
        expect(await screen.count(testIds.requirements), `${scenario}: no requirements`).toBe(0);
        expect(await screen.text(testIds.projectVolunteer), `${scenario}: volunteer`).toBe(
          "No volunteer",
        );
        expect(await screen.text(testIds.projectRepoEmpty), `${scenario}: code`).toBe("No code");
        expect.soft(await screen.count(testIds.projectTier), `${scenario}: no size`).toBe(0);
        const facts = (await screen.text(testIds.projectIdentity)).toLowerCase();
        expect.soft(facts, `${scenario}: no size label`).not.toContain("size");
        expect.soft(await mainText(screen), `${scenario}: no urgency`).not.toContain("Urgency");
        if (scenario === "public-declined-published")
          for (const cause of PROJECT_PAGE_IDENTITY.causes)
            expect(
              await screen.text(testIds.projectCauses),
              `${scenario}: shows the causes`,
            ).toContain(cause);
        else {
          expect.soft(await screen.count(testIds.projectCauses), `${scenario}: no causes`).toBe(0);
          expect.soft(facts, `${scenario}: no causes label`).not.toContain("causes");
        }
        if (scenario !== "ngo-declined") {
          const page = await mainText(screen);
          for (const secret of ["declined", "not a fit", DECLINE_REASON])
            expect(page.toLowerCase(), `${scenario}: visitors do not read ${secret}`).not.toContain(
              secret.toLowerCase(),
            );
        }
      });
  },
);

type Step = (typeof STEPS)[number];
type Counted = { percent: number; goal: string; move: string; notice?: string };

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const AFTER_CLOSE = "The goal is set when the requirements are closed.";

function prdLastMove(): string {
  const asOf = TIER === "integration" ? Date.now() : Date.parse(PROJECT_PAGE_AS_OF);
  const moved = asOf - 25 * HOUR_MS;
  const days = Math.floor(asOf / DAY_MS) - Math.floor(moved / DAY_MS);
  const date = new Date(moved).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  return `Last move ${date}, ${days} ${days === 1 ? "day" : "days"} ago.`;
}

async function barIs(
  screen: ProjectPage,
  step: Step,
  want: "done" | { uncounted: string } | Counted,
  what: string,
): Promise<void> {
  const part = (name: string) => `step-${step}-${name}`;
  const bar = id(part("bar"));
  const percent = want === "done" ? 100 : "percent" in want ? want.percent : null;
  expect(await screen.text(part("percent")), `${what}: ${step} percent`).toBe(
    percent === null ? "–" : `${percent}%`,
  );
  expect(await screen.page.attribute(bar, "role"), `${what}: ${step} bar role`).toBe(
    percent === null ? null : "progressbar",
  );
  expect(await screen.page.attribute(bar, "aria-valuenow"), `${what}: ${step} bar value`).toBe(
    percent === null ? null : String(percent),
  );
  const lines = {
    goal: want === "done" ? null : "uncounted" in want ? want.uncounted : want.goal,
    move: want !== "done" && "move" in want ? want.move : null,
    notice: want !== "done" && "notice" in want ? (want.notice ?? null) : null,
  };
  for (const [name, text] of Object.entries(lines)) {
    const count = await screen.count(part(name));
    expect(count, `${what}: ${step} ${name} line`).toBe(text === null ? 0 : 1);
    if (text !== null) expect(await screen.text(part(name)), `${what}: ${step} ${name}`).toBe(text);
  }
}

async function barsAre(
  screen: ProjectPage,
  want: Record<Exclude<Step, "posted" | "discovery" | "handoff">, Parameters<typeof barIs>[2]> & {
    discovery?: Parameters<typeof barIs>[2];
  },
  what: string,
): Promise<void> {
  const all = {
    posted: "done",
    discovery: "done",
    ...want,
    handoff: { uncounted: "We will list the checks here later." },
  } as const;
  for (const step of STEPS) await barIs(screen, step, all[step], what);
  const section = flat(await screen.text(testIds.projectSteps));
  expect(section, `${what}: what a bar counts`).toContain("Each bar counts that step's own work.");
  expect(section, `${what}: never the word PRD`).not.toMatch(/\bPRD\b/);
  expect(section, `${what}: no pace and no time left`).not.toMatch(
    /\b(pace|per day|per week|on track|behind|ahead|remaining|left|to go|estimated?|expected|due)\b/i,
  );
}

atTest(
  "AT-010.35",
  "each project step has its own progress bar counted from its own work",
  UI,
  async (ctx) => {
    for (const scenario of [
      "ngo-prd",
      "volunteer-prd",
      "public-prd",
      "public-prd-unpublished",
    ] as const)
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        await barsAre(
          screen,
          {
            matched: "done",
            prd: { percent: 44, goal: "4 of 9 topics agreed", move: prdLastMove() },
            design: { uncounted: AFTER_CLOSE },
            build: { uncounted: AFTER_CLOSE },
          },
          scenario,
        );
      });
    for (const [scenario, discovery] of [
      ["ngo-looking", "done"],
      ["public-looking", "done"],
      ["ngo-chat-running", { uncounted: "This bar fills when the brief is published." }],
      ["public-brief-confirmed", { uncounted: "This bar fills when the brief is published." }],
    ] as const)
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        await barsAre(
          screen,
          {
            discovery,
            matched: { uncounted: "This bar fills when a volunteer accepts." },
            prd: { uncounted: "The goal is set when the topics are listed." },
            design: { uncounted: AFTER_CLOSE },
            build: { uncounted: AFTER_CLOSE },
          },
          scenario,
        );
      });

    const build = {
      percent: 20,
      goal: "1 of 5 must-haves built and checked",
      move: "Last move 11 December, earlier today.",
    };
    const screens = "6 screens, each drafted, marked Looks right, then signed off";
    for (const scenario of ["ngo-design", "volunteer-design", "public-design"] as const)
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        await barsAre(
          screen,
          {
            matched: "done",
            prd: "done",
            design: {
              percent: 61,
              goal: `11 of 18 steps: ${screens}`,
              move: "Last move 10 December, 1 day ago.",
            },
            build,
          },
          scenario,
        );
      });
    for (const scenario of ["ngo-design-changed", "public-design-changed"] as const)
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        await barsAre(
          screen,
          {
            matched: "done",
            prd: "done",
            design: {
              percent: 56,
              goal: `10 of 18 steps: ${screens}`,
              move: "Last move 11 December, earlier today.",
              notice: "Swap a shift is back to Drafted. A new version is being made.",
            },
            build,
          },
          scenario,
        );
      });
  },
);

atTest(
  "AT-010.29",
  "a participant previews the page body anyone sees and returns",
  UI,
  async (ctx) => {
    const publicMain = new Map<string, string>();
    for (const viewport of SIZES)
      for (const scenario of PUBLIC_SCENARIOS)
        await withPage(ctx, { scenario, viewport }, async (screen) => {
          publicMain.set(`${scenario} ${viewport}`, await mainText(screen));
        });
    for (const viewport of SIZES) {
      for (const scenario of ALL_PARTICIPANTS) {
        await withPage(ctx, { scenario, viewport }, async (screen) => {
          const what = `${viewport} ${scenario} preview`;
          await screen.page.click(id(testIds.publicPreviewOpen));
          await screen.shows(id(testIds.publicPreviewNotice), `${what}: the notice shows`);
          await privatePartsAbsent(screen, what);
          expect(await mainText(screen), `${what}: exactly what a visitor sees`).toBe(
            publicMain.get(`${publicOf(scenario)} ${viewport}`),
          );
        });
      }
      await withPage(ctx, { scenario: "ngo-prd", viewport }, async (screen) => {
        expect(await screen.text(testIds.publicScopeNote), `${viewport}: scope note`).toBe(
          "This page is public. Anyone can see it, except Your workspaces, the reminder to answer, and opening the files.",
        );
        const notice = await screen.page.box(id(testIds.publicScopeNote));
        const chip = await screen.page.box(id(testIds.projectStatus));
        expect(notice!.y, `${viewport}: the scope notice is at the top`).toBeLessThan(chip!.y);
        await screen.page.click(id(testIds.publicPreviewOpen));
        await screen.shows(id(testIds.publicPreviewNotice), `${viewport}: the notice shows`);
        expect(await screen.text(testIds.publicPreviewNotice), `${viewport}: notice`).toContain(
          "The brief, file names and descriptions are public",
        );
        expect(await screen.count(testIds.accountButton), `${viewport}: own account stays`).toBe(1);
        await screen.page.click(id(testIds.publicPreviewExit));
        await screen.gone(id(testIds.publicPreviewNotice), `${viewport}: the preview ends`);
        await screen.isFocused(testIds.publicPreviewOpen, `${viewport}: focus returns`);
        expect(await screen.count(testIds.workspaces), `${viewport}: own view back`).toBe(1);
        if (screen.phone) {
          await screen.page.click(id(testIds.publicPreviewOpen));
          await screen.shows(id(testIds.publicPreviewNotice), "phone: preview again");
          await screen.page.click(id(testIds.headerBack));
          await screen.gone(
            id(testIds.publicPreviewNotice),
            "phone: header Back leaves the preview",
          );
          await screen.isFocused(testIds.publicPreviewOpen, "phone: focus returns after Back");
        }
      });
    }
    await withPage(ctx, { scenario: "ngo-brief-confirmed", viewport: "phone" }, async (screen) => {
      await screen.page.click(id(testIds.publicPreviewOpen));
      await screen.shows(id(testIds.publicPreviewNotice), "brief not published: the notice shows");
      const notice = flat(await screen.text(testIds.publicPreviewNotice));
      expect(notice, "brief not published: notice").toContain(
        "File names and descriptions are public.",
      );
      expect(notice, "brief not published: the brief is not called public").not.toContain("brief");
    });
    await withPage(ctx, { scenario: "volunteer-prd", viewport: "desktop" }, async (screen) => {
      expect(await screen.text(testIds.publicScopeNote), "volunteer: scope note").toBe(
        "This page is public. Anyone can see it, except Your workspaces and opening the files.",
      );
    });
    await withPage(ctx, { scenario: "ngo-looking", viewport: "desktop" }, async (screen) => {
      expect(await screen.text(testIds.publicScopeNote), "NGO before a match: scope note").toBe(
        "This page is public. Anyone can see it, except Your workspaces, the note that there is nothing to do now, and opening the files.",
      );
    });
  },
);

const STATUS_WORDS = {
  "not-started": "Not started",
  "in-progress": "In progress",
  done: "Done",
} as const;

atTest(
  "AT-010.30",
  "the requirements list appears after the PRD is closed, with must-have progress",
  UI,
  async (ctx) => {
    for (const scenario of ["ngo-looking", "ngo-prd", "public-prd"] as const) {
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        expect(await screen.text(testIds.requirementsEmpty), `${scenario}: empty state`).toContain(
          "when the volunteer closes the requirements",
        );
        expect(await screen.count(testIds.requirementsList), `${scenario}: no list`).toBe(0);
      });
    }
    const must = PROJECT_PAGE_REQUIREMENTS.filter((item) => item.priority === "must");
    for (const status of ["done", "in-progress", "not-started"] as const)
      expect(
        must.some((item) => item.status === status),
        `the sample has a ${status} must-have`,
      ).toBe(true);
    let reference: string | null = null;
    for (const scenario of DESIGN_VIEWERS) {
      await withPage(ctx, { scenario, viewport: "desktop" }, async (screen) => {
        const items = [{ testId: testIds.requirementsList }, { role: "listitem" }];
        expect(await screen.page.count(items), `${scenario}: every requirement`).toBe(
          PROJECT_PAGE_REQUIREMENTS.length,
        );
        for (const [index, requirement] of PROJECT_PAGE_REQUIREMENTS.entries()) {
          const text = await screen.page.text(id(`requirement-r${index + 1}`));
          expect(text, `${scenario}: title`).toContain(requirement.title);
          expect(text, `${scenario}: priority in words`).toContain(
            requirement.priority === "must" ? "Must have" : "Nice to have",
          );
          expect(text, `${scenario}: status`).toContain(STATUS_WORDS[requirement.status]);
          for (const other of Object.values(STATUS_WORDS))
            if (other !== STATUS_WORDS[requirement.status])
              expect(text, `${scenario}: ${requirement.title} is not ${other}`).not.toContain(
                other,
              );
        }
        expect(await screen.text(testIds.requirementsProgress), `${scenario}: progress`).toBe(
          "1 of 5 must-haves done",
        );
        const section = await screen.text(testIds.requirements);
        if (reference === null) reference = section;
        else expect(section, `${scenario}: the same for every viewer`).toBe(reference);
      });
    }
  },
);

const NGO = PROJECT_PAGE_IDENTITY.ngo.name;

const SIZE_WORDS: Readonly<Record<string, string>> = {
  [PROJECT_PAGE_FILES[0]!.id]: "240 KB",
  [PROJECT_PAGE_FILES[1]!.id]: "1.1 MB",
};

atTest(
  "AT-010.31",
  "file metadata names the organisation and is the same for every viewer",
  UI,
  async (ctx) => {
    const opens = { "ngo-design": true, "volunteer-design": true, "platform-admin-design": true };
    for (const scenario of DESIGN_VIEWERS) {
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        for (const file of PROJECT_PAGE_FILES) {
          const text = await screen.page.text(id(`file-${file.id}`));
          for (const part of [
            file.name,
            file.type,
            SIZE_WORDS[file.id],
            file.description,
            "28 November",
            `added by ${NGO}`,
          ])
            expect(text, `${scenario}: ${file.id} shows ${part}`).toContain(part);
          for (const person of ["Dana", "Okonkwo", "Maya"])
            expect(text, `${scenario}: ${file.id} names no person`).not.toContain(person);
          expect(await screen.count(`file-open-${file.id}`), `${scenario}: Open`).toBe(
            scenario in opens ? 1 : 0,
          );
        }
        expect(await fileControls(screen), `${scenario}: controls in the files section`).toBe(
          scenario in opens ? PROJECT_PAGE_FILES.length : 0,
        );
        expect(await screen.text(testIds.filesAccessNote), `${scenario}: who opens`).toContain(
          `Only ${NGO}, its volunteer and ai4good can open the files`,
        );
        expect(await screen.text(testIds.projectNeed), `${scenario}: the need heading`).toContain(
          `What ${NGO} needs`,
        );
        expect(
          await screen.text(testIds.projectVolunteerConsent),
          `${scenario}: the volunteer agreed to be shown`,
        ).toBe("Maya agreed to show this name and GitHub name here.");
        expect(await screen.text(testIds.projectNeed), `${scenario}: the need`).toContain(
          PROJECT_PAGE_IDENTITY.need.text,
        );
        expect(
          await screen.text(testIds.projectNeed),
          `${scenario}: the brief is public`,
        ).toContain(
          `${NGO} wrote a fuller brief with ai4good's planning chat. The brief is public.`,
        );
        expect(await screen.count(testIds.discoveryBriefOpen), `${scenario}: brief`).toBe(1);
        expect(
          await screen.text(testIds.referenceFiles),
          `${scenario}: no file warning`,
        ).not.toContain("real names or private details");
        if (scenario === "public-design")
          await screen.openPlaceholder(testIds.discoveryBriefOpen, "The brief", scenario);
      });
    }
    for (const scenario of BRIEF_UNPUBLISHED)
      await withPage(ctx, { scenario, viewport: "phone" }, async (screen) => {
        const need = await screen.text(testIds.projectNeed);
        expect(need, `${scenario}: the need`).toContain(PROJECT_PAGE_IDENTITY.need.text);
        expect(need, `${scenario}: no brief yet`).toContain(
          `${NGO} has not published a fuller brief.`,
        );
        expect(need, `${scenario}: no brief written`).not.toContain("wrote");
        expect(need, `${scenario}: no public brief`).not.toContain("The brief is public");
        expect(await screen.count(testIds.discoveryBriefOpen), `${scenario}: no button`).toBe(0);
      });
    await withPage(ctx, { scenario: "ngo-prd", viewport: "desktop" }, async (screen) => {
      expect(await screen.text(testIds.referenceFiles), "the NGO: no file warning").not.toContain(
        "real names or private details",
      );
      await screen.openPlaceholder(FILE_OPEN[0]!, PROJECT_PAGE_FILES[0]!.name, "file Open");
    });
  },
);

async function controlsFit(screen: ProjectPage, where: string): Promise<void> {
  for (const role of ["button", "link"]) {
    await screen.everyRole(role, async (chain, index) => {
      if (!(await screen.page.visible(chain))) return;
      const testId = await screen.page.attribute(chain, "data-testid");
      const box = await screen.page.box(chain);
      expect(
        box?.height ?? 0,
        `${where}: ${role} ${testId ?? index} is ${TOUCH} px high`,
      ).toBeGreaterThanOrEqual(TOUCH);
      await screen.withinWidth(chain, `${where}: ${role} ${testId ?? index}`);
    });
  }
  for (const section of [
    testIds.projectIdentity,
    testIds.projectSteps,
    testIds.projectNeed,
    testIds.requirements,
    testIds.referenceFiles,
  ])
    await screen.withinWidth(id(section), `${where}: ${section}`);
}

const HOME = {
  "ngo-prd": { nav: testIds.navProjects, title: "Your projects" },
  "volunteer-prd": { nav: testIds.navWork, title: "Your work" },
  "public-design": { nav: testIds.navPublicList, title: "Public projects" },
} as const;

atTest(
  "AT-010.32",
  "controls are 44 px, nothing scrolls sideways, and navigation fits each role",
  UI,
  async (ctx) => {
    const fit: readonly ProjectPageScenario[] = [
      "ngo-prd",
      "volunteer-prd",
      "ngo-design",
      "ngo-looking",
      "ngo-brief-confirmed",
      "public-design",
      "platform-admin-design",
    ];
    for (const viewport of SIZES) {
      for (const scenario of PROJECT_PAGE_SCENARIOS) {
        await withPage(ctx, { scenario, viewport }, async (screen) => {
          const where = `${viewport} ${scenario}`;
          const scrolled = await screen.page.scrollPage(1000, 0);
          expect(scrolled.scrollWidth, `${where}: the page is as wide as the screen`).toBe(
            screen.size.width,
          );
          expect(scrolled.scrollX, `${where}: the page does not scroll sideways`).toBe(0);
          if (!fit.includes(scenario)) return;
          await controlsFit(screen, where);
          if (scenario === "ngo-prd") {
            await screen.page.click(id(testIds.designWorkspaceOpen));
            await screen.page.click(id(testIds.publicPreviewOpen));
            await controlsFit(screen, `${where} preview`);
          }
        });
      }
      await withPage(ctx, { scenario: "ngo-prd", viewport }, async (screen) => {
        await screen.page.click(id(testIds.accountButton));
        await screen.shows(id(testIds.accountDialog), `${viewport}: Account opens`);
        await controlsFit(screen, `${viewport} Account dialog`);
        await screen.page.press(id(testIds.accountClose), "Escape");
        await screen.gone(id(testIds.accountDialog), `${viewport}: Account closes`);
        await screen.page.click(id(FILE_OPEN[0]!));
        await screen.shows(id(testIds.placeholderDialog), `${viewport}: a placeholder opens`);
        await controlsFit(screen, `${viewport} placeholder dialog`);
      });
      await withPage(ctx, { scenario: "public-design", viewport }, async (screen) => {
        await screen.page.click(id(testIds.headerSignIn));
        await screen.shows(id(testIds.placeholderDialog), `${viewport}: sign-in placeholder`);
        await controlsFit(screen, `${viewport} sign-in placeholder`);
      });
      for (const [scenario, home] of Object.entries(HOME) as [
        keyof typeof HOME,
        (typeof HOME)[keyof typeof HOME],
      ][]) {
        await withPage(ctx, { scenario, viewport }, async (screen) => {
          await screen.openPlaceholder(
            screen.phone ? testIds.headerBack : home.nav,
            home.title,
            `${viewport} ${scenario}`,
          );
        });
      }
      await withPage(ctx, { scenario: "ngo-prd", viewport }, async (screen) => {
        const page = screen.page;
        await page.click(id(testIds.accountButton));
        await screen.shows(id(testIds.accountDialog), `${viewport}: Account opens`);
        await screen.isFocused(testIds.accountClose, `${viewport}: focus moves into the dialog`);
        await page.press(id(testIds.accountSignOut), "Tab");
        await screen.isFocused(testIds.accountClose, `${viewport}: Tab wraps to Back`);
        await page.press(id(testIds.accountClose), "Shift+Tab");
        await screen.isFocused(testIds.accountSignOut, `${viewport}: Shift+Tab wraps to Sign out`);
        await page.press(id(testIds.accountClose), "Escape");
        await screen.gone(id(testIds.accountDialog), `${viewport}: Escape closes the dialog`);
        await screen.isFocused(testIds.accountButton, `${viewport}: focus back on Account`);

        await page.scrollIntoView(id(FILE_OPEN[1]!));
        await page.click(id(testIds.accountButton));
        await screen.shows(id(testIds.accountDialog), `${viewport}: Account opens again`);
        await page.click(id(testIds.accountSignOut));
        await screen.shows(id(testIds.signedOutNotice), `${viewport}: the signed-out notice`);
        await screen.isFocused(testIds.headerSignIn, `${viewport}: focus on Sign in`);
        await privatePartsAbsent(screen, `${viewport} signed out`);
        expect(await screen.count(testIds.accountDialog), `${viewport}: dialog closed`).toBe(0);
        const notice = await page.box(id(testIds.signedOutNotice));
        expect(notice!.y, `${viewport}: the page shows from the top`).toBeLessThan(
          screen.size.height / 2,
        );
        expect(notice!.y, `${viewport}: the notice is on screen`).toBeGreaterThanOrEqual(0);
      });
    }
  },
);
