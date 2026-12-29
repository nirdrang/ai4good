import { expect } from "vitest";
import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenPage,
  type Viewport,
} from "../../harness/screen.ts";
import { TIER } from "../../harness/registry.ts";
import { authPost, stackFromEnv, type Stack } from "../../harness/live-stack.ts";
import {
  PROJECT_PAGE_GIVEN,
  type ProjectPageGiven,
  type ProjectPageScenario,
  type ProjectPageWho,
} from "../../../../design/astra/src/project-page-givens.ts";
import type { NeedsSut, World } from "../req-003/_contract.ts";
import {
  fileOpenTestId,
  fileTestId,
  testIds,
} from "../../../../src/components/project-page/testids.ts";
import { AtPending } from "./_bind.ts";
import { PASSWORD, seedCast, seedProject, type Cast, type SeededProject } from "./_page-seed.ts";

export { testIds };

export const TOUCH = 44;

export function id(testId: string): LocatorStep[] {
  return [{ testId }];
}

export class ProjectPage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
    private readonly realRoute: (title: string) => RegExp | null = () => null,
  ) {}

  get phone(): boolean {
    return this.viewport !== "desktop";
  }

  get size() {
    return VIEWPORT_SIZE[this.viewport];
  }

  count(testId: string): Promise<number> {
    return this.page.count(id(testId));
  }

  text(testId: string): Promise<string> {
    return this.page.text(id(testId));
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

  isFocused(testId: string, what: string): Promise<boolean> {
    return eventually(
      what,
      () => this.page.focused(id(testId)),
      (focused) => focused,
    );
  }

  async ready(): Promise<void> {
    await this.shows(id(testIds.projectTitle), "the project page finished loading", 10_000);
  }

  async openPlaceholder(control: string, title: string, what: string): Promise<void> {
    const route = this.realRoute(title);
    if (route !== null) {
      await this.page.click(id(control));
      await eventually(
        `${what} opens ${title} at ${route}`,
        () => this.page.url(),
        (url) => route.test(url),
      );
      await this.page.back();
      await this.ready();
      await this.isFocused(control, `${what}: Back returns focus to the control`);
      return;
    }
    await this.page.click(id(control));
    await this.shows(id(testIds.placeholderDialog), `${what} opens a placeholder`);
    expect(await this.text(testIds.placeholderDialog), `${what} opens ${title}`).toContain(title);
    await this.page.click(id(testIds.placeholderBack));
    await this.gone(id(testIds.placeholderDialog), `${what}: the placeholder closes`);
    await this.isFocused(control, `${what}: focus returns to the control`);
  }

  async withinWidth(chain: LocatorStep[], what: string): Promise<void> {
    const box = await this.page.box(chain);
    if (!box) return;
    expect(box.x, `${what} starts on the screen`).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width, `${what} ends inside ${this.size.width} px`).toBeLessThanOrEqual(
      this.size.width + 0.5,
    );
  }

  async everyRole(role: string, check: (chain: LocatorStep[], index: number) => Promise<void>) {
    const total = await this.page.count([{ role }]);
    for (let index = 0; index < total; index += 1) await check([{ role, position: index }], index);
    return total;
  }
}

type Given = { scenario: ProjectPageScenario; viewport: Viewport };

const PENDING_AT_INTEGRATION: Partial<
  Record<string, { stage: ProjectPageGiven["stage"]; reason: string }>
> = {
  "AT-010.26": {
    stage: "design",
    reason:
      "UI Design has no screen records or screen questions yet, so the open UI Design entry has no counts or waiting question to show",
  },
  "AT-010.30": {
    stage: "design",
    reason:
      "a requirement's build status (Done, In progress) has no store until building records it; the list reads titles and must-haves from the closed PRD",
  },
  "AT-010.35": {
    stage: "design",
    reason:
      "UI Design has no screen records yet and a requirement has no build status, so those two bars have nothing to count",
  },
};

type Seeded = SeededProject & {
  organizationId: string;
  session: Record<string, unknown> | null;
};

let cast: Promise<Cast> | null = null;

async function seedScenario(
  stack: Stack,
  world: { sut: NeedsSut; w: World },
  scenario: ProjectPageScenario,
): Promise<Seeded> {
  cast ??= seedCast(stack, world.sut, (label) => world.w.email(label));
  const people = await cast;
  const given = PROJECT_PAGE_GIVEN[scenario];
  const project = await seedProject(stack, people, given);
  if (given.who === "public")
    return { ...project, organizationId: people.organizationId, session: null };
  const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
    email: people[given.who].email,
    password: PASSWORD,
  });
  if (typeof login.json.access_token !== "string")
    throw new Error(`signing ${given.who} in answered ${login.status}`);
  return { ...project, organizationId: people.organizationId, session: login.json };
}

function withSeededFiles(page: ScreenPage, fileIds: ReadonlyMap<string, string>): ScreenPage {
  const seededTestId = new Map(
    [...fileIds].flatMap(([fixture, seeded]): [string, string][] => [
      [fileTestId(fixture), fileTestId(seeded)],
      [fileOpenTestId(fixture), fileOpenTestId(seeded)],
    ]),
  );
  const step = (item: LocatorStep): LocatorStep => {
    const testId = item.testId === undefined ? undefined : seededTestId.get(item.testId);
    return testId === undefined ? item : { ...item, testId };
  };
  return new Proxy(page, {
    get(target, key) {
      const value: unknown = Reflect.get(target, key);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        const [chain, ...rest] = args;
        return value.apply(
          target,
          Array.isArray(chain) ? [(chain as LocatorStep[]).map(step), ...rest] : args,
        );
      };
    },
  });
}

function realRoutes(seeded: Seeded, who: ProjectPageWho): (title: string) => RegExp | null {
  const { organizationId: org, projectId: project } = seeded;
  const routes: Record<string, RegExp> = {
    "The requirements workspace": new RegExp(`/prd/${org}/${project}$`),
    "The closed requirements": new RegExp(`/prd/${org}/${project}$`),
    "Your projects": /\/home$/,
    "Public projects": new RegExp(`/projects/${org}\\?view=list$`),
    ...(who === "ngo-admin"
      ? { "The brief": new RegExp(`/discovery/${org}/${project}#review$`) }
      : {}),
  };
  return (title) => routes[title] ?? null;
}

function useProjectPageScreens() {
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
  return async function withProjectPage(
    ctx: { atId: string; open: () => Promise<unknown> },
    given: Given,
    body: (screen: ProjectPage) => Promise<void>,
  ) {
    if (TIER !== "loop" && TIER !== "integration")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "the project page runs at the loop and integration tiers",
      );
    const pending = PENDING_AT_INTEGRATION[ctx.atId];
    if (stack && pending && pending.stage === PROJECT_PAGE_GIVEN[given.scenario].stage)
      throw new AtPending(ctx.atId, "sut-missing", pending.reason);
    const world = await ctx.open();
    const seeded = stack
      ? await seedScenario(stack, world as { sut: NeedsSut; w: World }, given.scenario)
      : null;
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) =>
        seeded
          ? `${base}/projects/${seeded.organizationId}/${seeded.projectId}`
          : shellUrl(base, given.scenario, "project-page"),
      ...(stack && seeded?.session
        ? {
            storageState: (base: string) => ({
              cookies: [] as never[],
              origins: [
                {
                  origin: base,
                  localStorage: [
                    {
                      name: `sb-${new URL(stack.apiUrl).hostname.split(".")[0]}-auth-token`,
                      value: JSON.stringify(seeded.session),
                    },
                  ],
                },
              ],
            }),
          }
        : {}),
    });
    try {
      const screen = new ProjectPage(
        seeded ? withSeededFiles(opened.page, seeded.fileIds) : opened.page,
        given.viewport,
        seeded ? realRoutes(seeded, PROJECT_PAGE_GIVEN[given.scenario].who) : undefined,
      );
      await screen.ready();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}
export const projectPageScreens = useProjectPageScreens;
