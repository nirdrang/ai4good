import { authPost, functionPost, sqlClient, type Stack } from "../../harness/live-stack.ts";
import { testOpening } from "../../harness/discovery-topic-plan.ts";
import type { NeedsSut } from "../req-003/_contract.ts";
import { bearer, creditProject, declineRequest, PASSWORD } from "../req-007/_match.ts";
import {
  INVITATION,
  NEWER_WAITING,
  NGO_NAME,
  OLDEST_WAITING,
  PROJECT_TITLE,
  REPO_URL,
  VOLUNTEER,
  VOLUNTEER_PROFILE,
} from "../../../../design/astra/src/volunteer-home-fixture-data.ts";
import type { VolunteerHomeScenario } from "../../../../design/astra/src/volunteer-home-givens.ts";

export type HomeSut = NeedsSut & {
  organizations: { provisionPlatformAdmin(email: string): Promise<unknown> };
};

export type HomeSeed = {
  session: unknown;
  volunteerId: string;
  projectId: string | null;
  organizationId: string | null;
  matchId: string | null;
  matchedOn: string | null;
  answerBy: string | null;
};

const SHA = "0".repeat(40);

const CAUSE_LABELS: Record<string, string> = { food: "food security", education: "education" };

async function seedProject(stack: Stack, sut: HomeSut, email: (tag: string) => string) {
  const ngoEmail = email("home-ngo");
  const ngo = await sut.provisionNgo(ngoEmail, { emailVerified: true });
  const started = await sut.startNeed(ngo.session, {
    organizationId: ngo.organizationId,
    title: PROJECT_TITLE,
    description: INVITATION.summary,
    urgency: "soon",
  });
  if (!started.ok) throw new Error(started.reason);
  const projectId = started.need.projectId;
  const sql = sqlClient(stack);
  try {
    await sql`update public.organizations set name = ${NGO_NAME} where id = ${ngo.organizationId}::uuid`;
    await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
      values (${projectId}::uuid, 1, ${JSON.stringify(testOpening(INVITATION.summary).document)}::text::jsonb, ${ngo.accountId}::uuid)`;
    await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
      values (${projectId}::uuid, 1, ${ngo.accountId}::uuid, 'Dana Okonkwo', clock_timestamp(), '[]'::jsonb)`;
    const contract = {
      summary: INVITATION.summary,
      userStories: [],
      suggestedStack: INVITATION.skills,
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
  } finally {
    await sql.close();
  }
  await creditProject(stack, ngo, projectId);
  return { projectId, organizationId: ngo.organizationId };
}

async function seedQuestions(stack: Stack, projectId: string, volunteerId: string) {
  const sql = sqlClient(stack);
  try {
    const [section] =
      (await sql`insert into public.prd_sections (project_id, stable_key, title, ordinal, required, state, file_path)
      values (${projectId}::uuid, 'shifts', 'Shifts', 1, true, 'open', 'shifts.md') returning id`) as {
        id: string;
      }[];
    const [chat] = (await sql`insert into public.prd_chats (project_id, kind)
      values (${projectId}::uuid, 'main') returning id`) as { id: string }[];
    let ordinal = 0;
    const message = async (actor: "ai" | "dev" | "ngo", text: string, at: string) => {
      ordinal += 1;
      const [row] =
        (await sql`insert into public.prd_messages (project_id, chat_id, ordinal, actor_kind, actor_name, actor_id, parts, created_at)
        values (${projectId}::uuid, ${chat!.id}::uuid, ${ordinal}, ${actor}, ${actor}, ${actor === "dev" ? volunteerId : null},
          ${JSON.stringify([{ type: "text", text }])}::text::jsonb, ${at}::timestamptz) returning id`) as {
          id: string;
        }[];
      return row!.id;
    };
    await message("dev", "Let us start with the shifts.", "2026-12-08T12:00:00Z");
    const questions: { text: string; askedAt: string; answer: string | null }[] = [
      {
        text: "How many volunteers come on a weekday?",
        askedAt: "2026-12-08T12:00:00Z",
        answer: "About 12.",
      },
      {
        text: "Who sends the shift reminders today?",
        askedAt: "2026-12-08T13:00:00Z",
        answer: "The coordinator, by text.",
      },
      { text: OLDEST_WAITING.text, askedAt: `${OLDEST_WAITING.askedOn}T12:00:00Z`, answer: null },
      { text: NEWER_WAITING.text, askedAt: `${NEWER_WAITING.askedOn}T12:00:00Z`, answer: null },
    ];
    for (const question of questions) {
      const intro = await message("ai", question.text, question.askedAt);
      const [row] =
        (await sql`insert into public.prd_questions (project_id, section_id, audience, status, body, why_now, options, blocking, intro_message)
        values (${projectId}::uuid, ${section!.id}::uuid, 'ngo', ${question.answer === null ? "posted" : "complete"}, ${question.text},
          'The volunteer needs it to write the topic.', array['Yes', 'No']::text[], false, ${intro}::uuid) returning id`) as {
          id: string;
        }[];
      if (question.answer === null) continue;
      const said = await message("ngo", question.answer, question.askedAt);
      await sql`insert into public.prd_answers (project_id, question_id, version, body, message_id)
        values (${projectId}::uuid, ${row!.id}::uuid, 1, ${question.answer}, ${said}::uuid)`;
    }
  } finally {
    await sql.close();
  }
}

export async function seedHome(
  stack: Stack,
  sut: HomeSut,
  email: (tag: string) => string,
  scenario: VolunteerHomeScenario,
): Promise<HomeSeed> {
  const volunteerEmail = email("home-volunteer");
  const volunteer = await sut.provisionVolunteer(volunteerEmail);
  const volunteerId = volunteer.accountId;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sql = sqlClient(stack);
  try {
    await sql`update auth.users set email = 'retired-' || id || '@example.org' where email = ${VOLUNTEER.email}`;
    await sql`update auth.users set email = ${VOLUNTEER.email} where id = ${volunteerId}::uuid`;
    await sql`update public.acknowledgments set signer_name = ${VOLUNTEER.name}
      where account_id = ${volunteerId}::uuid and kind = 'platform_tos_and_promise'`;
    const profile = VOLUNTEER_PROFILE;
    await sql`update public.volunteer_profiles set
        github_handle = ${VOLUNTEER.github.login},
        repository_count = ${profile.github.publicRepos},
        contribution_summary = ${profile.github.recentActivity},
        top_languages = ${profile.github.topLanguages}::text[],
        skills = ${profile.skills}::text[],
        availability_hours_per_week = ${profile.hours},
        bio = ${profile.bio},
        time_zone = ${timeZone}
      where account_id = ${volunteerId}::uuid`;
    for (const cause of profile.causes)
      await sql`insert into public.volunteer_profile_causes (account_id, label)
        values (${volunteerId}::uuid, ${CAUSE_LABELS[cause]!})`;
  } finally {
    await sql.close();
  }

  let projectId: string | null = null;
  let organizationId: string | null = null;
  let matchId: string | null = null;
  let matchedOn: string | null = null;
  let answerBy: string | null = null;
  if (scenario !== "new" && scenario !== "profile") {
    ({ projectId, organizationId } = await seedProject(stack, sut, email));
    const adminEmail = email("home-admin");
    await sut.organizations.provisionPlatformAdmin(adminEmail);
    const made = await functionPost(
      stack,
      "match-volunteer",
      { projectId, volunteerId, reason: "pilot match by the founder" },
      await bearer(stack, adminEmail),
    );
    if (made.status !== 200)
      throw new Error(`match-volunteer answered ${made.status}: ${JSON.stringify(made.json)}`);
    matchId = String(made.json.matchId);
    const dated = sqlClient(stack);
    try {
      const [row] =
        (await dated`select to_char(created_at at time zone ${timeZone}, 'YYYY-MM-DD') as matched_on,
          to_char(answer_by_date, 'YYYY-MM-DD') as answer_by
        from public.volunteer_matches where id = ${matchId}::uuid`) as {
          matched_on: string;
          answer_by: string;
        }[];
      matchedOn = row!.matched_on;
      answerBy = row!.answer_by;
    } finally {
      await dated.close();
    }
    const volunteerBearer = await bearer(stack, VOLUNTEER.email);
    const answer =
      scenario === "declined"
        ? { matchId, answer: "decline", reason: "no-time" }
        : { matchId, answer: "accept", agreedTermsVersion: "1" };
    if (scenario === "stopped") {
      await declineRequest(stack, projectId, organizationId);
    } else if (scenario !== "invited") {
      const answered = await functionPost(stack, "answer-match", answer, volunteerBearer);
      if (answered.status !== 200)
        throw new Error(
          `answer-match answered ${answered.status}: ${JSON.stringify(answered.json)}`,
        );
    }
    if (scenario === "prd" || scenario === "design" || scenario === "accepted") {
      const sql2 = sqlClient(stack);
      try {
        const closed = scenario === "design";
        await sql2`insert into public.prd_records (project_id, discovery_revision, state, current_revision, snapshot_sequence, closed_revision, repo_name, repo_url)
          values (${projectId}::uuid, 1, ${closed ? "closed" : "open"}, 1, 0, ${closed ? 1 : null},
            'harbor-volunteer-scheduling', ${scenario === "accepted" ? null : REPO_URL})`;
        if (closed)
          await sql2`insert into public.prd_revisions (project_id, revision, discovery_revision, manifest, commit_sha, created_at)
            values (${projectId}::uuid, 1, 1, '{}'::jsonb, ${SHA}, now() - interval '3 days')`;
      } finally {
        await sql2.close();
      }
      if (scenario === "prd") await seedQuestions(stack, projectId, volunteerId);
    }
  }

  const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
    email: VOLUNTEER.email,
    password: PASSWORD,
  });
  if (typeof login.json.access_token !== "string")
    throw new Error(`signing the volunteer in answered ${login.status}`);
  return {
    session: login.json,
    volunteerId,
    projectId,
    organizationId,
    matchId,
    matchedOn,
    answerBy,
  };
}
