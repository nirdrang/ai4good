# Metering NGO-paid fuel per project without exposing keys

Research only. Checked on 2026-12-12. Scope: how a per-project coordinator agent and its worker threads can spend NGO fuel, stop when fuel runs out, and never show a provider key to the volunteer.

## What ai4good already has

- **The cancelled volunteer build gateway, now roadmap item RM-66** (`.taskmaster/docs/roadmap.md`, "RM-66: Volunteer build LLM gateway"). It was a proxy with one Anthropic workspace per project, one virtual key per volunteer and project, a fuel stop that flips the project key to inactive, a reserve of pre-made workspace and key pairs, and a watchdog that fails closed. The founder cancelled it on 2026-12-09.
- **The fuel ledger** (`requirements/req-006.md`). Money-in comes from Stripe. Paid Discovery and the PRD chat already use a second path: reserve before the call, then settle each model request once. Missing usage stays pending. A replayed record cannot debit twice.
- **PRD spending** (`requirements/req-036.md`, "Effort and spending"). An edge function holds the key. It reserves for the turn, prices each model request's tokens with versioned rates, and stops calling the model when settled spend reaches the reservation. This is the closest existing pattern.
- **Attribution** (`requirements/req-034.md`). There is one append-only usage log. It counts tokens only and holds no money fields. PRD sessions already record session and model-request ids.
- **The older provider findings** (`architecture-notes.md` line 170, decision 69, 2026-07-17): workspace spend limits could be set only in the Console and reset monthly; API keys could not be created by API; usage was reported in 1-minute buckets about 5 minutes late. Some of this has changed (see the next section).
- **Pilot money rule, from memory notes, not checked in the repo:** on 2026-11-27 the founder ruled that the platform pays for pilot AI, with no Stripe, and that the API is OpenAI only. On 2026-10-23 the founder picked Managed Agents for the PRD path (decision 100). `prd-mvp.md` still describes Stripe fuel (REQ-006). This conflicts with the brief ("paid by the NGO"). See question 1.

## Provider facts, checked today

- **Managed Agents session budgets** ([budgets](https://platform.claude.com/docs/en/managed-agents/budgets), [sessions](https://platform.claude.com/docs/en/managed-agents/sessions)) are a hard cap in US cents, set when the session is created. Anthropic enforces the cap before each model request. The request that crosses the cap still finishes, so spend can go over by at most one model request per running thread. List cost counts tokens at list price, web searches at $10 per 1,000, and running time at $0.08 per hour. At the cap the session goes idle with `budget_reached` and keeps its state. Raising the cap resumes it. A budget cannot be added later, and removing one cannot be undone. A multiagent session has one budget shared by all its threads. A `session.usage` event, and the session's `usage.list_cost`, report spend live. Each thread also reports its own usage.
- **Workspaces** ([workspaces](https://platform.claude.com/docs/en/manage-claude/workspaces)): up to **1,000 per organization**. The repo still says 100. You can create and archive them through the Admin API. Workspace rate limits can now be set by API. A workspace spend limit is **monthly** and is set in the Console. An API for it exists ([spend limits](https://platform.claude.com/docs/en/api/http/organization/spend_limits.md)) with a workspace scope and daily, weekly or monthly periods, but for Console organizations it is an early-access preview. Every period resets, so none of them is a cumulative fuel cap. A spend limit on the **default** workspace might not stop Managed Agents sessions.
- **API keys:** the Admin API can list and update keys, for example to deactivate one, but cannot create them. Keys are still made in the Console. Another route is service accounts plus Workload Identity Federation rules, which can be scoped to a workspace. Those are created by API with an org-admin OAuth token. I have not tested this.
- **Usage and Cost Analytics API** (beta; see the admin reference in the claude-api skill): you can group by `workspace_id` and `api_key_id` in 1-minute, 1-hour or 1-day buckets, but **data usually lands within 4 hours and can take up to 24**. That is too slow for a live fuel gauge. The older `usage_report/messages` endpoint is still supported. Decision 69 measured it at about 5 minutes; I did not re-measure.
- **OpenAI projects** ([spend limits](https://developers.openai.com/api/docs/guides/spend-limits)): a project can have a monthly hard limit. When it is reached, requests fail with 429 `project_spend_limit_exceeded`. The docs say enforcement "is not instantaneous". The guide shows the project limit only in the settings screen; the Admin API sets limits on keys and service accounts. Community reports describe overshoot ([example](https://community.openai.com/t/project-limits-not-being-respected/1300634)).
- **Gateways** (none of them can see Managed Agents traffic, because Anthropic runs the agent loop):
  - [LiteLLM](https://docs.litellm.ai/docs/proxy/team_budgets) is MIT and self-hosted. Each key or team gets a `max_budget`, and requests fail once spend goes over it. The docs do not say how fast spend is recorded.
  - [Portkey](https://portkey.ai/docs/product/ai-gateway/virtual-keys/budget-limits) budget limits are for Enterprise and some Pro customers only, with no public price.
  - [OpenRouter](https://openrouter.ai/docs/api/reference/limits) gives each key a credit limit and returns 402 when it runs out. Fees on your own provider keys (bring-your-own-key) vary between sources ([BYOK](https://openrouter.ai/docs/features/byok)).
  - [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets) budgets are a "soft cap": it checks at the start of each request, a refresh setting of "none" gives a cumulative cap, and bring-your-own-key spend is not counted by default.
  - [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/features/spend-limits) returns 429 when a limit is hit. Its limits are "eventually consistent", so a burst of requests can go over. Its windows are daily, weekly or monthly only.

## Option A: the agent runs only on our server, and we settle each session

**Setup.** One edge function holds the key and creates every coordinator and worker session. The volunteer works through our UI or our tools, and the key never leaves the server. The design follows the PRD settlement (REQ-036) at session level:
1. Reserve project fuel in the shared project ledger.
2. Create the session with `budget = reservation`.
3. On each `session.usage` event and when the session goes idle, settle the session's list cost once, keyed by session id.
4. Release whatever is left of the reservation.

A long-lived coordinator gets its cap raised as fuel arrives. That replaces the old re-arm step. A worker thread can be its own session, so it has its own reservation, or a thread inside a multiagent session, so it shares one budget.

**Hard stop.** Anthropic enforces it. We never need to flip a key. The sum of open reservations can never exceed available fuel.

**Precision.** At most one model request over per thread, plus tool work that is still running. Async tools can add more. Spend is reported in whole cents, while enforcement uses exact amounts.

**Per-project setup.** None at the provider. Only ledger rows.

**Cost.** Tokens at list price, plus $0.08 per session-hour, plus web search. Nothing to build at the provider level.

**Reuses.** The REQ-006 and REQ-036 reserve-and-settle path, idempotent settlement, the REQ-034 token log (session and thread ids are already its keys), and the Managed Agents decision 100.

**Gaps.**
- Session budgets are a beta feature.
- The budget is list cost, not the billed cost REQ-006 calls truth. They match unless we get a discount.
- The settled amount is Anthropic's figure, so nightly reconciliation against the org cost report is still needed.
- One shared org key means a bug in our code is the only thing that keeps one project's spend out of another's. Fix this with a fuse: run all agent sessions in one non-default "agents" workspace with low rate limits and a monthly spend limit.
- The same pattern works for an Agent SDK or Messages API loop we host ourselves. Then we settle each model request from `response.usage` exactly as the PRD does, with no session budget, so the stop becomes our own check before each request.

## Option B: one provider workspace per project, with a spend limit

**Setup.** At kickoff the Admin API creates the workspace and sets its rate limits. Managed Agents sessions run with a key scoped to that workspace, so usage is split by project in Anthropic's own reports.

**Hard stop.** The monthly workspace spend limit. It is not a fuel balance: it resets every month, and setting it by API is a preview feature. A real fuel stop still needs our own monitor, plus deactivating the key or lowering the limit. That is the decision 69 machinery that RM-66 carries.

**Precision.** Weak. Reports land 4 to 24 hours late on the new API (about 5 minutes on the older one), so the old stopping-distance math is needed.

**Per-project setup.** The workspace, a key (made in the Console, or by service account and federation, untested), the rate limits, and the spend limit.

**Cost.** Free at the provider. The cost is engineering and operations.

**Reuses.** RM-66's workspace pool, watchdog, and decision 69 design.

**Verdict.** Good for keeping projects apart and for billing truth. Weak as a fuel stop.

## Option C: a gateway with virtual keys

**Setup.** A proxy (LiteLLM self-hosted, or a hosted gateway) holds the real key. Each project or volunteer gets a virtual key with a cumulative budget, and the client uses `ANTHROPIC_BASE_URL=<gateway>`.

**Hard stop.** The gateway refuses requests once the budget is spent (429 or 402). It applies only to traffic that passes through the gateway, so it **cannot meter Managed Agents**. It fits only a loop we host with the Agent SDK, or a volunteer's local Claude Code.

**Precision.** Accounting happens after each request and is eventually consistent, so concurrent requests overshoot. Vercel calls its budget a soft cap.

**Per-project setup.** One API call to create the virtual key.

**Cost.**
- LiteLLM: free code, plus hosting and a Postgres database.
- Portkey: enterprise pricing.
- OpenRouter and Vercel: their fees on credits or bring-your-own-key (not verified here).
- Cloudflare: monthly windows only.

**Reuses.** RM-66's virtual key and attribution telemetry. It drops the provider-side stop that RM-66 required ("the gateway does not gate").

## Fit

- **For a pilot of 10 to 20 projects: Option A** on Managed Agents, with the single-workspace fuse. There are no per-project provider objects, the stop is enforced by Anthropic, and it is the PRD settlement moved up from one model request to one session. If the founder keeps "the platform pays in the pilot", the same budgets limit platform spend per project. Then the ledger records the spend without debiting NGO fuel.
- **What brings back RM-66:** only a volunteer running Claude Code on their own machine with platform-paid AI. That needs Option C, ideally with Option B under it (per-project workspace for billing truth and as a fuse). Moving work into server-side coordinator and worker sessions takes away most of the reason for RM-66.

## Open questions for the founder

1. Who pays in the pilot? Memory says the platform pays and there is no Stripe (2026-11-27); this brief says NGO fuel. If it is NGO fuel, Stripe top-up (REQ-006) comes back into pilot scope.
2. Provider: the 2026-11-27 ruling says OpenAI only for the API, but Managed Agents is Anthropic only. Does the agent path get an exception?
3. Can volunteers work only through our server-side agent (Option A), or must they also use their own Claude Code (Option C)?
4. Is list-price budgeting acceptable as the provisional figure, with nightly reconciliation to billed cost?
5. Session shape: one multiagent session per project (one shared budget), or a separate session per worker thread (a reservation each)?
6. Do we accept two beta features (Managed Agents, session budgets) on the money path for the pilot?
7. Should someone re-test the older usage report's lag and the early-access spend-limit API on our organization before we rely on either?
