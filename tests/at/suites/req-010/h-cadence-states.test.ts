import { expect } from "vitest";
import { sqlClient, stackFromEnv } from "../../harness/live-stack.ts";
import type { NeedsSut, World } from "../req-003/_contract.ts";
import { atTest, AtPending } from "./_bind.ts";

type Sql = ReturnType<typeof sqlClient>;
type State = "working" | "waiting" | "idle" | "done";
type Party = "ngo" | "volunteer" | "fuel";
type Cadence = {
  counts: Record<State, number>;
  changes: { current: number; prior: number };
  lastChangeAt: string | null;
  oldestWaiting: { itemKey: string; since: string; waitingOn: Party } | null;
};

const HOUR = 3_600_000;
const NOW = Date.parse("2026-12-10T12:00:00Z");
const before = (hours: number) => new Date(NOW - hours * HOUR).toISOString();
const TIMED = { timeoutMs: { integration: 120_000 } } as const;

const liveOnly = (id: string) => async () => {
  throw new AtPending(
    id,
    "sut-missing",
    "Work states are recorded in the database, so this runs on the live stack only.",
  );
};

async function project(sut: NeedsSut, w: World, label: string): Promise<string> {
  const ngo = await sut.provisionNgo(w.email(`ngo-${label}`), { emailVerified: true });
  const started = await sut.startNeed(ngo.session, {
    organizationId: ngo.organizationId,
    title: `Kitchen rota ${label}`,
    description: "Coordinate volunteers across three kitchens.",
  });
  if (!started.ok) throw new Error(started.reason);
  const submitted = await sut.submitNeed(ngo.session, {
    organizationId: ngo.organizationId,
    projectId: started.need.projectId,
  });
  if (!submitted.ok) throw new Error(submitted.reason);
  return started.need.projectId;
}

async function record(
  sql: Sql,
  projectId: string,
  item: string,
  state: State,
  party: Party | null,
  at: string,
): Promise<boolean> {
  const rows =
    (await sql`select public.record_work_state(${projectId}::uuid, ${item}, ${state}::public.work_state,
      ${party}::public.work_party, ${at}::timestamptz) as wrote`) as Array<{ wrote: boolean }>;
  return rows[0].wrote;
}

async function cadence(sql: Sql, projectId: string): Promise<Cadence> {
  const rows =
    (await sql`select public.project_cadence(${projectId}::uuid, ${new Date(NOW).toISOString()}::timestamptz,
      interval '7 days')::text as value`) as Array<{ value: string }>;
  return JSON.parse(rows[0].value) as Cadence;
}

const instant = (value: string | null | undefined) => (value == null ? null : Date.parse(value));

atTest("AT-010.33", "work states are recorded once per change and cadence reads them", TIMED, {
  default: liveOnly("AT-010.33"),
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const projectId = await project(sut, w, "cadence");
    const sql = sqlClient(stackFromEnv());
    try {
      expect(await cadence(sql, projectId)).toEqual({
        counts: { working: 0, waiting: 0, idle: 0, done: 0 },
        changes: { current: 0, prior: 0 },
        lastChangeAt: null,
        oldestWaiting: null,
      });

      expect(await record(sql, projectId, "old", "done", null, before(20 * 24))).toBe(true);
      expect(await record(sql, projectId, "a", "working", null, before(10 * 24))).toBe(true);
      expect(
        await record(sql, projectId, "a", "working", null, before(9 * 24)),
        "the same state again writes nothing",
      ).toBe(false);
      expect(await record(sql, projectId, "d", "working", null, before(72))).toBe(true);
      expect(await record(sql, projectId, "c", "idle", null, before(48))).toBe(true);
      expect(await record(sql, projectId, "b", "waiting", "ngo", before(30))).toBe(true);
      expect(await record(sql, projectId, "e", "working", null, before(24))).toBe(true);
      expect(
        await record(sql, projectId, "b", "waiting", "ngo", before(12)),
        "the same wait again writes nothing",
      ).toBe(false);
      expect(await record(sql, projectId, "d", "done", null, before(6))).toBe(true);

      const first = await cadence(sql, projectId);
      expect(first.counts).toEqual({ working: 2, waiting: 1, idle: 1, done: 2 });
      expect(first.changes).toEqual({ current: 5, prior: 1 });
      expect(instant(first.lastChangeAt)).toBe(Date.parse(before(6)));
      expect(first.oldestWaiting?.itemKey).toBe("b");
      expect(first.oldestWaiting?.waitingOn).toBe("ngo");
      expect(instant(first.oldestWaiting?.since)).toBe(Date.parse(before(30)));

      expect(await record(sql, projectId, "f", "waiting", "fuel", before(2))).toBe(true);
      const second = await cadence(sql, projectId);
      expect(second.counts).toEqual({ working: 2, waiting: 2, idle: 1, done: 2 });
      expect(second.oldestWaiting?.itemKey, "the older wait stays the oldest").toBe("b");

      expect(await record(sql, projectId, "b", "working", null, before(1))).toBe(true);
      const third = await cadence(sql, projectId);
      expect(third.counts).toEqual({ working: 3, waiting: 1, idle: 1, done: 2 });
      expect(third.changes).toEqual({ current: 7, prior: 1 });
      expect(instant(third.lastChangeAt)).toBe(Date.parse(before(1)));
      expect(third.oldestWaiting?.itemKey).toBe("f");
      expect(third.oldestWaiting?.waitingOn).toBe("fuel");
      expect(instant(third.oldestWaiting?.since)).toBe(Date.parse(before(2)));
    } finally {
      await sql.close();
    }
  },
});

atTest(
  "AT-010.34",
  "a PRD question records the work state of each status it moves through",
  TIMED,
  {
    default: liveOnly("AT-010.34"),
    integration: async ({ open }) => {
      const { w, sut } = await open();
      const projectId = await project(sut, w, "questions");
      await sut.seedProjectIdentityAsOperator(projectId, {
        volunteer: null,
        scope: null,
        prd: { state: "open", repoUrl: null },
      });
      const sql = sqlClient(stackFromEnv());
      try {
        const sections =
          (await sql`insert into public.prd_sections (project_id, stable_key, title, ordinal, required, state, file_path)
          values (${projectId}::uuid, 'users', 'Users', 1, true, 'open', 'prd/users.md') returning id`) as Array<{
            id: string;
          }>;
        const chats =
          (await sql`insert into public.prd_chats (project_id, kind) values (${projectId}::uuid, 'main') returning id`) as Array<{
            id: string;
          }>;
        const messages =
          (await sql`insert into public.prd_messages (project_id, chat_id, ordinal, actor_kind, actor_name, parts)
          values (${projectId}::uuid, ${chats[0].id}::uuid, 1, 'ai', 'AI', '[]'::jsonb) returning id`) as Array<{
            id: string;
          }>;
        const ngoRows = (await sql`insert into public.prd_questions
          (project_id, section_id, audience, status, body, why_now, options, blocking, intro_message)
          values (${projectId}::uuid, ${sections[0].id}::uuid, 'ngo', 'suggested', 'Who books shifts?', 'It shapes the rota.',
            array['Coordinators', 'Volunteers'], false, ${messages[0].id}::uuid) returning id`) as Array<{
          id: string;
        }>;
        const devRows = (await sql`insert into public.prd_questions
          (project_id, section_id, audience, status, body, why_now, options, suggested_option, intro_message)
          values (${projectId}::uuid, ${sections[0].id}::uuid, 'dev', 'asked', 'Which calendar?', 'It shapes the export.',
            array['Google', 'None'], 'None', ${messages[0].id}::uuid) returning id`) as Array<{
          id: string;
        }>;
        const ngoQuestion = String(ngoRows[0].id);
        const devQuestion = String(devRows[0].id);

        const current = async (question: string) => {
          const rows =
            (await sql`select state::text as state, waiting_on::text as party, count(*) over () as total
            from public.project_work_state_changes
           where project_id = ${projectId}::uuid and item_key = ${`prd-question:${question}`}
           order by changed_at desc, id desc limit 1`) as Array<{
              state: string;
              party: string | null;
              total: number | string;
            }>;
          return {
            state: rows[0]?.state,
            party: rows[0]?.party ?? null,
            rows: Number(rows[0]?.total ?? 0),
          };
        };
        const move = async (question: string, status: string, answer: string | null = null) => {
          await sql`update public.prd_questions set status = ${status}, answer = coalesce(${answer}, answer),
            row_revision = row_revision + 1 where id = ${question}::uuid`;
        };

        expect(await current(ngoQuestion)).toEqual({
          state: "waiting",
          party: "volunteer",
          rows: 1,
        });
        expect(await current(devQuestion)).toEqual({
          state: "waiting",
          party: "volunteer",
          rows: 1,
        });

        await move(ngoQuestion, "posted");
        expect(await current(ngoQuestion)).toEqual({ state: "waiting", party: "ngo", rows: 2 });
        await move(ngoQuestion, "answering");
        expect(await current(ngoQuestion), "still waiting on the NGO, so nothing new").toEqual({
          state: "waiting",
          party: "ngo",
          rows: 2,
        });
        await move(ngoQuestion, "complete");
        expect(await current(ngoQuestion)).toEqual({ state: "working", party: null, rows: 3 });
        await move(ngoQuestion, "used");
        expect(await current(ngoQuestion)).toEqual({ state: "done", party: null, rows: 4 });

        await move(devQuestion, "answered", "None");
        expect(await current(devQuestion)).toEqual({ state: "done", party: null, rows: 2 });

        const rows =
          (await sql`select public.project_cadence(${projectId}::uuid, clock_timestamp(), interval '7 days')::text as value`) as Array<{
            value: string;
          }>;
        const read = JSON.parse(rows[0].value) as Cadence;
        expect(read.counts).toEqual({ working: 0, waiting: 0, idle: 0, done: 2 });
        expect(read.changes.current).toBe(6);
        expect(read.oldestWaiting).toBeNull();
      } finally {
        await sql.close();
      }
    },
  },
);
