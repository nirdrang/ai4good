# Brief for item 554 (screens and first drafts)

Chain: item 227 (shared PRD workspace requirement) > item 377 (UI Design backend and wiring) > item 379 (UI Design screen wiring) > item 554 (screens and first drafts)
Branch: claude/project-thread-awd974 (reused project thread; the board's `branch:` line is item-554-screens-revisions-and-first-drafts, not used here)

PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, verbatim from main:

> **Design review after PRD close:** the platform derives the screen inventory from the closed PRD and opens the UI Design workspace. The developer and AI lead each screen review. The NGO joins when the developer asks a screen question. The accepted interface is recorded in `design/design-ui-contract.md`, with the reviewed fixture in `design/astra/design-review-preview.html`.

The screen design (item 424) rewrites that section [d131]. It is not merged. Verbatim from its branch claude/project-thread-bg6760 at 0dd4d6f1, the parts that touch this item:

> **UI Design after PRD close:** closing the PRD opens UI Design. One background job reads the closed PRD, proposes the screens with the requirement and the acceptance criteria each one covers, and draws a first version of every screen. Follow `design/design-ui-contract.md`; the finished design is `design/canvas/ui-design/`.
> - **Screens and versions.** A screen is a grey wireframe with readable labels, sample data, and buttons that lead to the other screens, so a person can walk through the app. The screens are code in the project repository. The AI returns files, and the platform commits them and builds the preview. A version never changes after it exists. The list shows every screen with one status in words that names who acts next. A drawing that failed can be tried again, and a finished screen is not drawn or charged again. The volunteer can add and remove screens. A coverage check names each acceptance criterion that has no screen, also after a screen is removed, and the volunteer can say that a criterion needs no screen.
> - **When something holds the build.** A sign-off stays valid when the board does not answer or the credit is used up. The page says what the build waits for, and the build starts when that is solved. Without credit the AI draws nothing and nothing is built; the NGO's requests still reach the volunteer in words, and the volunteer can ask the NGO to add credit.
> When the closed PRD names no screen, the volunteer adds screens by hand or confirms that the project has none, which counts as the last sign-off.
> Screen work spends the project's credit through the same ledger and reservations as the planning chat (REQ-006). The backend enforces who may act, and UI code calls edge functions only. The preview runs in a locked frame that cannot reach the platform page, its storage, or the network. General region annotation is a later design. The look of the app is a later step.

Plan: .taskmaster/docs/proposals/ui-design/README.md, "The data shape", D3, D9 and unit 5.2.

Item text (issue 554, verbatim):

> Records for screens and revisions, a commit and a preview per revision, and element handles in the generated code. When the PRD closes, a job proposes screens per journey with their acceptance criteria and drafts revision 1 of each as one clickable flow. Each screen shows drafting, failed or waiting for credit, with retry. A coverage check lists criteria without a screen and screens without a criterion. The volunteer edits the list, adds screens by hand, or confirms that the project has none.
>
> Done when: a closed sample PRD gives a clickable flow, and a failed or interrupted job continues without redrawing or charging again for finished screens.
>
> Before this ships, the preview gets its own security review, and it is tested in Safari on an iPhone. The trial (item 552) tested Chromium only, and its findings list the protections that the preview needs.
>
> Also done when: the security review has no open finding, and the clickable flow works in Safari on an iPhone.
>
> **Blocked by:** item 553 (Charge screen work to the project credit)
> **Plan:** `.taskmaster/docs/proposals/ui-design/README.md`, unit 5.2

Acceptance tests: no registered id on main names this work. The screen design registers these, pending in every tier until the screen is built and wired; items 378 and 571 turn them green. This item builds the backend part of them and proves it with selftests under tests/at/harness/ against the one stack. Verbatim from the design branch:

> - **AT-036.19 (P0)** Given a closed PRD with user stories and acceptance criteria, when UI Design opens, one job proposes the screens with their requirement and criteria and draws version 1 of each. The list (`design-screen-item`) shows each screen as being drawn, failed, or waiting for credit, and says that a drawing takes about half a minute. Retry (`design-draft-retry`) draws only the failed screen, and a finished screen is not drawn or charged again. The coverage check (`design-coverage`) names each criterion with no screen: Draft a screen for it (`design-coverage-add`) or It needs no screen (`design-coverage-skip`). The volunteer adds a screen by name and requirement (`design-screen-add`); an empty name or a name already in the list is refused with the reason. Removing a screen (`design-screen-remove`) puts its criteria back in the check, with Put the screen back (`design-coverage-restore`). Put the screen back and Draft a screen for it add no second screen with the same name. A PRD that names no screen, or a list with every screen removed, gives an empty list (`design-no-screens`): the volunteer adds screens, or confirms that the app needs none (`design-no-screens-confirm`), which counts as the last sign-off. The volunteer can add a screen at any time; after the last sign-off the build plan then waits for it. A screen with a signed version cannot be removed. When removing a screen leaves only signed screens, the planning package starts. The NGO's bar counts the screens that the NGO checked. The volunteer's bar counts three equal steps for each screen: drawn, "Looks right", and signed off. Four drawn screens with one "Looks right" show 42%; a request on that screen shows 33%. [d131]
> - **AT-036.20 (P0)** Given the screens, when a person uses the preview, buttons and links lead to the other screens with sample data, and nothing is really booked, sent, or saved. A link to a removed screen says so and opens nothing. With Point at a part (Comment on a part for the NGO), a tap on one part (`preview-part`) marks it, and the next message, request, question, or problem report carries that part, the screen, and the version. Cancel and Escape stop pointing. Text that was not sent, and its part, survive a change of screen, another reply on the same screen (`design-unsent`), and a reload. [d131]
> - **AT-036.27 (P0)** Given the board does not answer after sign-off, the sign-off stays, the page says that the platform tries again, and the item and the build follow when the board answers. Given the project has no credit, the list and the screen say that the build waits for credit; a later version or a new screen waits too, and no draft is drawn from the list, the screen, an idea, or an answer. Before "Looks right" and before sign-off, the page says that the build will wait. The volunteer's words stay in the box, the volunteer can ask the NGO to add credit (`design-ask-credit`), and the NGO sees where to add it (`design-add-credit`). A request of the NGO still reaches the volunteer in words, and its picture is drawn when credit arrives. When credit arrives, what waited continues once, with no second charge for finished work. [d131]
> - **AT-036.29 (P0)** Given the assigned volunteer, the NGO, an unrelated member, and stale tabs, when each calls the backend directly, only the volunteer can confirm a draft, accept or decline a request, settle a question, reopen, and sign off, and only on the current version. Only the NGO can say "Looks right", answer a question, and send a request. The NGO can never make a version or sign off, and never reads the development board. An unrelated person reads and writes nothing. Both people work at the same time with no turn, and each sees the other's change without a reload. Two sign-offs at once give one item. [d131]

## Constraints from the coordinator (relayed, not founder words)
- Follow the design of item 424 (UI Design screen design) where the two meet.
- Keep persona runs on screens out: that is still open with Nir.
- Include the wrong text about held credit: the credit screen says held credit is "for a reply that is being written now", which is not true of a first draft.
- The issues are public, so do not describe how data could be sent out of a preview. The repository and its pull requests are public too.
- Codex and Gemini reviews go through the thread "Run Codex and Gemini reviews". Record Gemini as unavailable if it declines.

## Facts that shape the design
- `screen_work_start`, `screen_work_call`, `screen_work_settle` and `screen_work_end` charge the work (loop/items/item-553/architecture.md, "What the caller owns").
- The trial's findings and numbers are in loop/items/item-552/README.md. Its code is throwaway and not a base for the product code.
- The PRD's stories and criteria are plain text with no ids. The closed revision is frozen.
- The PRD tools commit topics through the GitHub API; the agent holds no GitHub token.
- Later items build on these records: the volunteer chat makes revisions 2 and up, and the check that a changed screen keeps its handles is its own item.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
In the design arena, give every runner a distinct structural direction.
When the item meets a UX choice where two options both fit, follow `/ux-decision`.
In the pull request title and body, name no item id except this branch's own. Put the line `Closes #554` in the body, alone on its line. Put no closing word next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing
1. Wait until all of these hold: CI is green on the exact head, the reviews are finished and every finding is fixed or answered, the security review of the preview has no open finding, the flow is tested in Safari on an iPhone, and no question to the founder is open. Check the thread for holds. Then merge without asking.
2. Squash-merge through `gh api`. The merge closes the item through the `Closes` line. Delete no branch and no worktree.
3. Invoke `/controller done 554`.

## The evidence bar
- The new selftests, screen-credit.selftest.ts, the prd selftests and the credit tests of req-007 pass on the final head. Name each check, its exit code, its counts and its timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Every integration run resets it.
- Run the acceptance suite yourself: `bun run at:verify <req> --tier integration --expect`, in the background, to a file.
- Do not run the req-036 integration suite in a cloud thread until item 839 (PRD test suite) is done: it can act on a real GitHub organisation.
- Codex and Gemini are not signed in on this machine.
