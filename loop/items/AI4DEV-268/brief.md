# Brief for AI4DEV-268 (short-lived file download links)

Chain: AI4DEV-258 (project need attachments root) > AI4DEV-260 (who can read a file) > AI4DEV-268 (short-lived file download links)
Branch: claude/project-thread-8st7h0 (a cloud thread branch; it carries no item id, so attribution comes from this brief, and the pull request names AI4DEV-268 in its body)
Base: origin/main at 4685401

PRD slice: loop/out/pure-s6-req-027-036.md, REQ-032, verbatim:

#### REQ-032: Project Need Attachments (NGO reference files for Discovery + build)
The NGO uploads reference files (screenshots, sample forms/data, mockups, requirements PDFs); Discovery reads them multimodally and the volunteer uses them at build.
- Files can be uploaded during Discovery (the agent may ask) or from the project page pre-completion; intake takes no files. At this stage the supported types are PDF and images (PNG, JPEG, GIF, WebP), and each file is read whole; other formats are deferred, and a file of another type is refused with a message that names the supported types. Files are under per-file and per-project size caps. While the project is not funded, the NGO can add at most three files during Discovery.
- Access is limited to the project's NGO account, the assigned volunteer, and the platform admin (the repo is public but the files are restricted); access is via short-lived authorized links and the UI never holds storage credentials.
- PII is governed by disclosure: the NGO is told to provide redacted/sample data only, not real beneficiary records, and that ai4good and the volunteer will see the files. Tier-2 adds a hard acknowledgment restating fixtures-only — the NGO connects real data itself, in its own environment, after completion. There is no upload scanning in v1; the NGO owns the risk per the data-responsibility acknowledgment (→ RM-37).
- Discovery reads every uploaded file through a file chat and a stored digest (REQ-004); there is no visibility choice. The digests and the NGO's file-chat answers ride its context, and Discovery may cite files in its questions and the Discovery document. A file read never consumes credits or fuel and never interrupts; file-chat answers are Discovery turns.
- The volunteer downloads files from the project page (→ RM-31); downloaded files are kept out of the repo's normal contents (an accidental-commit residual is accepted at pilot scale, mitigated by secret scanning and the fixtures-only rule).
- The project page lists reference files with their metadata (name, type, uploader, description); deleted files remain recoverable and deletion history remains auditable; uploads and deletes are audited.

Manifest: loop/decomp/req-032.md, deliverable D2 leaf L2: "short-lived authorized links: fresh works, expired rejected (controlled clock); no storage credential anywhere in the UI/client or its requests · verify: AT-032.05 · blocked-by: L1". The Done contract says the link TTL is an at-config pin.

Item text: A file is read through a short-lived authorized link. A fresh link works and an expired one is refused, proved on a controlled clock. No storage credential appears anywhere in the UI, the client or its requests.

**Verify:** AT-032.05
**Blocked by:** D2.L1 (AI4DEV-266, Done, PR #110).

Acceptance test text (.taskmaster/docs/acceptance/at-req-032.md): AT-032.05 (P0) — Given an authorized short-lived link, When used fresh, Then the file downloads; when used after its expiry (controlled clock), Then it is rejected; and When the UI/client bundle and its requests are inspected, Then no storage credential is present anywhere — authorized links are the only access path.

Acceptance tests: AT-032.05, today a pending stub in tests/at/suites/req-032/z-pending.test.ts. Move it to a real suite file and update tests/at/expected/req-032.json.

Facts:
- The read rule landed with AI4DEV-266: SQL function viewer_may_read_project_files and the edge function supabase/functions/project-file (POST {fileId}, caller's bearer, streams the bytes; 401 unauthenticated, 404 for a reader the rule refuses). AT-032.04 in tests/at/suites/req-032/c-file-readers.test.ts proves the actor matrix through it.
- Files live in the private Storage bucket discovery-files at <project id>/<file id>, reached with the service key from edge functions only (founder ruling 2026-10-24). Never in the git repo.
- UI never touches the database directly and never holds a secret; a VITE_ value ships to the browser (project CLAUDE.md).
- The volunteer download surface on the project page (AI4DEV-305 build, wiring later) and the Skill download helper are other items; this leaf delivers the link mechanism and its proof, not a screen.
- Cloud: a new edge function needs `bunx supabase functions serve --env-file supabase/functions/.env` (db:start's runtime serves only functions present at start).

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
Before the pull request, run deslop, the comment audit and interrogate.
In the pull request title and body, name no item id except AI4DEV-268 (use the line
`Closes AI4DEV-268` alone on its line).
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Merge with a squash merge. The merge closes the item through the pull request link.
   Delete no branch and no worktree.
3. Do the board steering of `/controller done`: confirm the item Done, fold upward, read
   the "Not done here" list, recommend; the founder files.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack supabase/config.toml describes. Start it with `bun run db:start`;
  every integration run resets it. Integration runs happen in this cloud VM.
- Run the acceptance suite yourself: `bun run at:verify req-032 --tier integration --expect`
  as a background command writing to a file; read back exit code and counts.
- Spawn the comment audit with subagent_type "pstack:comment-sicko", model "sonnet".
- Codex/agy sign-in codes go to the coordinator in one message, never in the thread.
- No IPv6: run Vite with `vite dev --host 127.0.0.1`.
