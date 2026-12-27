# AI4DEV-326 (coordinator wake loop): shape

Goal: prove the proactive coordinator on one project with no worker threads. A volunteer asks for a
push; while it is on, the coordinator pulls every unblocked PM requirement for that volunteer and
starts every unblocked dev item under a pulled requirement, reports each board action, stops at
major decisions with an open ask, and starts nothing when the push is off, paused or ended.

## Code owns the rules, the model only talks

Starting work under a push is a rule, so SQL does it: `coord_push_step` reads the board mirror and
applies the difference. The OpenAI tool loop answers volunteer messages and answered asks; it can
pause or resume the push and raise an ask, but it never decides what starts. The acceptance tests
therefore need no model call.

## Data shape (one migration)

| table | purpose | key rules |
|---|---|---|
| `board_items` | mirror of both Linear trees per project | `tree` pm/dev; `state` backlog/todo/in_progress/in_review/done/cancelled; dev rows carry `requirement_id`; unique (project, external_id) |
| `board_item_blockers` | blocking relations within one tree | PM pullability reads PM blockers only |
| `coord_pushes` | the volunteer's push request | `state` on/paused/ended; one non-ended push per project; ends when the volunteer leaves the project |
| `pm_pulls` | the pull record detect-and-revert will consult | `authority` volunteer/push, `push_id`, `coord_thread_id`, `voided_at` |
| `coord_threads` | one coordinator thread per pulled requirement (the binding's worktree) | holds the posted brief; no worker runs |
| `coord_events` | the wake inbox | source person/linear/ask/clock; unique (source, dedupe_key); pending/claimed/done/dead |
| `coord_turns` | one coordinator turn per project at a time | partial unique index on running; lease, sweep reclaims |
| `open_asks` | merge, sign-in, product decision and the other major decisions | since, blocks, options with a recommended option, remind_at, reminders_sent; dedupe on open |
| `coord_messages` | the coordinator chat with the volunteer | volunteer messages wake a turn; board-action reports and asks are posted here |

All tables are revoked from client roles and written only through security-definer functions that
edge functions call with the service key (UI never touches the database).

## Wake loop

1. Ingress (volunteer message, push request, ask answer, Linear webhook) inserts a `coord_events`
   row, deduped, and kicks `coordinator-turn` with `EdgeRuntime.waitUntil`.
2. `coordinator-turn` claims the turn, claims the pending events, runs `coord_push_step`, then runs
   the model loop only if a volunteer message or an answered ask is among the events, posts one
   report of the board actions, marks events done and releases the turn.
3. pg_cron sweep: reclaim expired leases with backoff and a dead state, queue reminder events for
   overdue asks, queue an hourly board-read event per project.
