# Resume note, item 553 (charge screen work to credit)

State: built, checked, in review. This branch contains item 611's branch at 15151148 (PR 706, open).

Checks on 2026-12-31, reset local stack
- 07:50Z live selftests `harness/prd- harness/screen-credit harness/project-credit`: 238 of 239 pass. The one failure, `prd-close.selftest.ts` "records each open point on close anyway", fails the same way on main at d49c6ce0: it expects no table named like "board", and the coordinator has two.
- 07:55Z req-007 integration: 31 green, 19 red, as declared. req-001 loop: 41 green, 7 red, as declared.
- typecheck clean; at:selftest 970 pass, 107 skipped.
- Not run: req-036 integration. The thread reset leaves out its GitHub and model settings, and it can act on a real GitHub organisation.
- Mutation: without the screen term in `project_fuel_available_micros`, 7 of 13 screen tests fail.

Reviews: deslop, no change. Comment audit and the Opus adversary through the host. Codex and Gemini through the thread "Run Codex and Gemini reviews"; prompt /mnt/project-files/item-553-review/brief.md.
Shared hold rule: the item 611 thread proposed one function for all holds, `project_credit_held_micros` (its message of 07:49Z). It is built here. I proposed the order 611, 553, then item 752 (credit admissions count all holds), which makes the planning-chat and PRD admissions subtract it. Item 755 (credit screen shows all holds) is then covered here. Its answer is open.
Next: settle findings, pull request, wait for the holds.
Holds: no merge before item 611 merges and Nir answers the platform fee question (coordinator, 2026-12-31T07:08:13Z).
After 611 merges, merge main into this branch.
Not done here: the credit screen says held credit is "for a reply that is being written now", which is not true of a first draft (item 554 makes that visible). A last model request can cost more than what is left of its hold, as in PRD chats.
