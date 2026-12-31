# Resume note, item 553 (charge screen work to credit)

State: built, reviewed by Opus and Codex, pull request open. This branch contains item 611's branch at 15151148 (PR 706, open) and main at 4e1f4e32.

Checks on 2026-12-31, reset local stack, merged code
- 08:12Z live selftests `harness/prd- harness/screen-credit harness/project-credit`: 241 of 242 pass. The one failure, `prd-close.selftest.ts` "records each open point on close anyway", fails the same way on main at d49c6ce0: it expects no table named like "board", and the coordinator has two.
- 08:14Z req-007 integration: 31 green, 19 red, as declared. Loop tier: req-001 41 green, 7 red, and req-036 18 green, both as declared.
- typecheck clean; at:selftest 970 pass, 111 skipped.
- Not run: req-036 integration. The thread reset leaves out its GitHub and model settings, and it can act on a real GitHub organisation.

Reviews
- deslop and the comment audit: nothing to remove.
- Codex at 85b4704e: several open requests shared one hold (fixed); a move back under REPEATABLE READ (dropped, nothing runs at that level); the PRD funds card on a closed PRD ignored screen holds and shrank its total (fixed here).
- Opus at ffa900a3: open work still got requests after other work had overrun the credit to zero (fixed). Its stress, crash, price and role probes held.
- Gemini: one run on the final version, through "Run Codex and Gemini reviews".

Shared hold rule: `project_credit_held_micros` here is the one total of all holds, agreed with the item 611 thread. Item 752 (credit admissions count all holds) will not ship, because the three kinds of work never hold credit at the same time.
Item 755 (credit screen shows all holds) is done here. The pull request guard allows one closing line on a thread branch, so `/controller done 553` closes 755 from the merge commit, with a comment.

Next: CI green, settle Gemini, wait for the holds. After 611 merges, merge main into this branch and rerun the checks.
Holds: no merge before item 611 merges and Nir answers the platform fee question (coordinator, 2026-12-31T07:08:13Z).
Not done here: the credit screen says held credit is "for a reply that is being written now", which is not true of a first draft (item 554 makes that visible). A last model request can cost more than what is left of its hold, as in PRD chats.
