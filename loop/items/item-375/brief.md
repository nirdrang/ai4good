# Brief for item 375 (NGO credit screen build)

Chain: item 223 (volunteer profile and concierge matching, the requirement) > item 362 (its dev root) > item 375 (NGO credit screen build)
Branch: claude/project-thread-ydtvuc (cloud project thread; the board's branch name is item-375-screen-build-ngo-credit-in-settings)
Blocked by: item 431 (NGO credit screen design), done. Blocks: item 376 (NGO credit screen wiring).
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-006 (credit top-up and ledger), the paragraph this screen serves, verbatim:

**Pilot credit in Settings (d122):** in the pilot, the NGO manages its donated credit in its Settings, the single account page for credit. Settings shows the donated credit not yet given to a project, the credit the NGO bought, and what each posted project has left. The NGO opens a project's credit page there to add donated credit to it or to move unused credit back. Both amounts after the move show before the NGO confirms. A move has no minimum amount and no second confirmation, because unused credit can move back. A draft cannot take credit until it is posted. Credit that an open reply holds cannot move back, and the page names it. Only ai4good adds donated credit, and it cannot be paid out as money. Buying credit opens after the pilot.

Item text:

The screen build stage of the NGO credit in Settings screen, for REQ-007 (deliverable D7) and the pilot credit paragraph of REQ-006. poteto-mode runs this item, with its feature playbook and these steps.

1. Read the canvas copy in design/canvas/ngo-credit/project/ and the review record design/canvas/ngo-credit/review.md, including its section "Rules for screen build". Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
2. Build the real components in src/components/ngo-credit/, with the app's own UI stack: the code that ships, not a mock. That means TanStack Start routes, shadcn/ui components, and Tailwind with the tokens in src/styles.css. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board, and build any viewport that the review record moves to this stage. The canvas copy is a specification of what the screen shows and does, not source to paste. Copy only the data-testid handles.
3. Put only the sample-data transport and the sample data in design/astra/. The shell there imports the real components. No screen logic lives in design/astra/.
4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
5. Bind the screen tests to the data-testid handles on the canvas copy, so that the same test file runs on the sample-data shell and on the real route.
6. Run `bun run at:verify req-007 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
7. Run the Codex review on the running sample-data shell, as .claude/skills/ui-design/codex-review.md says, with the persona and tasks in the review record. Fix each interaction that does not work, and run both checks again until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
8. Run the comment audit over the diff and over each file under src/ that the screen imports and this diff does not change.

Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.

**Blocked by:** the screen design stage (D7.L1), which is in progress. Do not start before it merges.
**Manifest:** `loop/decomp/req-007.md`, deliverable D7 leaf L2. On 2026-12-30 deliverable D7 is only on the screen design branch, not on main. Check this text against the merged manifest at pickup.

Rules for screen build: design/canvas/ngo-credit/review.md, section "Rules for screen build", the judge's three rules included. They bind this item.

Acceptance tests: AT-007.47 to AT-007.53, pending today in tests/at/suites/req-007/z-pending.test.ts. They must turn green at the loop tier here, and at the integration tier in screen wiring. Verbatim from .taskmaster/docs/acceptance/at-req-007.md:

- **AT-007.47 (P0)** — Given an NGO admin with donated credit, two posted projects and a draft, When they open Settings (`account-dialog`), Then the credit sections stand before the account details; `credit-donated` shows the donated credit not yet given to a project; `credit-bought` shows the bought credit with no control beside it; `credit-project-list` holds one `credit-project` (testkey: project id) for each posted project with what it has left, and names credit held for a reply; `credit-draft-note` names the draft and says it can take credit after it is posted, and the draft has no `credit-project`; Settings and the credit page both say that credit pays for planning chat replies after the free ones, that a project needs credit before ai4good can invite a volunteer, that credit cannot be paid out as money, and that amounts are in US dollars; no control in the credit sections opens another screen or buys credit; and a `credit-project` opens that project's credit page with Add chosen. [d122]
- **AT-007.48 (P0)** — Given the credit page of a project, When the admin types an amount or presses a `credit-quick-amount`, Then `credit-after-project` and `credit-after-donated` show both amounts after the move and `credit-move-submit` names the amount, and nothing has moved yet; without a valid amount both show a dash, so the button does not change place; When they press `credit-move-submit` or Enter in `credit-amount`, Then the credit moves once, even on a double press; `credit-moved` names the amount and the project; `credit-project-left` and `credit-available` show the new amounts; and `credit-back` returns to Settings with the new amounts and focus on that project's row. Quick amounts are $5, $10 and $25; only those below the donated credit are offered, and "All" with the whole amount is offered when $25.00 or less is left. [d122]
- **AT-007.49 (P0)** — Given a project whose open reply holds part of its credit, When the admin opens its credit page, Then `credit-held` names the held amount and the amount that can move back; When they choose `credit-back-tab`, Then the amount field is empty, the quick amounts below the amount that can move back are offered, and the last one is always "All", which is what the project has left minus the held amount; When they move that amount, Then `credit-moved` names the amount, the project and the donated credit after the move, also when the admin went back to Settings while the move ran; the donated credit rises by it, the project keeps the held amount, and `credit-nothing-to-move` replaces the form and says that the rest is held until the reply is finished; and for a project that holds nothing, `credit-nothing-to-move` says that it has no credit to move back. Given a balance with part of a cent (a reply that cost 12,235 micros), Then every amount shown and the "All" amount are rounded down to the cent, moving "All" back succeeds, and less than one cent left counts as nothing to move. [d122]
- **AT-007.50 (P0)** — Given the credit page, When the admin submits an empty amount, zero, a negative amount, text, a comma in the wrong place (`,005`, `0,005`, `12,50`), more than two decimal places, or more than can move, for Add and for Move back, Then `credit-amount-error` states the reason in place of `credit-available`, no button changes place, focus is on `credit-amount`, and no credit moves; an amount that is too big shows the reason while it is typed; `$10`, `.50` and `1,000.00` are read as amounts; a press anywhere inside the amount box, the `$` included, puts the focus on `credit-amount`; pressing the direction that is already chosen keeps the typed amount, and changing the direction clears it. [d122]
- **AT-007.51 (P0)** — Given a move is running, Then the direction, the amount field, the quick amounts, the submit button and the project rows are locked and look off, and `credit-back` still works; When the admin goes back to Settings, Then `credit-moving` names the project until the result replaces it, and focus stays on that project's row; When the move fails and the amounts are still the same, Then `credit-move-failed` names the amount and the project and says that the amounts are unchanged, and on the credit page the typed amount stays so that one press tries again; When the admin leaves Settings before the move ends, Then its result shows when they next open Settings; and When the amounts changed since the page opened and the typed amount still fits, Then the move succeeds; When the server refuses the move because the typed amount is now too big, Then `credit-move-failed` says that the amounts have changed and names the amount that can move now and, on Move back, any credit held for a reply, the page shows the current amounts and keeps the typed amount, and the typed amount shows `credit-amount-error` at once; and When the answer to a move is lost, Then the page reads the current amounts before it says what happened, never says that they are unchanged without that reading, and a second press moves the credit once. [d122]
- **AT-007.52 (P0)** — Given an NGO with no donated credit and no unused credit in any project, Then `credit-donated-empty` says that there is no donated credit to give and that only ai4good adds it, and does not say that the credit is with the projects; Given no donated credit is left and project A holds unused credit, When the admin opens Settings, Then `credit-donated-empty` says that all donated credit is with the projects and that only ai4good adds more; When they open project B's credit page, Then `credit-nothing-to-move` replaces the Add form and a `credit-source-project` for project A opens A's credit page with Move back chosen; When they move credit back there, Then `credit-next-project` opens B's credit page with Add chosen and the moved amount available; with no other project to move from, no `credit-source-project` shows, and a project that holds unused credit itself says that it can move back from this project; and Given the NGO has no posted project, Then `credit-projects-empty` shows and no `credit-project-list`, and a draft still has its `credit-draft-note`. [d122]
- **AT-007.53 (P0)** — Given the credit page of a project, When the admin uses the browser's or phone's own Back, Then Settings shows, not the screen behind it; and with the keyboard alone, Tab and Shift+Tab reach every control in reading order with a visible focus ring and stay inside `account-dialog`, Enter opens a project and submits an amount, and focus moves to the page heading when a page opens and when a move leaves nothing more to move. [d122]

Run facts: the board item says the founder gets the usability hints. Codex and Gemini are not signed in here, so their lanes run in the thread "Run Codex and Gemini reviews". Gemini runs in the final review only (coordinator, 2026-12-31).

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
unit by its short label in words. Put the line `Closes #375` for this branch's own item in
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
