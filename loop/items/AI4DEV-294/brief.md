# Brief for AI4DEV-294 (GitHub stats fill volunteer profile)

Chain: AI4PM-31 (volunteer profile and matching) > AI4DEV-291 (volunteer matching: dev root) > AI4DEV-294 (GitHub stats fill volunteer profile)
Branch: claude/project-thread-otltew (cloud project thread; the Linear branch name is nirdrang/ai4dev-294-public-github-stats-fill-the-volunteer, and the pull request links the item with one line `Closes AI4DEV-294`)
PRD slice: loop/out/pure-s4-req-007-012.md, "REQ-007: Volunteer Profile & Concierge Matching", first bullet, verbatim:
"Sign-up via GitHub, Google, or email; **a GitHub link is mandatory at signup — no unlinked volunteer accounts**; a linked account's public GitHub stats (top languages, repository count, contribution summary) populate the profile."
Item text:
Deliverable D1 leaf L1 of the volunteer matching manifest (`loop/decomp/req-007.md`): the linked account's public GitHub stats (top languages, repository count, contribution summary) populate the volunteer profile; private data is excluded.

Verify: AT-007.01.
Acceptance tests: tests/at/suites/req-007/z-pending.test.ts, AT-007.01 (spec in .taskmaster/docs/acceptance/at-req-007.md: "Given a volunteer whose linked GitHub fixture account holds BOTH public and private activity, When their profile is read, Then top languages, repository count, and contribution summary match the PUBLIC-only expected values — private data never leaks into the import."). The req-001 suite (AT-001.05 and the signup tests that read `stubGithubStatsFor`) must stay green.
State on main: `public.volunteer_profiles` (migration 20260809090000) already holds handle, top_languages, repository_count, contribution_summary, written by `complete_signup`; the values come from `stubGithubStatsFor` in supabase/functions/_shared/github.ts (callers: _shared/accounts.ts, account-status/index.ts, req-001 tests and fixture). This item replaces the stub source with a real public-only GitHub import.
Parallel work: AI4DEV-296 (profile fields) is blocked by this item on the board and may run in another thread; keep migration versions unique against main.
Founder direction (2026-12-12): be proactive on ready items. Decide routine choices; bring only product decisions.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no item id in the pull request title or body except the one closes-line. Before the pull request, run deslop, the comment audit (no-comments) and interrogate. Merge only when CI is green on the exact head and the founder says "merge". Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to say "merge". Both, never one.
2. Merge with `gh api` (squash). Delete no branch.
3. Invoke `/controller done AI4DEV-294`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background shell commands. Name each check, its exit code, its counts and its timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`; every integration run resets it. Edge functions in the cloud need the CA lines in supabase/functions/.env (see project memory) and `bunx supabase functions serve --env-file supabase/functions/.env`.
- codex and agy are not signed in in this container; ask the founder for the sign-in when a lane needs one.
- Run the acceptance suite yourself: `bun run at:verify req-007 --tier integration --expect` (and req-001) as background commands writing to a file.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- Code carries almost no comments (CLAUDE.md). UI never touches the DB directly; secrets live only in edge functions.
