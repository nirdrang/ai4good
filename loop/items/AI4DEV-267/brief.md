# Brief for AI4DEV-267 (no upload scanning)

Chain: AI4PM-23 (project need attachments) > AI4DEV-258 (attachments dev root) > AI4DEV-261 (personal data by disclosure) > AI4DEV-267 (no upload scanning)
Branch: claude/project-thread-wn8efg (cloud project thread; the harness fixes the branch name, so the pull request body links the item with the line `Closes AI4DEV-267`)
PRD slice (loop/out/pure-s6-req-027-036.md, REQ-032):

#### REQ-032: Project Need Attachments (NGO reference files for Discovery + build)
The NGO uploads reference files (screenshots, sample forms/data, mockups, requirements PDFs); Discovery reads them multimodally and the volunteer uses them at build.
- Files can be uploaded during Discovery (the agent may ask) or from the project page pre-completion; intake takes no files. At this stage the supported types are PDF and images (PNG, JPEG, GIF, WebP), and each file is read whole; other formats are deferred, and a file of another type is refused with a message that names the supported types. Files are under per-file and per-project size caps. While the project is not funded, the NGO can add at most three files during Discovery.
- Access is limited to the project's NGO account, the assigned volunteer, and the platform admin (the repo is public but the files are restricted); access is via short-lived authorized links and the UI never holds storage credentials.
- PII is governed by disclosure: the NGO is told to provide redacted/sample data only, not real beneficiary records, and that ai4good and the volunteer will see the files. Tier-2 adds a hard acknowledgment restating fixtures-only — the NGO connects real data itself, in its own environment, after completion. There is no upload scanning in v1; the NGO owns the risk per the data-responsibility acknowledgment (→ RM-37).
- Discovery reads every uploaded file through a file chat and a stored digest (REQ-004); there is no visibility choice. The digests and the NGO's file-chat answers ride its context, and Discovery may cite files in its questions and the Discovery document. A file read never consumes free credits or project credit and never interrupts; file-chat answers are Discovery turns.
- The volunteer downloads files from the project page (→ RM-31); downloaded files are kept out of the repo's normal contents (an accidental-commit residual is accepted at pilot scale, mitigated by secret scanning and the fixtures-only rule).
- The project page lists reference files with their metadata (name, type, uploader, description); deleted files remain recoverable and deletion history remains auditable; uploads and deletes are audited.

Item text:

Uploads are never scanned in v1. Instrumentation shows zero scan calls or jobs, synchronous or background, and an upload is never delayed waiting on analysis.

**Verify:** AT-032.07
**Blocked by:** D1.L1 (AI4DEV-264, the upload primitive, Done).

Acceptance tests: tests/at/suites/req-032/z-pending.test.ts (AT-032.07, pending today; move it to its own suite file when it turns real). Text in .taskmaster/docs/acceptance/at-req-032.md:

- **AT-032.07 (P0)** — Given instrumented scan-service calls and the background-job queue, When a sentinel file is uploaded and all post-upload work drains, Then ZERO content-scan invocations and zero scan jobs occurred (synchronous or asynchronous) and the upload was not delayed or blocked on any analysis — the risk allocation itself is proven by the acknowledgment content in AT-032.06.

Expect manifest: tests/at/expected/req-032.json lists AT-032.07 as pending in the loop, integration and drill tiers.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
Send a question whose answer is a fact or a short list to a subagent, and ask for `file:line`
references with the key lines verbatim. Read the exact lines yourself before you edit them.
In the pull request title and body, name no item id except this branch's own.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Merge when CI is green on the exact head, the reviews (deslop, comment audit, interrogate)
   are finished with findings settled, and no question to the founder is open. This follows
   the founder's 2026-12-26 rule, which replaced the rule that each merge needs the founder's
   word: "From now on, merge every PR that is green, reviewed and has no open question,
   without asking me."
2. Merge with `gh api -X PUT repos/nirdrang/ai4good/pulls/<n>/merge -f merge_method=squash`.
   Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-267`.

## The evidence bar
- The verify suite for the acceptance test above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. New edge functions need
  `bunx supabase functions serve --env-file supabase/functions/.env`.
- codex needs `codex login --device-auth` once per fresh VM; agy needs a Google sign-in.
  Sign-in codes go to the coordinator, never into the thread.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-032 --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts.
- The verify skill for this project is `verify-ai4good`.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
