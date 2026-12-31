# Resume note, item 553 (charge screen work to credit)

State: built, reviewed by Opus, Codex (twice) and Gemini, every finding settled. PR 782 is open. PR 706 merged as 3e96cdb1, and main with it is merged in here. The platform fee is 0 in the pilot (`fee-basis-points`, set by 706's migration), so screen work charges cost only.

Checks on 2026-12-31, reset local stack, merged code
- 13:22Z live selftests `harness/prd- harness/screen-credit harness/project-credit`: 244 of 245 pass. The one failure, `prd-close.selftest.ts` "records each open point on close anyway", fails the same way on main at d49c6ce0: it expects no table named like "board", and the coordinator has two.
- 13:33Z req-007 integration: 32 green, 19 red, as declared. Loop tier: req-001 42 green, 6 red, and req-036 18 green, both as declared.
- If every request answers 502 or 503 after a container restart, run `bun run db:stop && bun run db:start`: the gateway keeps an old address, or the edge functions did not start.
- typecheck clean; at:selftest 992 pass, 119 skipped.
- Not run: req-036 integration. The thread reset leaves out its GitHub and model settings, and it can act on a real GitHub organisation.

Reviews
- deslop and the comment audit: nothing to remove.
- Codex at 85b4704e: several open requests shared one hold (fixed); a move back under REPEATABLE READ (dropped, nothing runs at that level); the PRD funds card on a closed PRD ignored screen holds and shrank its total (fixed here).
- Opus at ffa900a3: open work still got requests after other work had overrun the credit to zero (fixed). Its stress, crash, price and role probes held.
- Codex at ca6be0dd, the rebuild on main's newer functions: no findings.
- Gemini at a6a8ab4a: no findings. It names one older oddity on main: `prd_usage_count` answers a count written as `1.0` with a database type error, not `invalid-request`. JavaScript writes whole numbers without the `.0`, so our callers do not send it.

Shared hold rule: `project_credit_held_micros` here is the one total of all holds, agreed with the item 611 thread. Item 752 (credit admissions count all holds) will not ship, because the three kinds of work never hold credit at the same time.
Item 755 (credit screen shows all holds) is done here. The pull request guard allows one closing line on a thread branch, so `/controller done 553` closes 755 from the merge commit, with a comment.

Main broke this branch once with no Git conflict and green CI: it had replaced `prd_settle_event` and `ngo_credit`, added new price names, and used the same migration version. Git and CI cannot see that, because CI does not run the live selftests.
Next: CI green on the exact head, read the thread for holds, squash-merge, then `/controller done 553`. If main moves first, merge it and run `python3 loop/items/item-553/compare-bodies.py`: it must exit 0 and show only the intended lines.
Not done here: the credit screen says held credit is "for a reply that is being written now", which is not true of a first draft (item 554 makes that visible). A last model request can cost more than what is left of its hold, as in PRD chats.
