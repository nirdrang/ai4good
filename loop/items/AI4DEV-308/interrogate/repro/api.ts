import { stackFromLocalStatus } from "../../../../../tests/at/harness/local-stack.ts";
import { authPost, sqlClient } from "../../../../../tests/at/harness/live-stack.ts";
import { ageWords } from "../../../../../src/components/project-page/model.ts";
import seed from "./seed.json";

const root = new URL("../../../../../", import.meta.url).pathname;
const stack = stackFromLocalStatus(root);
const sql = sqlClient(stack);

async function page(projectId: string, token?: string) {
  const res = await fetch(`${stack.apiUrl}/functions/v1/project-page`, {
    method: "POST",
    headers: {
      apikey: stack.anonKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ organizationId: seed.org, projectId }),
  });
  return { status: res.status, json: await res.json() };
}
const accountId = (who: string) => (seed.accounts as Record<string, { accountId: string }>)[who]!.accountId;
async function token(who: string): Promise<string> {
  const [user] = await sql`select email from auth.users where id = ${accountId(who)}::uuid`;
  const login = await authPost(stack, "/auth/v1/token?grant_type=password", { email: user.email, password: seed.password });
  if (typeof login.json.access_token !== "string") throw new Error(`login ${who}: ${login.status}`);
  return login.json.access_token;
}
const line = (who: string, r: { status: number; json: any }) =>
  `${who.padEnd(22)} status=${r.status} viewer=${r.json.viewer} canOpenFiles=${r.json.page?.canOpenFiles} workspaces=${r.json.page?.workspaces ? r.json.page.workspaces.role : null}`;

try {
  const mode = process.argv[2];
  if (mode === "viewers") {
    for (const who of ["unassigned-volunteer", "volunteer", "ngo-admin"]) console.log(line(who, await page(seed.prd, await token(who))));
  } else if (mode === "deactivated") {
    for (const who of ["ngo-admin", "volunteer", "platform-admin"]) {
      const bearer = await token(who);
      await sql`update public.accounts set lifecycle = 'deactivated' where id = ${accountId(who)}::uuid`;
      try {
        console.log(`DEACTIVATED ${line(who, await page(seed.prd, bearer))}`);
      } finally {
        await sql`update public.accounts set lifecycle = 'active' where id = ${accountId(who)}::uuid`;
      }
    }
  } else if (mode === "question-age") {
    await sql
      .begin(async (tx) => {
        const projectId = seed.quiet;
        const [section] = await tx`select id from public.prd_sections where project_id = ${projectId}::uuid and state = 'open' order by ordinal limit 1`;
        const [chat] = await tx`insert into public.prd_chats (project_id, kind) values (${projectId}::uuid, 'main') returning id`;
        const [intro] = await tx`insert into public.prd_messages (project_id, chat_id, ordinal, actor_kind, actor_name, parts, created_at)
          values (${projectId}::uuid, ${chat.id}::uuid, 1, 'ai', 'ai4good AI', '[]'::jsonb, clock_timestamp() - interval '8 days 1 hour') returning id`;
        const [question] = await tx`insert into public.prd_questions (project_id, section_id, audience, status, body, why_now, options, blocking, intro_message)
          values (${projectId}::uuid, ${section.id}::uuid, 'ngo', 'suggested', 'Do you need a shared calendar?',
          'The calendar affects the plan.', array['Yes', 'No'], true, ${intro.id}::uuid) returning id, row_revision`;
        const [before] = await tx`select public.project_page(${accountId("ngo-admin")}::uuid, ${projectId}::uuid)->'prd' as prd`;
        console.log(`before posting: waitingCount=${before.prd.waitingCount}`);
        await tx`select public.prd_question_post(${accountId("volunteer")}::uuid, ${projectId}::uuid, ${question.id}::uuid, ${question.row_revision}::bigint)`;
        const [after] = await tx`select public.project_page(${accountId("ngo-admin")}::uuid, ${projectId}::uuid) as page`;
        console.log(`just posted (question drafted 8 days ago): waitingCount=${after.page.prd.waitingCount} displayed age=${ageWords(after.page.prd.oldestAskedAt, after.page.asOf)}`);
        throw new Error("rollback");
      })
      .catch((error: Error) => {
        if (error.message !== "rollback") throw error;
      });
  } else throw new Error("use viewers, deactivated or question-age");
} finally {
  await sql.close();
}
