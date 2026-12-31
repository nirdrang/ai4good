# Resume note for item 861 (PRD test uses a removed database function)

- Built in 027b631d: AT-004.52 no longer calls `prd_fund_credit`; `invite` in n-prd-freeze.test.ts gives $5 with `creditProject` from tests/at/harness/prd-credit.ts, which uses the product functions. One test file changes.
- Before the change, on the running stack: "function public.prd_fund_credit(uuid, numeric, unknown) does not exist". After it, AT-004.52 and AT-004.74 pass.
- `bun run at:verify req-004 --tier integration --expect` on 027b631d, 2026-12-31 17:07Z: exit 0, 49 green and 20 red, as declared. Typecheck clean. deslop: nothing to remove.
- Reviews: the comment audit and the Claude lane run through the host; the Codex lane runs in the review thread. Gemini is a dropout, no allowance until 2 January.
- Reports and logs: /mnt/project-files/prd-test-credit-861/ (prompt, codex.md, claude.md).
- Next: settle the findings, open the pull request with one `Closes #861` line, merge under the brief's Closing section, `/controller done 861`.
