# Brief for AI4DEV-227 (no visibility or license choice)

Chain: AI4PM-28 (project publishing) > AI4DEV-216 (project publishing dev root) > AI4DEV-218 (public MIT, no visibility choice) > AI4DEV-227 (no visibility or license choice)
Branch: claude/project-thread-7i2ui9 (cloud thread branch; the item's own branch name `nirdrang/ai4dev-227-no-visibility-or-license-choice-on-any` is not used because the cloud harness pins this branch. The pull request body links the item with one line `Closes AI4DEV-227`.)

PRD slice (loop/out/pure-s3-req-001-006.md, REQ-005):

> The NGO publishes the confirmed Discovery document (REQ-004), which makes the project `open` for matching. The project has been visible since intake as an intake card (REQ-005.5); publishing replaces the intake need on it with the Discovery document. There is no separate scope editor: the NGO reviews and edits the document in the Discovery screen until the matched volunteer starts PRD work. Publishing needs no pre-funded credit (credit is required only before a volunteer's invitation is sent) and waits on no review.
>
> - **All projects are public MIT (Platform Promise §2):** no visibility choice. Confidential-codebase needs are declined at Discovery (→ RM-2); sensitive *data* is served as Tier-2 fixtures-only (REQ-004).
> - A project may stay `scoped` indefinitely; the NGO picks its credit amount after the concierge picks a volunteer, before the invitation is sent.
> - Publishing requires vetted status and no credit deposit; it moves the project directly to `open`. Publishing waits on nothing; the founder's background review began when the intake card went public (REQ-023).
> - The project page of a published project shows the latest confirmed revision of the Discovery document; an unconfirmed edit never reaches it. The card shows the project's state, never that edits happened.
> - Unpublish to `scoped` any time before consent. A return to `scoped` by the founder's background review carries the reason note; the NGO edits in the Discovery screen and republishes.
>
> Dependencies: REQ-004, REQ-023.

Item text:

> No repo-visibility control or license selector appears on any Discovery document or publish surface, in the UI or the API. An explicit attempt to make a project private or non-MIT is rejected or ignored, and the policy stays unchanged.
>
> **Verify:** AT-005.05, .05b
> **Blocked by:** —
> **Manifest:** `loop/decomp/req-005.md`, deliverable D2 leaf L1, revision `3faa044`

Acceptance tests: AT-005.05 and AT-005.05b from `.taskmaster/docs/acceptance/at-req-005.md`. No `tests/at/suites/req-005/` suite exists yet; this item creates it (register both ids through `atTest`, add `tests/at/expected/req-005.json`).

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
1. Wait for CI to be green on the exact head of the pull request. Merge rule (Nir, 2026-12-26
   20:15Z, project chat): "From now on, merge every PR that is green, reviewed and has no open
   question, without asking me. This replaces the rule that each merge needs my word."
2. Merge with `gh api -X PUT repos/nirdrang/ai4good/pulls/<n>/merge -f merge_method=squash`.
   Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-227`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. Cloud: a new edge function needs
  `bunx supabase functions serve --env-file supabase/functions/.env`.
- codex and agy need a sign-in per fresh VM; send each code need to the coordinator at once.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-005 --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
