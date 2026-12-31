import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import { sqlClient, stackFromEnv } from "../../harness/live-stack.ts";
import type { NeedsSut, World } from "../req-003/_contract.ts";
import { atTest, AtPending } from "./_bind.ts";

type Sql = ReturnType<typeof sqlClient>;
type State = "working" | "waiting" | "idle" | "done";
type Party = "ngo" | "volunteer" | "credit";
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

      expect(await record(sql, projectId, "now", "idle", null, before(0))).toBe(true);
      expect(
        (await cadence(sql, projectId)).changes.current,
        "a change at the moment of reading counts",
      ).toBe(6);
      await sql`delete from public.work_state_changes
        where project_id = ${projectId}::uuid and item_key = 'now'`;

      expect(await record(sql, projectId, "f", "waiting", "credit", before(2))).toBe(true);
      const second = await cadence(sql, projectId);
      expect(second.counts).toEqual({ working: 2, waiting: 2, idle: 1, done: 2 });
      expect(second.oldestWaiting?.itemKey, "the older wait stays the oldest").toBe("b");

      expect(await record(sql, projectId, "b", "working", null, before(1))).toBe(true);
      const third = await cadence(sql, projectId);
      expect(third.counts).toEqual({ working: 3, waiting: 1, idle: 1, done: 2 });
      expect(third.changes).toEqual({ current: 7, prior: 1 });
      expect(instant(third.lastChangeAt)).toBe(Date.parse(before(1)));
      expect(third.oldestWaiting?.itemKey).toBe("f");
      expect(third.oldestWaiting?.waitingOn).toBe("credit");
      expect(instant(third.oldestWaiting?.since)).toBe(Date.parse(before(2)));
    } finally {
      await sql.close();
    }
  },
});

atTest(
  "AT-010.34",
  "a PRD question, a board item and a coordinator question record the work state of each status they move through",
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

        const current = async (itemKey: string) => {
          const rows =
            (await sql`select state::text as state, waiting_on::text as party, count(*) over () as total
            from public.work_state_changes
           where project_id = ${projectId}::uuid and item_key = ${itemKey}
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

        expect(await current(`prd-question:${ngoQuestion}`)).toEqual({
          state: "waiting",
          party: "volunteer",
          rows: 1,
        });
        expect(await current(`prd-question:${devQuestion}`)).toEqual({
          state: "waiting",
          party: "volunteer",
          rows: 1,
        });

        await move(ngoQuestion, "posted");
        expect(await current(`prd-question:${ngoQuestion}`)).toEqual({
          state: "waiting",
          party: "ngo",
          rows: 2,
        });
        await move(ngoQuestion, "answering");
        expect(
          await current(`prd-question:${ngoQuestion}`),
          "still waiting on the NGO, so nothing new",
        ).toEqual({
          state: "waiting",
          party: "ngo",
          rows: 2,
        });
        await move(ngoQuestion, "complete");
        expect(await current(`prd-question:${ngoQuestion}`)).toEqual({
          state: "working",
          party: null,
          rows: 3,
        });
        await move(ngoQuestion, "used");
        expect(await current(`prd-question:${ngoQuestion}`)).toEqual({
          state: "done",
          party: null,
          rows: 4,
        });

        await move(devQuestion, "answered", "None");
        expect(await current(`prd-question:${devQuestion}`)).toEqual({
          state: "done",
          party: null,
          rows: 2,
        });

        const rows =
          (await sql`select public.project_cadence(${projectId}::uuid, clock_timestamp(), interval '7 days')::text as value`) as Array<{
            value: string;
          }>;
        const read = JSON.parse(rows[0].value) as Cadence;
        expect(read.counts).toEqual({ working: 0, waiting: 0, idle: 0, done: 2 });
        expect(read.changes.current).toBe(6);
        expect(read.oldestWaiting).toBeNull();

        const filedAt = Date.now() - HOUR;
        let deliveries = 0;
        const board = async (state: string, externalId = "rota", clockAheadMs = 0) => {
          deliveries += 1;
          const change = {
            kind: "issue",
            externalId,
            identifier: `PRJDEV-${externalId}`,
            tree: "dev",
            title: "Build the rota",
            state,
            updatedAt: new Date(filedAt + deliveries * 1000 + clockAheadMs).toISOString(),
          };
          await sql`select public.coord_board_apply(${projectId}::uuid, ${randomUUID()}, ${JSON.stringify(change)}::text::jsonb)`;
          const items = (await sql`select id from public.board_items
            where project_id = ${projectId}::uuid and external_id = ${externalId}`) as Array<{
            id: string;
          }>;
          const itemKey = `board:${items[0].id}`;
          const pages =
            (await sql`select (public.project_page(null, ${projectId}::uuid)->>'buildLastMoveAt')::timestamptz as at,
              (select max(changed_at) from public.work_state_changes
                where project_id = ${projectId}::uuid and item_key = ${itemKey}) as changed,
              public.project_cadence(${projectId}::uuid, clock_timestamp(), interval '7 days')->>'counts' as counts`) as Array<{
              at: Date | null;
              changed: Date;
              counts: string;
            }>;
          return {
            itemKey,
            item: await current(itemKey),
            lastMove: pages[0].at?.getTime() ?? null,
            changedAt: pages[0].changed.getTime(),
            counts: JSON.parse(pages[0].counts) as Cadence["counts"],
          };
        };

        const filed = await board("todo");
        expect(filed.item).toEqual({ state: "idle", party: null, rows: 1 });
        expect(filed.changedAt, "a filed item is dated by the board").toBe(filedAt + 1000);
        expect(filed.lastMove, "nothing has moved before the first start").toBeNull();
        expect(filed.counts).toEqual({ working: 0, waiting: 0, idle: 1, done: 2 });

        const started = await board("in_progress");
        expect(started.item).toEqual({ state: "working", party: null, rows: 2 });
        expect(started.lastMove, "a start is dated by the board, not by the delivery").toBe(
          filedAt + 2000,
        );
        expect(started.lastMove).toBeGreaterThan(filed.changedAt);

        const review = await board("in_review");
        expect(review.item, "review is still work, so nothing new").toEqual({
          state: "working",
          party: null,
          rows: 2,
        });
        expect(review.lastMove).toBe(started.lastMove);

        const finished = await board("done");
        expect(finished.item).toEqual({ state: "done", party: null, rows: 3 });
        expect(finished.lastMove).toBe(finished.changedAt);
        expect(finished.lastMove).toBeGreaterThan(started.lastMove!);
        expect(finished.counts).toEqual({ working: 0, waiting: 0, idle: 0, done: 3 });

        const cancelled = await board("cancelled");
        expect(cancelled.item).toEqual({ state: "cancelled", party: null, rows: 4 });
        expect(cancelled.lastMove, "a cancelled item does not move Building").toBe(
          finished.lastMove,
        );
        expect(cancelled.counts, "a cancelled item leaves the counts").toEqual({
          working: 0,
          waiting: 0,
          idle: 0,
          done: 2,
        });

        const foundDone = await board("done", "found-done", 2 * HOUR);
        expect(foundDone.lastMove, "nobody recorded when this item was finished").toBe(
          finished.lastMove,
        );
        const older = await board("in_progress", "older");
        await sql`delete from public.work_state_changes
          where project_id = ${projectId}::uuid and item_key = ${older.itemKey}`;
        const olderReview = await board("in_review", "older");
        expect(olderReview.item, "an older item in review is still work").toEqual({
          state: "working",
          party: null,
          rows: 1,
        });
        expect(olderReview.lastMove, "review of an older item is no move").toBe(finished.lastMove);
        const olderDone = await board("done", "older");
        expect(olderDone.lastMove, "finishing the older item is a move").toBeGreaterThan(
          finished.lastMove!,
        );

        await board("todo", "clock", 2 * HOUR);
        const clock = await board("in_progress", "clock", 2 * HOUR);
        expect(clock.item.state, "a board clock that runs ahead does not hide the start").toBe(
          "working",
        );

        const open = (await sql`insert into public.prd_questions
          (project_id, section_id, audience, status, body, why_now, options, blocking, intro_message)
          values (${projectId}::uuid, ${sections[0].id}::uuid, 'ngo', 'posted', 'Who locks up?', 'It shapes the rota.',
            array['Coordinators', 'Volunteers'], false, ${messages[0].id}::uuid) returning id`) as Array<{
          id: string;
        }>;
        const openKey = `prd-question:${String(open[0].id)}`;
        expect((await current(openKey)).state).toBe("waiting");
        await sql`update public.prd_records set state = 'closed' where project_id = ${projectId}::uuid`;
        expect(
          (await current(openKey)).state,
          "nobody can answer a question after the requirements close",
        ).toBe("cancelled");
        expect((await current(`prd-question:${ngoQuestion}`)).state).toBe("done");

        const volunteer = await sut.provisionVolunteer(w.email("asked-volunteer"));
        await sql`update public.projects set assigned_volunteer_id = ${volunteer.accountId}::uuid where id = ${projectId}::uuid`;
        const readNow = async () => {
          const rows =
            (await sql`select public.project_cadence(${projectId}::uuid, clock_timestamp(), interval '7 days')::text as value`) as Array<{
              value: string;
            }>;
          return JSON.parse(rows[0].value) as Cadence;
        };
        const raise = async (question: string) => {
          const rows =
            (await sql`select public.coord_raise_ask(${projectId}::uuid, 'product_decision', ${question},
              '["Yes", "No"]'::jsonb, 'Yes', '[]'::jsonb, ${question})->>'ask_id' as id`) as Array<{
              id: string;
            }>;
          return rows[0].id;
        };
        const beforeAsks = (await readNow()).counts;
        const answeredAsk = await raise("Send reminders by text?");
        const withdrawnAsk = await raise("Show past shifts?");

        const asked = await readNow();
        expect(asked.counts, "each open coordinator question waits").toEqual({
          ...beforeAsks,
          waiting: beforeAsks.waiting + 2,
        });
        expect(asked.oldestWaiting).toMatchObject({
          itemKey: `coordinator-ask:${answeredAsk}`,
          waitingOn: "volunteer",
        });
        const waits =
          (await sql`select (${asked.oldestWaiting!.since}::timestamptz = since) as same
            from public.open_asks where id = ${answeredAsk}::uuid`) as Array<{ same: boolean }>;
        expect(waits[0].same, "the wait starts when the question was asked").toBe(true);

        await sql`select public.coord_answer_ask(${volunteer.accountId}::uuid, ${answeredAsk}::uuid, 'Yes')`;
        const answered = await readNow();
        expect(answered.counts, "an answered question is done").toEqual({
          ...beforeAsks,
          waiting: beforeAsks.waiting + 1,
          done: beforeAsks.done + 1,
        });
        expect(answered.oldestWaiting?.itemKey).toBe(`coordinator-ask:${withdrawnAsk}`);

        await sql`update public.projects set assigned_volunteer_id = null where id = ${projectId}::uuid`;
        const withdrawn = await readNow();
        expect(withdrawn.counts, "a withdrawn question leaves the counts").toEqual({
          ...beforeAsks,
          done: beforeAsks.done + 1,
        });
        expect(withdrawn.oldestWaiting).toBeNull();
      } finally {
        await sql.close();
      }
    },
  },
);
