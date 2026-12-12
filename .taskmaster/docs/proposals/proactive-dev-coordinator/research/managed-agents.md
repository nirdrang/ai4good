# Claude Managed Agents for a proactive per-project coordinator: what it can and cannot do (verified 2026-12-12)

All Managed Agents pages read today say "status: beta" and need the header `managed-agents-2026-04-01`. They are not eligible for zero data retention or HIPAA ([overview](https://platform.claude.com/docs/en/managed-agents/overview)).

## What ai4good already decided

Note added in review: d104 (2026-10-30) later moved the PRD chats to the OpenAI Responses format, so any mention below of the chats running on claude-haiku-5-5 describes d103 as first written.

- **Decision d100 (2026-10-23)** in `loop/state/decisions.jsonl` and `loop/items/ai-path/memo.md`: the PRD chats would run as Managed Agents sessions, with the PRD tools on an MCP server that we host as an edge function, and a signed token held in an Anthropic vault. The founder chose this ("I want the harness in the cloud to run the prd tools").
- **Decision d103 (2026-10-30)** reversed it for the PRD chats. The tool loop now runs in the `prd-message` edge function with the AI SDK and claude-haiku-5-5. Recorded evidence: about 1,800 lines existed only so that Managed Agents could reach back into the backend, and the founder answered "AI sdk". d103 also drops the vault, the MCP tools server, the signed tools token and the tunnel for the chats.
- The d100 memo kept one point open: "A Managed Agents session can run that job past the 400-second edge function limit". It meant the planning package and long sandbox work. The coordinator and its threads fit that open point, not the PRD chats.

## 1. Session model

- A session is created, then started with a `user.message`, or in one call with `initial_events` ([sessions](https://platform.claude.com/docs/en/managed-agents/sessions)).
- Statuses are `idle`, `running`, `rescheduling` and `terminated`. "A session that completes its work goes `idle`, not `terminated`" ([session operations](https://platform.claude.com/docs/en/managed-agents/session-operations)).
- **Idle lifetime.** "A session keeps its conversation history until you delete the session." On idle, the platform checkpoints the sandbox. However, "Sandbox state is preserved for only 30 days after the sandbox is created, and activity does not extend this window". After that, a resumed session gets a fresh sandbox ([events and streaming](https://platform.claude.com/docs/en/managed-agents/events-and-streaming)). The pages read state no idle timeout.
- **Pause for a human, then resume.** This is native. A custom tool call produces `agent.custom_tool_use`, and the session goes idle with `stop_reason.type: requires_action` and lists the waiting call ids. Our backend answers with `user.custom_tool_result` (same page). The pages read state no time limit on that wait. Tools with an `ask` permission policy pause the same way and resume with `user.tool_confirmation`.
- **An "ask a human" tool** is therefore just a custom tool. The session waits idle, and idle time is not billed.
- **Interrupts.** `user.interrupt` stops a running turn, and the session then goes idle with `end_turn`. A `system.message` can add privileged context in the middle of a session ([reference](https://platform.claude.com/docs/en/managed-agents/reference)).

## 2. Events and triggers

- **Outgoing webhooks exist.** They include `session.status_run_started`, `session.status_idled` (covers waiting for a tool approval or a new message), `session.status_terminated`, `session.thread_created`, `session.thread_idled`, `session.thread_terminated`, `session.budget_reached`, and deployment-run events ([webhooks](https://platform.claude.com/docs/en/managed-agents/webhooks)).
- The webhook payload holds only the type and id, so our backend must fetch the object afterwards.
- Delivery is at most three attempts. After that the event "is dropped… Webhooks aren't a durable log." Order is not guaranteed. The docs tell you to reconcile by listing sessions.
- **Webhooks and the event stream differ on custom tool calls.** No webhook fires per custom tool call. Only the idle event fires, and with async tools it "might not fire". The SSE stream carries every event ([events and streaming](https://platform.claude.com/docs/en/managed-agents/events-and-streaming)).
- **Schedules are native.** Scheduled deployments run a cron with a timezone, at most per minute, with jitter of up to 9 minutes, and at most 1,000 per organization. **Each run creates a new session**, and a manual `run` endpoint exists ([scheduled deployments](https://platform.claude.com/docs/en/managed-agents/scheduled-deployments)). They do not wake an existing session.
- **Inbound webhooks (GitHub, Linear) cannot start or wake a session natively: not found.** Our backend must receive them and call `POST /v1/sessions/{id}/events` or create a session.

## 3. Multi-agent

- **Native, but inside one session** ([multiagent orchestration](https://platform.claude.com/docs/en/managed-agents/multiagent-orchestration)). The session's agent can delegate to subagents. Each subagent runs in a "session thread" with its own history, and that thread is persistent, so the agent can send it follow-ups.
- Limits: delegation is **one level deep**, and a session has "at most 25 child threads at a time, idle ones included". A subagent list holds up to 20 predefined agents.
- **"All agents share the same sandbox, filesystem, and vault credentials."**
- "Dynamic workflows" run many agents in the background as one workflow run, and the agent cannot send follow-ups to those threads. An optional "advisor" model can be consulted.
- People cannot write into a subagent's thread: "Your client posts no messages there" ([session threads](https://platform.claude.com/docs/en/managed-agents/session-threads)). A volunteer or NGO message reaches a subagent only as a relay from the primary agent. A subagent's custom tool calls and permission requests are cross-posted to the primary stream with its `session_thread_id`, and the answer is routed back.
- A session budget is "a single shared cap across all of a session's threads", so it cannot cap one item's thread on its own.
- Thread events (`agent.thread_message_received` and `agent.thread_message_sent`) carry a subagent's "report or question" to the primary agent ([reference](https://platform.claude.com/docs/en/managed-agents/reference)).
- **An agent creating separate sessions: not found.** For one long-lived coordinator with independent per-item worker sessions, each with its own repository, branch, budget and lifetime, the coordinator needs a custom tool such as `start_thread`. Our backend then creates the session through the API. This is the same "reach back into the backend" shape that d103 rejected for the chats.

## 4. Memory and state

- **Memory stores** ([memory](https://platform.claude.com/docs/en/managed-agents/memory)) are workspace-scoped text documents mounted under `/mnt/memory/`.
- They persist across sessions, and every change makes an immutable version. Our backend can read and edit memories through the API.
- Limits: 100 kB per memory, 10,000 memories per store, 8 stores per session. Stores attach only at session creation. The default access is read-write, and the docs warn about prompt injection.
- Files and the sandbox: see the 30-day limit in section 1. Repositories are attached for the session's lifetime ([GitHub](https://platform.claude.com/docs/en/managed-agents/github)).
- **Open-asks list.** Managed Agents has no queue or "pending asks" object. Pending custom tool calls are visible per session through `stop_reason.event_ids`. A project-wide list of open asks belongs in our database, written by the backend when it receives an `agent.custom_tool_use` for the ask tool. A memory file could hold it too, but our UI and the board need it queryable, so the database is the better home.

## 5. Tools

- **Built-in toolset** ([tools](https://platform.claude.com/docs/en/managed-agents/tools)): bash, read, write, edit, glob, grep, web_fetch and web_search, all in a sandbox.
- **Custom tools** run in our code. Permission policies can set a tool to always-allow, ask, or "auto", where the server evaluates each call.
- **MCP connector**: remote MCP servers over Streamable HTTP. Private servers need "MCP tunnels", which are in research preview ([reference](https://platform.claude.com/docs/en/managed-agents/reference), [overview](https://platform.claude.com/docs/en/managed-agents/overview)). The session-update example on the docs uses `https://mcp.linear.app/sse` ([session operations](https://platform.claude.com/docs/en/managed-agents/session-operations)).
- **Git and GitHub.** A `github_repository` resource clones the repository with a token, which lets the agent push. The GitHub MCP server creates pull requests ([GitHub](https://platform.claude.com/docs/en/managed-agents/github)). Note that `authorization_token` is passed at session create; the page does not say whether it is visible inside the sandbox.
- **Vaults** ([vaults](https://platform.claude.com/docs/en/managed-agents/vaults)) are workspace-scoped and hold `mcp_oauth`, `static_bearer`, `wag` and `environment_variable` credentials.
  - MCP credentials are injected at connection time.
  - Environment-variable secrets stay in the sandbox as placeholders and are "substituted with the real secret at egress".
  - Holding a token in a vault needs a founder ruling under the keys rule in CLAUDE.md. d100 got one for the PRD token, and d103 then removed that token.

## 6. Cost and limits

- **Pricing** ([pricing](https://platform.claude.com/docs/en/about-claude/pricing)):
  - Tokens are billed at model rates, for example Haiku 5.5 at $0.10 / $0.50, Sonnet 5.5 at $2 / $10 and Opus 5.5 at $4 / $20 per million input / output tokens.
  - Session runtime costs **$0.08 per session-hour**, metered only while the session is `running`. "Time spent `idle` (waiting for your next message or a tool confirmation)… does not count."
  - Web search costs $10 per 1,000 searches. There is no batch discount.
- **Rate limits** ([reference](https://platform.claude.com/docs/en/managed-agents/reference)): 300 create requests per minute and 1,200 read requests per minute per organization, plus the normal tier limits.
- **Budgets.** A per-session hard cap is set in cents and can only be attached at creation. The session pauses with `budget_reached` ([sessions](https://platform.claude.com/docs/en/managed-agents/sessions)).
- **Usage reporting** ([session observability](https://platform.claude.com/docs/en/managed-agents/session-observability)):
  - Each session has `usage` with tokens, `list_cost` in cents, and `active_seconds`. Each thread has its own `list_cost`.
  - A `session.usage` event is sent before every idle.
  - The Usage and Cost Analytics API can group by `agent_id` or `session_id`.
- **Attributing cost to an NGO project.** One option is a workspace per project: vaults, memory stores and webhooks are all workspace-scoped, and usage reports group by account or service account. The simpler option is our own table that maps `session_id` to project and item, then sums `list_cost` or reprices tokens.
- **A session `metadata` or tags field: not found** on the pages read.

## 7. Gaps against the design, and what the self-hosted Agent SDK covers

Gaps in Managed Agents:

1. No native inbound trigger from GitHub or Linear. Our backend must relay them.
2. Schedules start new sessions. They never wake the coordinator.
3. Native sub-agents share one sandbox, stop at one level, and allow 25 threads. Independent per-item worker sessions need our own `start_thread` tool and backend.
4. Webhooks are lossy and send no event per custom tool call. A reconciler is required, and probably a persistent SSE consumer, which edge functions cannot hold beyond 400 seconds.
5. The sandbox state expires 30 days after creation, so a long-lived coordinator must keep its state in memory stores or our database.
6. Everything is beta.

The **Claude Agent SDK** ([overview](https://code.claude.com/docs/en/agent-sdk/overview), [sessions](https://code.claude.com/docs/en/agent-sdk/sessions)) is the Claude Code loop as a Python or TypeScript library "in a process you operate". It includes built-in tools, hooks, subagents, MCP, permissions, and `AskUserQuestion` "handled in-loop". Sessions can be resumed or forked by id. Transcripts are local files, so resuming on another host needs a `SessionStore` adapter.

What the SDK changes compared with Managed Agents:

- It gives full control over triggers, thread creation and ask handling, with no runtime fee.
- It needs our own always-on worker host with sandboxes, which Supabase edge functions are not.
- Waiting for a human means ending the turn and resuming later by session id.
- Its sessions keep the conversation, not the filesystem.
