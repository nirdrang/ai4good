# Brief for item 575 (tests fail after midnight)

Chain: item 227 (shared PRD workspace requirement) > item 575 (tests fail after midnight)
Branch: claude/project-thread-wn8efg (project thread branch; the board's own branch name is item-575-two-prd-screen-tests-fail-just, and the pull request closes the item with one `Closes #575` line)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, verbatim:

> - [ ] Both humans work at the same time with no turn ownership, and each sees the other's changes promptly. Shared history, topic chats, NGO side chats, and drafts survive reload. Sources show as plain names.

Item text, verbatim:

> AT-036.02 and AT-036.10 (history in the PRD workspace) fail at the loop tier in about the first ten minutes after midnight UTC. CI on main went red from this on 2026-12-31.
>
> **Cause:** `prdTodayRecord` in `design/astra/src/prd-fixture-data.ts` dates its "today" messages up to ten minutes before now. Just after midnight those messages belong to the previous day, so the page shows no "Today" heading and the tests do not find it.
>
> **Done when:** both tests pass at any time of the day, shown by a run with the clock just after midnight UTC.

Acceptance tests: AT-036.02 and AT-036.10 in tests/at/suites/req-036/workspace.test.ts.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini lanes run in the
review thread, through the host, with at most one Gemini run on the final version.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 575`.

## The evidence bar
- Both tests fail before the fix and pass after it, with the browser clock just after midnight UTC.
- `bun run at:verify req-036 --tier loop --expect` and `bun run at:selftest` pass on the final head.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
