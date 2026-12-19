import { expect } from "vitest";
import {
  eventually,
  shellUrl,
  useScreenDriver,
  type LocatorStep,
  type ScreenPage,
  type Viewport,
} from "../../harness/screen.ts";
import {
  VOLUNTEER_HOME_GIVEN,
  type VolunteerHomeScenario,
} from "../../../../design/astra/src/volunteer-home-givens.ts";
import {
  INVITATION,
  PROJECT_ID,
  REPO_URL,
  VOLUNTEER,
  VOLUNTEER_TODAY,
} from "../../../../design/astra/src/volunteer-home-fixture-data.ts";
import { functionPost, sqlClient, stackFromEnv, type Stack } from "../../harness/live-stack.ts";
import { bearer, PASSWORD } from "../req-007/_match.ts";
import { seedHome, type HomeSeed, type HomeSut } from "./_home-seed.ts";
import { testIds, type TestId } from "../../../../src/components/volunteer-home/testids.ts";
import { AtPending } from "./_bind.ts";
import { TIER } from "../../harness/registry.ts";

export { testIds };

export const SIZES: readonly Viewport[] = ["phone", "desktop"];

export const PLACEHOLDER = {
  screen: "next-screen",
  back: "next-screen-back",
  accept: "next-screen-accept",
  decline: "next-screen-decline",
  readAnswers: "next-screen-read-answers",
  answersRead: "next-screen-answers-read",
  closePrd: "next-screen-close-prd",
} as const;

type Placeholder = (typeof PLACEHOLDER)[keyof typeof PLACEHOLDER];

export function id(
  testId: TestId | Placeholder,
  extra: Omit<LocatorStep, "testId"> = {},
): LocatorStep[] {
  return [{ testId, ...extra }];
}

type Live = { stack: Stack; seed: HomeSeed };

const DAY_MS = 86_400_000;

export function dayMonth(date: string, withYear = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(Date.parse(`${date}T00:00:00Z`));
}

function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export class HomePage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
    private readonly live: Live | null = null,
  ) {}

  get projectId(): string {
    return this.live?.seed.projectId ?? PROJECT_ID;
  }

  get invitation(): { matchedOn: string; answerBy: string; daysLeft: number } {
    const matchedOn = this.live?.seed.matchedOn ?? INVITATION.matchedOn;
    const answerBy = this.live?.seed.answerBy ?? INVITATION.answerBy;
    const today = this.live ? localToday() : VOLUNTEER_TODAY;
    return {
      matchedOn,
      answerBy,
      daysLeft: Math.round((Date.parse(answerBy) - Date.parse(today)) / DAY_MS),
    };
  }

  private where(title: string): string {
    const seed = this.live!.seed;
    switch (title) {
      case "Invitation and consent":
        return `/invitations/${seed.matchId}`;
      case "PRD workspace":
        return `/prd/${seed.organizationId}/${seed.projectId}`;
      case "Project page":
      case "UI Design":
        return `/projects/${seed.organizationId}/${seed.projectId}`;
      default:
        throw new Error(`no real page for ${title}`);
    }
  }

  private async path(): Promise<string> {
    return new URL(await this.page.url()).pathname;
  }

  async away(): Promise<boolean> {
    if (!this.live) return (await this.page.count(id(PLACEHOLDER.screen))) > 0;
    return (await this.path()) !== "/volunteer";
  }

  async leftHome(what: string): Promise<void> {
    await eventually(
      what,
      () => this.away(),
      (gone) => gone,
      10_000,
    );
  }

  get phone(): boolean {
    return this.viewport !== "desktop";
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

  text(testId: TestId): Promise<string> {
    return this.page.text(id(testId));
  }

  async textBecomes(testId: TestId, expected: string, what: string): Promise<string> {
    return eventually(
      what,
      () => this.page.text(id(testId)),
      (value) => value.includes(expected),
    );
  }

  async ready(): Promise<void> {
    await eventually(
      "the volunteer home finished loading",
      async () =>
        (await this.page.count(id(testIds.homeHeading))) +
        (await this.page.count(id(testIds.profileForm))) +
        (await this.page.count(id(testIds.signedOutSignIn))),
      (count) => count > 0,
      this.live ? 30_000 : 10_000,
    );
  }

  async opensPlaceholder(control: LocatorStep[], title: string, what: string): Promise<string> {
    await this.page.click(control);
    if (this.live) {
      await this.showsAway(title, `${what}: the ${title} opens`);
      await this.gone(id(testIds.homeHeading), `${what}: the ${title} replaces the home`, 30_000);
      if (title === "Invitation and consent")
        await this.shows(
          [{ testId: "project-title" }],
          `${what}: the invitation page shows`,
          10_000,
        );
      return this.where(title);
    }
    await this.shows(id(PLACEHOLDER.screen), `${what}: the next screen opens`);
    const text = await this.page.text(id(PLACEHOLDER.screen));
    expect(text, `${what}: it is the ${title}`).toContain(title);
    return text;
  }

  async backHome(button: Placeholder = PLACEHOLDER.back): Promise<void> {
    if (this.live) {
      if (button === PLACEHOLDER.accept) await this.answer("accept");
      if (button === PLACEHOLDER.decline) await this.answer("decline");
      if (button === PLACEHOLDER.closePrd) await this.closePrd();
      await this.page.back();
    } else await this.page.click(id(button));
    await this.shows(id(testIds.homeHeading), "the home shows again", 10_000);
  }

  async answerable(): Promise<number> {
    if (!this.live) return this.page.count(id(PLACEHOLDER.accept));
    return this.page.count([{ testId: "consent-accept-button" }]);
  }

  async declinable(): Promise<number> {
    if (!this.live) return this.page.count(id(PLACEHOLDER.decline));
    return this.page.count([{ testId: "consent-decline-button" }]);
  }

  private async volunteerBearer(): Promise<string> {
    return bearer(this.live!.stack, VOLUNTEER.email);
  }

  private async answer(answer: "accept" | "decline"): Promise<void> {
    const { stack, seed } = this.live!;
    const body =
      answer === "accept"
        ? { matchId: seed.matchId, answer, agreedTermsVersion: "1" }
        : { matchId: seed.matchId, answer, reason: "no-time" };
    const answered = await functionPost(stack, "answer-match", body, await this.volunteerBearer());
    expect(answered.status, JSON.stringify(answered.json)).toBe(200);
  }

  async firstOpenMadeRepo(): Promise<void> {
    if (!this.live) return;
    const { stack, seed } = this.live;
    const sql = sqlClient(stack);
    try {
      await sql`insert into public.prd_records (project_id, discovery_revision, state, current_revision, snapshot_sequence, repo_name, repo_url)
        values (${seed.projectId}::uuid, 1, 'open', 1, 0, 'harbor-volunteer-scheduling', ${REPO_URL})
        on conflict (project_id) do update set state = 'open', current_revision = greatest(public.prd_records.current_revision, 1),
          repo_name = excluded.repo_name, repo_url = excluded.repo_url`;
    } finally {
      await sql.close();
    }
  }

  private async closePrd(): Promise<void> {
    const { stack, seed } = this.live!;
    const sql = sqlClient(stack);
    try {
      await sql`insert into public.prd_revisions (project_id, revision, discovery_revision, manifest, commit_sha)
        values (${seed.projectId}::uuid, 1, 1, '{}'::jsonb, ${"0".repeat(40)})`;
      await sql`insert into public.prd_closes (project_id, revision, manifest, commit_sha, actor_id, closed_anyway)
        values (${seed.projectId}::uuid, 1, '{}'::jsonb, ${"0".repeat(40)}, ${seed.volunteerId}::uuid, false)`;
      await sql`update public.prd_records set state = 'closed', closed_revision = 1
        where project_id = ${seed.projectId}::uuid`;
    } finally {
      await sql.close();
    }
  }

  async readAnswers(): Promise<number | null> {
    if (!this.live) {
      await this.page.click(id(PLACEHOLDER.readAnswers));
      return null;
    }
    const answered = await this.showEachAnswer();
    const sql = sqlClient(this.live.stack);
    try {
      return await eventually(
        "the answers shown are marked read",
        async () => {
          const [row] = (await sql`select count(*)::int as read from public.prd_answers
            where project_id = ${this.live!.seed.projectId}::uuid and read_at is not null`) as {
            read: number;
          }[];
          return row!.read;
        },
        (read) => read === answered,
        10_000,
      );
    } finally {
      await sql.close();
    }
  }

  private async showEachAnswer(): Promise<number> {
    const view: LocatorStep = { testId: "prd-ngo-question-view" };
    if (this.phone) {
      await this.shows([{ testId: "phone-tab-questions" }], "the workspace opens", 30_000);
      await this.page.click([{ testId: "phone-tab-questions" }]);
    }
    await this.shows([view], "the workspace lists the answered questions", 30_000);
    const answered = await this.page.count([view]);
    for (let at = 0; at < answered; at += 1) {
      await this.page.click([{ ...view, position: at }]);
      await this.shows([{ testId: "prd-answer-review" }], `the workspace shows answer ${at + 1}`);
      await this.page.click([{ role: "button", name: "All questions" }]);
      await this.shows([view], "the workspace lists the questions again");
    }
    return answered;
  }

  async readAnswersAndGoBackAtOnce(): Promise<void> {
    const live = this.live!;
    const sql = sqlClient(live.stack);
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let locked = () => {};
    const taken = new Promise<void>((resolve) => (locked = resolve));
    const held = sql
      .begin(async (tx) => {
        await tx`select 1 from public.prd_answers where project_id = ${live.seed.projectId}::uuid for update`;
        locked();
        await gate;
      })
      .finally(() => sql.close());
    await taken;
    try {
      await this.showEachAnswer();
      await this.page.back();
      setTimeout(release, 1_500);
      await this.shows(id(testIds.homeHeading), "the home shows again", 15_000);
    } finally {
      release();
      await held;
    }
  }

  textOn(testId: string): Promise<string> {
    return this.page.text([{ testId }]);
  }

  async showsAway(title: string, what: string): Promise<void> {
    if (!this.live) {
      await this.shows(id(PLACEHOLDER.screen), what);
      return;
    }
    const path = this.where(title);
    await eventually(
      what,
      () => this.path(),
      (at) => at === path,
      10_000,
    );
  }

  async holdSaves(): Promise<() => Promise<void>> {
    if (!this.live) return async () => {};
    const sql = sqlClient(this.live.stack);
    const volunteerId = this.live.seed.volunteerId;
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let locked = () => {};
    const taken = new Promise<void>((resolve) => (locked = resolve));
    const held = sql
      .begin(async (tx) => {
        await tx`select 1 from public.volunteer_profiles where account_id = ${volunteerId}::uuid for update`;
        locked();
        await gate;
      })
      .finally(() => sql.close());
    await taken;
    return async () => {
      release();
      await held;
    };
  }

  async signInAgain(): Promise<void> {
    await this.page.click(id(testIds.signedOutSignIn));
    if (!this.live) return;
    await this.signInHere();
  }

  async signInHere(): Promise<void> {
    await this.shows([{ testId: "signin-email" }], "the sign-in screen opens", 10_000);
    await this.page.fill([{ testId: "signin-email" }], VOLUNTEER.email);
    await this.page.fill([{ testId: "signin-password" }], PASSWORD);
    await this.page.click([{ testId: "signin-submit" }]);
  }

  async openAccount(): Promise<void> {
    await this.page.click(id(testIds.accountButton));
    await this.shows(id(testIds.accountDialog), "the Account dialog opens");
  }

  async openEditor(): Promise<void> {
    await this.page.click(id(testIds.profileEdit));
    await this.shows(id(testIds.profileForm), "the profile editor opens");
  }

  async isCurrent(testId: TestId): Promise<string | null> {
    return this.page.attribute(id(testId), "aria-current");
  }
}

type Given = {
  scenario: VolunteerHomeScenario;
  viewport: Viewport;
  pace?: "test" | "demo";
  viaSignIn?: boolean;
};
type Ctx = { atId: string; open(): Promise<unknown> };
type World = { w: { email(tag: string): string }; sut: HomeSut };

function useVolunteerHomeScreens() {
  const stack = TIER === "integration" ? stackFromEnv() : null;
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop" || TIER === "integration",
    ...(stack
      ? {
          appEnv: { VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey },
        }
      : {}),
  });
  const worlds = new WeakMap<Ctx, { world: World; seeds: number }>();
  return async function withHome(
    ctx: Ctx,
    given: Given,
    body: (screen: HomePage) => Promise<void>,
  ) {
    if (TIER !== "loop" && TIER !== "integration")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "the volunteer home runs at the loop and integration tiers",
      );
    const opened = worlds.get(ctx) ?? { world: (await ctx.open()) as World, seeds: 0 };
    worlds.set(ctx, opened);
    const { world } = opened;
    const round = (opened.seeds += 1);
    const seed = stack
      ? await seedHome(stack, world.sut, (tag) => world.w.email(`${tag}-${round}`), given.scenario)
      : null;
    const startOn = VOLUNTEER_HOME_GIVEN[given.scenario].startOn;
    const viaSignIn = stack !== null && given.viaSignIn === true;
    const page = await driver.open({
      viewport: given.viewport,
      url: (base) =>
        viaSignIn
          ? `${base}/sign-in`
          : stack
            ? `${base}/volunteer${startOn === "profile" ? "?view=profile" : ""}`
            : shellUrl(base, given.scenario, "volunteer-home", given.pace),
      ...(stack && seed && !viaSignIn
        ? {
            storageState: (base: string) => ({
              cookies: [],
              origins: [
                {
                  origin: base,
                  localStorage: [
                    {
                      name: `sb-${new URL(stack.apiUrl).hostname.split(".")[0]}-auth-token`,
                      value: JSON.stringify(seed.session),
                    },
                  ],
                },
              ],
            }),
          }
        : {}),
    });
    try {
      const screen = new HomePage(
        page.page,
        given.viewport,
        stack && seed ? { stack, seed } : null,
      );
      if (viaSignIn) await screen.signInHere();
      await screen.ready();
      await body(screen);
    } finally {
      await page.close();
    }
  };
}

export const volunteerHomeScreens = useVolunteerHomeScreens;
