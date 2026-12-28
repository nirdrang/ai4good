# Brief for AI4DEV-322 (GitHub stats read by user id)

Chain: AI4PM-31 (volunteer profile and matching) > AI4DEV-291 (volunteer profile dev root) > AI4DEV-322 (GitHub stats read by user id)
Branch: claude/project-thread-llte3p (cloud thread branch; the board's branch name is nirdrang/ai4dev-322-github-stats-import-read-by-user-id, which this session may not push to. The PR body links the item with one line `Closes AI4DEV-322`.)

PRD slice: loop/out/pure-s4-req-007-012.md, REQ-007, verbatim:

> - Sign-up via GitHub, Google, or email; **a GitHub link is mandatory at signup — no unlinked volunteer accounts**; a linked account's public GitHub stats (top languages, repository count, contribution summary) populate the profile.

Item text:

Follow-ups from the public GitHub stats import (PR #163).

1. **Read by GitHub user id, not username.** Today the import reads `/users/{handle}`. If a volunteer renames their GitHub account and someone else takes the old name, the import can read the other person's public stats. Read by the numeric GitHub id from the linked identity instead.
2. **Count repositories past the first 100.** Top languages come from one page: the 100 most recently pushed repositories. Older repositories are not counted. The repository count itself is complete.
3. **Skip the GitHub read on a repeat finish.** When a volunteer who already finished sign-up presses finish again, complete-signup reads GitHub before the database refuses it. If GitHub is down, they get "try again" (503) instead of "already finished" (409).

Agent notes: Code: supabase/functions/_shared/github/public-stats.ts (readPublicGithubStats), supabase/functions/_shared/edge.ts (readLinkedGithubStats), supabase/functions/complete-signup/index.ts (prepare). The SQL in complete_signup binds the stored handle to auth.identities user_name, so the stored handle stays the identity's handle even when stats are read by id. The test GitHub at tests/at/harness/github-fixture.ts serves /users/{h}; it needs /user/{id} added. Found by the adversarial review on PR #163 (Codex and Gemini lanes).

Acceptance tests:
- tests/at/suites/req-007/b-github-import.test.ts (AT-007.01, loop and integration tiers)
- tests/at/suites/req-001/ (signup completion; repeat finish refusal)

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message. Each message is one
step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is,
which files use something, what a value is. Write it as facts to locate, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: merge the pull request with a squash. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-322`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it.
- Cloud container proxy blocks real GitHub /users endpoints; integration uses the local test
  GitHub (tests/at/harness/github-fixture.ts, port 44331) via GITHUB_API_URL in
  supabase/functions/.env.
- codex and agy need sign-in once per fresh VM; send the codes to the coordinator at once.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
