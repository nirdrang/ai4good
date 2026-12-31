import { crc32, deflateSync } from "node:zlib";
import { expect } from "vitest";
import {
  eventually,
  shellUrl,
  useScreenDriver,
  VIEWPORT_SIZE,
  type LocatorStep,
  type ScreenFile,
  type ScreenPage,
  type Viewport,
} from "../../harness/screen.ts";
import {
  ORG_HOME_NAME,
  ORG_HOME_PERSON,
  ORG_HOME_PROFILE,
  ORG_HOME_PROJECTS,
  ORG_HOME_SECOND_MATCHED,
} from "../../../../design/astra/src/org-home-fixture-data.ts";
import {
  ORG_HOME_GIVEN,
  type OrgHomeGiven,
  type OrgHomeMatch,
  type OrgHomeScenario,
} from "../../../../design/astra/src/org-home-givens.ts";
import { authPost, sqlClient, stackFromEnv, type Stack } from "../../harness/live-stack.ts";
import type { ProjectSummary } from "../../../../src/components/org-home/model.ts";
import { testIds, type TestId } from "../../../../src/components/org-home/testids.ts";
import { AtPending, TIER, type AtContext } from "./_bind.ts";

export const DRAFT_TITLE = "Food donation log";

export { testIds };

export const TOUCH = 44;

const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAJElEQVR4AYTIMQ0AAAwCwQYRVVJL9S8BVsLCJ78c9o8+JuogAAAA//+1mPAfAAAABklEQVQDAIxXBsHCJw94AAAAAElFTkSuQmCC";
const JPEG =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAEAAQDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCaABJZ/9k=";
const WEBP =
  "UklGRhYCAABXRUJQVlA4WAoAAAAgAAAAAwAAAwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggKAAAAHABAJ0BKgQABAABQCYloAJ0AUAAAP70iIZZnCvZf/yDH+hr/BXdgAA=";

function pngChunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}

function largePng(width: number, height: number): string {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.alloc(1 + width * 3, 0x2a);
  row[0] = 0;
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(pixels, { level: 0 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]).toString("base64");
}

export const LOGO_STORED_MAX_BYTES = 2 * 1024 * 1024;

export const IMAGES = {
  png: { name: "harbor-logo.png", mimeType: "image/png", base64: PNG },
  jpeg: { name: "harbor-logo.jpg", mimeType: "image/jpeg", base64: JPEG },
  webp: { name: "harbor-logo.webp", mimeType: "image/webp", base64: WEBP },
  large: { name: "harbor-poster.png", mimeType: "image/png", base64: largePng(1400, 700) },
  gif: { name: "harbor-logo.gif", mimeType: "image/gif", base64: PNG },
  gifNamedPng: {
    name: "harbor-logo.png",
    mimeType: "image/png",
    base64: "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  },
  notAPicture: {
    name: "harbor-logo.png",
    mimeType: "image/png",
    base64: Buffer.from("this text is not a picture").toString("base64"),
  },
} as const satisfies Record<string, ScreenFile>;

export function id(testId: TestId, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId, ...extra }];
}

export function inCard(title: string, testId: TestId): LocatorStep[] {
  const card = title === DRAFT_TITLE ? testIds.projectDraftCard : testIds.projectCard;
  return [{ testId: card, text: title }, { testId }];
}

export class OrgHomePage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
  ) {}

  get phone(): boolean {
    return this.viewport !== "desktop";
  }

  get width(): number {
    return VIEWPORT_SIZE[this.viewport].width;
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

  async ready(): Promise<void> {
    await eventually(
      "the screen finished loading",
      async () =>
        (await this.page.count(id(testIds.orgProfileForm))) +
        (await this.page.count(id(testIds.homeHeading))) +
        (await this.page.count(id(testIds.signedOutSignIn))),
      (count) => count > 0,
      10_000,
    );
  }

  async chooseCountry(country: string): Promise<void> {
    const select = id(testIds.orgCountry);
    for (const letter of country) await this.page.press(select, letter === " " ? "Space" : letter);
    expect(await this.page.value(select), `the country list chose ${country}`).toBe(country);
  }

  async fillProfile(fields: {
    name?: string;
    mission?: string;
    country?: string;
    website?: string;
  }): Promise<void> {
    if (fields.name !== undefined) await this.page.fill(id(testIds.orgName), fields.name);
    if (fields.mission !== undefined) await this.page.fill(id(testIds.orgMission), fields.mission);
    if (fields.country !== undefined) await this.chooseCountry(fields.country);
    if (fields.website !== undefined) await this.page.fill(id(testIds.orgWebsite), fields.website);
  }

  async save(): Promise<void> {
    await this.page.click(id(testIds.orgProfileSave));
  }

  async saveAndLand(landing: TestId): Promise<void> {
    await this.save();
    await this.shows(id(landing), `the save lands on ${landing}`, 8_000);
  }

  async openOrgDetails(): Promise<void> {
    if (!this.phone) return;
    const open = await this.page.attribute(id(testIds.orgDetails), "open");
    if (open === null)
      await this.page.click([{ testId: testIds.orgDetails }, { text: "Organisation profile" }]);
  }

  async orgCardText(): Promise<string> {
    await this.openOrgDetails();
    return this.page.text(id(testIds.orgCard));
  }

  async openEdit(): Promise<void> {
    await this.openOrgDetails();
    await this.page.click(id(testIds.orgEdit));
    await this.shows(id(testIds.orgProfileForm), "the edit form opens");
  }

  async openAccount(): Promise<void> {
    await this.page.click(id(testIds.accountButton));
    await this.shows(id(testIds.accountDialog), "the Account dialog opens");
  }

  async withinWidth(chain: LocatorStep[], what: string): Promise<void> {
    const box = await this.page.box(chain);
    if (!box) return;
    expect(box.x, `${what} starts on the screen`).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width, `${what} ends inside ${this.width} px`).toBeLessThanOrEqual(
      this.width + 0.5,
    );
  }

  async everyRole(
    role: string,
    check: (chain: LocatorStep[], index: number) => Promise<void>,
  ): Promise<number> {
    const all: LocatorStep[] = [{ role }];
    const total = await this.page.count(all);
    for (let index = 0; index < total; index += 1) await check([{ role, position: index }], index);
    return total;
  }
}

type Given = { scenario: OrgHomeScenario; viewport: Viewport };
type World = Awaited<ReturnType<AtContext["open"]>>;

const PASSWORD = "correct horse battery staple";
function seededProject<S extends ProjectSummary["stage"]>(
  stage: S,
): Extract<ProjectSummary, { stage: S }> {
  const project = ORG_HOME_PROJECTS.find(
    (item): item is Extract<ProjectSummary, { stage: S }> => item.stage === stage,
  );
  if (!project) throw new Error(`the fixture has no ${stage} project`);
  return project;
}

function briefDocument(waiting: number): Record<string, unknown> {
  const ids = Array.from({ length: waiting + 1 }, (_, index) => `topic-${index + 1}`);
  return {
    schemaVersion: 1,
    topicOrder: ids,
    questionOrder: ids.map((topic) => `q-${topic}`),
    questions: Object.fromEntries(ids.map((topic) => [`q-${topic}`, { topicId: topic }])),
    topics: Object.fromEntries(
      ids.map((topic, index) => [
        topic,
        {
          id: topic,
          state: index < waiting ? { kind: "open" } : { kind: "agreed", answer: "Yes" },
        },
      ]),
    ),
    causeLabels: [],
  };
}

async function seedRequirements(
  sql: ReturnType<typeof sqlClient>,
  projectId: string,
  waiting: number | null,
): Promise<void> {
  const closed = waiting === null;
  await sql`insert into public.prd_records (project_id, discovery_revision, state, current_revision, snapshot_sequence,
      closed_revision, repo_name)
    values (${projectId}::uuid, 1, ${closed ? "closed" : "open"}, 1, 0, ${closed ? 1 : null}, 'org-home-seed')`;
  if (closed) return;
  await sql`insert into public.prd_sections (project_id, stable_key, title, ordinal, required, state, file_path)
    values (${projectId}::uuid, 'topic-1', 'Meal counts', 1, true, 'open', 'topic-1.md')`;
  await sql`insert into public.prd_chats (project_id, kind) values (${projectId}::uuid, 'main')`;
  await sql`insert into public.prd_messages (project_id, chat_id, ordinal, actor_kind, actor_name, parts)
    select project_id, id, 1, 'ai', 'ai4good AI', '[{"type": "text", "text": "Questions for the kitchen"}]'::jsonb
      from public.prd_chats where project_id = ${projectId}::uuid`;
  const waitingStatuses = Array.from({ length: waiting }, (_, index) =>
    index % 2 === 0 ? "posted" : "answering",
  );
  for (const status of ["suggested", ...waitingStatuses])
    await sql`insert into public.prd_questions
        (project_id, section_id, audience, status, body, why_now, options, blocking, intro_message)
      select s.project_id, s.id, 'ngo', ${status}, 'Who counts the meals?',
        'The volunteer needs it to write the topic.', array['Yes', 'No']::text[], true, m.id
        from public.prd_sections s join public.prd_messages m on m.project_id = s.project_id
       where s.project_id = ${projectId}::uuid`;
}

export async function answerQuestions(projectId: string): Promise<void> {
  const sql = sqlClient(stackFromEnv());
  try {
    await sql`update public.prd_questions set status = 'complete'
      where project_id = ${projectId}::uuid and status in ('posted', 'answering')`;
  } finally {
    await sql.close();
  }
}

async function seedOrgHome(
  stack: Stack,
  world: World,
  scenario: OrgHomeScenario,
): Promise<Record<string, unknown>> {
  const { w, sut } = world;
  const given: OrgHomeGiven = ORG_HOME_GIVEN[scenario];
  const sql = sqlClient(stack);
  try {
    const dana = await sut.provisionNgo(w.email(`home-${scenario}`), { emailVerified: true });
    const org = dana.organizationId;
    await sql`update auth.users set email = 'retired-' || id || '@example.test' where email = ${ORG_HOME_PERSON.email}`;
    await sql`update auth.users set email = ${ORG_HOME_PERSON.email} where id = ${dana.accountId}::uuid`;
    await sql`update public.organizations set name = ${ORG_HOME_NAME} where id = ${org}::uuid`;
    if (given.profileFinished) {
      await sql`update public.organizations set mission = ${ORG_HOME_PROFILE.mission},
        country = ${ORG_HOME_PROFILE.country}, website = ${ORG_HOME_PROFILE.website} where id = ${org}::uuid`;
    }
    if (given.vetted) {
      const admin = await sut.provisionPlatformAdmin(w.email(`home-vetter-${scenario}`));
      const vetted = await sut.setVetting(admin, {
        organizationId: org,
        action: "vet",
        organizationName: ORG_HOME_NAME,
        publicReferenceUrl: "https://harborkitchen.org.uk",
        contactName: ORG_HOME_PERSON.name,
        contactTitle: "Coordinator",
        authorityAttestation:
          "The named contact attests they have authority to bind the organisation.",
        evidenceType: "organization_website",
        note: "The public website matches the registry listing.",
      });
      if (!vetted.ok)
        throw new Error(`vetting the seeded organisation was refused: ${vetted.reason}`);
    }
    if (given.withProjects) {
      const insertProject = async (
        title: string,
        daysAgo: number,
        stage: "draft" | "discovery_in_progress",
      ) => {
        const [row] = (await sql`insert into public.projects (org_id, name, created_at)
          values (${org}::uuid, ${title}, now() - make_interval(days => ${daysAgo})) returning id`) as {
          id: string;
        }[];
        if (!row) throw new Error(`no project row for ${title}`);
        await sql`insert into public.need_intakes (project_id, org_id, description, urgency, stage, submitted_at, updated_at)
          values (${row.id}::uuid, ${org}::uuid, ${`${title} for the kitchen.`}, 'soon', ${stage}::public.need_stage,
            ${stage === "draft" ? null : new Date(Date.now() - daysAgo * 86_400_000).toISOString()}::timestamptz,
            now() - make_interval(days => ${daysAgo}))`;
        return row.id;
      };
      const brief = async (projectId: string, waiting: number, revision = 1) => {
        await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
          values (${projectId}::uuid, ${revision}, ${JSON.stringify(briefDocument(waiting))}::text::jsonb, ${dana.accountId}::uuid)`;
      };

      await insertProject(seededProject("draft").title, 2, "draft");

      const discovery = seededProject("discovery");
      const discoveryId = await insertProject(discovery.title, 17, "discovery_in_progress");
      await brief(discoveryId, discovery.waitingQuestions);

      const confirmedProject = async (title: string, daysAgo: number) => {
        const projectId = await insertProject(title, daysAgo, "discovery_in_progress");
        await brief(projectId, 0);
        await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
          values (${projectId}::uuid, 1, ${dana.accountId}::uuid, ${ORG_HOME_PERSON.name}, now() - interval '29 days', '[]'::jsonb)`;
        return projectId;
      };
      const publish = (projectId: string) =>
        sql`insert into public.discovery_publications (project_id, revision, published_at, published_by)
          values (${projectId}::uuid, 1, now() - interval '28 days', ${dana.accountId}::uuid)`;
      const matched = async (projectId: string, match: OrgHomeMatch) => {
        if (!given.matchedUnpublished) await publish(projectId);
        if (match.volunteer !== null) {
          const volunteer = await sut.provisionVolunteer(w.email(`volunteer-${projectId}`));
          await sql`update auth.identities
            set identity_data = identity_data || jsonb_build_object('full_name', ${given.volunteerNameBlank ? "\u00a0" : match.volunteer}::text)
            where user_id = ${volunteer.accountId}::uuid and provider = 'github'`;
          if (given.volunteerNameBlank)
            await sql`update public.volunteer_profiles set github_handle = ${match.volunteer} where account_id = ${volunteer.accountId}::uuid`;
          await sql`update public.projects set assigned_volunteer_id = ${volunteer.accountId}::uuid where id = ${projectId}::uuid`;
        }
        switch (match.work.kind) {
          case "not-started":
            return;
          case "brief-changed":
            return brief(projectId, 0, 2);
          case "writing":
            return seedRequirements(sql, projectId, match.work.waiting);
          case "screens":
            return seedRequirements(sql, projectId, null);
        }
      };

      const ready = await confirmedProject(seededProject("brief-ready").title, 40);
      if (given.brief === "published" || given.publishedBriefChanged) await publish(ready);
      if (given.publishedBriefChanged) await brief(ready, 0, 2);
      if (given.match) await matched(ready, given.match);
      if (given.secondMatch)
        await matched(await confirmedProject(ORG_HOME_SECOND_MATCHED.title, 60), given.secondMatch);

      const declined = seededProject("declined");
      const declinedId = await insertProject(declined.title, 50, "discovery_in_progress");
      const [turn] =
        (await sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day,
          user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, charged_credits,
          opened_at, settled_at)
        values (${declinedId}::uuid, ${org}::uuid, 1, 'failed', 'fuel', current_date, 'seed', '{}'::jsonb, 0, 0, 0, 0,
          now(), now()) returning id`) as { id: string }[];
      if (!turn) throw new Error("no discovery turn for the declined project");
      await sql`insert into public.discovery_declines (project_id, org_id, turn_id, cause, reason, reshaping, declined_at)
        values (${declinedId}::uuid, ${org}::uuid, ${turn.id}::uuid, 'developer-maintenance', ${declined.reason},
          ${declined.nextStep}, now() - interval '38 days')`;
    }
    const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
      email: ORG_HOME_PERSON.email,
      password: PASSWORD,
    });
    if (typeof login.json.access_token !== "string")
      throw new Error(`signing the seeded admin in answered ${login.status}`);
    return login.json;
  } finally {
    await sql.close();
  }
}

export async function signInWithPassword(screen: OrgHomePage): Promise<void> {
  await screen.shows([{ testId: "signin-email" }], "the sign-in screen opens", 10_000);
  await screen.page.fill([{ testId: "signin-email" }], ORG_HOME_PERSON.email);
  await screen.page.fill([{ testId: "signin-password" }], PASSWORD);
  await screen.page.click([{ testId: "signin-submit" }]);
  await screen.ready();
}

function useOrgHomeScreens() {
  const stack = TIER === "integration" ? stackFromEnv() : null;
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop" || TIER === "integration",
    ...(stack
      ? {
          appEnv: {
            VITE_SUPABASE_URL: stack.apiUrl,
            VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey,
          },
        }
      : {}),
  });
  return async function withOrgHome(
    ctx: AtContext,
    given: Given,
    body: (screen: OrgHomePage) => Promise<void>,
  ) {
    if (TIER !== "loop" && TIER !== "integration")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "the organisation home runs at the loop and integration tiers",
      );
    const world = await ctx.open();
    const session = stack ? await seedOrgHome(stack, world, given.scenario) : null;
    const opened = await driver.open({
      viewport: given.viewport,
      url: (base) => (stack ? `${base}/home` : shellUrl(base, given.scenario, "org-home")),
      ...(stack && session
        ? {
            storageState: (base: string) => ({
              cookies: [] as never[],
              origins: [
                {
                  origin: base,
                  localStorage: [
                    {
                      name: `sb-${new URL(stack.apiUrl).hostname.split(".")[0]}-auth-token`,
                      value: JSON.stringify(session),
                    },
                  ],
                },
              ],
            }),
          }
        : {}),
    });
    try {
      const screen = new OrgHomePage(opened.page, given.viewport);
      await screen.ready();
      await body(screen);
    } finally {
      await opened.close();
    }
  };
}

export const orgHomeScreens = useOrgHomeScreens;
