# Brief for AI4DEV-263 (file listing, deletion, audit)

Chain: AI4PM-23 (project need attachments) > AI4DEV-258 (attachments dev root) > AI4DEV-263 (file listing, deletion, audit)
Branch: claude/project-thread-ulvjiq (cloud thread branch; Linear's own name is nirdrang/ai4dev-263-file-listing-deletion-and-audit-d5, so the pull request body carries one line `Closes AI4DEV-263` to link the item)
Run shape: the board item is the D5 container of loop/decomp/req-032.md, and its single leaf (D5.L1) was never filed. The container has no children, so this run builds D5.L1 under the container itself; no new board item. Its cross-wave blocker, the REQ-010 project page listing surface, has landed (project page build and wiring merged 2026-12-12 and 2026-12-19). D1.L2 (types and caps) and D2.L2 (short-lived links) are Done.

PRD slice: loop/out/pure-s6-req-027-036.md, REQ-032, verbatim:
- The project page lists reference files with their metadata (name, type, uploader, description); deleted files remain recoverable and deletion history remains auditable; uploads and deletes are audited.

Item text (AI4DEV-263, verbatim):
Deliverable D5 of the attachments requirement: the file listing, deletion with recovery, and the audit record for every upload and delete. A container — it folds when its leaves close.

Covers acceptance id AT-032.11. Its one leaf waits on the project page requirement (REQ-010) and is filed in the second stage.

Leaf text (loop/decomp/req-032.md, D5.L1, verbatim):
L1 listing shows name/type/uploader/description; delete removes from listing; RECOVERY restores metadata AND original sentinel content via an authorized download; deletion history stays auditable; every upload/delete carries an audit record (actor + timestamp) · verify: AT-032.11 · blocked-by: D1.L2, D2.L2 + cross-wave: the REQ-010 listing surface (W4, flagged)

Acceptance test (.taskmaster/docs/acceptance/at-req-032.md, verbatim):
- **AT-032.11 (P0)** — Given uploaded files, When the project page lists them, Then each shows name, type, uploader, and description; When a file is deleted, Then it leaves the listing; When it is RECOVERED, Then it reappears in the listing with its original metadata AND an authorized download returns the original sentinel content — recovery proven, not asserted; after recovery the deletion history is still auditable; and every upload and delete carries an audit record (actor + timestamp). [cx: a no-op recovery could have passed]

Acceptance tests: tests/at/suites/req-032/z-pending.test.ts holds AT-032.11 as pending; move it to its own suite file and flip tests/at/expected/req-032.json for the tier(s) it runs in.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Any choice with a screen effect (where recovery lives, wording, who may recover) goes to
several reviewers first; a decision that still needs the founder comes with a video clip of
the options.
Send lookups that do not depend on each other together in one message.
In the pull request title and body, name no item id except this branch's own.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Merge when CI is green on the exact head, reviews are finished with findings settled, and
   no question to the founder is open (founder rule 2026-12-26: "merge every PR that is green,
   reviewed and has no open question, without asking me").
2. Merge with `gh api` squash merge. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-263`.

## The evidence bar
- `bun run at:verify req-032 --tier integration --expect` passes on the final head, run as a
  background shell command. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. Cloud: CA bundle, functions serve with --env-file, and the
  extra .env lines (DISCOVERY_BASE_URL, OPENAI_API_KEY, FILE_READ_MODEL, GITHUB_API_URL).
- codex and agy need sign-in once per container; send code needs to the coordinator at once.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
