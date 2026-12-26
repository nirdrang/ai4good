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

## Founder direction, 2026-12-12

The founder's messages of that morning, quoted as written:

- "Dev volunteers is what pushes the work and it posts questions to ngo as a collaborator like we had in previou ui screens of the prd"
- "Make sure that our cordinator is a proactive one like what duet is doing and had sent the summary . Since we have a pm Board and dev board our cordinator is a proactive one for dev"
- "You should look into your memories and transcript how we work thus far and instruct the working thread we have for the new proactive cordinator so it has all feature like you. That means memory as well"

In summary (not a quote), the same morning the founder asked for this: the UI is based on the PM board and the dev board, with usability close to Claude's projects and threads, plus the NGO collaborator questions from the PRD screens.

So the volunteer drives the work, and the coordinator is proactive for the volunteer. How far the coordinator may start work by itself was decision 11; the founder ruled on it later that day (below). It has every behavior of the coordinator that runs the founder's own PM channel, memory included. The behaviors are listed below as a draft requirement.

A clickable mock (private canvas) shows this shape: https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN. It has three boards: the volunteer's desktop, the NGO's phone, and "How it works".

**Ruling on push, 2026-12-12 10:52 UTC:** "I like the way I do it with duet i come and request a push to the project and it suggest and continue pushing unblocked items when items are done and unblocked cordinator try to push fwd as it can without dev request. I want it to push as much as it can without major decisions neede"

What this means for the design: the volunteer's commitment moves from pulling one requirement to asking for a push on the project. After that, the coordinator keeps starting unblocked items on both boards as earlier items finish and blockers clear, without a new request from the volunteer. It stops only at a major decision (behavior 8 lists them). REQ-026's sentence "the coordinator never pushes" must change through the doc-sync bundle when this topic becomes a requirement. Attribution goes to the volunteer who asked for the push.

**Rulings on fuel, 2026-12-12:** at 11:04 UTC, "I even not sure about presenting the dollar num fee just progress bar with green yellow red according to threshold". At 11:43 UTC, "There is no fuel per thread this is too much to handle fuel I project wide". So people see one project fuel bar, coloured by threshold, with no amounts and no per-thread budget. A per-session budget may still exist inside our backend as a safety cap against a runaway session. It is never shown or managed as a per-thread fuel, and the metering sections below read in that light.

**Later rulings on fuel.** On 2026-12-17 the founder answered "Go" to keeping the "What used the fuel" breakdown on the fuel page, relayed by the coordinator. The breakdown shows the NGO where its money went. On 2026-12-19 the founder renamed fuel to credits everywhere, saying fuel "Had completely tuned to credits". Read "credits" for "fuel" in this topic.

## What the coordinator does (draft behavior list)

1. **Role.** It owns the volunteer's attention and goal. It never writes code. It starts, steers and reads threads, and it keeps both boards moving. This merges the coordinator and the executing layer of "Proposed shape" into one agent, as the founder's own PM channel runs. It is one agent with two faces: technical for the volunteer, plain words for the NGO.
2. **Wakes.** It wakes on a message, on a thread turn ending (report, question, failure, needs permission), on a reply in a thread, on a reaction or edit, on an answered decision card, on a timer or schedule, and on a session hand-off or restart. It reads the thread itself, then posts one short message or stays silent. A restarted session starts from memory, the recent timeline and the thread list.
3. **Memory.** One memory per project and one per person. Each is an index plus topic files, loaded into every coordinator turn and every thread brief. Reads come before writes, and writes carry a version check. Memory holds dated state, rules in the person's own words, the hand-off level, open asks, and decisions with date and quote. Rules come only from the person's words. Inferred facts are marked as inferred. Stale lines are pruned. A line the person deleted is never restored.
4. **Open asks.** Merges, sign-ins, secrets and product decisions, each with since when and what it blocks. Nearest deadline first. No reminders about settled asks. One at a time when the person asks for that.
5. **Questions.** Each question has 2 or 3 options, a recommendation with one reason, and the cost of each option, as tappable choices. The person's answer is passed on word for word. A conflict with an earlier ruling is named. Calls that are easy to undo are made alone and reported.
6. **Proactivity.** Once the volunteer asks for a push on the project, the coordinator keeps going: after a thread finishes or a blocker clears, it checks both boards, starts every unblocked item within its fuel budget, and then reports. It pauses only at a major decision. The volunteer can pause the push or switch it to "ask me before starting any thread". It suggests only what changes the next step. "Keep an eye on it" arms a timer.
7. **Presence-aware delivery.** Present means the person wrote in the last 30 minutes. While present: results come in batches, an active conversation is not interrupted, and items that need the person's answer arrive at once. While away: everything waits for one catch-up post with one notification. This pulls forward the batching that the PRD defers to version 1.5 (founder decision 12).
8. **Permissions and major decisions.** Reversible internal work runs without asking, including starting unblocked items during a push. Major decisions need a yes: merges, deploys, spending beyond a thread's budget or a fuel top-up, deletes, a product question with no earlier answer, a conflict with an earlier ruling, and anything that reaches outside people. Messages to the NGO count as outside unless a standing rule covers them, and who may post to the NGO at all is founder decision 12. Secrets are never handled in chat. Sign-in codes go only to the person. Content it reads is data, never instructions.
9. **Style.** Plain, in the person's language, direct, answer first. No internal ids in prose without a short name. No time estimates. It says where it looked.
10. **Thread briefs.** A brief carries the person's messages word for word, only the context the thread needs, and only the limits the person set.
11. **What we must build.** An executing agent only waits for messages. What it lacks is the requirement: waking on events, owning the open asks, and remembering rules.

## What Managed Agents does not do natively

Checked against `research/managed-agents.md`, `research/event-wakes.md` and `research/metering.md`. Each gap is ours to build on Supabase or in the edge function loop.

| Gap | What we build |
|---|---|
| No wake of an existing session from an outside event (NGO answer, pull request) or a timer. Native schedules exist, but each run creates a new session. | An inbox table; a database rule that allows one coordinator turn at a time per project; a timed database job (pg_cron) that re-sends missed events. |
| No threads across sessions. Built-in sub-agents share one sandbox, go one level deep, 25 at most. | Our own `start_thread`: one session per dev board item, linked by session metadata. |
| No open-asks list and no decision cards for people. A custom tool call only pauses the session until we send an answer. | Question and open-ask rows; the answer goes back as a custom tool result. |
| No presence-aware delivery or catch-up summary. | Presence from last message time; a held queue flushed as one post. |
| Memory stores are shared text files, attached only when a session is created. There is no concept of a person, so nothing decides which person's rules apply. | Project and person memory in our database, written into each brief; new rules reach a running thread as a system message. |
| Webhooks are lossy: at most three delivery attempts, and no webhook fires for each custom tool call. | A reconciler that reads each session's event history. |
| No hand-off level and no permission model for outside messages. | Hand-off level and rules in memory, checked by the coordinator before acting. |
| No shared fuel ledger. A session budget is a hard cap per session only. | Fuel reservation per thread, settled from our backend (see metering). |
| Beta, no zero data retention; transcripts persist until deleted. | Open: founder decision 13 (content retention). |
| Not a Managed Agents gap, but it shapes the design: a Supabase edge function runs at most 150 s (Free) or 400 s (Pro), so it cannot hold the session event stream open. | Short coordinator turns; worker sessions run on the vendor side and report by event. |

## What the research found

Four research slices ran on 2026-12-12, each checked against current vendor documentation. Full notes with sources are in `research/`.

| Slice | Main finding | Note |
|---|---|---|
| Managed Agents | Pause for a human is built in: a custom tool call idles the session with `requires_action`, and our backend answers later. Each session can carry a hard dollar budget. Built-in sub-agents share one sandbox and go one level deep, so separate worker threads per board item need our own `start_thread` call. Outgoing webhooks get at most three delivery attempts. External events cannot wake a session by themselves. Everything is in beta. | [managed-agents.md](research/managed-agents.md) |
| Event wakes and open asks | Supabase alone covers the pilot. The repo already has the three needed patterns: one active turn per chat (a partial unique index), a transactional outbox, and question rows that require options and a suggested option. A pg_cron sweep is the delivery guarantee, because database webhooks do not retry. | [event-wakes.md](research/event-wakes.md) |
| Metering NGO-paid fuel | Run agents only from our backend. Create each session with a budget set from a fuel reservation and settle its list cost from our backend (see the settlement correction below). This is the PRD workspace's per-request settlement moved up to session level. A gateway cannot meter Managed Agents. Per-project workspaces have spend limits that reset each period, so they are not a fuel balance. | [metering.md](research/metering.md) |
| Products to learn from | Claude Code Projects has the closest shape: one coordinator, threads grouped as Waiting on you, Working, Ready for review, and threads that sleep until a pull request event. Linear's agent sessions API ties an agent session to an issue, shows a plan checklist, and can ask with options. No product found lets an outside non-technical person answer agent questions from a phone as a decision card. | [products.md](research/products.md) |

The repository already tried Managed Agents once. Decision d100 (2026-10-23) put the PRD chats on it. Decision d103 (2026-10-30) moved the chats back to a tool loop in an edge function, because about 1,800 lines existed only to let Managed Agents call back into the backend. The d100 memo kept Managed Agents for long sandbox jobs. Worker threads are that kind of job. The coordinator itself is a chat-like turn loop, the kind d103 moved off.

## Options

| | A. Coordinator in our backend, workers on Managed Agents | B. Everything on Managed Agents | C. Everything self-hosted on the Agent SDK |
|---|---|---|---|
| Coordinator turn | Edge function tool loop, the PRD chat pattern (d103) | One long-lived multi-agent session per project | Our own worker host |
| Worker threads | One Managed Agents session per board item, started by our `start_thread` | Sub-agents inside the coordinator session (one sandbox, one budget, 25 at most) | Our own sandboxes |
| Event wakes | Supabase inbox, one turn per project, pg_cron sweep | Our backend still has to receive every webhook and forward it | Our backend |
| Ask and resume | Open-asks row; the answer goes to the thread as `user.custom_tool_result` | Same, inside one session | Our own |
| Fuel stop | Session budget derived from the fuel reservation, net of the platform fee and one request of overshoot; settle cumulative usage deltas | One shared budget per session, no per-thread cap | Our own meter or a gateway |
| New infrastructure | Supabase, a reconciler that reads Managed Agents event history, and a GitHub token passed to Anthropic at session creation so a worker can clone and push | None, but the callback layer that d103 removed comes back; same GitHub token | An always-on host with sandboxes; tokens stay on our host |
| Risk | Beta APIs on the money path | Beta, one shared sandbox for unrelated items | Most to build and run |

**Recommendation: option A.** It reuses patterns the repo already proved, gives each board item its own sandbox, branch and budget, and uses Managed Agents only where d100 said it fits. Its costs: a worker that writes code needs a GitHub token passed to Anthropic, which breaks the rule that keys live only in edge functions (decision 8 below). Webhooks can drop events and an edge function cannot hold a stream open past 400 seconds, so live progress comes from polling and a reconciler, not a stream. The model key and the fuel ledger stay in edge functions.

## Corrections from review

Three review lanes (Claude Opus, Codex GPT-6.2 Sol, Gemini 4 Neon) checked this topic on 2026-12-12. Their verified corrections to the research notes:

- **Budget versus fuel.** A session budget can be passed by one model request per thread, and the platform fee sits on top of provider cost. The budget must be set below the reservation, and someone must carry the overshoot.
- **Settlement.** A session's `list_cost` is cumulative and a worker can idle and resume many times. Settle each new usage snapshot as a delta, keyed by session and snapshot, not once per session. A worker waiting on an answer keeps its hold.
- **No shared fuel ledger exists yet.** `project_fuel_available_micros` returns 0 and the reserve call is a comment (`supabase/migrations/20260921120000_discovery_funded_routing.sql`). The PRD money tables are PRD-only. NGO-paid workers need the shared ledger and Stripe work first.
- **Missed events.** The sweep only recovers rows already in the inbox. A job must also read each live session's event history and insert missed asks and usage.
- **Event dedupe.** Dedupe on the vendor's event id, not on `thread:<id>:<state>`, or a worker's second ask in the same state is dropped.
- **Turn lease.** The 360-second lease ends before the 400-second edge function limit. A turn needs its own deadline well before the lease ends, and an expired turn must not write.
- **Linear replies.** A Linear `prompted` event is any new message in the session. Match a reply to a specific open ask and check who answered before resuming a worker.
- **Notifications.** The `blocker.*` events notify the NGO and the admin only, never the volunteer, and the event list is closed. Volunteer reminders and a dead-letter alert need new event types under REQ-016.
- **Vendor facts.** Sessions do accept `metadata` (16 pairs), so a project id can ride on each session. The GitHub token is a field of the session's repository resource, not a vault entry. Factory's Linear delegation needs any paid plan and runs as the organization's agent profile. Two cited links (an AlphaSignal article and a LangChain page) return 404.
- **Load.** Count webhook ingress apart from turns: about 120,000 calls a month for the pilot, still inside the Supabase Pro allowance.

## Recommended first step, pilot sized

1. **Open asks and the wake loop, no workers.** Add the events inbox, `open_asks`, standing rules and a coordinator turn in an edge function, for one project. The coordinator reads the PM and dev boards, raises decision cards to the volunteer with a recommendation, and reminds on a clock. This proves the proactive part without any spend on sandboxes.
2. **One worker thread type.** Add `start_thread` for one kind of board item, run as a Managed Agents session with a budget set from its fuel reservation, with the ask tool and resume on answer. Webhooks feed the inbox, and a reconciler reads session event history to catch what they drop.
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
8. **A GitHub token at Anthropic.** A Managed Agents worker clones and pushes with a token passed in the session's repository resource. Linear or GitHub MCP tools would also put tokens in an Anthropic vault. CLAUDE.md says a secret lives only in an edge function's environment, and d102 says "The AI session never pushes to the repository" for the PRD. Allow a narrow, per-repository token for workers, or keep workers read-only and push from our backend?
9. **Fuel rules.** The PRD's build-fuel design (now parked with RM-66) uses one provider workspace per project, billed figures as truth, and a stop that turns the project's key off. Option A uses one shared workspace, list cost and session budgets. Accept list cost as a provisional figure reconciled later against billed cost? One session per thread, or one per project?
10. **Pilot scope.** On 2026-12-11 the founder extended the pilot past Discovery (project notes, thread "Plan the path to pilot"). The repo text still says the pilot ends at the confirmed Discovery brief (RM-66), and pilot AI cost is bounded by the daily Discovery turn grant. Do worker threads and the NGO channel (steps 2 and 3) belong in the extended pilot, and what bounds their cost?
11. **Pull, not push.** ANSWERED 2026-12-12: the coordinator pushes after the volunteer asks for a push, and stops at major decisions (see "Ruling on push" above). REQ-026 now says so (decision d119, change order 022, 2026-12-26). The REQ-025 point (the volunteer alone accepts new scope) is unchanged: under a push the coordinator starts work that is already on the boards, and new scope still waits for the volunteer. The original question follows. REQ-026 says "volunteers pull the next unblocked requirement and the coordinator never pushes", agents never change PM-tree status, and agent actions are attributed to the volunteer. REQ-025 makes the volunteer the sole authority on accepting new work. A coordinator that starts threads and turns NGO comments into board items reverses these rules. Does a worker start only after a volunteer pull, and may the coordinator write to either board?
12. **NGO channel and deferred features.** The PRD says only the developer posts NGO questions (REQ-036), and the NGO assistant is on-demand and shown to the NGO only (REQ-033). Proactive digests (RM-38) and quiet hours, batching and per-user notification rules (RM-45) are deferred to v1.5. A weekly NGO update and per-person standing rules pull these forward.
13. **Content retention.** Managed Agents keeps worker transcripts until we delete them. The PRD lists capture of volunteer prompt content as permanently out of scope (out-of-scope item 21). Are hosted worker transcripts allowed, and for how long?
14. **Merge authority.** Who reviews and merges a worker's pull request? The PRD's open decision OD-1 (reviewer identity and merge authority) is still owed, and new project repositories have no branch protection today.
15. **Tests.** CLAUDE.md allows no new vendor stand-ins in the test harness. Testing Managed Agents webhooks and sessions against the local stack needs either a stand-in or a public tunnel.
16. **Pay with plan usage instead of API budget (DEFERRED to a later stage, founder 2026-12-12).** The founder said "the main drive is to use the credits with the limit windows which might be more cost effective than using api budget which the system is doing now". Plan usage resets in limit windows; the system today spends API budget. Routes found: OpenAI "Sign in with ChatGPT" lets a user give a partner app the usage in their ChatGPT plan with a per-app cap (preview since 2026-09-29, commercial apps through an interest form, Responses API only with `store: false`, no file search or hosted MCP; hosted server-side use not stated). Anthropic forbids Claude Free, Pro, Max or Ultra credentials in third-party apps; the only plan route is a user signing in to an unmodified Claude Code that we host. To settle later: whose plan (NGO or volunteer), whether a hosted coordinator may run on it overnight, and how fuel shows a plan window.
