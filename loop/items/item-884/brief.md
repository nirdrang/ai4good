# Brief for item 884 (planning chat fails to load)

Chain: item 218 (AI planning chat requirement) > item 884 (planning chat fails to load)
Branch: claude/project-thread-2ol51a (cloud project thread; the board's branch name is item-884-planning-chat-blames-the-link-when)
Merge rule: the founder's standing rule of 2026-12-26, quoted in the project CLAUDE.md, section 5.
Item text:

When the first read of the planning chat fails, the page says "You can't open this planning chat" and that the link may be wrong or may belong to another account. That is not true when only the connection failed. The NGO's project and its kept text are fine, and the next reload shows them.

**What the screen does today:**

- The NGO opens or reloads the planning chat, or its review page.
- The first read fails, for example because the phone is offline for a moment or the server gives a temporary error.
- Both pages show the refusal. There is no way to try again except to reload the page.

**Done when:**

- After a failed first read, the planning chat and its review page say that the page did not load, and offer a way to try again. They do not blame the link or the account.
- The refusal still shows when the project really belongs to another account.
- The message about the AI being unavailable still shows when the AI is the cause.
- Text that was kept before the reload is there after the second try succeeds.
- A browser test covers a failed first read on both pages, and the refusal.

**Other pages with a failed read.** Read in the code on main, not run. This item does not change them:

| Page | What it shows |
|---|---|
| PRD workspace | "The PRD workspace did not load." and then the raw error, which can be a technical line such as "Failed to fetch". It offers no second try. |
| Organisation home, project page, volunteer home, invitation | Their content "could not be loaded. Reload the page to try again." True, but without a button. |
| Requests of an organisation | "This is not available right now. Try again in a minute." True. |
| Project coordinator, credit | The content "did not load", with a button to try again on the coordinator page. True. |

No other page blames the link or the account for a failed read.

**Checked on:** main at `bad3f55c`. Reviews of the previous change showed the fault in runs.

Acceptance tests: a new id, AT-004.87, in tests/at/suites/req-004/i-regeneration.test.ts. It is a browser test at the loop tier. AT-004.84, AT-004.85 and AT-004.86 in the same file stay green.

PRD slice (loop/out/pure-s3-req-001-006.md):

#### REQ-004: AI Discovery Agent (free, rate-limited)

A conversational agent, on Claude Opus, turns intake into a confirmed Discovery document about the need over 5–10 structured turns.

**Discovery pilot funding:** one free credit covers one completed AI reply, regardless of token usage or internal model calls; the reply to an unchanged "I'm not sure" is free (founder 2026-11-18). The enrolled project receives 10 free turns per UTC day, or 30 when its NGO is vetted (REQ-002). While daily capacity remains, Discovery uses a free turn first, including on funded projects. Otherwise, it uses available project credit in USD. When neither source is available, the draft persists and sending stops. Show the next daily reset. Show ordinary credit checkout for paid continuation. Vetting raises the daily grant from 10 to 30 without resetting consumed turns.

- Discovery elicits enough from a non-technical NGO to describe the need: who uses the tool, how they work today, what must change, and how the NGO will know it works. Discovery is about the need, not the technology. The stack, complexity tier, Lovable recommendation, build split, and story acceptance criteria belong to the PRD step (REQ-036). Only the NGO and AI participate in this chat. The conversation persists and resumes with its question, answer, brief, and funding state intact.
- **Question progression:** reuse intake facts. Ask the next unresolved question and explain why it matters. Independent questions may share a round. Dependent questions wait for prerequisite answers. Offer suggested answers, a custom answer, and an explicit uncertainty option. The agent records uncertainty instead of inventing an answer. Answers update the visible Discovery brief. If an answer changes, mark affected dependent answers for review.
- **Live brief:** each AI reply updates the brief in the same model call. The update records the questions asked with their options, the suggested option, and an importance; the answers agreed, with their source turn; facts proposed from file digests; and the open questions with their importance. Importance is one of: needed before build, a suggestion exists, or can wait. A fact from a file stays a suggestion until the NGO agrees. The live brief is the Discovery record; no closing model call rebuilds it.
- **Discovery completion:** show the percentage and count of agreed topics, the remaining topics, and Finish Discovery. Progress measures resolved topics, not messages, tokens, credit, or elapsed time. Use a stable topic checklist; conditional follow-up questions belong to their topic. Finish Discovery stays reachable from the start, also with no credit, but completion needs an agreed answer to each key topic (founder 2026-11-18): the main priority, the information the tool handles, and who maintains the tool. "I'm not sure" does not settle a key topic. The key flag is set by code on the topic, not by the AI. Finish Discovery opens one review page with the current brief and makes no model call. The open questions come first, each with its importance, why it matters, and any suggested answer; on a phone the brief comes first and a line jumps to the open questions (founder 2026-11-18). The NGO can accept a suggestion, return to the chat to answer, or keep the question open. The NGO can edit any brief section on the review page; saving is free, creates a new revision, and clears the review acknowledgment. The NGO can return to the conversation or acknowledge the gaps and confirm completion anyway. Other unresolved topics and an empty summary do not block acknowledged completion. Keep accepted gaps in the confirmed brief for project review and volunteer matching. Progress retains actual topic coverage; confirmation does not invent answers or force 100%. The agent stops asking when required topics are resolved or the NGO confirms completion. Optional detail does not prolong Discovery. Existing human review holds and data responsibilities remain separate from missing information. Reading, review, and completion require no turns or paid credit. A changed answer reopens affected topics and invalidates approval. The shared process bar remains separate.
- **After Discovery:** confirming the brief finishes the chat. The shared project step stays Planning chat until the NGO publishes the brief, or until a volunteer accepts before that (REQ-010); publishing makes Volunteer match the current step. Find a volunteer first shows what volunteers will see, and Publish brief then publishes the project (REQ-005; founder 2026-11-18): vetted NGOs only, listed at once, with the founder's background review following (REQ-023). ai4good coordinates the match, and the volunteer must consent. PRD work starts after consent and funding kickoff (REQ-005.5, REQ-036). Matching does not add a lifecycle state or extend the Discovery chat.
- **NGO confirmation:** the NGO reviews and confirms the current brief before Discovery completes (REQ-005.5). If information remains missing, require explicit acknowledgment of those gaps alongside the existing scope and data acknowledgments. Record the approver, brief revision, timestamp, and the accepted gaps with their reasons. Confirmation with accepted gaps survives reload. The AI cannot approve for the NGO. Edits invalidate approval of an older revision. Reading, manual edits, reviews, and approval consume no free turns or paid AI usage.
- **Reference files:** while the project has fewer than three Discovery files, the first AI reply asks for files that show how the NGO works today, names the kinds that would help this need, and says to use sample or redacted data, not real records, because the volunteer will see it. On a phone, a Your files button stays in view at the top of the chat and opens a page with the files, the sample-data warning and Add a file. Adding a file starts the read at once; no question comes first. One read processes the whole file in one request and stores a digest: the facts that matter for the need and the questions the file raises. The read consumes no turn and no credit, and the NGO keeps using the chat during it; the file list shows reading progress and then the number of facts found. When the read ends, the chat shows a message at once: what the AI took from the file, and an invitation to add or correct, which says that a reply uses one free reply or credit and never shows a price. The message calls no model and is not a turn. The NGO may ignore it and answer the next question. A reply about the file is one Discovery turn, free or paid. It updates that file's digest, the brief follows in the same revision, and the AI reply lists what changed. It leaves the open questions and the NGO's own brief edits as they are. A digest never agrees a topic. The NGO can correct a file until Discovery is finished, also when every topic is agreed. Later turns receive the digests, not the files, and the AI may cite files. Every uploaded file is read; there is no visibility choice. While the project is not funded, the NGO can add at most three files in Discovery; intake files do not count (REQ-032).
- **Discovery document:** the confirmed live brief, rendered by code. It holds the need in the NGO's words; who uses the tool and how they work today; the agreed answers with their sources; how the NGO will know it works; the open questions kept, with their importance; each file with what the AI took from it; the data-sensitivity tier; the maintainability-fit verdict; and zero to three normalized cause labels. It shows no stack, complexity tier, build split, or cost. The NGO changes it through the chat or by editing the brief; the AI never rewrites the document. The Discovery screen is the one place the NGO reviews and edits the Discovery document, before and after publishing and after a match. The first time the matched volunteer opens the PRD workspace (REQ-036), Discovery closes: the document is captured as the PRD's source, frozen, and the screen becomes read-only — no chat turn, edit, or file change is accepted.
- **Discovery output is the need contract:** the source for the dev-authored PRD (REQ-036) and the scorer's reference for the need; never decomposed into tasks directly.
- **Data-sensitivity tiers** (Discovery asks what data the tool will handle before assigning one): Tier 0 (no restriction); Tier 1 (ordinary PII — a minimization reminder and NGO data-responsibility acknowledgment); Tier 2 (special-category or high-volume PII — synthetic/anonymized fixtures only during build, the NGO connecting real data itself after completion; real Tier-2 data never reaches Anthropic, Lovable, or the volunteer). The NGO owns the exposure risk and the founder's background review confirms the tier; when unsure, Tier 2; health, immigration, abuse-victim, and financial data are never below Tier 2.
- **Maintainability fit check:** the criterion is who evolves the tool after the volunteer leaves — the maintainer, not the technology. A fit means a non-technical staffer can maintain the live app by chat, with Lovable as the durable home; internal tools (intake forms, CRUD trackers, directories, dashboards) fit by default. A need requiring ongoing developer maintenance — developer-grade, one-off, pure-backend, or Tier-2 data that cannot live in Lovable — is declined plainly, with Discovery explaining the limitation and never producing a publishable scope. No waitlist, no second track. Confidential-codebase needs are likewise declined (public-only → RM-2). Sensitive *data* is never a decline reason.
- **Decline-then-review — every fit decline is read by a person.** The fit decline is the only consequential AI judgment in v1 that reaches a decision on its own, and it is the one an unhappy party never contests, because a declined NGO simply leaves; a miscalibrated decline evaluator would therefore be invisible by construction. So the decline is delivered and reviewed, in that order. **To the NGO:** the decline arrives immediately — kind, plainly reasoned, final in the moment, no waiting state and no service-level promise — and its copy says outright that a person reads every decline and will reach out if it was wrong. **On the project:** a durable decline record — cause, date, and the reshaping suggestion — so the declined project stays visible in the NGO's project list instead of existing only as a chat message. **To the platform:** the decline opens a platform-admin ops item carrying the project, the decline cause, and the full Discovery conversation, with an admin notification (REQ-016). The item stays open until the founder disposes it **upheld** or **overturned**; an overturn reopens Discovery and notifies the NGO. Dispositions are recorded and are the decline evaluator's calibration dataset, exactly as the background-review records are the publication screener's (REQ-023). No decline is auto-approved and none is unauditable.
- **Cause-taxonomy generation is self-generated and normalizing, never curated.** Discovery emits the project's cause labels (zero to three) from the org profile's mission text, the intake description, and the Discovery conversation itself — no NGO, admin, or platform staff ever curates or types a category list, and there is no admin taxonomy-management surface. Generation must normalize, not invent freely: it sees the labels that already exist across the system and reuses one that fits rather than minting a synonym, growing the vocabulary only when a need is genuinely new — emergent but converging, so that a volunteer tagged one way lines up with a project tagged another. Causes are optional throughout — v1 matching is concierge (a human reading the problem description), so a cause is a coarse aid, never a required input for intake, Discovery, or matching. The NGO may remove a wrongly generated label; it may never type or invent one. A project shown before Discovery has run (a `draft`) legitimately carries no cause labels at all.
- System-error retries cost zero credits.
- **One charge per turn:** reserve one free turn atomically before dispatch and consume it only when the reply completes. Automatic retries belong to that turn. Failed turns release the reservation. The funding mode stays fixed throughout the turn. Never convert part of a free reply into a paid charge. Uploading and reading a file consume no turn and require no spending confirmation. Each reply about a file is a turn in the selected mode.
- **Free-first routing:** after the daily reset, eligible replies use free turns again. Buying credit does not increase the daily allowance. Free calls use a platform-funded provider budget. Paid calls use the project credit budget. Paid credit exhaustion cannot block eligible free calls. Provider reconciliation must never charge free usage to the NGO.
- **Paid Discovery metering:** the API reports usage; the backend calculates USD from each call's model, service configuration, and versioned rates. Price uncached input, cache reads, cache writes by duration, output, and separately billed tools without overlap. Sum internal calls once. Preserve fractional cents. Reserve an authorized paid amount before dispatch. Settle reported usage once per request and turn. Missing usage remains pending. Apply the existing 15% configurable platform fee, locked per turn, at consumption and show it separately. Provider billing reconciliation posts visible adjustments, never a second charge for the same usage (REQ-006/034).
- **Discovery interface:** use the agreed question workspace and live brief in `design/discovery-ui-contract.md`. Inherit the application font and shared theme variables from `src/styles.css`. Show only the current gate's usage gauge. Show today's free turns left of the daily grant and the credit available in USD; in credit mode say "Using project credit". Free quota has no dollar conversion. Never show a price for one reply, before Send or after it [founder 2026-12-10: no price per reply]. Gauge colors use the unrounded percentage consumed: green below 80%, yellow from 80% through 95%, and red above 95% through 100%. Keep text labels alongside color. No other gate's gauge appears inside Discovery. Remaining paid allocation becomes available to the next gate after NGO approval, retaining pending reservations. No transfer creates money, changes the project's total credit, or converts free quota into dollars.
- **Free-turn limits:** there is no per-conversation turn ceiling: the NGO can say stop at any time, and Discovery then wraps up with the open questions listed. When a free-turn quota runs out, Discovery offers brief review or paid continuation. A new conversation does not replenish daily usage. Off-topic handling (scope redirects, the repeated-request notice and flag) is postponed until after MVP (→ RM-65).
- **Abuse guardrails:** email verification precedes every Discovery message. Cohort admission and daily allowances bound the number of sponsored replies, not their dollar cost. Funding changes no model, service priority, or allowance. A per-NGO admin kill switch exists. Admins cannot issue supplemental free grants. The cohort admission cap does not stop other enrolled NGOs when one NGO exhausts its quota. Free counters stay outside the money ledger. Free credits are never purchased.

**No dollar estimation in v1:** the Discovery document shows no cost. The NGO picks its credit amount at funding ($50 minimum), topping up reactively (→ RM-16). The Discovery document explains the data tier plainly (Tier 2 renders fixtures-only). The complexity tier, maintenance expectations, and Lovable pricing are explained in the PRD step (REQ-036).

Dependencies: REQ-003.

---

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
When the item meets a UX choice where two options both fit, a persona's usability hint, or a
UI question for the founder, follow `/ux-decision` before you hand the work to a writer.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words. Put the line `Closes #<number>` for this branch's own item in
the body, alone on its line. The merge closes the item through that line; the branch name alone
does not. Put no closing word next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: `gh pr merge <n> --squash`. The merge closes the item on the board through the
   `Closes` line in the pull request body. Never touch the board yourself. Delete no branch and
   no worktree: the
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
