# Proactive dev coordinator (draft topic, not yet a requirement)

**Status:** proposal waiting on founder decisions. PM board item: AI4PM-49 (proactive dev coordinator).
**Opened:** 2026-12-12, from the founder's message of that day: "This is the most critical element we have on the platform."
**Not in the PRD yet.** New scope needs the founder's acceptance before it enters `prd-mvp.md` (the doc-sync change bundle, class "new scope"). When the founder accepts a shape, this file becomes a requirement through that bundle: a pure section, an isolate, an acceptance file, and a decision record.

This topic split off from the UI Design screen design discussion of 2026-12-11. That screen design stays paused. The coordinator is now the main focus.

## The goal

Inside the ai4good dev platform, each project gets a proactive coordinator agent. It starts worker threads, wakes on events, and helps the volunteer developer push work through the PM board and the dev board. It works like the coordinator that runs the founder's own PM channel.

## Proposed shape

These are proposals from the 2026-12-11 discussion. None is decided.

- **Three layers.** A coordinator faces people. An executing layer owns the board and starts threads. Threads do the work and raise questions upward. A thread never asks a person directly.
- **What makes it proactive.** Its job is the person's attention, not finishing items. It wakes on events: a thread report, a question, a clock tick. It keeps a list of open asks: what waits on whom, since when, and what it blocks. It keeps standing rules per person. No question reaches a person raw. Each comes as options with a recommendation.
- **Thread steering.** Each thread shows a header with its goal, board item and fuel, plus Pause and Stop. It shows a progress checklist. Questions arrive as decision cards through an "ask" tool, and an answer resumes the thread. Outputs show beside it: pull request, preview, screenshots. A steer box sends a message into the running thread.
- **NGO collaboration through the same agent.** Product questions go to the NGO in plain words on a phone, capped per week. The NGO gets a weekly "what changed" update. NGO comments on prototypes become board items or developer questions.
- **Runtime and money.** Claude Managed Agents is assumed. The NGO pays for tokens, so metering sits on the platform side as prepaid fuel per project. The developer never sees a real key. This touches the volunteer build gateway that left the MVP (roadmap RM-66).
- **Not a copy of a chat screen.** The unit is a decision with an owner, and threads are board items.

## What the research found

Four research slices ran on 2026-12-12, each checked against current vendor documentation. Full notes with sources are in `research/`.

| Slice | Main finding | Note |
|---|---|---|
| Managed Agents | Pause for a human is built in: a custom tool call idles the session with `requires_action`, and our backend answers later. Each session can carry a hard dollar budget. Built-in sub-agents share one sandbox and go one level deep, so separate worker threads per board item need our own `start_thread` call. Outgoing webhooks get at most three delivery attempts. External events cannot wake a session by themselves. Everything is in beta. | [managed-agents.md](research/managed-agents.md) |
| Event wakes and open asks | Supabase alone covers the pilot. The repo already has the three needed patterns: one active turn per chat (a partial unique index), a transactional outbox, and question rows that require options and a suggested option. A pg_cron sweep is the delivery guarantee, because database webhooks do not retry. | [event-wakes.md](research/event-wakes.md) |
| Metering NGO-paid fuel | Run agents only from our backend. Create each session with a budget equal to a fuel reservation and settle its list cost once, keyed by session id. This is the PRD workspace's per-request settlement moved up to session level. A gateway cannot meter Managed Agents. Per-project workspaces have spend limits that reset each period, so they are not a fuel balance. | [metering.md](research/metering.md) |
| Products to learn from | Claude Code Projects has the closest shape: one coordinator, threads grouped as Waiting on you, Working, Ready for review, and threads that sleep until a pull request event. Linear's agent sessions API ties an agent session to an issue, shows a plan checklist, and can ask with options. No product found lets an outside non-technical person answer agent questions from a phone as a decision card. | [products.md](research/products.md) |

The repository already tried Managed Agents once. Decision d100 (2026-10-23) put the PRD chats on it. Decision d103 (2026-10-30) moved the chats back to a tool loop in an edge function, because about 1,800 lines existed only to let Managed Agents call back into the backend. The d100 memo kept Managed Agents for long sandbox jobs. Worker threads are that kind of job. The coordinator itself is a chat-like turn loop, the kind d103 moved off.

## Options

| | A. Coordinator in our backend, workers on Managed Agents | B. Everything on Managed Agents | C. Everything self-hosted on the Agent SDK |
|---|---|---|---|
| Coordinator turn | Edge function tool loop, the PRD chat pattern (d103) | One long-lived multi-agent session per project | Our own worker host |
| Worker threads | One Managed Agents session per board item, started by our `start_thread` | Sub-agents inside the coordinator session (one sandbox, one budget, 25 at most) | Our own sandboxes |
| Event wakes | Supabase inbox, one turn per project, pg_cron sweep | Our backend still has to receive every webhook and forward it | Our backend |
| Ask and resume | Open-asks row; the answer goes to the thread as `user.custom_tool_result` | Same, inside one session | Our own |
| Fuel stop | Session budget equals the fuel reservation; settle per session | One shared budget per session, no per-thread cap | Our own meter or a gateway |
| New infrastructure | Supabase only, plus a GitHub token held in an Anthropic vault so a worker can clone and push | None, but the callback layer that d103 removed comes back; same GitHub token | An always-on host with sandboxes; tokens stay on our host |
| Risk | Beta APIs on the money path | Beta, one shared sandbox for unrelated items | Most to build and run |

**Recommendation: option A.** It reuses patterns the repo already proved, gives each board item its own sandbox, branch and budget, and uses Managed Agents only where d100 said it fits. Its cost: a worker that writes code needs a GitHub token inside Managed Agents, which breaks the rule that keys live only in edge functions (decision 8 below). The model key and the fuel ledger stay in edge functions.

## Recommended first step, pilot sized

1. **Open asks and the wake loop, no workers.** Add the events inbox, `open_asks`, standing rules and a coordinator turn in an edge function, for one project. The coordinator reads the PM and dev boards, raises decision cards to the volunteer with a recommendation, and reminds on a clock. This proves the proactive part without any spend on sandboxes.
2. **One worker thread type.** Add `start_thread` for one kind of board item, run as a Managed Agents session with a budget equal to its fuel reservation, with the ask tool and resume on answer. Webhooks feed the inbox, and the sweep catches what they drop.
3. **NGO channel last.** Plain-language questions to the NGO on a phone, capped per week, after the volunteer-facing loop works.

Steps 2 and 3 need decision 10. Before step 2, run a spike: one budgeted session that asks, idles, resumes on an answer and reports its list cost. Check that webhook delivery and the session list agree.

## Decisions the founder owes

1. **Who pays in the pilot.** On 2026-11-27 the founder said "In the pilot the system pays" (recorded in project notes, not yet in `loop/state/decisions.jsonl`). This topic assumes NGO-paid fuel. Which holds for the coordinator?
2. **Provider.** The same day the founder said "Open AI for the api level since we have free credits." and later "Keep the other ai paths." The PRD chats call their model in the OpenAI format (d104). Managed Agents is Anthropic only. Is the coordinator's worker path one of the other AI paths, or does it run on OpenAI too?
3. **Runtime shape.** Option A, B or C above.
4. **Board surface.** Show threads inside Linear through its agent sessions API, only on ai4good's own screens, or both.
5. **NGO filter.** Does the volunteer or the agent decide what reaches the NGO?
6. **Disagreement.** Whose side wins when the developer and the NGO disagree?
7. **Beta on the money path.** Session budgets and Managed Agents are beta, with no zero data retention. Is that acceptable for the pilot?
8. **A GitHub token at Anthropic.** A Managed Agents worker clones and pushes with a token held in an Anthropic vault. CLAUDE.md says a secret lives only in an edge function's environment, and d102 says "The AI session never pushes to the repository" for the PRD. Allow a narrow, per-repository token for workers, or keep workers read-only and push from our backend?
9. **Fuel rules.** The PRD's build-fuel design (now parked with RM-66) uses one provider workspace per project, billed figures as truth, and a stop that turns the project's key off. Option A uses one shared workspace, list cost and session budgets. Accept list cost as a provisional figure reconciled later against billed cost? One session per thread, or one per project?
10. **Pilot scope.** On 2026-12-11 the founder extended the pilot past Discovery (project notes, thread "Plan the path to pilot"). The repo text still says the pilot ends at the confirmed Discovery brief (RM-66), and pilot AI cost is bounded by the daily Discovery turn grant. Do worker threads and the NGO channel (steps 2 and 3) belong in the extended pilot, and what bounds their cost?
