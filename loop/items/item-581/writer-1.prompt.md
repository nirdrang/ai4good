Read /root/.claude/plugins/cache/open-pstack/pstack/1.23.0/skills/poteto-mode/worker.md before anything else.

Goal: board item 581. Test AT-004.52 must prove that the PRD chat and the completion check both receive the exact planning chat document the NGO confirmed. Two unused helpers go away. Read /home/user/ai4good/loop/items/item-581/brief.md and /home/user/ai4good/CLAUDE.md first.

You may write in /home/user/ai4good, on the branch that is checked out. Do not commit, push, change branches, touch the board, or start other agents. Do not reset or change the database.

## What to change
1. `supabase/functions/_shared/scope.ts`: delete `scopeSourceForPrd`, `scopeReferenceForScorer`, `resolveScopeContract`, `ScopeContractRef`, `ScopeContractResult`. Nothing else in the file.
2. `tests/at/suites/req-004/g-scope-output.test.ts`: delete the old AT-004.52 test, its helpers and the imports that become unused. AT-004.24 stays as it is.
3. `tests/at/suites/req-004/n-prd-freeze.test.ts`: add the new AT-004.52 here, because its `invite`, `edit`, `finish`, `agreeKeyTopics` and `planRevision` helpers already do the set-up. Reuse them. Do not copy them.
4. `tests/at/expected/req-004.json`: at both tiers, move AT-004.52 from `red` to `green`.
5. `_pending.ts`: `prdAuthoring` stays only if something still uses it. Give the drill tier `awaiting(AWAITED.prdAuthoring)`, as the drill tier has no declaration in the expected file and AT-004.74 does the same with its own capability.

## The shape of the test
One local helper takes a `SettleDatabase`, a project id, a function that reserves a chat turn and a function that reserves a check turn. It runs the shipped `runPrdTurn` (main chat) and `runCompletionCheck` with `prdRelayDeps` and a recording `MockLanguageModelV4` from `ai/test` for each. It asserts that both runs end with `failure: null` and returns the text that each model received. `tests/at/harness/prd-turn-once.selftest.ts` and `prd-check.selftest.ts` show the calls and the model stream shapes. Pass env `PRD_MODEL_BASE_URL`, `PRD_MODEL` = `gpt-6-luna` (it has a price in the database), `PRD_MODEL_API_KEY`, and a fetch that throws, so nothing leaves the machine. A made-up PRD repo must not be reached.

Loop body: no database exists. Use a small in-memory `SettleDatabase` that hands out one confirmed document built from the shipped brief functions (`testOpening`, `evolveBrief`), with agreed answers, a data tier and a fit. Prove that both models receive the need and each agreed answer, and that the check also receives the data handling and the constraint.

Integration body: real database. `seedDiscoveryScreen(..., 'confirmed-tier-1', ...)` gives a first confirmed revision. Then: the NGO edits the need to a unique sentence, agrees the key topics and finishes, so a second revision is confirmed. Match and accept with `invite`. The NGO edits the need again to another unique sentence and never confirms it. The volunteer opens the plan with `openPlan`. Assert `planRevision` equals the second revision. Reserve the chat turn with `prd_turn_reserve` in `main` with a text intent, run it, then reserve the check with intent `{"kind":"close-check"}` at the current PRD revision (see `tests/at/harness/prd-checks.selftest.ts` line 177 on; `prd_turn_reserve` returns `check`, the `StartedCheck`). The database port is PostgREST with the service role: `serviceRpc` in `tests/at/suites/req-036/_record.ts` already does this; import it if its module has no side effects that break this suite, and say which you chose. Assert that each model received the second need sentence, and neither the first confirmed need nor the unconfirmed one. The opening PRD sections hold no need text, so the need is what tells the revisions apart.

Expected values are literal sentences in the test, not values computed by the code under test. Failure messages follow the file's style. Code carries almost no comments.

## Check before you finish
- `cd /home/user/ai4good && bun run typecheck` and `bun run at:check`
- `bun run at:verify req-004 --tier loop --expect`
- Prove that the loop test can fail: break the need line in `turn.ts` and in `check.ts` in turn, see red, restore each. `git diff` must show no change in those two files at the end.
Do not run the integration tier. The lead does that.

## Result file: /tmp/lead/writer-1.out.md
What you changed, each command with its exit code and counts, the two break results, every choice you made, and anything you could not do.
