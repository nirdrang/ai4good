# Brief for AI4DEV-286 (scrub small fixes)

Chain: AI4DEV-286 (scrub small fixes), standalone. Extra unit AI4DEV-214 (public card on posting) sits under AI4PM-25 (new request intake) > AI4DEV-119 (intake root) > AI4DEV-122 (submission and audit). Nir approved bundling it into this one pull request on the board scrub card, 2026-12-09 ("All recommendations").
Branch: claude/project-thread-jdjl83 (cloud thread branch; it carries no item id, so the PR body carries the one line `Closes AI4DEV-286`, and `/controller done` closes the units by hand from the merge commit)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-003:
> - Before submission the admin sees the exact public card and confirms it holds no personal details. An email address, a phone number, or a street address in the title or description blocks submission until it is removed; text that looks like a person's name gives a warning and does not block (screen design 2026-11-27).
> - **On submission the intake is public** as the project's intake card (REQ-005.5, REQ-011): title, problem description, urgency, NGO name, state "Intake", and posted date. The form says plainly, before submission, that the description will be public and must not contain names, health details, or other personal details of beneficiaries.
Plus Nir's 2026-12-04 ruling: screens say "planning chat" instead of "Discovery" (screen text only; code identifiers, DB, edge functions keep the old names).
Item text: Nir picked "All recommendations" on the board scrub card on 2026-12-09, which asked for one small-fix pull request. This parent holds the small defects the scrub found, as units of one parent run. A container: it closes when its children close.
Acceptance tests: see units.

## Units

### Unit 1: AI4DEV-289 (ready sentence wording)
Item text: Nir ruled on 2026-12-04 that screens say "planning chat" instead of "Discovery" (screen text only). The server-owned sentence `DISCOVERY_READY_SENTENCE` in `supabase/functions/_shared/discovery-reply.ts` still reads "Discovery is ready for review. I have stopped asking questions." and the NGO sees it in the chat. The intake wiring thread reported a Discovery test failing on it. Done when the sentence uses the planning chat wording and the Discovery tests that read it pass.
Acceptance tests: tests/at/suites/req-004/ (whichever read the sentence; find with grep), design/discovery-ui-contract.md and design canvas copies that quote it.

### Unit 2: AI4DEV-287 (lower-case address)
Item text: The public-text check on the new request form flags "14 Maple Drive" as a street address, but not "We deliver to 14 maple drive every week". The third pattern in `supabase/functions/_shared/personal-details.ts` refuses a match when the next word is lower case, and the first pattern has no "drive", "place" or "square". Reproduced on main f35a954 on 2026-12-09 with `contactsIn` in a bun script. Done when a lower-case address with a following lower-case word is flagged, and the existing cases that must not be flagged still pass.
Acceptance tests: the existing personal-details tests (find with grep) plus a new case for the reproduced sentence.

### Unit 3: AI4DEV-288 (Escape closes both dialogs)
Item text: Reported by the intake screen build thread (2026-12-04), not yet reproduced: when the delete question is open and the Account dialog is opened over it, Escape closes both instead of only the top dialog. Done when Escape closes only the topmost dialog, proved by a screen test.
Acceptance tests: a loop-tier screen test beside tests/at/suites/req-003/. Reproduce first; if it does not reproduce, say so and leave the unit open in "Not done here".

### Unit 4: AI4DEV-290 (file cap 25 vs 10 MB)
Item text: `filePerFileSizeCapMb` in `tests/at/harness/atconfig.ts` is 25, from the 2026-08-07 ruling. The file types and size caps work later set 10 MB per file, and the code (`FILE_MAX_BYTES`) uses 10 MB. Nothing reads the 25 today. AI4DEV-23 (unpinned numbers) repeats the 25 MB figure. Done when the registry says 10 MB with its source, and AI4DEV-23's text matches (the controller edits the board text after merge).
Acceptance tests: harness selftests under tests/at/harness/.

### Unit 5: AI4DEV-277 (cause-label test isolation)
Item text: The cause-label acceptance tests (AT-004.58, .59 and .60) check the whole shared `cause_labels` table. Other tests in the same integration run add labels first, so they fail and `bun run at:verify req-004 --tier integration --expect` exits 1. Done when the three tests check only labels that their own projects write, or run with a table no other test can write to, and the req-004 integration expect run exits 0 without emptying the table by hand. Keep the assertions as strict as they are; isolate the data instead.
Acceptance tests: tests/at/suites/req-004/h-cause-labels.test.ts, integration tier.

### Unit 6 (extra): AI4DEV-214 (public card on posting)
Item text: Before submission, the intake form says plainly that the title and description will be public, and must not contain names, health details, or other personal details of beneficiaries. On submission, the project's intake card is public at once: title, problem description, urgency, NGO name, state "Intake", and posted date. Every reference file stays private. This applies to every NGO, vetted or not. Verify: AT-003.18.
Acceptance tests: tests/at/suites/req-003/g-public-card.test.ts (today an `awaiting(AWAITED.publishFlow)` placeholder). Write the real body against what the intake build and wiring shipped; move AT-003.18 from capability-pending to green in tests/at/expected/req-003.json at the tiers where it passes.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule; it overrides the playbook's preference for narrow pull requests.
Design once for the whole subtree, then build the units in order, one commit group per unit.
At every unit boundary, after the unit's commit is on the branch, open a request_decision card with the labels `Continue`, `Run /compact` and `Fast compact`, stating what the unit landed, its commit, and whether the self-compact-gate plugin is known loaded. Units 1, 2 and 4 are one-line-scale fixes; group them before the first gate.
In the pull request title and body, name no item id except `Closes AI4DEV-286` on its own line, and name each unit by its short label in words.

## Closing (the git part is yours, the board is not)
1. Wait for CI green on the exact head and Nir's "merge". Both.
2. `gh api` squash merge. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-286`.

## The evidence bar
- The verify suites for req-003 (loop) and req-004 (integration) pass on the final head; name each check, exit code, counts, timestamp.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the PR body.

## Environment facts
- Cloud container: integration needs dockerd, `bun run db:start`, `supabase/functions/.env` with the CA lines, and `bunx supabase functions serve --env-file supabase/functions/.env` in the background (see project memory "cloud-build-environment").
- codex and agy are not signed in here; interrogate lanes need Nir's sign-in codes.
- Run the acceptance suite yourself as background shell commands writing to a file.
