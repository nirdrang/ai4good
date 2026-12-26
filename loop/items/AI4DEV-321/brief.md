# Brief for AI4DEV-321 (deactivated accounts read files)

Chain: AI4PM-23 (project need attachments) > AI4DEV-258 (attachments dev root) > AI4DEV-321 (deactivated accounts read files)
Branch: claude/project-thread-cgzo6p (cloud thread branch; Linear's own name is nirdrang/ai4dev-321-deactivated-accounts-can-still-read, so the pull request body carries one line `Closes AI4DEV-321` to link the item)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-032, verbatim:
- Access is limited to the project's NGO account, the assigned volunteer, and the platform admin (the repo is public but the files are restricted); access is via short-lived authorized links and the UI never holds storage credentials.

Item text:
The file read rule (SQL function viewer_may_read_project_files) does not check the account's lifecycle. An account with `accounts.lifecycle = 'deactivated'` that is the project's NGO, its assigned volunteer, or a platform admin still gets a file link (200) from the project-file edge function. Reproduced on the local stack 2026-12-18.

Expected: a deactivated account is refused like an unrelated reader (404), and a test in the AT-032.04 matrix covers it.

Found by the adversarial review of PR #162, "Not done here".

Acceptance tests: tests/at/suites/req-032/c-file-readers.test.ts (AT-032.04, integration tier)

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
In the pull request title and body, name no item id except this branch's own.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Merge with `gh api` squash merge. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-321`.

## The evidence bar
- `bun run at:verify req-032 --tier integration --expect` passes on the final head, run as a
  background shell command. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. Cloud: see the CA bundle and functions-serve notes.
- codex and agy need sign-in once per container; reviewers wait for it.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
