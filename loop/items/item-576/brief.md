# Brief for item 576 (planning chat test that timed out once)

Chain: item 218 (planning chat requirement) > item 576 (planning chat test that timed out once)
Branch: claude/project-thread-nrigli (project thread branch; the board's own name is item-576-phone-review-test-of-the-planning, and a pull request closes the item with one `Closes #576` line)
Item text, verbatim:

> AT-004.78, the phone review of the planning chat, failed once with a timeout. The cause is unknown. It passed in the later CI runs on main.
>
> **First step:** repeat the test in a loop until it fails, and keep the page state and the log of that run.
>
> **Done when:** the cause is known and fixed, or many repeated runs show no failure and the result is written here.

PRD slice and acceptance test: AT-004.78, .taskmaster/docs/acceptance/at-req-004.md, verbatim:

> - **AT-004.78 (P0)** — Given open questions on a 390 by 844 phone, When the NGO opens the review, Then the brief comes first with Edit on each section; a line (`open-jump`) gives the number of open questions and scrolls to them with their heading visible; each open question follows the brief with a "Still to decide" label, its importance, why it matters and its suggestion. Use the suggestion shows "Added to your brief" with Undo; any change to an answer clears the acknowledgments. Answer in chat opens the chat on that question. After Finish, the status screen offers Find a volunteer (`find-volunteer`) and See your brief (`see-brief`); Find a volunteer publishes nothing by itself: it shows what volunteers will see (`publish-preview`), every section with open questions marked "Still to decide" and the number still open, then Publish brief (`publish-confirm`) publishes and Not yet (`publish-back`) returns unpublished, on phone and desktop [founder 2026-11-18]; the reopened brief keeps its saved or published status with Back to project status (`back-to-status`). [phone redesign 2026-11-18]

Code: tests/at/suites/req-004/j-need-brief.test.ts, driven by _screen.ts and tests/at/harness/screen.ts

## The ask
Run the item in poteto-mode, Bug fix playbook. Reproduce first. Change code only for a cause that a run
proves. If many runs show no failure, write the counts on the item and close it without a code change.
Never skip, weaken or disable a test.

## Facts found at pickup, on main at 4e1f4e32
- No GitHub CI log of a failed run since 9 December shows AT-004.78 red. Three runs were run again and
  ended green; the test is green in their first attempts too. The original log is not found.
- One loop-tier run of this test alone takes about 18 seconds.

## The evidence bar
- Every loop: number of runs, number of failures, load, and the trace of each failure.
- If code changes: the failing case is red before and green after, req-004 matches its declaration at
  the loop tier, and CI is green on the final head.

## Closing
Merge under the standing rule in CLAUDE.md section 5 when a pull request is needed, then
`/controller done 576`. Delete no branch and no worktree.
