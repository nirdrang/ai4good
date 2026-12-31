# Brief for item 612 (project stages after the PRD)

Chain: item 221 (project lifecycle requirement, parked except for this item) > item 612 (project stages after the PRD)
Branch: claude/project-thread-mquesu (project thread branch; the board's own branch name is item-612-project-stages-after-the-prd-building, and the pull request closes the item with one `Closes #612` line)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-005.5, verbatim:

> #### REQ-005.5: Project Lifecycle State-Transition Table
> 
> Eight states: `draft`, `discovery_in_progress`, `scoped`, `open`, `matched_pending_fuel`, `in_progress`, `completed`, `cancelled`. Every transition has an actor, preconditions, side effects, and failure handling. Abandonment/rematch (`in_progress → open`, REQ-027) is a transition, not a ninth state. The founder's review of a publication is background work on an `open` project, never a state.
> 
> > **No `paused` state in v1.** A pause is a support conversation: pre-match, the NGO unpublishes or cancels; mid-build, an admin revokes access with a note, or the project is cancelled. (→ RM-17)
> 
> Transition rules:
> 
> - Any NGO — including unvetted — can create a draft. Vetting gates publishing, never Discovery.
> - draft → Discovery requires submitted intake, an email-verified NGO admin, and Discovery capacity (free credits or funded project credit); otherwise the transition is blocked and the NGO is shown its remedies (verify, fund now, or return later).
> - Discovery completion → `scoped` requires valid output and the NGO's explicit confirmation of that output revision. Record the actor, revision, and timestamp. Before confirmation, remain `discovery_in_progress`. A stale approval or approval from another actor cannot advance the project. Invalid output receives bounded retries, then admin escalation. A valid retry still requires NGO confirmation.
> - **`discovery_in_progress` → `cancelled` on a Discovery fit decline** (REQ-004): a maintainability or confidential-codebase decline lands in the same terminal state a review decline does, rather than inventing a ninth state. Actor: the Discovery fit check — the only machine-initiated cancellation in the table. Side effects: the durable decline record on the project, the platform-admin ops item and its notification, the NGO's decline message, and the ordinary cancellation effects for a Discovery-stage project — no keys or volunteer exist yet, and any funded credit returns to the NGO's general balance, which auto-applies at its next funding.
> - **`cancelled` → `discovery_in_progress` — the one reverse transition, admin-only, machine-declines only.** Available solely to the platform admin, solely when disposing a fit-decline ops item as *overturned*, and audited. Every cancellation a human chose stays irreversibly terminal: the NGO's own cancellation below, and the background-review decline (REQ-023). The asymmetry is the point — only a cancellation that no human decided can be undone.
> - **Public from intake.** From intake submission every project — vetted or not — shows on the marketplace as an intake card (REQ-011): the intake need, shown as state "Intake", until the NGO publishes. Volunteers may mark interest on it; matching and consent wait for `open`. The card first going public adds the project's one item to the founder's background review queue (an AI advisory pass attaches per-check evidence, never a decision — REQ-023); nothing waits on it. A `cancelled` project leaves every public surface.
> - `scoped` → `open` on Publish (vetted only, owning NGO only). The card switches from the intake need to the confirmed Discovery document. No new review item. The reviewer keeps a project (no transition), returns an `open` project → `scoped` with a reason note while no volunteer has consented (a pending match is notified and released), or declines a project → `cancelled` from any pre-completion state (terminal; only for needs that editing cannot fix; ordinary cancellation side effects). The break-glass hide (REQ-031) covers everything else, including a project still in intake or Discovery and any project after consent.
> - `open` → `matched_pending_fuel` on volunteer consent to a concierge match (admin-created, binding, no NGO approve/decline; drawn from the candidate pool). The first-match disclaimer is satisfied at the consent click (GitHub is already linked at signup). One match at a time per project; the match log tracks the rest.
> - `matched_pending_fuel` → `in_progress` on funding (≥ $50): kickoff fires. If unfunded after 7 days the project returns to `open`, the volunteer is freed and notified, and the NGO gets the funding-expired notice with a restart CTA (REQ-016). The NGO may cancel pre-payment.
> - `in_progress` → `completed` when all P0 requirements are done and the repo exists (no formal handoff ceremony — REQ-012): leftover credit → general-balance credit; keys revoked and the provider workspace archived; Linear membership removed and the final task history preserved; completion credit and first-tool badge recorded. The NGO owns the live app and repo throughout and offboards the volunteer and ai4good's monitoring account self-serve. No tip in v1.
> - Abandonment/rematch (REQ-027): after 21 days of no code/task activity, or a manual release, the ex-volunteer's platform-controlled access — repo, keys, Linear — is revoked automatically, never waiting on the NGO; Lovable membership has no removal API, so the NGO removes the ex-volunteer on the platform's prompt. **Remaining credit stays on the project.** The departing volunteer's assigned tasks return to the backlog; blockers tied to the departed volunteer or their setup are archived or retargeted before the project re-lists (REQ-024); the departure is flagged ghosted vs released-for-cause; the project re-opens with rematch priority.
> - `open` → `scoped` ("unpublish to revise") any time before consent; a pending match is notified and released, and the card returns to the intake need.
> - Any pre-completion state → `cancelled` by the NGO: keys revoked; credit → general balance; the volunteer notified; the thread read-only (terminal).
> - Operational blockers (REQ-024) are independent of `in_progress`, never lifecycle states.
> 
> Match records track their own states — invited / consented / declined / expired / released — in the match log (REQ-007); an unfunded expiry frees the volunteer for re-match. (→ RM-8)
> 
> **Kickoff sequence** (side effects fire in parallel on funding):
> - The project's reserved provider workspace+key pair (reserved at checkout, RM-66) is bound and its virtual key issued, with no ops task.
> - A Linear workspace is assigned; unavailability raises an urgent ops task + blocker.
> - The repo is established by the NGO and volunteer with no platform-admin involvement (REQ-021, required before completion).
> - The Linear workspace is seeded with the one bootstrap item — author the project PRD from the Discovery scope (REQ-036); the build backlog is written only after the developer closes the PRD and the last screen in UI Design is signed off (REQ-036).
> - The funded/kickoff status is announced, the comment thread opens, and the volunteer is notified with setup instructions.
> 
> Provisioning failures never invent a sub-state — the project stays `in_progress` and gaps surface as blockers/ops tasks, gating the volunteer only from the pending resource.
> 
> ---
> 

Breakdown slice: loop/decomp/req-005.5.md, the two leaves this item takes, verbatim:

> - L1 provisioning: reserved workspace+key bound with no ops task; Linear assignment (unavailability → urgent ops task + blocker, still in_progress); seed exactly one PRD-authoring task · verify: AT-005.5.41,42,43 · blocked-by: D4.L3 + cross-manifest: RM-66 D2.L1 (the reserve pair being bound)

> - L1 completion gate & state: all-P0-done + recorded repo (each alone insufficient); completes with no ceremony, no NGO sign-off artifact · verify: AT-005.5.25,26,27,58 · blocked-by: D5.L1

Item text (board, verbatim):

> After the PRD is closed, a project needs stages that say where its app is: **building**, **NGO trial**, **online** and **complete**. It also needs a fixed rule for who may move a project from one stage to the next. Today a project has no stage after the PRD. The pilot drives the NGO's full app, so the stages are needed now.
> 
> This item takes only two parts of the project lifecycle requirement (item 221), which stays parked otherwise:
> - **Breakdown D5.L1, the start of the build:** the project enters building. The Linear workspace, the provider key and the PRD task in that leaf are not part of this item.
> - **Breakdown D6.L1, the completion gate:** a project completes only when every must-have requirement is done and its repository is recorded. Neither condition alone is enough, and there is no separate sign-off step. Tests AT-005.5.25, .26, .27 and .58.
> 
> ## What to build
> - The four stages, after the PRD, as one table of allowed moves. Any move not in the table is refused, on the API and in workers.
> - For each move: who may make it (volunteer, NGO, platform admin, system), and the record it leaves (actor, time, from, to).
> - Moves:
>   - Building starts when the PRD is closed.
>   - Building → NGO trial.
>   - NGO trial → building, when a reported problem needs more work.
>   - NGO trial → online.
>   - Online → complete, by the completion gate above.
> - The project page and the coordinator read the stage from the server.
> 
> ## Two open questions (Nir), not decided here
> 1. Must the NGO say OK before the app goes online?
> 2. Who merges a change: the volunteer, the coordinator when tests pass, or ai4good?
> 
> Build the stages so that either answer fits later without a new stage or a migration of old records. For example, the move to online takes a check that can be turned on, but no NGO OK is required now. The stages never depend on who merged. Do not build either answer in.
> 
> **Verify:** AT-005.5.25, .26, .27, .58, plus new acceptance tests for the stage table and who may move a project. Register these through `atTest`.
> **Source:** pilot-to-full-app plan, "New 2" (/mnt/project-files/pilot-to-full-app/items.md).

Acceptance tests: AT-005.5.25, .26, .27, .58 (text in .taskmaster/docs/acceptance/at-req-005.5.md, section G). No suite exists for req-005.5 yet: create tests/at/suites/req-005.5/ and its `--expect` manifest under tests/at/expected/. New acceptance ids for the stage table and who may move a project register through `atTest` and are added to at-req-005.5.md.

Facts the design must face (found at pickup, not decided here):
- The PRD has eight lifecycle states and AT-005.5.01 says no sub-states. The four stages are new; how they sit beside `in_progress` and `completed` (new states, or a stage record inside `in_progress`) is a design choice that needs a PRD and acceptance-text change in this pull request. Today's decision (Nir, 2026-12-31, via the project chat) that the pilot drives the NGO's full app is what reopens this much of the parked lifecycle, and no more.
- The code has no project lifecycle column today. PRD close exists (`prd_closes`, migration 20261024210000_prd_close.sql); "building starts when the PRD is closed" hangs off it.
- Two questions are open with Nir: must the NGO say OK before the app goes online, and who merges a change. Build neither answer in. Either answer must fit later without a new stage or a migration of old records. If that cannot be done, stop and report it; do not pick an answer.
- UI reads the stage only through an edge function (project instructions).

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message. Each message is one
step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is,
which files use something, what a value is. Write it as facts to locate, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the design arena, give every runner a distinct structural direction.
In the pull request title and body, name no item id except this branch's own. Put the line
`Closes #612` in the body, alone on its line. The merge closes the item through that line; the
branch name alone does not. Put no closing word next to an issue number in a commit message.
Gemini is nearly out of allowance until 2 January 21:55 Israel time: at most one Gemini run, on
the final version; if it is unavailable, record the dropout and go on.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking.
2. `gh pr merge <n> --squash`. The merge closes the item on the board through the `Closes`
   line in the pull request body. Never touch the board yourself. Delete no branch and no
   worktree.
3. Invoke `/controller done 612`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. A new edge function needs
  `bunx supabase functions serve --env-file supabase/functions/.env`.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-005.5 --tier integration --expect` as a background shell command that
  writes to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
