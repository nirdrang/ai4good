# Brief for item 868 (five unreliable planning chat tests)

Chain: item 218 (planning chat requirement) > item 868 (five unreliable planning chat tests)
Branch: claude/project-thread-mx86ws (project thread branch; the pull request closes the item with one `Closes #868` line)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-004. The item changes no requirement. The acceptance text of the five tests, from .taskmaster/docs/acceptance/at-req-004.md, verbatim:

> - **AT-004.10 (P0)** — Given a representative intake, Discovery uses NGO and AI roles only, reuses known facts, and targets 5–10 structured turns on Claude Opus. Ask the next unresolved question with its reason. Group only independent questions. Dependent questions wait. Suggested answers, custom answers, and uncertainty are supported. The resulting scope satisfies the fixture's required facts, constraints, stories, and criteria. Unknown answers remain explicit. [d92]

> - **AT-004.74 (P0)** — Given a project at `scoped`, `open`, and `matched_pending_fuel`, and an `in_progress` project whose volunteer has not yet opened the PRD workspace (four fixtures), When the NGO opens the Discovery screen, Then it can chat, edit a section, add or remove a file, and confirm a new revision. Given the matched volunteer then opens the PRD workspace for the first time [d99], When the NGO opens the Discovery screen, Then Discovery is closed: the screen shows the frozen revision read-only, with no message box, no Edit, no file add or remove, and no confirm; a direct API attempt at each of those actions is rejected with the document unchanged; and the frozen revision is exactly the one the PRD step received as its source. [d96] [cross: REQ-036 owns the PRD start]

> - **AT-004.76 (P0)** — Given a new Discovery on a 390 by 844 phone, When the screen opens, Then the header shows the project, the NGO, the save state, the Account button (`account-button`), the topic count (`progress-label`), and Questions (`open-questions`), Your brief (`open-brief`) and a secondary Review (`header-review`); the first AI message, the current question's answer choices (`option-1` to `option-3`) and the message box (`reply`) are visible without scrolling. Tapping a choice or I'm not sure (`not-sure`) fills the message box with its text, which the NGO can edit; Send (`send`) shows the answer in the chat and a waiting line (`thinking`) until the reply. Each answer card shows the question the AI just asked. Review becomes primary once every topic is answered or kept open and the key topics are agreed (AT-004.81). [phone redesign 2026-11-18]

> - **AT-004.77 (P0)** — Given free and paid modes on a 390 by 844 phone and on desktop, When the chat renders, Then no usage card or bar sits above the message box. In free mode one usage line (`usage-line`) sits above the message box and always counts the free replies left today, for example "Free reply · 9 of 10 left today"; with none left it says so; when the free replies of the day are used and the next reply uses credit, one notice (once a day per project) says so, names the credit left, and offers Wait until tomorrow and Continue with project credit; until the NGO chooses, Send takes only a free "I'm not sure yet" answer, marked no charge before it is sent; Wait until tomorrow keeps it that way for the rest of the UTC day, with a line that says the draft stays, when free replies return, and offers Use project credit instead; after Continue with project credit or Use project credit instead the line says "Using project credit" with the credit left and a small credit bar [Nir 2026-12-19]. Send never names a price, and a paid reply carries no cost line; Reply limits shows the credit used today when it is known. The usage line offers Reply limits (`open-limits`), and Settings (the Account menu) holds no Reply limits row, because Settings holds only profile, account and credit [Nir 2026-12-26]; it opens a panel, full screen on a phone and beside the chat on desktop, with the usage bar, the values, the reset named on its clock (midnight UTC), a plain sentence that credit pays only what the AI uses and no per-reply price, and no Add credit button (top-ups happen in the NGO account's billing page, like chat apps) [Nir 2026-12-19], and Back to chat returns with the draft kept. [phone redesign 2026-11-18] [usage rule 2026-11-18]

> - **AT-004.78 (P0)** — Given open questions on a 390 by 844 phone, When the NGO opens the review, Then the brief comes first with Edit on each section; a line (`open-jump`) gives the number of open questions and scrolls to them with their heading visible; each open question follows the brief with a "Still to decide" label, its importance, why it matters and its suggestion. Use the suggestion shows "Added to your brief" with Undo; any change to an answer clears the acknowledgments. Answer in chat opens the chat on that question. After Finish, the status screen offers Find a volunteer (`find-volunteer`) and See your brief (`see-brief`); Find a volunteer publishes nothing by itself: it shows what volunteers will see (`publish-preview`), every section with open questions marked "Still to decide" and the number still open, then Publish brief (`publish-confirm`) publishes and Not yet (`publish-back`) returns unpublished, on phone and desktop [founder 2026-11-18]; the reopened brief keeps its saved or published status with Back to project status (`back-to-status`). [phone redesign 2026-11-18]

Item text, verbatim:

> Five integration tests of the planning chat give a different result from one run to the next on the same code. On 2026-12-31 each gave its declared result when it ran alone, so a red run does not say whether the code is wrong.
>
> | Test | What is known |
> |---|---|
> | AT-004.74 (planning chat locks when the PRD starts) | Failed in 2 of 6 runs. Once, sign-up answered 502 directly after the database reset. Once, a file add answered `sample-data-agreement-needed` where the test expects `finished`, in the check "published: a confirmed brief takes no new file" of `tests/at/suites/req-004/n-prd-freeze.test.ts`. That answer means that the brief had data tier 2. The stored tier was not read. |
> | AT-004.10 (grant tracker conversation) | Failed once in two full runs. In earlier runs the live AI gave no valid reply tool answer. |
> | AT-004.76 (first phone chat screen) | Failed once in two full runs. Cause not known. |
> | AT-004.77 (free replies line and Reply limits) | Differed once from its declaration in two full runs. It is declared `capability-pending` at the integration tier. Cause not known. |
> | AT-004.78 (review on a phone) | Failed once in two full runs. An earlier fix handled a lost tick on a loaded machine. The cause of this failure is not known. |
>
> One cause of the 502 is known from other runs: after a reset the sign-in server can come back at a new address, and the gateway keeps the old one. The set-up of the tests does not wait for a sign-in through the gateway.
>
> **Done when:**
>
> - The set-up of the integration tests handles the gateway fault itself, so that no script outside the repository is necessary.
> - Each of the five tests has a proven cause for its failure, or repeated runs that show that it does not come back.
> - A failure that is a product fault, such as a data rating raised wrongly, is reported as a product fault. The test is not loosened to hide it.
> - The full integration run of req-004 (`bun run at:verify req-004 --tier integration --expect`) matches its declaration in repeated runs.
>
>

Acceptance tests: AT-004.10 in tests/at/suites/req-004/d-conversation.test.ts; AT-004.76, AT-004.77 and AT-004.78 in j-need-brief.test.ts; AT-004.74 in n-prd-freeze.test.ts. No new acceptance id.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
In the pull request title, body and commit messages, name no item id except this branch's own. The repository is public:
no secrets, no private links, no founder name.
Before the pull request, run deslop, the comment audit and interrogate. The Codex lane runs in the review thread; Gemini
has no allowance until 2 January and is a recorded dropout.
Then close the item as the Closing section says.

## Closing
1. CI green on the exact head, reviews finished with every finding settled, no open question to the founder. Read the
   thread for a hold. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 868`.

## The evidence bar
- The gateway fault is reproduced before the change to the set-up, and does not come back after it, with no outside script.
- Each failure has a cause proven by a run, or repeated runs that do not show it. An unproven cause is called unproven.
- `bun run at:verify req-004 --tier integration --expect` run repeatedly on the final code, each difference explained.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
- Do not run the req-036 integration suite here: it acts on a real GitHub organization.
