# Resume note, item 553 (charge screen work to credit)

State: built, reviewed by Opus, Codex and Gemini, every finding settled. PR 782 is open. Main at 2ff1b969 is merged in (11:50Z), and the migration moved to version 20261231160000, after main's newest. This branch contains item 611's work (PR 706, open) as it was at da386ef1, with its migration renamed to 20261231130500 as there.

Checks on 2026-12-31, reset local stack, merged code
- 11:49Z live selftests `harness/prd- harness/screen-credit harness/project-credit`: 244 of 245 pass. The one failure, `prd-close.selftest.ts` "records each open point on close anyway", fails the same way on main at d49c6ce0: it expects no table named like "board", and the coordinator has two.
- 11:29Z req-007 integration, before the last merge of main (build stages only): 32 green, 19 red, as declared. Loop tier: req-001 42 green, 6 red, and req-036 18 green, both as declared.
- typecheck clean; at:selftest 970 pass, 114 skipped.
- Not run: req-036 integration. The thread reset leaves out its GitHub and model settings, and it can act on a real GitHub organisation.

Reviews
- deslop and the comment audit: nothing to remove.
- Codex at 85b4704e: several open requests shared one hold (fixed); a move back under REPEATABLE READ (dropped, nothing runs at that level); the PRD funds card on a closed PRD ignored screen holds and shrank its total (fixed here).
- Opus at ffa900a3: open work still got requests after other work had overrun the credit to zero (fixed). Its stress, crash, price and role probes held.
- Gemini at a6a8ab4a, the final code: no findings. It names one older oddity on main: `prd_usage_count` answers a count written as `1.0` with a database type error, not `invalid-request`. JavaScript writes whole numbers without the `.0`, so our callers do not send it.

Shared hold rule: `project_credit_held_micros` here is the one total of all holds, agreed with the item 611 thread. Item 752 (credit admissions count all holds) will not ship, because the three kinds of work never hold credit at the same time.
Item 755 (credit screen shows all holds) is done here. The pull request guard allows one closing line on a thread branch, so `/controller done 553` closes 755 from the merge commit, with a comment.

Main broke this branch once with no Git conflict and green CI: it had replaced `prd_settle_event` and `ngo_credit`, added new price names, and used the same migration version. Git and CI cannot see that, because CI does not run the live selftests.
If PR 706 renames its migration again, `git mv` this branch's copy too: Git keeps both files without a conflict.
Next, when PR 706 has merged and Nir has answered the fee question: merge main into this branch, then run `python3 loop/items/item-553/compare-bodies.py`. It must exit 0 and show only the intended lines. If a newer migration replaces one of those functions, renumber this one and rebuild the body. Then rerun the checks, live selftests included, wait for CI, read the thread for holds, squash-merge, then `/controller done 553`. The 611 thread says when 706 merges. A no-fee answer needs no change here: both use `prd_money_config`.
Holds: no merge before item 611 merges and Nir answers the platform fee question (coordinator, 2026-12-31T07:08:13Z).
Not done here: the credit screen says held credit is "for a reply that is being written now", which is not true of a first draft (item 554 makes that visible). A last model request can cost more than what is left of its hold, as in PRD chats.
