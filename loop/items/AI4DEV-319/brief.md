# Brief for AI4DEV-319 (brief cites removed file)

Chain: AI4PM-23 (project need attachments) > AI4DEV-258 (project need attachments root) > AI4DEV-319 (brief cites removed file)
Branch: claude/project-thread-x2424e, a cloud thread branch with no item id; the pull request body carries `Closes AI4DEV-319`.
Base: origin/main at d26b65e

PRD slice: loop/out/pure-s6-req-027-036.md, REQ-032, the bullet:
- Discovery reads every uploaded file through a file chat and a stored digest (REQ-004); there is no visibility choice. The digests and the NGO's file-chat answers ride its context, and Discovery may cite files in its questions and the Discovery document. A file read never consumes credits or fuel and never interrupts; file-chat answers are Discovery turns.

Item text: AT-032.08 is red on main at the integration tier. After the NGO removes a reference file, the Discovery brief still lists facts whose source is that file ("the brief still cites the removed volunteer-rules-<id>.pdf"). It fails the same way with main's edge functions (checked 2026-12-18 while building the short-lived file links), so it is not caused by that work. Expected: removing a file drops its facts from the brief (migration 20261208120000 was meant to do this).

**Verify:** AT-032.08 green in `bun run at:verify req-032 --tier integration --expect`.

Acceptance tests:
- AT-032.08, tests/at/suites/req-032/d-file-formats.test.ts (`file digests and citations in Discovery`); its last assertion is the one that fails.
- The rest of req-032 at the integration tier must match tests/at/expected/req-032.json.

Controller finding at pickup (a lead, not a ruling): migration 20261208120000 added the "drop the removed file's facts in a new brief revision" branch to `public.discovery_file_commit`. Migration 20261208130000 (intake lifecycle, same day) redefines the whole function with `create or replace` from the older body, so the remove branch is gone again.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no item id in the pull request title or body except the line `Closes AI4DEV-319`.
Before the pull request, run deslop, the comment audit, and interrogate (project instructions).
In a project thread, announce each skill call in the thread with one line.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to say "merge". Both, never one.
2. Merge with `gh api` (squash). Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-319`.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`; every integration run resets it. Serve new or changed functions with `bunx supabase functions serve --env-file supabase/functions/.env` (cloud-build-environment memory note for the CA lines).
- Run the acceptance suite yourself as a background shell command writing to a file; read back only exit code and counts.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
