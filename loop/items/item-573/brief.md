# Brief for item 573 (work counts miss coordinator questions)

Chain: item 241 (proactive dev coordinator) > item 573 (work counts miss coordinator questions)
Branch: claude/project-thread-mx86ws (project thread branch; the board's own branch name is item-573-work-counts-include-the-questions-the, and the pull request closes the item with one `Closes #573` line)
PRD slice: loop/out/pure-s4-req-007-012.md, REQ-010, verbatim:

> Every work item of the project (each PM requirement, each development item, and each question waiting for a person's answer) is in exactly one state: **working**, **waiting** (naming whom it waits on: the NGO, the volunteer, or credit), **idle** (open, with nobody working it and nobody named; shown in two groups, ready to start, and queued with the title of the work it comes after), or **done**; a cancelled item leaves the counts.

Item text, verbatim:

> The platform records the work state of each project item: working, waiting and on whom, idle, or done. It records them for PRD questions and board items only. A question that the coordinator asks a person is not counted.
>
> **Cause (read on main at cc6a523):** `record_work_state` (migration 20261229120000) is called for PRD questions and board items. Nothing calls it for the coordinator's questions, the `open_asks` table (migration 20261226140000).
>
> **Done when:** an open question from the coordinator counts as waiting, names the person it waits on, and leaves waiting when it is answered or withdrawn. No page shows these counts yet.

Acceptance tests: AT-010.34 in tests/at/suites/req-010/h-cadence-states.test.ts, with a clause for the coordinator's question added to `.taskmaster/docs/acceptance/at-req-010.md`. The requirement text already covers it, so it does not change.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
What "Ready to hand off" counts is an open question with the founder and is not part of this item.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini lanes run in the
review thread, through the host, with at most one Gemini run on the final version.
Leave the item's parent to the thread that restructures the board.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Rebase on main. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 573`.

## The evidence bar
- The new checks fail before the fix and pass after it: raised, answered, and withdrawn.
- `bun run at:verify req-010 --tier integration --expect` and `--tier loop --expect` pass on the final head, and
  req-026 at the integration tier, because it drives the coordinator's questions.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
