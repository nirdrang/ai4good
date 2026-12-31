# Brief for item 581 (detailed plan uses the confirmed document)

Chain: item 218 (planning chat requirement) > item 311 (planning chat dev root) > item 581 (detailed plan uses the confirmed document)
Branch: claude/project-thread-nrigli (project thread branch; the board's own name is item-581-prd-and-completion-check-use-the, and the pull request closes the item with one `Closes #581` line)
PRD slice, loop/out/pure-s3-req-001-006.md (REQ-004), verbatim:

> - **Discovery document:** the confirmed live brief, rendered by code. It holds the need in the NGO's words; who uses the tool and how they work today; the agreed answers with their sources; how the NGO will know it works; the open questions kept, with their importance; each file with what the AI took from it; the data-sensitivity tier; the maintainability-fit verdict; and zero to three normalized cause labels. It shows no stack, complexity tier, build split, or cost. The NGO changes it through the chat or by editing the brief; the AI never rewrites the document. The Discovery screen is the one place the NGO reviews and edits the Discovery document, before and after publishing and after a match. The first time the matched volunteer opens the PRD workspace (REQ-036), Discovery closes: the document is captured as the PRD's source, frozen, and the screen becomes read-only — no chat turn, edit, or file change is accepted.
> - **Discovery output is the need contract:** the source for the dev-authored PRD (REQ-036) and the scorer's reference for the need; never decomposed into tasks directly.

loop/out/pure-s6-req-027-036.md (REQ-036), the first sentence of Completion, verbatim:

> The scorer compares the current PRD to the approved Discovery document for the need, agreed answers, open questions, data handling, and constraints, and checks the technical scope for stories with nested acceptance criteria.

Item text, verbatim:

> AT-004.52 is red on both tiers because it waits for the PRD step. That step now exists. The PRD chat gets the confirmed planning chat document (`supabase/functions/_shared/prd/turn.ts`), and the completion check scores the PRD against it (`supabase/functions/_shared/prd/check.ts`). The test still calls two older helpers in `supabase/functions/_shared/scope.ts`, `scopeSourceForPrd` and `scopeReferenceForScorer`, that no product code uses.
> 
> **Done when:**
> 
> - The test opens a PRD after a confirmed planning chat. It proves that the PRD chat and the completion check both receive that same confirmed revision.
> - AT-004.52 is green, and its pending entry is gone from `tests/at/expected/req-004.json`.
> - The two unused helpers are removed, or a reason to keep them is written down.
> 
> **Checked on:** main at `7e42adee`

Acceptance tests: AT-004.52, today in tests/at/suites/req-004/g-scope-output.test.ts

> - **AT-004.52 (P0)** — Given a completed Discovery, When PRD authoring and the completion scorer run [cross: REQ-036], Then the confirmed Discovery document is the source supplied to PRD authoring AND the reference the scorer compares the PRD against. [d94: the need contract, not a technical scope] [cx r2: covers "scope contract = PRD source + scorer gate reference", not just downstream lineage]

## Read on main at d533fd5f, before the build
- `prd_records.discovery_revision` holds the confirmed revision. `prd_turn_open` (20261024220000) and
  `prd_check_source` (20261024200000) both join `brief_revisions` on it.
- `runPrdTurn` puts that document in the chat prompt. `runCompletionCheck` puts it in the check prompt.
- tests/at/suites/req-004/n-prd-freeze.test.ts already confirms a brief, matches a volunteer, and opens the PRD
  on the real database without GitHub.
- PRD_MODEL is not set on this machine, so the test gives both functions a recording model. The SQL and the
  shipped functions stay real.

## The ask
Run this item in poteto-mode and open one pull request from this branch. In the pull request, name no item id
except this branch's own, and put `Closes #581` alone on its line. Then close the item as the Closing section says.

## Closing
1. Merge without asking when CI is green on the exact head, every review finding is fixed or answered, and no
   question or usability hint to the founder is open. Squash merge. Delete no branch and no worktree.
2. Invoke `/controller done 581`.

## The evidence bar
- `bun run at:verify req-004 --tier loop --expect` and the same at `--tier integration` on the final head, with
  exit codes, counts and timestamps in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
