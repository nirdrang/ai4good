# Resume note for item 861 (PRD test uses a removed database function)

- Built in 027b631d: AT-004.52 no longer calls `prd_fund_credit`; `invite` in n-prd-freeze.test.ts gives $5 with `creditProject` from tests/at/harness/prd-credit.ts, which uses the product functions. One test file changes.
- Before the change, on the running stack: "function public.prd_fund_credit(uuid, numeric, unknown) does not exist". After it, AT-004.52 and AT-004.74 pass.
- `bun run at:verify req-004 --tier integration --expect` on 027b631d, 2026-12-31 17:07Z: exit 0, 49 green and 20 red, as declared. Typecheck clean. deslop: nothing to remove.
- Reviews done on 027b631d: comment audit nothing to remove, Claude no findings, Codex no findings. Gemini is a dropout, no allowance until 2 January.
- Outside this change: AT-004.74 failed in 2 of 6 runs of the Claude lane, both before the test reaches `invite`: a 502 on sign-up after a reset, and `sample-data-agreement-needed` where the test expects `finished`.
- Reports and logs: /mnt/project-files/prd-test-credit-861/ (prompt, codex.md, claude.md).
- Next: checks on the pull request, merge under the brief's Closing section, `/controller done 861`.
