import { randomUUID } from "node:crypto";
import { testOpening } from "../../harness/discovery-topic-plan.ts";
import { sqlClient, type Stack } from "../../harness/live-stack.ts";
import {
  PROJECT_PAGE_FILES,
  PROJECT_PAGE_IDENTITY,
  PROJECT_PAGE_PEOPLE,
  PROJECT_PAGE_PRD,
  PROJECT_PAGE_REPO,
  PROJECT_PAGE_REQUIREMENTS,
  PROJECT_PAGE_VOLUNTEER,
} from "../../../../design/astra/src/project-page-fixture-data.ts";
import {
  hasScope,
  isBriefPublished,
  isMatched,
  type ProjectPageGiven,
  type ProjectPageWho,
} from "../../../../design/astra/src/project-page-givens.ts";
import type { NeedsSut } from "../req-003/_contract.ts";

export const PASSWORD = "correct horse battery staple";

export type Person = { accountId: string; email: string };
export type Cast = Record<Exclude<ProjectPageWho, "public">, Person> & { organizationId: string };

export async function adminUser(stack: Stack, email: string): Promise<string> {
  const created = await fetch(`${stack.apiUrl.replace(/\/$/, "")}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: stack.serviceRoleKey,
      Authorization: `Bearer ${stack.serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
  });
  const user = (await created.json()) as { id?: string };
  if (created.status >= 400 || !user.id)
    throw new Error(`creating ${email} answered ${created.status}`);
  return user.id;
}

export async function seedCast(
  stack: Stack,
  sut: Pick<NeedsSut, "provisionNgo" | "provisionVolunteer">,
  email: (label: string) => string,
): Promise<Cast> {
  const sql = sqlClient(stack);
  const people = PROJECT_PAGE_PEOPLE;
  try {
    for (const person of Object.values(people))
      await sql`update auth.users set email = 'retired-' || id || '@example.test' where email = ${person.email}`;
    const named = async (who: keyof typeof people, accountId: string) => {
      await sql`update auth.users set email = ${people[who].email} where id = ${accountId}::uuid`;
      await sql`update public.acknowledgments set signer_name = ${people[who].name} where account_id = ${accountId}::uuid`;
      return { accountId, email: people[who].email };
    };
    const ngo = await sut.provisionNgo(email("page-ngo"), { emailVerified: true });
    const otherNgo = await sut.provisionNgo(email("page-other-ngo"), { emailVerified: true });
    const volunteer = await sut.provisionVolunteer(email("page-volunteer"));
    const unassigned = await sut.provisionVolunteer(email("page-unassigned"));
    const admin = await adminUser(stack, email("page-admin"));
    await sql`insert into public.accounts (id, account_type) values (${admin}::uuid, 'platform_admin')`;
    const noRole = await adminUser(stack, email("page-no-role"));
    const identity = PROJECT_PAGE_IDENTITY;
    await sql`update public.organizations set name = ${identity.ngo.name}, country = ${identity.ngo.country}
      where id = ${ngo.organizationId}::uuid`;
    await sql`update public.organizations set name = 'Riverside Food Bank' where id = ${otherNgo.organizationId}::uuid`;
    await sql`insert into public.org_vetting (org_id, vetted, vetted_by_account_id, vetted_at, organization_name,
        public_reference_url, contact_name, contact_title, authority_attestation, evidence_type, note)
      values (${ngo.organizationId}::uuid, true, ${admin}::uuid, now(), ${identity.ngo.name},
        'https://harborkitchen.org.uk', ${people["ngo-admin"].name}, 'Coordinator',
        'The named contact attests they have authority to bind the organisation.', 'organization_website',
        'The public website matches the registry listing.')`;
    for (const [account, handle, name] of [
      [volunteer.accountId, PROJECT_PAGE_VOLUNTEER.github, PROJECT_PAGE_VOLUNTEER.name],
      [unassigned.accountId, "tombecker", people["unassigned-volunteer"].name],
    ] as const) {
      await sql`update public.volunteer_profiles set github_handle = ${handle} where account_id = ${account}::uuid`;
      await sql`update auth.identities set identity_data = identity_data || jsonb_build_object('full_name', ${name}::text)
        where user_id = ${account}::uuid and provider = 'github'`;
    }
    return {
      organizationId: ngo.organizationId,
      "ngo-admin": await named("ngo-admin", ngo.accountId),
      "other-ngo-admin": await named("other-ngo-admin", otherNgo.accountId),
      volunteer: await named("volunteer", volunteer.accountId),
      "unassigned-volunteer": await named("unassigned-volunteer", unassigned.accountId),
      "platform-admin": await named("platform-admin", admin),
      "no-role": await named("no-role", noRole),
    };
  } finally {
    await sql.close();
  }
}

export const DECLINE_REASON = "The shift tool needs a developer to keep it running for years.";

const SHA = "0123456789abcdef0123456789abcdef01234567";

export type SeededProject = {
  projectId: string;
  fileIds: ReadonlyMap<string, string>;
};

export async function seedProject(
  stack: Stack,
  cast: Cast,
  given: ProjectPageGiven,
): Promise<SeededProject> {
  const sql = sqlClient(stack);
  const identity = PROJECT_PAGE_IDENTITY;
  const org = cast.organizationId;
  const dana = cast["ngo-admin"].accountId;
  const maya = cast.volunteer.accountId;
  try {
    await sql`update public.org_vetting set vetted = ${!given.unvetted} where org_id = ${org}::uuid`;
    const [project] = (await sql`insert into public.projects (org_id, name, created_at)
      values (${org}::uuid, ${identity.title}, '2026-11-20T09:00:00Z') returning id`) as {
      id: string;
    }[];
    if (!project) throw new Error("no project row");
    const projectId = project.id;
    await sql`insert into public.need_intakes (project_id, org_id, description, urgency, stage, submitted_at, updated_at)
      values (${projectId}::uuid, ${org}::uuid, ${identity.need.text}, ${identity.need.urgency}::public.need_urgency,
        'discovery_in_progress', ${identity.need.postedAt}::timestamptz, now())`;
    if (hasScope(given))
      await sql`insert into public.discovery_scopes (project_id, org_id, version, status, requested_by, elicitation,
          contract, markdown, cause_labels, served_model, settled_at)
        values (${projectId}::uuid, ${org}::uuid, 1, 'current', ${dana}::uuid, '{}'::jsonb,
          ${JSON.stringify({ complexity: { tier: "small" } })}::text::jsonb, '',
          array(select jsonb_array_elements_text(${JSON.stringify(identity.causes)}::text::jsonb)), 'page-seed', now())`;
    const files = PROJECT_PAGE_FILES.map((file) => ({ ...file, seededId: randomUUID() }));
    const seeded = { projectId, fileIds: new Map(files.map((file) => [file.id, file.seededId])) };
    for (const [index, file] of files.entries()) {
      const digest = { facts: [{ sectionId: "context", text: file.description }], questions: [] };
      await sql`insert into public.discovery_files (id, project_id, name, media_type, size_bytes, content_hash, status,
          digest, created_by, created_at)
        values (${file.seededId}::uuid, ${projectId}::uuid, ${file.name},
          ${file.type === "PDF" ? "application/pdf" : "image/jpeg"}, ${file.sizeBytes},
          ${String(index + 1).padStart(64, "0")}, 'read', ${JSON.stringify(digest)}::text::jsonb,
          ${dana}::uuid, ${file.addedAt}::timestamptz)`;
    }
    const brief = testOpening(identity.need.text);
    const writeBrief = (revision: number) =>
      sql`insert into public.brief_revisions (project_id, revision, document, created_by)
        values (${projectId}::uuid, ${revision}, ${JSON.stringify(brief.document)}::text::jsonb, ${dana}::uuid)`;
    await writeBrief(brief.revision);
    const confirmed =
      given.stage === "not-going-ahead" ? given.publishedBeforeDecline : given.stage !== "chat";
    if (confirmed || given.editedAfterConfirming)
      await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
        values (${projectId}::uuid, ${brief.revision}, ${dana}::uuid, ${cast["ngo-admin"].email}, now(), '[]'::jsonb)`;
    if (given.editedAfterConfirming) await writeBrief(brief.revision + 1);
    if (isBriefPublished(given))
      await sql`insert into public.discovery_publications (project_id, revision, published_at, published_by)
        values (${projectId}::uuid, ${brief.revision}, now(), ${dana}::uuid)`;
    if (given.stage === "not-going-ahead") {
      const [turn] =
        (await sql`insert into public.discovery_turns (project_id, org_id, seq, status, billing, utc_day,
          user_message, request_settings, max_output_tokens, reserved_micros, reserved_credits, charged_credits,
          opened_at, settled_at)
        values (${projectId}::uuid, ${org}::uuid, 1, 'failed', 'fuel', current_date, 'seed', '{}'::jsonb, 0, 0, 0, 0,
          now(), now()) returning id`) as { id: string }[];
      if (!turn) throw new Error("no discovery turn for the declined project");
      await sql`insert into public.discovery_declines (project_id, org_id, turn_id, cause, reason, reshaping)
        values (${projectId}::uuid, ${org}::uuid, ${turn.id}::uuid, 'developer-maintenance', ${DECLINE_REASON},
          'A simple sign-up form that your staff can change themselves.')`;
    }
    if (!isMatched(given)) return seeded;

    await sql`update public.projects set assigned_volunteer_id = ${maya}::uuid where id = ${projectId}::uuid`;
    await sql`update public.projects set volunteer_assigned_at = ${PROJECT_PAGE_VOLUNTEER.acceptedAt}::timestamptz
      where id = ${projectId}::uuid`;
    const closed = given.stage === "design";
    await sql`insert into public.prd_records (project_id, discovery_revision, state, current_revision, snapshot_sequence,
        closed_revision, repo_name, repo_url)
      values (${projectId}::uuid, ${brief.revision}, ${closed ? "closed" : "open"}, 1, 0, ${closed ? 1 : null},
        'volunteer-shift-scheduling', ${PROJECT_PAGE_REPO})`;
    const sections = closed
      ? PROJECT_PAGE_REQUIREMENTS.map((item) => ({
          title: item.title,
          required: item.priority === "must",
          agreed: true,
        }))
      : Array.from({ length: PROJECT_PAGE_PRD.topicsTotal }, (_, index) => ({
          title: `Topic ${index + 1}`,
          required: true,
          agreed: index < PROJECT_PAGE_PRD.topicsAgreed,
        }));
    for (const [index, section] of sections.entries())
      await sql`insert into public.prd_sections (project_id, stable_key, title, ordinal, required, state, file_path)
        values (${projectId}::uuid, ${`topic-${index + 1}`}, ${section.title}, ${index + 1}, ${section.required},
          ${section.agreed ? "confirmed" : "open"}, ${`topic-${index + 1}.md`})`;
    if (closed) {
      await sql`insert into public.prd_revisions (project_id, revision, discovery_revision, manifest, commit_sha)
        values (${projectId}::uuid, 1, ${brief.revision}, '{}'::jsonb, ${SHA})`;
      await sql`insert into public.prd_closes (project_id, revision, manifest, commit_sha, actor_id, closed_anyway, created_at)
        values (${projectId}::uuid, 1, '{}'::jsonb, ${SHA}, ${maya}::uuid, false, ${PROJECT_PAGE_PRD.closedAt}::timestamptz)`;
      return seeded;
    }
    const [chat] =
      (await sql`insert into public.prd_chats (project_id, kind) values (${projectId}::uuid, 'main')
      returning id`) as { id: string }[];
    if (!chat) throw new Error("no PRD chat row");
    for (let index = 0; index < PROJECT_PAGE_PRD.waiting.count; index += 1) {
      const [message] = (await sql`insert into public.prd_messages
          (project_id, chat_id, ordinal, actor_kind, actor_name, parts, created_at)
        values (${projectId}::uuid, ${chat.id}::uuid, ${index + 1}, 'ai', 'ai4good AI',
          ${JSON.stringify([{ type: "text", text: `Question ${index + 1} for the kitchen` }])}::text::jsonb,
          now() - make_interval(days => ${2 - index}::int, hours => 1))
        returning id, created_at`) as { id: string; created_at: Date }[];
      if (!message) throw new Error("no PRD message row");
      if (!given.waiting) continue;
      await sql`insert into public.prd_questions
          (project_id, section_id, audience, status, body, why_now, options, blocking, intro_message, posted_at)
        select ${projectId}::uuid, s.id, 'ngo', 'posted', ${`Question ${index + 1} for the kitchen`},
          'The volunteer needs it to write the topic.', array['Yes', 'No']::text[], true, ${message.id}::uuid,
          ${message.created_at}::timestamptz
          from public.prd_sections s where s.project_id = ${projectId}::uuid and s.ordinal = ${PROJECT_PAGE_PRD.topicsAgreed + index + 1}`;
    }
    return seeded;
  } finally {
    await sql.close();
  }
}
