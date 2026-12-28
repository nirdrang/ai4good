# Brief for AI4DEV-213 (planning chat locks at PRD start)

Chain: AI4PM-26 (AI planning chat requirement) > AI4DEV-131 (planning chat dev root) > AI4DEV-213 (planning chat locks at PRD start)
Branch: claude/project-thread-jcor1p (cloud thread branch; Linear's own name is nirdrang/ai4dev-213-discovery-freezes-and-turns-read-only, so the pull request body carries one line `Closes AI4DEV-213` to link the item)
Blockers: AI4DEV-167 (shared PRD record) is Done, merged in 446a940a. No other blocker.
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-004, verbatim:
- **Discovery document:** the confirmed live brief, rendered by code. It holds the need in the NGO's words; who uses the tool and how they work today; the agreed answers with their sources; how the NGO will know it works; the open questions kept, with their importance; each file with what the AI took from it; the data-sensitivity tier; the maintainability-fit verdict; and zero to three normalized cause labels. It shows no stack, complexity tier, build split, or cost. The NGO changes it through the chat or by editing the brief; the AI never rewrites the document. The Discovery screen is the one place the NGO reviews and edits the Discovery document, before and after publishing and after a match. The first time the matched volunteer opens the PRD workspace (REQ-036), Discovery closes: the document is captured as the PRD's source, frozen, and the screen becomes read-only — no chat turn, edit, or file change is accepted.

Item text:
The Discovery screen is the one editor of the Discovery document from `scoped` until the matched volunteer starts work in the PRD workspace. The NGO can chat, edit a section, add or remove a file, and confirm a new revision at `scoped`, `open`, `matched_pending_fuel`, and `in_progress` before PRD work starts. When the volunteer starts PRD work, Discovery closes. The document is frozen as the PRD's source, and the screen shows the frozen revision read-only, with no message box, no Edit, no file add or remove, and no confirm. A direct API attempt at each of those actions is rejected with the document unchanged. The frozen revision is exactly the one the PRD step received.

**Verify:** AT-004.74
**Blocked by:** D7.L1, which the Discovery screen build already delivered. Across manifests, the PRD workspace start in the shared PRD requirement (REQ-036): the leaf that persists the shared PRD and its Discovery sources is linked as the blocker.
**Manifest:** `loop/decomp/req-004.md`, deliverable D7 leaf L4, revision `3faa044`. Decision d96, change order 014.

Acceptance tests: tests/at/suites/req-004/z-later-runs.test.ts holds AT-004.74 as pending today. Verbatim:
- **AT-004.74 (P0)** — Given a project at `scoped`, `open`, and `matched_pending_fuel`, and an `in_progress` project whose volunteer has not yet opened the PRD workspace (four fixtures), When the NGO opens the Discovery screen, Then it can chat, edit a section, add or remove a file, and confirm a new revision. Given the matched volunteer then opens the PRD workspace for the first time [d99], When the NGO opens the Discovery screen, Then Discovery is closed: the screen shows the frozen revision read-only, with no message box, no Edit, no file add or remove, and no confirm; a direct API attempt at each of those actions is rejected with the document unchanged; and the frozen revision is exactly the one the PRD step received as its source. [d96] [cross: REQ-036 owns the PRD start]

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
In the design arena, give every runner a distinct structural direction.
In the pull request title and body, name no item id except this branch's own.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, reviews finished with every
   finding settled, and no open question. The founder's standing rule of 2026-12-26 then
   permits the merge ("merge every PR that is green, reviewed and has no open question,
   without asking me").
2. Squash-merge with `gh api`. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-213`.

## The evidence bar
- `bun run at:verify req-004 --tier loop --expect` and `--tier integration --expect` on the
  final head, run as background shell commands. Name each check, its exit code, its counts and
  its timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. Cloud: see the CA bundle and functions-serve notes.
- codex and agy need sign-in once per container; review lanes wait for it.
- Run the acceptance suite yourself, never in a lane.
- The verify skill for this project is `verify-ai4good`.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
