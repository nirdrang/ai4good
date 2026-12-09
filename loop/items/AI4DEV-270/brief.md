# Brief for AI4DEV-270 (Discovery cites reference files)

Chain: AI4DEV-258 (project need attachments root) > AI4DEV-262 (Discovery and build use of files) > AI4DEV-270 (Discovery cites reference files)
Branch: claude/project-thread-ywq1wu, a cloud thread branch with no item id; the pull request body carries `Closes AI4DEV-270`.
Base: origin/main at 8629d18

This is the third run of the item. The first two runs merged in PR #116 (3ae482b): reads go to OpenAI Responses with their own settings (`OPENAI_API_KEY`, `FILE_READ_MODEL`), only PDFs and pictures are accepted (d105), and AT-032.12 is green at integration tier. The item stayed open because AT-032.08 is not built. The board comment of 2026-11-28 says why: "Question text comes from the planned topics, not from the model, so it needs a design change."

PRD slice: loop/out/pure-s6-req-027-036.md, REQ-032, the bullet:
- Discovery reads every uploaded file through a file chat and a stored digest (REQ-004); there is no visibility choice. The digests and the NGO's file-chat answers ride its context, and Discovery may cite files in its questions and the Discovery document. A file read never consumes credits or fuel and never interrupts; file-chat answers are Discovery turns.

Item text: File names and one-line descriptions ride the agent's context, with observable sentinels. Discovery questions and the scope document can cite files. Sentinels that sit only inside the content of all seven formats show up in output, which proves the files are read multimodally and not only listed.

**Verify:** AT-032.08, .12

Acceptance tests:
- AT-032.08, .taskmaster/docs/acceptance/at-req-032.md line 25: Given files with sentinel names, When Discovery runs, Then the file digests ride the agent's context (sentinels observable), and a Discovery question and the Discovery document CAN cite a file (fixture produces a citation). Today a pending stub in tests/at/suites/req-032/d-file-formats.test.ts.
- AT-032.12, same file line 34, already green at integration tier; it must stay green.

Out of scope for this run, by the coordinator's note of 2026-12-08: the item where Discovery invites a reply about each file (design pass first), and the item whose title says funded reads meter fuel (the pilot has no fuel; it contradicts AT-032.09 and d94). Files stay in the Supabase bucket.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no item id in the pull request title or body except the line `Closes AI4DEV-270`.
Before the pull request, run deslop, the comment audit, and interrogate (project instructions).
In a project thread, announce each skill call in the thread with one line.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to say "merge". Both, never one.
2. Merge with `gh api` (squash). Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-270`.

## The evidence bar
- `bun run at:verify req-032 --tier integration --expect` and `--tier loop --expect` pass on the final head, run as background shell commands. Name each check, its exit code, its counts and its timestamp.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`; a new edge function needs `bunx supabase functions serve --env-file supabase/functions/.env`.
- The file reader needs `OPENAI_API_KEY` in supabase/functions/.env; in a cloud thread copy the DISCOVERY_API_KEY value (same OpenAI key) if OPENAI_API_KEY is unset.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
