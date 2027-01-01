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
import { TIER, type AtContext } from "../../harness/registry.ts";
import {
  authPost,
  functionPost,
  sqlClient,
  stackFromEnv,
  type Stack,
} from "../../harness/live-stack.ts";
import {
  INVITATION,
  INVITATION_CALL_PROBE,
  INVITATION_FILES,
  INVITATION_GIVEN,
  INVITATION_TERMS,
  INVITATION_VIEWER,
  type InvitationScenario,
} from "../../../../design/astra/src/volunteer-invitation-fixture-data.ts";
import type { InvitationCall } from "../../../../design/astra/src/volunteer-invitation-fixture-port.ts";
import { testIds, type TestId } from "../../../../src/components/volunteer-invitation/testids.ts";
import {
  openingDocument,
  type StoredTopic,
} from "../../../../supabase/functions/_shared/discovery-brief.ts";
import type { NeedsSut } from "../req-003/_contract.ts";
import { AtPending } from "./_bind.ts";
import { bearer, creditProject, declineRequest, PASSWORD } from "./_match.ts";

export { testIds };

export const TOUCH = 44;

export function id(testId: TestId, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId, ...extra }];
}

export class InvitationPage {
  constructor(
    readonly page: ScreenPage,
    readonly viewport: Viewport,
    readonly answerBy: string,
    private readonly recorded: (() => Promise<InvitationCall[]>) | null = null,
    readonly volunteer: { id: string; email: string } | null = null,
    readonly stopProject: () => Promise<void> = async () => {},
  ) {}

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
      "the invitation finished loading",
      async () =>
        (await this.page.count(id(testIds.projectTitle))) +
        (await this.page.count(id(testIds.signedOut))),
      (count) => count > 0,
      10_000,
    );
  }

  async calls(): Promise<InvitationCall[]> {
    if (this.recorded) return this.recorded();
    return (await this.page.modelCalls()).map((call) => JSON.parse(call) as InvitationCall);
  }

  async tapOutside(): Promise<void> {
    await this.page.click(id(testIds.dialogBackdrop), { x: 8, y: 8 });
  }
}

type Given = { scenario: InvitationScenario; viewport: Viewport };
type Sut = {
  needs: NeedsSut;
  organizations: { provisionPlatformAdmin(email: string): Promise<unknown> };
};
type Seed = {
  matchId: string;
  projectId: string;
  organizationId: string;
  volunteerId: string;
  volunteerEmail: string;
  answerBy: string;
  seededAt: string;
  session: unknown;
};

const EARLIER_TERMS = [
  { version: "2", publishedOn: "2026-11-01", change: null, changedPointIds: [] as string[] },
  {
    version: String(INVITATION_TERMS.version),
    publishedOn: INVITATION_TERMS.date,
    change: "point 5 now also covers the photos and files an NGO uploads.",
    changedPointIds: ["sample-data"],
  },
];

function section(key: string): string {
  const found = INVITATION.brief.sections.find((item) => item.key === key);
  if (!found) throw new Error(`the fixture brief has no ${key} section`);
  return found.text;
}

function confirmedBrief() {
  const question = INVITATION.brief.openQuestions[0]!;
  const { document } = openingDocument({
    need: section("need"),
    topics: [
      {
        id: "priority",
        title: "Main priority",
        why: "A clear priority keeps the first version small.",
        suggestion: null,
        plannedQuestion: "What should improve first?",
      },
      {
        id: "info",
        title: "Information handled",
        why: "Less personal information means less risk.",
        suggestion: null,
        plannedQuestion: "What information will the tool keep?",
      },
      {
        id: "owner",
        title: "Maintenance owner",
        why: "Someone must look after the tool.",
        suggestion: null,
        plannedQuestion: "Who will look after the tool?",
      },
      {
        id: question.key,
        title: "Shift swaps",
        importance: "suggested",
        required: false,
        why: question.why,
        suggestion: null,
        plannedQuestion: question.question,
      },
    ],
  });
  const agree = (topic: StoredTopic | undefined, answer: string) => {
    if (topic)
      topic.state = {
        kind: "agreed",
        answer,
        source: { kind: "chat", round: 1 },
        answerMessageId: null,
      };
  };
  agree(document.topics.priority, section("priority"));
  agree(document.topics.info, section("information"));
  agree(document.topics.owner, section("owner"));
  document.usersToday = { text: section("users"), source: { kind: "chat", round: 1 } };
  document.successMeasure = { text: section("success"), source: { kind: "chat", round: 1 } };
  document.dataTier = {
    tier: 1,
    kinds: ["ordinary-pii"],
    reason: "names, phone numbers",
    responsibility: "ngo",
  };
  document.causeLabels = ["food security"];
  return document;
}

function earlierAgreement(scenario: InvitationScenario): { version: string; on: string } | null {
  const match = INVITATION_GIVEN[scenario].match;
  const current = String(INVITATION_TERMS.version);
  if (match.kind === "invited" && match.terms.kind === "current")
    return { version: current, on: match.terms.agreedOn };
  if (match.kind === "invited" && match.terms.kind === "outdated")
    return { version: "2", on: match.terms.agreedOn };
  if (match.kind === "started" && match.consent.terms.kind === "earlier")
    return { version: current, on: match.consent.terms.agreedOn };
  return null;
}

async function seedInvitation(
  stack: Stack,
  sut: Sut,
  w: { email(tag: string): string },
  scenario: InvitationScenario,
): Promise<Seed> {
  const adminEmail = w.email("invitation-admin");
  await sut.organizations.provisionPlatformAdmin(adminEmail);
  const adminBearer = await bearer(stack, adminEmail);
  const ngo = await sut.needs.provisionNgo(w.email("invitation-ngo"), { emailVerified: true });
  const started = await sut.needs.startNeed(ngo.session, {
    organizationId: ngo.organizationId,
    title: INVITATION.projectTitle,
    description: section("need"),
    urgency: "soon",
  });
  if (!started.ok) throw new Error(started.reason);
  const projectId = started.need.projectId;
  const posted = await sut.needs.submitNeed(ngo.session, {
    organizationId: ngo.organizationId,
    projectId,
  });
  if (!posted.ok) throw new Error(posted.reason);
  await creditProject(stack, ngo, projectId);
  const volunteerEmail = w.email("invitation-volunteer");
  const volunteer = await sut.needs.provisionVolunteer(volunteerEmail);
  const sql = sqlClient(stack);
  try {
    await sql`update public.organizations set name = ${INVITATION.ngoName}, country = 'United Kingdom' where id = ${ngo.organizationId}::uuid`;
    await sql`update public.acknowledgments set signer_name = ${INVITATION_VIEWER.name}
      where account_id = ${volunteer.accountId}::uuid and kind = 'platform_tos_and_promise'`;
    await sql`update public.volunteer_profiles set time_zone = ${Intl.DateTimeFormat().resolvedOptions().timeZone}
      where account_id = ${volunteer.accountId}::uuid`;
    await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      values (${projectId}::uuid, 1, ${JSON.stringify(confirmedBrief())}::text::jsonb, ${ngo.accountId}::uuid)`;
    await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
      values (${projectId}::uuid, 1, ${ngo.accountId}::uuid, 'Dana Okonkwo', ${`${INVITATION.brief.confirmedOn}T10:00:00Z`}::timestamptz, '[]'::jsonb)`;
    const contract = {
      summary: section("need"),
      userStories: [],
      suggestedStack: INVITATION.facts.skills,
      complexity: {
        tier: "small",
        rationale: "One list of shifts.",
        startSmallAdvice: "Start with sign-up.",
      },
      riskFlags: [],
      dataSensitivity: { tier: "tier1", rationale: "Volunteer names and phone numbers." },
      maintainabilityFit: { verdict: "fit", rationale: "The coordinator can run it by chat." },
      causeLabels: ["food security"],
    };
    await sql`insert into public.discovery_scopes (project_id, org_id, version, status, requested_by, elicitation, contract, markdown, cause_labels, served_model, settled_at)
      values (${projectId}::uuid, ${ngo.organizationId}::uuid, 1, 'current', ${ngo.accountId}::uuid, '{}'::jsonb,
        ${JSON.stringify(contract)}::text::jsonb, '# Scope', '{food security}', 'seed', clock_timestamp())`;
    const sizes: Record<string, [string, number]> = {
      "rota-photo": ["image/jpeg", 1_258_291],
      "volunteer-rules": ["application/pdf", 317_440],
    };
    for (const [index, file] of INVITATION_FILES.entries()) {
      const [mediaType, size] = sizes[file.id]!;
      await sql`insert into public.discovery_files (id, project_id, name, media_type, size_bytes, content_hash, status, created_by, created_at)
        values (gen_random_uuid(), ${projectId}::uuid, ${file.name}, ${mediaType}, ${size}, repeat(${String(index)}, 64), 'read',
          ${ngo.accountId}::uuid, clock_timestamp())`;
    }
    for (const terms of EARLIER_TERMS) {
      await sql`insert into public.volunteer_terms_versions (version, published_on, points, change, changed_point_ids)
        values (${terms.version}, ${terms.publishedOn}::date, ${JSON.stringify(INVITATION_TERMS.points)}::text::jsonb,
          ${terms.change}, ${terms.changedPointIds}::text[])`;
    }

    const volunteerBearer = await bearer(stack, volunteerEmail);
    const made = await functionPost(
      stack,
      "match-volunteer",
      { projectId, volunteerId: volunteer.accountId, reason: "pilot match by the founder" },
      adminBearer,
    );
    if (made.status !== 200)
      throw new Error(`match-volunteer answered ${made.status}: ${JSON.stringify(made.json)}`);
    const matchId = String(made.json.matchId);

    const agreement = earlierAgreement(scenario);
    if (agreement !== null) {
      await sql`insert into public.acknowledgments (account_id, kind, ip, text_version, signer_name, acknowledged_at)
        values (${volunteer.accountId}::uuid, 'volunteer_terms', null, ${agreement.version}, ${INVITATION_VIEWER.github},
          ${`${agreement.on}T10:00:00Z`}::timestamptz)`;
    }
    if (scenario === "invitation-expired") {
      const answerBy = INVITATION_GIVEN[scenario].invitation.answerBy;
      await sql`update public.volunteer_matches
        set created_at = ${`${answerBy}T10:00:00Z`}::timestamptz - interval '7 days', answer_by = ${`${answerBy}T10:00:00Z`}::timestamptz,
          answer_by_date = ${answerBy}::date
        where id = ${matchId}::uuid`;
    }
    if (scenario === "invitation-stopped")
      await declineRequest(stack, projectId, ngo.organizationId);
    if (scenario === "invitation-started") {
      const accepted = await functionPost(
        stack,
        "answer-match",
        { matchId, answer: "accept" },
        volunteerBearer,
      );
      if (accepted.status !== 200)
        throw new Error(
          `answer-match answered ${accepted.status}: ${JSON.stringify(accepted.json)}`,
        );
    }

    const [seeded] = (await sql`select to_char(answer_by_date, 'YYYY-MM-DD') as answer_by,
      to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as seeded_at
      from public.volunteer_matches where id = ${matchId}::uuid`) as {
      answer_by: string;
      seeded_at: string;
    }[];
    const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
      email: volunteerEmail,
      password: PASSWORD,
    });
    if (typeof login.json.access_token !== "string")
      throw new Error(`signing the volunteer in answered ${login.status}`);
    return {
      matchId,
      projectId,
      organizationId: ngo.organizationId,
      volunteerId: volunteer.accountId,
      volunteerEmail,
      answerBy: seeded!.answer_by,
      seededAt: seeded!.seeded_at,
      session: login.json,
    };
  } finally {
    await sql.close();
  }
}

async function removeSeededTerms(stack: Stack): Promise<void> {
  const sql = sqlClient(stack);
  try {
    await sql`delete from public.volunteer_terms_versions where version = any(${EARLIER_TERMS.map((terms) => terms.version)}::text[])`;
  } finally {
    await sql.close();
  }
}

function recordedCalls(stack: Stack, seed: Seed): () => Promise<InvitationCall[]> {
  return async () => {
    const sql = sqlClient(stack);
    try {
      const terms = (await sql`select text_version from public.acknowledgments
        where account_id = ${seed.volunteerId}::uuid and kind = 'volunteer_terms' and acknowledged_at > ${seed.seededAt}::timestamptz
        order by acknowledged_at`) as { text_version: string }[];
      const matches =
        (await sql`select state, decline_reason, decline_note from public.volunteer_matches
        where id = ${seed.matchId}::uuid and answered_at > ${seed.seededAt}::timestamptz`) as {
          state: string;
          decline_reason: string | null;
          decline_note: string | null;
        }[];
      const calls: InvitationCall[] = terms.map((row) => ({
        event: "terms-agreed",
        version: Number(row.text_version),
      }));
      for (const match of matches) {
        if (match.state === "consented") calls.push({ event: "consented" });
        if (match.state === "declined")
          calls.push({
            event: "declined",
            reason: match.decline_reason ?? "",
            note: match.decline_note,
          });
      }
      return calls;
    } finally {
      await sql.close();
    }
  };
}

function savingHeldByClock(page: ScreenPage, stack: Stack, volunteerId: string) {
  let release: (() => void) | null = null;
  let held: Promise<unknown> = Promise.resolve();
  const end = async () => {
    release?.();
    release = null;
    await held;
  };
  const wrapped: ScreenPage = {
    ...page,
    async installClock() {
      await page.installClock();
      const sql = sqlClient(stack);
      const gate = new Promise<void>((resolve) => (release = resolve));
      let locked = () => {};
      const lockTaken = new Promise<void>((resolve) => (locked = resolve));
      held = sql
        .begin(async (tx) => {
          await tx`select 1 from public.accounts where id = ${volunteerId}::uuid for update`;
          locked();
          await gate;
        })
        .finally(() => sql.close());
      await lockTaken;
    },
    async fastForward(ms) {
      await end();
      await page.fastForward(ms);
    },
  };
  return { page: wrapped, end };
}

function useInvitationScreens() {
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
  return async function withInvitation(
    ctx: AtContext<"req-007", "matching">,
    given: Given,
    body: (screen: InvitationPage) => Promise<void>,
  ) {
    if (TIER !== "loop" && TIER !== "integration")
      throw new AtPending(
        ctx.atId,
        "sut-missing",
        "the invitation screen runs at the loop and integration tiers",
      );
    const { w, sut } = await ctx.open();
    try {
      const seed = stack ? await seedInvitation(stack, sut as Sut, w, given.scenario) : null;
      const opened = await driver.open({
        viewport: given.viewport,
        url: (base) =>
          seed
            ? `${base}/invitations/${seed.matchId}`
            : shellUrl(base, given.scenario, "volunteer-invitation"),
        probeName: INVITATION_CALL_PROBE,
        ...(stack && seed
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
      const held = stack && seed ? savingHeldByClock(opened.page, stack, seed.volunteerId) : null;
      try {
        const screen =
          stack && seed && held
            ? new InvitationPage(
                held.page,
                given.viewport,
                seed.answerBy,
                recordedCalls(stack, seed),
                { id: seed.volunteerId, email: seed.volunteerEmail },
                () => declineRequest(stack, seed.projectId, seed.organizationId),
              )
            : new InvitationPage(
                opened.page,
                given.viewport,
                INVITATION_GIVEN[given.scenario].invitation.answerBy,
              );
        await screen.ready();
        await body(screen);
      } finally {
        await held?.end();
        await opened.close();
      }
    } finally {
      if (stack) await removeSeededTerms(stack);
    }
  };
}

export const invitationScreens = useInvitationScreens;

export async function endSessions(accountId: string): Promise<void> {
  const sql = sqlClient(stackFromEnv());
  try {
    await sql`delete from auth.sessions where user_id = ${accountId}::uuid`;
  } finally {
    await sql.close();
  }
}

export async function signInAgain(page: ScreenPage, email: string): Promise<void> {
  await page.click(id(testIds.signInButton));
  await eventually(
    "the sign-in form opens",
    () => page.count([{ testId: "signin-form" }]),
    (count) => count > 0,
    15_000,
  );
  await page.fill([{ testId: "signin-email" }], email);
  await page.fill([{ testId: "signin-password" }], PASSWORD);
  await page.click([{ testId: "signin-submit" }]);
}

export async function checkAnswerBySetAtFirstRead(
  ctx: AtContext<"req-007", "matching">,
): Promise<void> {
  const stack = stackFromEnv();
  const { w, sut } = await ctx.open();
  const seed = await seedInvitation(stack, sut as Sut, w, "invitation-first");
  const token = String((seed.session as { access_token: unknown }).access_token);
  const sql = sqlClient(stack);
  try {
    await sql`update public.volunteer_profiles set time_zone = 'UTC' where account_id = ${seed.volunteerId}::uuid`;
    const [far] = (await sql`select z.name,
        to_char((m.created_at at time zone z.name)::date + 7, 'YYYY-MM-DD') as answer_by
      from public.volunteer_matches m,
        (values ('Pacific/Kiritimati'), ('Pacific/Pago_Pago')) as z(name)
      where m.id = ${seed.matchId}::uuid
        and (m.created_at at time zone z.name)::date <> (m.created_at at time zone 'UTC')::date
      limit 1`) as { name: string; answer_by: string }[];
    const firstRead = await functionPost(
      stack,
      "volunteer-invitation",
      { matchId: seed.matchId, timeZone: far!.name },
      token,
    );
    expect(firstRead.status).toBe(200);
    expect(
      (firstRead.json.invitation as { answerBy: unknown }).answerBy,
      `the first read in ${far!.name} sets the answer-by date in that calendar`,
    ).toBe(far!.answer_by);
    const home = await functionPost(stack, "volunteer-home", { timeZone: "UTC" }, token);
    expect(home.status).toBe(200);
    expect(
      (home.json.invitation as { answerBy: unknown }).answerBy,
      "a later read in another zone keeps the date",
    ).toBe(far!.answer_by);
    const [stored] =
      (await sql`select to_char(answer_by at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') as cutoff
      from public.volunteer_matches where id = ${seed.matchId}::uuid`) as { cutoff: string }[];
    expect(stored!.cutoff, "the cutoff is 23:59:59 on that date in the current zone").toBe(
      `${far!.answer_by} 23:59:59`,
    );
  } finally {
    await sql.close();
    await removeSeededTerms(stack);
  }
}
