# Brief for AI4DEV-228 (scoped project never expires)

Chain: AI4PM-28 (project publishing) > AI4DEV-216 (publishing dev root) > AI4DEV-219 (publish gates and listing) > AI4DEV-228 (scoped project never expires)
Branch: claude/project-thread-gr7xbb (cloud thread branch; the item branch nirdrang/ai4dev-228-scoped-is-stable-no-expiry-or-nag exists locally only and is unused, because this cloud session may push only to its thread branch. The pull request body links the item with one line `Closes AI4DEV-228`.)
PRD slice: loop/out/pure-s3-req-001-006.md, "REQ-005: Project Publishing", verbatim:

> The NGO publishes the confirmed Discovery document (REQ-004), which makes the project `open` for matching. The project has been visible since intake as an intake card (REQ-005.5); publishing replaces the intake need on it with the Discovery document. There is no separate scope editor: the NGO reviews and edits the document in the Discovery screen until the matched volunteer starts PRD work. Publishing needs no pre-funded credit (credit is required only before a volunteer's invitation is sent) and waits on no review.
>
> - **All projects are public MIT (Platform Promise §2):** no visibility choice. Confidential-codebase needs are declined at Discovery (→ RM-2); sensitive *data* is served as Tier-2 fixtures-only (REQ-004).
> - A project may stay `scoped` indefinitely; the NGO picks its credit amount after the concierge picks a volunteer, before the invitation is sent.
> - Publishing requires vetted status and no credit deposit; it moves the project directly to `open`. Publishing waits on nothing; the founder's background review began when the intake card went public (REQ-023).
> - The project page of a published project shows the latest confirmed revision of the Discovery document; an unconfirmed edit never reaches it. The card shows the project's state, never that edits happened.
> - Unpublish to `scoped` any time before consent. A return to `scoped` by the founder's background review carries the reason note; the NGO edits in the Discovery screen and republishes.

Item text:

> A project at `scoped` stays there. Under a controlled clock, no expiry and no nag transition fires.
>
> **Verify:** AT-005.12
> **Blocked by:** —
> **Manifest:** `loop/decomp/req-005.md`, deliverable D3 leaf L3, revision `3faa044`

Acceptance tests: tests/at/suites/req-005/ (new suite; AT-005.12 from .taskmaster/docs/acceptance/at-req-005.md, section C), with its expected manifest under tests/at/expected/req-005.json.

Context the lead needs: the lifecycle engine (REQ-005.5) is parked by the founder, so there is no `scoped` state column. Today a "scoped" project is one whose Discovery document is confirmed and not published (discovery_confirmations / discovery_publications). Time-driven rules that exist: the volunteer match answer-by (7 days), the deadline-class notification events in supabase/functions/_shared/notification-taxonomy.ts. No cron job exists.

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
1. Wait for CI to be green on the exact head of the pull request, and for the merge rule to
   hold. Standing founder rule 2026-12-26: merge every PR that is green, reviewed and has no
   open question, without asking.
2. Merge with `gh api` (squash). The merge closes the item on the board through the pull
   request link. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-228`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it.
- codex and agy need a sign-in per fresh VM; codes go to the coordinator, never the thread.
- Run the acceptance suite yourself: `bun run at:verify req-005 --tier integration --expect`
  as background shell commands that write to a file.
- The verify skill for this project is `verify-ai4good`.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
