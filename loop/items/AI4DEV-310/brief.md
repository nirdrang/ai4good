# Brief for AI4DEV-310 (NUL character raw error)

Chain: AI4DEV-310 (NUL character raw error), standalone bug, no parent.
Branch: claude/project-thread-9izy55 (cloud session branch; the board's own branch name is
nirdrang/ai4dev-310-text-with-a-nul-character-gets-a-raw, unused because this session may push
only to its assigned branch. The pull request body carries `Closes AI4DEV-310` alone on its line.)
PRD slice: none. The bug is in shared edge-function plumbing, not in a requirement's behaviour.
Item text:

> When a write route gets request text that contains a NUL character (`\u0000`), it answers
> **409 with the raw database error message**. It should answer **400 "invalid-request"** with
> a plain reason, and the database should never see the text.
>
> **Why it happens:** the database cannot store a NUL character in text. The shared input
> helpers that every write route uses pass such text through, the database call fails with an
> SQL error code, and the shared refusal code turns any SQL error code into a 409.
>
> **Where it was found:** while building the volunteer profile fields. The volunteer profile
> route showed it; every write route shares the same helpers.
>
> **Done when:**
> - Any write route that gets a NUL character anywhere in its request text answers 400
>   `invalid-request`, and no database call is made.
> - A test proves it on at least one write route.

Acceptance tests: no acceptance id. A test with no id lives under `tests/at/harness/`
(CLAUDE.md, "Acceptance tests"). Existing suites that must stay green:
`tests/at/harness/*.selftest.ts`, `tests/at/suites/req-007/b-volunteer-profile.test.ts`.

Code facts:
- `supabase/functions/_shared/edge.ts` `readJsonBody` parses every JSON request body;
  `writeRoute` calls `spec.readBody ?? readJsonBody` and answers 400 `invalid-request` when
  it fails. `rpcRefusal`/`rpcRefusalStatus` (write-routes.ts) turn any five-character SQL
  error code into a 409 with the raw message.
- `supabase/functions/discovery-file/index.ts` has its own `readBody`: JSON goes through
  `readJsonBody`, multipart builds the body from form fields and the file name.
- Read routes (public-project, project-workspace, project-file, prd-snapshot, need-intake)
  also call `readJsonBody`.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
In the pull request title and body, name no item id except this branch's own.
Before the pull request: deslop, comment audit, interrogate.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Merge with `gh api` squash merge. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-310`.

## The evidence bar
- The harness selftests and the touched suites pass on the final head; name each check, its
  exit code, counts and timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes; start it with `bun run db:start`.
- Run the acceptance suite yourself as background shell commands writing to a file.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
