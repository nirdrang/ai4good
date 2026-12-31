# Brief for item 839 (PRD tests match again)

Chain: item 227 (shared PRD workspace) > item 839 (PRD tests match again)
Branch: claude/project-thread-54q2f3 (cloud project thread; the board's branch name is item-839-prd-test-suite-matches-its-declaration)
Blocked by: nothing.
Item text:

The integration run of the PRD test suite (`bun run at:verify req-036 --tier integration --expect`) no longer matches its declaration on main. One run on 2026-12-31, on the branch of PR 786, showed three tests that differ. PR 786 changes prices only.

1. **An outdated check.** AT-036.01 and AT-036.06 expect that no table has "board" in its name, to prove that opening and closing a PRD writes nothing to a board. Main now has `board_items` and `board_item_blockers`, so both tests fail. The checks are in `tests/at/suites/req-036/_record.ts` and `_close.ts`.
2. **One timeout.** AT-036.18, the phone workspace, stopped with `locator.innerText: Timeout 5000ms exceeded`. It happened in the one full run. The cause is not known. The loop tier is green.
3. **Network settings.** The test runner starts its tests with a short list of environment variables (`childEnv` in `tests/at/harness/local-stack.ts`), and the proxy variables are not in it. On a machine that uses a proxy, the calls to GitHub do not go through it.

**Done when:**

- AT-036.01 and AT-036.06 prove that opening and closing a PRD adds no board rows, and accept the tables that exist.
- The cause of the AT-036.18 timeout is known and fixed, or repeated runs show that it does not come back.
- The runner passes the machine's proxy settings to its tests. If the proxy does not allow a call that a test needs, the test says so.
- The integration run matches `tests/at/expected/req-036.json`.

Acceptance tests: tests/at/suites/req-036/workspace.test.ts and scope.test.ts. AT-036.01, AT-036.06 and AT-036.18 are the three that differ. The full integration run must match tests/at/expected/req-036.json, which declares AT-036.01 and AT-036.06 red as pending.

- **AT-036.01 (P0)** Given kickoff and approved Discovery, when the developer enters PRD, the PM scope requirements and bootstrap exist. The development tree remains empty until the planning package is written after UI Design. Initial topics and known answers reference the approved Discovery revision. Repeat entry creates no duplicate bootstrap or topics. [d102] When Dev first enters PRD, the project repository exists in the platform GitHub organization, private, created by the platform GitHub App with `main` protected against force-push and deletion, and its opening commit (the first commit that holds the PRD, after GitHub's empty initial commit) holds one markdown file per initial topic under `prd/`. The topic text the workspace shows is the read copy tied to that commit. Repeat entry creates no second repository and no second first commit. Cross: AT-026.06 owns seeding; AT-008.01 and AT-008.02 own the repository's home and timing.
- **AT-036.06 (P0)** Given Dev presses Close PRD and closes (directly after a passing check, or with Close anyway), the platform freezes that revision and opens UI Design. The banner (`prd-closed-banner`) reads "PRD closed at revision N · UI Design starts from it", with "with K open points" after Close anyway, and Dev sees Open UI Design (`prd-open-ui-design`); the NGO sees "Priya opens UI Design next." The workspace becomes read-only: no composer, topic composer, or question actions. The read-only banner (`prd-readonly-banner`) shows for Dev as well as the NGO; for Dev it reads "The PRD is closed. Its revision is frozen and nothing here can change." [d99] Nothing is written to the board at close and the development tree stays empty. UI Design takes its screen inventory from the closed revision. [d102] Close tags the frozen revision's commit in the project repository, and the tag names that revision. The PRD files are already in the repository, so the package writes the rest beside them. After the last screen sign-off, one job writes the package once: the PRD, isolated requirements, acceptance identifiers, coverage, dependency-ordered decomposition, PM updates, development plan, and build instructions. Trace distinct PRD-only story and criterion wording into the correct requirement and work items. Reuse seeded PM items and preserve tree separation. Acceptance execution reads Not run. Test partial repository and Linear failures, repeat starts, resume after reload, and changed source revisions. Resume updates the same outputs without rebilling completed generations. Bootstrap evidence includes the developer close and the completed package; other PM requirements remain uncompleted.
- **AT-036.18 (P0)** Given the phone at 390 by 844, the workspace has three tabs (`phone-tab-bar`: `phone-tab-chat`, `phone-tab-prd`, `phone-tab-questions` with `phone-tab-questions-badge`). The NGO opens on Questions; Dev opens on Chat. Every label fits on one line. An opened topic is one page with one scroll (`prd-section-page`): the document at full length, then a Section chat divider and the chat, starting at the top of the document, with Dev's input pinned below; `prd-section-back` returns to the topic list. Every flow in cases 13 to 16 works on the phone with 44-pixel touch targets.

Coordinator's note, 2026-12-31 (another Claude session, not the founder): "Gemini has no allowance until 2 January at 21:55 Israel time, so record a dropout."

Order: pass the proxy settings first. Until then no live PRD run, because its GitHub calls would skip the machine's proxy. The founder set up the GitHub organization `ai4good-prd` for these tests, and ruled on 2026-10-24 that each run deletes the repositories it created, and no others (loop/items/AI4DEV-166/decisions.tsv).

PRD slice (loop/out/pure-s6-req-027-036.md):

#### REQ-036: Shared PRD Workspace, Completion & Materialization

**Description:** After match and funding, the assigned developer turns approved Discovery into a versioned project PRD with AI help. The developer drives the PRD. When the developer needs the NGO's knowledge or authority, the developer posts a question to the NGO, and the NGO crafts the answer with the AI. There are no turns: both humans work at the same time, and each sees the other's changes promptly. The Discovery document remains the need contract and coverage reference; the development plan derives from the completed PRD.

**Technical scope:** the PRD step, not Discovery, produces the technical scope from the confirmed Discovery document: user stories with nested acceptance criteria; a suggested stack; a complexity tier (small, medium, or large, never in dollars) with rationale and start-small advice; and risk flags. The technical scope section shows the stories with their nested acceptance criteria, the tier with its rationale and start-small advice, and the risk flags. No project or build cost estimate appears.

**Bootstrap and shared record:** kickoff seeds the PM scope requirements and the Author the project PRD bootstrap item (REQ-026). The developer pulls that item before authoring. Persist the transcript, actor, question dependencies, answer sources, topic states, topic chats, NGO questions with their side chats and answers, PRD revisions, and each human's draft. Authoring and scoring consume project USD and record requirement attribution (REQ-006/034, RM-66). From the moment the developer opens the PRD, its topics are markdown files under `prd/` in the project repository, one file per topic; the platform creates the repository then (REQ-008). The backend writes the files through the GitHub API as one commit per AI reply. The platform database keeps topic states and confirmations, questions, chats, money, drafts, and a read copy of each topic tied to its commit. The AI never pushes to the repository, and files in the repository never enforce a rule. The backend enforces membership and role authority: only the developer writes in the main chat and topic chats, posts NGO questions, confirms topics, and closes the PRD; the NGO writes only in the side chats of questions posted to it. The AI changes topics only through the platform's PRD tools: it stages every topic a reply affects and commits them together, and a commit is refused as a whole when any staged topic changed since the AI read it.

**Question flow:** apply Discovery's dependency-first questioning method. Reuse approved facts and obtain accessible technical facts without asking humans to repeat them. Ask ready independent questions together. Ask dependent questions after their prerequisites resolve. Show why a question matters now and provide suggested answers where useful. Keep unknown facts and unresolved choices open. After an answer changes, mark affected dependent decisions and topics Needs review. The AI progresses with the developer across topics. When a decision needs the NGO's knowledge or authority, the AI suggests a question for the NGO, and the developer posts it. Clarifications retain their requirement or project anchor and flow to the Q&A log (REQ-024/010).

**NGO questions:** only the developer posts NGO questions; the NGO never starts one. Each question is blocking or not blocking as the AI suggested it; posting offers no blocking choice. A posted question appears in a question list, and the developer keeps working while it waits. The NGO answers each question in a side chat with the AI, paid from the PRD funds. The AI asks follow-ups there and answers the NGO's questions about it. Mark answer complete is off before the NGO has written anything in the side chat, while the AI's follow-up is unanswered, while the AI is answering, and when the funds cannot pay for the answer. On Mark answer complete, the AI writes one answer from the whole side chat and sends it to the developer at once; the NGO sees what was sent and does not edit a draft during the chat. The developer can view the answer, edit it, and add a note. Use answer is off while the AI is answering and when the funds are short. Use answer posts a brief as the developer's own message in the main chat, with the rows Question, the NGO's answer, I changed it to (when the developer edited the answer), How the answer was reached, What it changes, To discuss (the open point), and My note. Brief and screen copy name each person and never assume a pronoun for them. The AI records the answer in its topic and raises any open point; a note settles the point and is written into the topic. The NGO is told when the developer changed the wording.

**Topic progress and topic chats:** the current PRD panel shows stable topic headings, required-topic progress, and Open, Draft, Ready to confirm, Confirmed, or Needs review states. Blockers and the needed human appear separately. The AI marks a topic Ready to confirm when current evidence resolves its required decisions and supports its text. The developer confirms each topic, and can reopen it, which sets Needs review. Confirm is off until the topic is Ready to confirm or Needs review, while a topic it depends on is not Ready to confirm or Confirmed, and while a completion-check gap on it is open. When confirming would start the completion check, Confirm is also off while the AI is answering and when the funds cannot pay for the check. A topic in Needs review after a change shows one line saying what changed since the developer confirmed it ("Changed since you confirmed: ..."). Each topic has its own lasting chat with the AI, which uses the current PRD and the approved Discovery document as context. Opening a topic shows it as a document at its current revision, with every assimilated decision, its sources, and for the technical scope its user stories; the topic's chat sits below it, and the developer completes the topic there. Sources show as plain names, with no links to source messages. The document does not list the conversation history. The main chat keeps the chronological history across topics and preserves drafts and cross-topic dependencies. Navigation never calls the model or consumes money. Topic completion changes the PRD overview, never development status or whole-PRD completion. Progress counts confirmed required topics, not turns, tokens, or credit. Record any change to the required topic set.

**Recommendations and actors:** use purple for AI, blue for Dev, and amber for NGO, with written actor names. Ordinary continuation shows questions with no static continuation button. Only a current AI recommendation to change state exposes an action inline in its reply. Every chat queues: in the main chat, each topic chat, and each NGO side chat, a message sent while the AI is answering in that chat waits in a queue and is sent in order, each as its own paid request. A queued plain message can be edited while the input box is empty, and removed until it is sent. A queued Use answer or Close PRD can only be removed. Bind recommendations to the PRD and conversation revisions; changed answers invalidate stale actions.

**Effort and spending:** the composer has no effort selector; each request uses a fixed service setting, which is not decided yet. Each PRD chat turn runs in an edge function, which calls the model with the PRD tools, runs each tool the model asks for, and streams the reply; the model and its provider are a setting. Hold the reservation for the whole turn. Price each model request's reported tokens with versioned rates for the model that served it and settle it once per model request. A turn stops calling the model once its settled spend reaches the reservation. Retain the ledger's platform fee separately and preserve fractional cents. Missing usage remains Pending with its reservation; it is not zero. A turn the provider rejects before any model request releases its reservation. The chat shows no per-reply receipt; provider cost, platform fee, and total stay in the ledger. The USD gauge writes this phase's available and pending funds as text. The bar shows settled spend, with pending spend as a hatched part of it. The color band uses settled spend only, unrounded: green below 80%, yellow from 80% through 95%, red above 95%. Color does not replace funding checks. There are no PRD free-turn credits. Automatic scoring and the planning package use explicit service effort settings.

**Completion:** the scorer compares the current PRD to the approved Discovery document for the need, agreed answers, open questions, data handling, and constraints, and checks the technical scope for stories with nested acceptance criteria. Each run records a score and named gaps. Use the configured threshold; its value and scorer configuration remain pilot decisions. The PRD panel shows the latest score and the threshold as a line, not only inside the AI's message. A passing score alone changes no board or authoring state. The PRD panel lists what is still open: topics ready to confirm, topics waiting on another section, topics still being written, blocking questions not posted or waiting for the NGO, answers to use, and completion-check gaps. Each line opens what it names. The developer can close the PRD at any time, from the PRD panel or from the AI's completion message, with two exceptions: Close PRD is off while the AI is answering in any chat (the screen shows "Wait for the AI to finish."), and when no completion check ran for the current revision and the funds cannot pay for one. Close PRD runs the completion check first, unless a check already ran for the current revision; a check that passed closes the PRD at once, and a check that found gaps shows its result again without a new run. Named gaps, unconfirmed required topics, and open blocking questions are a warning, not a block: the developer chooses Close anyway or Keep working. An open blocking question to the NGO counts as an open point, so it brings up Close anyway and Keep working even after a passing check. Closing anyway records the open points in the closed revision. Iteration remains bounded by credit, not attempt count.

**After close:** closing freezes the PRD revision as a tagged commit in the project repository and opens UI Design, which takes its screen inventory from the closed PRD. The workspace becomes read-only, and the read-only banner shows for the developer as well as the NGO. Nothing is written to the board at close. After the last screen sign-off in UI Design, one background job writes the planning package once: beside the PRD files in the project repository, the isolated requirements, stable acceptance specifications, coverage maps, decomposition manifests, dependency relations, and build workflow instructions; and the Linear PM requirements and development plan through the task-management writer. Its progress, a stop, and Retry show at the end of UI Design. Acceptance execution starts Not run. Reuse kickoff-seeded items, preserve requirement links, and derive work from this PRD rather than Discovery. Never mark implementation or tests complete because artifacts were generated.

Track each step of the job and its source revision. Resume partial failures without duplicate issues, files, events, or billed generations. A changed source requires a new revision. The bootstrap's verified completion requires the developer close and the completed package. Other PM requirements retain the merge and acceptance evidence rules. Record score, close, and package events. The gap-report and backlog-live notifications use the shared emitter (REQ-016); completion notifications wait for the completed package.

**Interface and access:** follow `design/prd-ui-contract.md`. This is a private participant workspace; the public page retains the PM-only projection. NGO users can read the PRD and its progress and answer the questions posted to them. They cannot close, override the scorer, or read development board content. UI code calls edge functions and never accesses the database or Linear directly. PRD and UI Design are workspace phases, not new project lifecycle states.

**Acceptance criteria:**
- [ ] Kickoff preserves the PM seed and empty development tree until the planning package is written after UI Design.
- [ ] The PRD carries the technical scope from the confirmed Discovery document: user stories with nested acceptance criteria, a suggested stack, a money-free complexity tier with rationale and start-small advice, and risk flags, all shown in the technical scope section.
- [ ] Both humans work at the same time with no turn ownership, and each sees the other's changes promptly. Shared history, topic chats, NGO side chats, and drafts survive reload. Sources show as plain names.
- [ ] Only the developer posts NGO questions, with no blocking choice at posting, and question dependencies keep them to decisions that need the NGO; unknown answers remain open.
- [ ] The NGO cannot mark an answer complete before writing in the side chat or while the AI's follow-up is unanswered. On completion the AI writes the answer and sends it; the developer can view, edit, note, and use it, which posts a brief with pronoun-free rows and records the answer in its topic.
- [ ] The PRD outline shows topic state and progress. The AI proposes Ready to confirm; only the developer confirms or reopens a topic, and Confirm is off in the named cases. Each topic opens as its current document with its own lasting chat.
- [ ] Changed answers reopen affected topics, show what changed since the developer confirmed, and invalidate stale recommendations without discarding unaffected confirmations.
- [ ] Each model request settles once, with fee and pending amounts explicit in the ledger; a turn rejected before any model request releases its reservation. The chat shows no per-reply receipt and the composer has no effort selector.
- [ ] When the developer opens the PRD, the project repository exists with one markdown file per topic under `prd/`, and the workspace shows each topic's text from the read copy tied to its commit.
- [ ] The AI changes topics only through the PRD tools. A reply's topic changes land together as one commit in the project repository, and a commit is refused as a whole when any staged topic changed since the AI read it. The AI never pushes to the repository. The PRD tools act only on the chat and project of the turn that runs them.
- [ ] The USD gauge writes available and pending funds as text. Its color band uses settled spend only and follows the exact 80% and 95% boundaries. Read and navigation actions consume no credit.
- [ ] In every chat, messages sent while the AI answers queue in order. A queued plain message stays editable while the input box is empty; a queued Use answer or Close PRD can only be removed.
- [ ] Dev-only Close PRD is available at any time, except while the AI is answering in any chat and when no check is current and the funds cannot pay for one. It runs the completion check first unless one already ran for the current revision; gaps, unconfirmed topics, and open blocking questions warn without blocking, and closing anyway records them as open.
- [ ] The PRD panel shows the latest completion-check score and the threshold as a line.
- [ ] Close freezes the revision as a tagged commit and opens UI Design, and the read-only banner shows for both humans. The planning package is written once after the last screen sign-off, beside the PRD files, records the frozen revision, and resumes failures without duplicate outputs or charges.
- [ ] Generated plans do not imply implemented requirements or executed acceptance tests.
- [ ] NGO and public projections never expose the development tree. Backend authorization rejects actions outside each role and stale actions.

**Design review after PRD close:** the platform derives the screen inventory from the closed PRD and opens the UI Design workspace. The developer and AI lead each screen review. The NGO joins when the developer asks a screen question. The accepted interface is recorded in `design/design-ui-contract.md`, with the reviewed fixture in `design/astra/design-review-preview.html`.

Only the small screen badges form a horizontal carousel. The selected preview stays in place. Each screen carries a status icon and text: white for Not started, yellow for In progress, orange for Waiting for NGO, and green for Signed off. These are review states, not project lifecycle states.

One human owns the conversation turn. The composer and primary controls use that actor's color, and Send is a round up-arrow icon. Ask NGO and Sign off screen sit below the composer. Ask NGO opens an editable question with the screen and revision attached. Send question & hand over records the question and transfers the turn. The NGO can discuss it with the AI and explicitly hands control back. An answer alone does not transfer control. An unresolved question keeps the screen waiting. The developer applies resolved guidance and reviews the new revision before sign-off.

Sign-off records the current revision and materializes its UI development item (REQ-026). The developer can start Build after one signed-off screen. Other screens can remain in Design. Reopening invalidates the current review approval. Re-signing updates the existing item with the new accepted revision. The NGO cannot sign off, and an older displayed revision cannot receive a new sign-off.

The ai4good backend enforces actor authority and routes agent work through an API. UI code calls edge functions. The project agent edits files and produces preview revisions in its workspace. Its provider and preview connection remain implementation decisions. General element selection and region annotation require a separate design follow-up. The reviewed mock demonstrates fixed anchors and scripted replies only.

**Design acceptance criteria:**
- [ ] The closed PRD supplies the screen inventory and requirement links. Only badges scroll horizontally; changing the selected screen replaces one stationary preview.
- [ ] Status labels and icons distinguish all four review states. Long conversations retain actor, screen, and revision context.
- [ ] Backend authorization enforces the active human turn, draft preservation, explicit NGO handoff and return, and developer-only sign-off.
- [ ] Ask NGO opens an editable draft. Cancel keeps developer control. Send transfers control and marks the screen Waiting for NGO.
- [ ] Unresolved NGO questions and stale displayed revisions prevent sign-off of that screen. They do not block unrelated signed-off work.
- [ ] Sign-off and reopening follow the task-management contract. One signed-off screen can produce workable Build UI while the others remain in Design.

The existing PRD-gate acceptance suite predates these Design criteria. Register the additional cases before closing the production implementation.

**Dependencies:** REQ-004, REQ-008, REQ-024, REQ-026, REQ-034.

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
