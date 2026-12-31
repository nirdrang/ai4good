# Brief for item 861 (PRD test uses a removed database function)

Chain: item 218 (planning chat requirement) > item 861 (PRD test uses a removed database function)
Branch: claude/project-thread-mx86ws (project thread branch; the pull request closes the item with one `Closes #861` line)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-004, verbatim:

> - **Discovery output is the need contract:** the source for the dev-authored PRD (REQ-036) and the scorer's reference for the need; never decomposed into tasks directly.

Item text, verbatim:

> AT-004.52 (the PRD uses the confirmed planning document) fails on the running stack on main. The test calls the database function `prd_fund_credit` at `tests/at/suites/req-004/n-prd-freeze.test.ts:475` to give its project PRD funds. The change that made PRD chats spend the project credit removed that function in `supabase/migrations/20261231130500_prd_spends_project_credit.sql`. CI runs only the loop tier, so it stays green.
>
> Seen on 2026-12-31 in the full integration run of req-004 on the branch of PR 855. A search of main at a6c103cd found no other test that calls the function.
>
> **Done when:**
>
> - AT-004.52 gives its project credit through the product's own path, and passes on the running stack.
> - No test on main calls `prd_fund_credit`.
> - The integration run of req-004 (`bun run at:verify req-004 --tier integration --expect`) shows no difference that comes from this cause.

Acceptance tests: AT-004.52 in tests/at/suites/req-004/n-prd-freeze.test.ts. No new acceptance id.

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
3. Invoke `/controller done 861`.

## The evidence bar
- AT-004.52 fails at integration before the change for this cause, and passes after it.
- `bun run at:verify req-004 --tier integration --expect` run on the final code, each difference explained.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
- Do not run the req-036 integration suite here: it acts on a real GitHub organization.
