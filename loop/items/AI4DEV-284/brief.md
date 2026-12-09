# Brief for AI4DEV-284 (planning chat phone build)

Chain: AI4PM-26 (AI Discovery requirement) > AI4DEV-131 (Discovery dev root) > AI4DEV-284 (planning chat phone build)
Branch: claude/project-thread-71h7q1 (cloud project thread; the harness allows pushes only to this branch, so the Linear branch name nirdrang/ai4dev-284-screen-build-planning-chat-phone is not used. The pull request body links the item with one line `Closes AI4DEV-284`.)
PRD slice: loop/out/pure-s3-req-001-006.md, lines 55-87, verbatim:

#### REQ-004: AI Discovery Agent (free, rate-limited)

A conversational agent, on Claude Opus, turns intake into a confirmed Discovery document about the need over 5–10 structured turns.

**Discovery pilot funding:** one free credit covers one completed AI reply, regardless of token usage or internal model calls; the reply to an unchanged "I'm not sure" is free (founder 2026-11-18). The enrolled project receives 10 free turns per UTC day, or 30 when its NGO is vetted (REQ-002). While daily capacity remains, Discovery uses a free turn first, including on funded projects. Otherwise, it uses available project fuel in USD. When neither source is available, the draft persists and sending stops. Show the next daily reset. Show ordinary fuel checkout for paid continuation. Vetting raises the daily grant from 10 to 30 without resetting consumed turns.

- Discovery elicits enough from a non-technical NGO to describe the need: who uses the tool, how they work today, what must change, and how the NGO will know it works. Discovery is about the need, not the technology. The stack, complexity tier, Lovable recommendation, build split, and story acceptance criteria belong to the PRD step (REQ-036). Only the NGO and AI participate in this chat. The conversation persists and resumes with its question, answer, brief, and funding state intact.
- **Question progression:** reuse intake facts. Ask the next unresolved question and explain why it matters. Independent questions may share a round. Dependent questions wait for prerequisite answers. Offer suggested answers, a custom answer, and an explicit uncertainty option. The agent records uncertainty instead of inventing an answer. Answers update the visible Discovery brief. If an answer changes, mark affected dependent answers for review.
- **Live brief:** each AI reply updates the brief in the same model call. The update records the questions asked with their options, the suggested option, and an importance; the answers agreed, with their source turn; facts proposed from file digests; and the open questions with their importance. Importance is one of: needed before build, a suggestion exists, or can wait. A fact from a file stays a suggestion until the NGO agrees. The live brief is the Discovery record; no closing model call rebuilds it.
- **Discovery completion:** show the percentage and count of agreed topics, the remaining topics, and Finish Discovery. Progress measures resolved topics, not messages, tokens, fuel, or elapsed time. Use a stable topic checklist; conditional follow-up questions belong to their topic. Finish Discovery stays reachable from the start, also with no fuel, but completion needs an agreed answer to each key topic (founder 2026-11-18): the main priority, the information the tool handles, and who maintains the tool. "I'm not sure" does not settle a key topic. The key flag is set by code on the topic, not by the AI. Finish Discovery opens one review page with the current brief and makes no model call. The open questions come first, each with its importance, why it matters, and any suggested answer; on a phone the brief comes first and a line jumps to the open questions (founder 2026-11-18). The NGO can accept a suggestion, return to the chat to answer, or keep the question open. The NGO can edit any brief section on the review page; saving is free, creates a new revision, and clears the review acknowledgment. The NGO can return to the conversation or acknowledge the gaps and confirm completion anyway. Other unresolved topics and an empty summary do not block acknowledged completion. Keep accepted gaps in the confirmed brief for project review and volunteer matching. Progress retains actual topic coverage; confirmation does not invent answers or force 100%. The agent stops asking when required topics are resolved or the NGO confirms completion. Optional detail does not prolong Discovery. Existing human review holds and data responsibilities remain separate from missing information. Reading, review, and completion require no turns or paid fuel. A changed answer reopens affected topics and invalidates approval. The shared process bar remains separate.
- **After Discovery:** the shared project step becomes Volunteer match. Find a volunteer first shows what volunteers will see, and Publish brief then publishes the project (REQ-005; founder 2026-11-18): vetted NGOs only, listed at once, with the founder's background review following (REQ-023). ai4good coordinates the match, and the volunteer must consent. PRD work starts after consent and funding kickoff (REQ-005.5, REQ-036). Matching does not add a lifecycle state or extend the Discovery chat.
- **NGO confirmation:** the NGO reviews and confirms the current brief before Discovery completes (REQ-005.5). If information remains missing, require explicit acknowledgment of those gaps alongside the existing scope and data acknowledgments. Record the approver, brief revision, timestamp, and the accepted gaps with their reasons. Confirmation with accepted gaps survives reload. The AI cannot approve for the NGO. Edits invalidate approval of an older revision. Reading, manual edits, reviews, and approval consume no free turns or paid AI usage.
- **Reference files:** while the project has fewer than three Discovery files, the first AI reply asks for files that show how the NGO works today and names the kinds that would help this need. Adding a file opens a short file chat with one question: what should we know about this file, with suggested answers and free text. The answer starts the read. One read processes the whole file in one request, with the NGO's answers as its instruction, and stores a digest: the facts that matter for the need and the questions the file raises. If the AI needs more to finish the read, it pauses and asks in the file chat until the read is complete. Each NGO answer in the file chat is one Discovery turn, free or paid. The read itself consumes no turn and no fuel. The NGO can close the file chat and keep using the main chat during the read; the file list shows reading progress, a waiting question, and then the number of facts found. Later turns receive the digests, not the files. The next AI reply says what the file showed, and the AI may cite files. Every uploaded file is read; there is no visibility choice. While the project is not funded, the NGO can add at most three files in Discovery; intake files do not count (REQ-032).
- **Discovery document:** the confirmed live brief, rendered by code. It holds the need in the NGO's words; who uses the tool and how they work today; the agreed answers with their sources; how the NGO will know it works; the open questions kept, with their importance; each file with what the AI took from it; the data-sensitivity tier; the maintainability-fit verdict; and zero to three normalized cause labels. It shows no stack, complexity tier, build split, or cost. The NGO changes it through the chat or by editing the brief; the AI never rewrites the document. The Discovery screen is the one place the NGO reviews and edits the Discovery document, before and after publishing and after a match. The first time the matched volunteer opens the PRD workspace (REQ-036), Discovery closes: the document is captured as the PRD's source, frozen, and the screen becomes read-only — no chat turn, edit, or file change is accepted.
- **Discovery output is the need contract:** the source for the dev-authored PRD (REQ-036) and the scorer's reference for the need; never decomposed into tasks directly.
- **Data-sensitivity tiers** (Discovery asks what data the tool will handle before assigning one): Tier 0 (no restriction); Tier 1 (ordinary PII — a minimization reminder and NGO data-responsibility acknowledgment); Tier 2 (special-category or high-volume PII — synthetic/anonymized fixtures only during build, the NGO connecting real data itself after completion; real Tier-2 data never reaches Anthropic, Lovable, or the volunteer). The NGO owns the exposure risk and the founder's background review confirms the tier; when unsure, Tier 2; health, immigration, abuse-victim, and financial data are never below Tier 2.
- **Maintainability fit check:** the criterion is who evolves the tool after the volunteer leaves — the maintainer, not the technology. A fit means a non-technical staffer can maintain the live app by chat, with Lovable as the durable home; internal tools (intake forms, CRUD trackers, directories, dashboards) fit by default. A need requiring ongoing developer maintenance — developer-grade, one-off, pure-backend, or Tier-2 data that cannot live in Lovable — is declined plainly, with Discovery explaining the limitation and never producing a publishable scope. No waitlist, no second track. Confidential-codebase needs are likewise declined (public-only → RM-2). Sensitive *data* is never a decline reason.
- **Decline-then-review — every fit decline is read by a person.** The fit decline is the only consequential AI judgment in v1 that reaches a decision on its own, and it is the one an unhappy party never contests, because a declined NGO simply leaves; a miscalibrated decline evaluator would therefore be invisible by construction. So the decline is delivered and reviewed, in that order. **To the NGO:** the decline arrives immediately — kind, plainly reasoned, final in the moment, no waiting state and no service-level promise — and its copy says outright that a person reads every decline and will reach out if it was wrong. **On the project:** a durable decline record — cause, date, and the reshaping suggestion — so the declined project stays visible in the NGO's project list instead of existing only as a chat message. **To the platform:** the decline opens a platform-admin ops item carrying the project, the decline cause, and the full Discovery conversation, with an admin notification (REQ-016). The item stays open until the founder disposes it **upheld** or **overturned**; an overturn reopens Discovery and notifies the NGO. Dispositions are recorded and are the decline evaluator's calibration dataset, exactly as the background-review records are the publication screener's (REQ-023). No decline is auto-approved and none is unauditable.
- **Cause-taxonomy generation is self-generated and normalizing, never curated.** Discovery emits the project's cause labels (zero to three) from the org profile's mission text, the intake description, and the Discovery conversation itself — no NGO, admin, or platform staff ever curates or types a category list, and there is no admin taxonomy-management surface. Generation must normalize, not invent freely: it sees the labels that already exist across the system and reuses one that fits rather than minting a synonym, growing the vocabulary only when a need is genuinely new — emergent but converging, so that a volunteer tagged one way lines up with a project tagged another. Causes are optional throughout — v1 matching is concierge (a human reading the problem description), so a cause is a coarse aid, never a required input for intake, Discovery, or matching. The NGO may remove a wrongly generated label; it may never type or invent one. A project shown before Discovery has run (a `draft`) legitimately carries no cause labels at all.
- System-error retries cost zero credits.
- **One charge per turn:** reserve one free turn atomically before dispatch and consume it only when the reply completes. Automatic retries belong to that turn. Failed turns release the reservation. The funding mode stays fixed throughout the turn. Never convert part of a free reply into a paid charge. Uploading and reading a file consume no turn and require no spending confirmation. Each file-chat answer is a turn in the selected mode.
- **Free-first routing:** after the daily reset, eligible replies use free turns again. Buying fuel does not increase the daily allowance. Free calls use a platform-funded provider budget. Paid calls use the project fuel budget. Paid fuel exhaustion cannot block eligible free calls. Provider reconciliation must never charge free usage to the NGO.
- **Paid Discovery metering:** the API reports usage; the backend calculates USD from each call's model, service configuration, and versioned rates. Price uncached input, cache reads, cache writes by duration, output, and separately billed tools without overlap. Sum internal calls once. Preserve fractional cents. Reserve an authorized paid amount before dispatch. Settle reported usage once per request and turn. Missing usage remains pending. Apply the existing 15% configurable platform fee, locked per turn, at consumption and show it separately. Provider billing reconciliation posts visible adjustments, never a second charge for the same usage (REQ-006/034).
- **Discovery interface:** use the agreed question workspace and live brief in `design/discovery-ui-contract.md`. Inherit the application font and shared theme variables from `src/styles.css`. Show only the current gate's usage gauge. Show today's free turns left of the daily grant, paid USD available, and the next reply's Free or Paid mode before Send. Free quota has no dollar conversion. Show each completed turn's charge and any pending settlement. Gauge colors use the unrounded percentage consumed: green below 80%, yellow from 80% through 95%, and red above 95% through 100%. Keep text labels alongside color. No other gate's gauge appears inside Discovery. Remaining paid allocation becomes available to the next gate after NGO approval, retaining pending reservations. No transfer creates money, changes the project's total fuel, or converts free quota into dollars.
- **Free-turn limits:** there is no per-conversation turn ceiling: the NGO can say stop at any time, and Discovery then wraps up with the open questions listed. When a free-turn quota runs out, Discovery offers brief review or paid continuation. A new conversation does not replenish daily usage. Off-topic handling (scope redirects, the repeated-request notice and flag) is postponed until after MVP (→ RM-65).
- **Abuse guardrails:** email verification precedes every Discovery message. Cohort admission and daily allowances bound the number of sponsored replies, not their dollar cost. Funding changes no model, service priority, or allowance. A per-NGO admin kill switch exists. Admins cannot issue supplemental free grants. The cohort admission cap does not stop other enrolled NGOs when one NGO exhausts its quota. Free counters stay outside the money ledger. Free credits are never purchased.

**No dollar estimation in v1:** the Discovery document shows no cost. The NGO picks its fuel amount at funding ($50 minimum), topping up reactively (→ RM-16). The Discovery document explains the data tier plainly (Tier 2 renders fixtures-only). The complexity tier, maintenance expectations, and Lovable pricing are explained in the PRD step (REQ-036).

Dependencies: REQ-003.

---


Item text:

The screen build stage of the planning chat phone redesign (the Discovery screen; the UI calls it "planning chat"), for REQ-004. poteto-mode runs this item, with its feature playbook and these steps.

The screen design stage was done without its own board item: the rulings merged in the pull request of 2026-11-18 to 2026-11-20 (squash ba6eee0). Canvas copy: design/canvas/discovery-phone/project/, review record: design/canvas/discovery-phone/review.md, contract section "Phone redesign, 2026-11-18" in design/discovery-ui-contract.md.

1. Read the canvas copy in design/canvas/discovery-phone/project/ and the review record design/canvas/discovery-phone/review.md. Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
2. Build the real components in src/components/discovery/, with the app's own UI stack: the code that ships, not a mock. That means TanStack Start routes, shadcn/ui components, Tailwind with the tokens in src/styles.css, and the Vercel AI SDK (`useChat` from `@ai-sdk/react`) for chat. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board, and build any viewport that the review record moves to this stage. The canvas copy is a specification of what the screen shows and does, not source to paste: rebuild each part in the app's stack, and carry over no canvas comment, class name, inline style, or fixture shortcut. Copy only the data-testid handles.
3. Put only the sample-data transport and the sample data in design/astra/. The shell there imports the real components. No screen logic lives in design/astra/.
4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
5. Bind the screen tests to the data-testid handles on the canvas copy, so that the same test file runs on the sample-data shell and on the real route.
6. Run `bun run at:verify req-004 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
7. Run the Codex review on the running sample-data shell, with the prompt, the model, and the command in .claude/skills/ui-design/codex-review.md and the persona and tasks in the review record. Start Codex directly, not through provider dispatch. Fix each interaction that does not work, and run both checks again until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
8. Run the comment audit over the diff and also over each file under src/ that the screen imports and this diff does not change. A comment that an earlier stage left in such a file is in scope.

Screen text keeps the founder's 2026-12-04 wording: "planning chat" and "Finish chat" (src/components/discovery/a11y.ts).

Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.

Acceptance tests: tests/at/suites/req-004/j-need-brief.test.ts, ids AT-004.76, AT-004.77, AT-004.78, AT-004.79 (pending stubs today), green at the loop tier. AT-004.80 (an unchanged "I'm not sure" uses no free turn) and AT-004.81 (Finish needs agreed key topics, server rule) belong to the wiring item that follows this one and stay pending here.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
If the brief has Units, design once for the whole subtree, then build the units in order, one
commit group per unit.
At every unit boundary, after the unit's commit is on the branch and the resume note is
rewritten, stop at a gate opened with the `AskUserQuestion` tool, never as prose. Ask one
question with three options, labelled exactly `Continue`, `Run /compact` and `Fast compact`,
and put in its text what the unit landed, its commit, and the remaining context budget. In a
project thread, where `AskUserQuestion` does not reach the founder, open the same gate as a
`request_decision` card with the same three labels; the plugin reads the card's answer. Always
state in the question text and in the `Fast compact` option's description whether the
`self-compact-gate` plugin is loaded in this session: loaded when an earlier gate answer in this
session began with the plugin's "Context now:" prefix, not loaded when a check showed it absent,
otherwise not known yet. Ask a second question for any decision the next unit needs from the
founder. If the answer is `Continue`, start the next unit. If the answer is either compact
option, make sure the resume note holds the second answer, then end the turn and start nothing.
For `Fast compact`, the answer itself proves the plugin's state: it begins with "Context now:"
only when the plugin is loaded. Say in one line which holds: "The fast compact plugin is loaded:
it compacts now and starts the next unit." or "The fast compact plugin is not loaded in this
session, so nothing will compact: type /compact." For `Run /compact`, say "Type /compact."
On a card gate the proof is different, and nobody types: the plugin is loaded when the card's
answer arrives with the plugin's note "The fast compact gate compacts this session when this
turn ends", and it then compacts for both compact options. Without that note, say in the
thread that the plugin is not loaded and nothing will compact, and continue with the next unit.
Send lookups that do not depend on each other together in one message. Each message is one
step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is,
which files use something, what a value is. Write it as facts to locate, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the design arena, give every runner a distinct structural direction.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: `gh pr merge <n> --squash`. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree: the
   founder keeps merged branches for reflection, and deletes by name when they choose
   (founder 2026-09-06).
3. Leave the worktree with `ExitWorktree(action: "keep")`.
4. Invoke `/controller done <item>`. That skill does the board steering. Do not do it
   yourself.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes, local and cloud alike. Start it
  with `bun run db:start`; every integration run resets it.
- codex needs `codex login --device-auth` once per fresh VM. The session banner says when.
- The `mechanical` agent takes tool-heavy work that needs no judgment: the rebase into
  ordered commits, the verify-ai4good drive, and the merge commands. Give it exact
  instructions and check its result once. Spawn it with no `model` parameter; its definition
  owns the model. Do not use a fork for this, because a fork runs on your own model.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier. A lane costs about eighty thousand tokens whatever it runs; ten verification
  lanes once cost 746k tokens for thirty minutes of commands.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`. It
  is the one helper you spawn with a model parameter, because its definition pins none and
  would otherwise run on your model.
- A writer that dies after finishing its work is recovered by running the pin and committing
  the finished tree, not by rerunning the writer.
