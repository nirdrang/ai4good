# Event wakes and the open-asks list on the ai4good stack

Research only, 2026-12-12.

Note added in review: this note was written before the runtime was chosen. Where it sets worker budgets in tokens or names other thread runners, the recommended runtime (Managed Agents) uses per-session budgets in US cents instead; see metering.md.

## What the repo already gives us

- **Turn serialization.** `prd_turns` allows one active turn per chat through a partial unique index (`prd_turns_one_active_idx ... where state in ('admitted','uncertain')`), with a `request_id` unique key for retries (`supabase/migrations/20261024150000_prd_turns.sql`). The coordinator can copy this shape per project.
- **Outbox written in the same transaction.** `public.emit_notification` writes the event and its deliveries atomically with the state change, and deliveries carry a unique `idempotency_key` (`supabase/migrations/20260913120000_notification_taxonomy_and_outbox.sql`, REQ-016 in `.taskmaster/docs/requirements/req-016.md`). Reminders reuse it; the taxonomy already has `blocker.raised` and `blocker.aging_48h`/`_7d`.
- **Decision-card precedent.** `prd_questions` for `audience = 'dev'` already enforces `options[]`, a `suggested_option` that must be one of the options, and `answer` (`supabase/migrations/20261024145000_prd_questions.sql`). `prd_question_prerequisites` models "blocks". REQ-036 adds blocking questions and a question list (`.taskmaster/docs/requirements/req-036.md`).
- **Push to the UI.** A database function calls `realtime.send` on a private broadcast topic gated by `prd_can_listen` (`supabase/migrations/20261024160000_prd_realtime.sql`). The open-asks list can refresh the same way (UI still never reads the database, CLAUDE.md).
- **Webhook ingress.** `supabase/functions/prd-github-hook/index.ts` checks the HMAC and handles `push` inline. It does not record `X-GitHub-Delivery`, so a redelivery runs the sync twice. The new ingress should fix this by deduping on that header.
- `EdgeRuntime.waitUntil` is already used (`supabase/functions/_shared/edge.ts`). pg_cron, pg_net and pgmq are not used yet.

## 1. Minimal data model

All tables are tenant-isolated, revoked from client roles, and written only through security-definer functions. Edge functions call those functions.

**`coord_threads`**: one worker agent session tied to one board item.
`id`, `project_id`, `linear_issue_id`, `linear_agent_session_id` (nullable), `runner` (for example `linear_agent` or `cloud_session`), `external_ref`, `state` (`starting|running|waiting_on_ask|finished|failed|cancelled`), `started_by` (account or `coordinator`), `token_budget`, `tokens_spent`, `last_heartbeat_at`, `created_at`.

**`coord_events`**: the inbox. Every wake source writes here and nowhere else.
`id`, `project_id`, `source` (`github|linear|thread|ask|clock|person`), `kind` (for example `thread.finished`, `thread.asked`, `ask.answered`, `pr.merged`, `issue.updated`, `tick.overdue`), `dedupe_key`, `payload` jsonb (metadata only, no bodies, matching the usage-log posture in `.taskmaster/docs/architecture-notes.md` REQ-034), `priority` (`now|normal`), `status` (`pending|claimed|done|dead`), `turn_id`, `attempts`, `available_at`, `received_at`.
`unique (source, dedupe_key)`. The key is `Linear-Delivery`, `X-GitHub-Delivery`, `ask:<id>:answered`, `tick:<project>:<hour>`, or `thread:<id>:<state>`.

**`coord_turns`**: one coordinator run.
`id`, `project_id`, `state` (`running|done|failed|abandoned`), `lease_expires_at`, `model_requests`, `tokens`, `actions_taken` jsonb, `started_at`, `finished_at`.
`create unique index ... on coord_turns (project_id) where state = 'running'`.

**`open_asks`**: the decision cards and the "what waits on whom" list.
`id`, `project_id`, `asked_by_thread_id` (null if the coordinator asked), `waiting_on_account_id`, `waiting_on_role` (`dev|ngo|admin`), `question`, `why_now`, `options` jsonb (`[{key,label,consequence}]`), `recommended_option`, `blocks` (thread ids and Linear issue ids), `since`, `remind_at`, `reminders_sent`, `status` (`open|answered|withdrawn|expired`), `answer_option`, `answer_text`, `answered_by` (account, or `rule:<id>`), `answered_at`, `resumes_thread_id`, `dedupe_key`.
Checks: `recommended_option` is one of the option keys (the `prd_questions` dev rule). `unique (project_id, dedupe_key) where status = 'open'`, so the coordinator cannot post the same question twice.

**`standing_rules`**: per-person rules.
`id`, `account_id`, `project_id` (null means all projects), `applies_to` (ask kind or tag), `effect` (`auto_answer|quiet_hours|max_pings_per_day|channel|always_ask`), `params` jsonb, `active`, `created_by`, `created_at`. When a rule answers an ask, the answer is stored with `answered_by = 'rule:<id>'`, so every automatic answer has an audit trail.

## 2. The wake loop

1. **Ingress.** Each webhook edge function checks the signature and the timestamp window. The function then runs `insert into coord_events ... on conflict do nothing` and returns 200 at once. Linear needs a 200 within 5 s and retries 3 times (after 1 min, 1 h and 6 h) (https://linear.app/developers/webhooks). GitHub needs a 2xx within 10 s, and the docs describe no automatic retry, only manual redelivery (https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks). A card answer goes from the UI to an edge function, and then to one definer function. That function sets the answer on `open_asks` and inserts `ask.answered` in the same transaction, the same outbox pattern as `emit_notification`.
2. **Kick.** After the insert, ingress starts the `coord-turn` edge function for that project with `EdgeRuntime.waitUntil(fetch(...))`. A lost kick is harmless; step 5 picks it up.
3. **Claim.** The definer `coord_claim_turn(project)` inserts a `running` turn with `lease_expires_at = now() + 6 min`. If the partial unique index rejects it, another turn is already running, and this call exits. The function then marks all `pending` events with `available_at <= now()` as `claimed` by this turn. One turn consumes a batch of events, so ten webhooks in a burst cost one turn.
4. **Run.** The turn reads the claimed events, the open asks, the threads and the rules. It calls the model with a capped number of requests, acts (start a thread, post an ask, comment on Linear), writes the actions, and marks the events `done`. Before it releases, it checks again for new pending events and loops if any exist, up to the per-turn cap. The edge wall clock is 150 s on Free and 400 s on Pro, with 2 s of CPU (https://supabase.com/docs/guides/functions/limits). Coding runs in threads; the turn only decides.
5. **Sweep (pg_cron, every 15 s to 1 min).** One SQL job does three things:
   (a) Turns whose lease has expired become `abandoned`. Their events return to `pending` with `attempts + 1` and backoff on `available_at`. At 3 attempts an event becomes `dead`, and the job emits an admin notification through the existing emitter.
   (b) For each project with due pending events and no running turn, the job calls `coord-turn` through `net.http_post`.
   (c) For open asks whose `remind_at` has passed, it inserts `tick.overdue:<ask>:<n>` events.
   pg_cron runs down to every second; Supabase recommends at most 8 concurrent jobs of at most 10 min (https://supabase.com/docs/guides/cron). Database webhooks and pg_net are asynchronous, and the docs describe no retry (https://supabase.com/docs/guides/database/webhooks). That is why the sweep, not the trigger, is the delivery guarantee.
6. **Resume without the model.** An `ask.answered` event with `resumes_thread_id` is delivered to the thread by code, before the model runs. On Linear, the answer becomes a prompt on the agent session. The coordinator is told afterwards, so resuming costs no model call.

**Linear agent sessions as the thread surface.** When a session is delegated or mentioned, Linear sends `created` and `prompted` events. The agent must answer within 5 s and send a `thought` within 10 s, or Linear marks the session unresponsive. Linear has an `elicitation` activity for questions, and it derives the `awaitingInput` state from activities (https://linear.app/developers/agent-interaction, https://linear.app/developers/agents). Ingress sends the 10-second `thought` itself, so the 10-second budget does not depend on a turn. An open ask is mirrored as an `elicitation`, and a `prompted` reply becomes `ask.answered`.

**Why not pgmq for the inbox.** Supabase Queues gives a visibility timeout and archiving (https://supabase.com/docs/guides/queues, https://supabase.com/docs/guides/queues/api). It does not give per-project serialization or batch coalescing, and those are the two properties the coordinator needs. The partial unique index gives both.

## 3. Options

| Option | Pros | Cons and limits | Cost for a 10–20 project pilot |
|---|---|---|---|
| **A. Supabase only**: events table, pg_cron sweep, pg_net, edge function turn | No new vendor. Keys stay in the edge function environment (CLAUDE.md rule). Reuses existing patterns: the one-active-turn index, the outbox, Realtime. Everything is queryable in SQL. | We write the leases, backoff and dead-letter ourselves (about 3 SQL functions). Turn length is capped at 150 s or 400 s. Free projects pause after a week of inactivity. | Pro at $25/month, with 2M invocations (then $2 per million), 5M Realtime messages and 500 connections (https://supabase.com/pricing). Estimate: 20 projects × about 150 events a day, with about 1 turn per 3 events, comes to under 100k invocations a month. |
| **C. Supabase plus Inngest** | Per-key concurrency (`key: event.data.projectId, limit: 1`), retries, `step.waitForEvent` that holds no slot (https://www.inngest.com/docs/guides/concurrency), runs up to 30 days | The concurrency limit is per **step**, not per run, so two runs for one project can interleave. Model, Linear and GitHub keys would live outside the edge function environment, which needs a founder ruling. On Free, runs pause at the quota. | Free plan: 50k executions a month, and every step counts. A 5-step turn uses 6 executions, so the pilot would pass Free. Pro starts at $99/month (https://www.inngest.com/pricing). |
| **D. Trigger.dev** | Waits over 5 s are free and hold no slot | Same key problem as C | Free: $5 of credit, 20 concurrent runs, 1-day logs. Hobby $10/month, Pro $50/month (https://trigger.dev/pricing). |
| **E. Temporal Cloud** | Strongest durability | Self-hosted workers; too heavy for a pilot | No minimum. About $50 per million actions, plus $150 of credit for 90 days (https://temporal.io/pricing) |
| **F. Cloudflare Workflows** | `step.sleep` up to 365 days | Second runtime; keys leave Supabase | Free: 3,000 steps a day, 100 concurrent instances, 10 ms CPU. Paid: 500k steps a month included (https://developers.cloudflare.com/workflows/reference/pricing/, https://developers.cloudflare.com/workflows/reference/limits/) |

**Recommendation for the pilot: A.** The coordinator's hard requirements are one turn at a time per project, dedupe, coalescing and resume on answer. A meets all of them with patterns already in the repo. Long waits ("wait 3 days for the NGO") are rows in `open_asks` with `remind_at`, not sleeping workflows, so a durable-execution engine adds little. Move to C only if turns regularly need more than 400 s or multi-day step chains. That move needs a founder ruling on where the secrets live.

## 4. Risks and guards

| Risk | Guard |
|---|---|
| **Runaway loop**: the coordinator's own Linear or GitHub write comes back as a webhook and wakes it again | Ingress drops events whose actor is the platform app (Linear `actor=app` identity, the GitHub App bot id). Each turn caps its loop at N passes. Each project caps turns per hour (for example 12). A thread cannot start a thread. |
| **Cost**: model spend on turns | Each turn has a token cap and a request cap. Each project has a daily token budget, logged to the REQ-034 usage log under its own category. Resume after an answer and reminders are code paths with no model call. The sweep calls the model only when there are pending events. |
| **Noisy wakes**: a burst of webhooks | Events are filtered at ingress to an allowlist of kinds. Events are coalesced into one turn. A 5 s quiet window applies, except for `priority = now` such as `ask.answered`. Clock ticks happen only for overdue asks, never as a blanket tick per project. |
| **Noisy people**: the coordinator nags | `open_asks` dedupe on `dedupe_key`. Reminders have backoff (for example 24 h, then 72 h, then escalate through the existing `blocker.aging_*` events). Standing rules for `max_pings_per_day` and `quiet_hours` are enforced in SQL, not in the prompt. |
| **A crash mid-turn** | Lease expiry plus sweep; actions keyed by request id like `prd_actions`; dead-letter after 3 attempts. |
| **Lost webhooks**: GitHub does not retry automatically, and Linear disables an endpoint after repeated failures | Ingress does only an insert, so it stays fast. A daily reconcile job compares Linear and GitHub state against the mirror and inserts missing events with deterministic dedupe keys. |
| **A wrong automatic answer from a standing rule** | Rules may only pick an existing option and never free text. A rule answer is recorded as `rule:<id>`. A rule never answers an ask from an NGO or about money. |
