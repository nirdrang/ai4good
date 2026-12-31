# Resume note, item 610 (deleted project still offers Add)

- Done: failing tests, then the server half. Migration `20261231130000_ngo_credit_says_deleted.sql` adds `deleted` to each project in the credit answer, and `src/lib/ngo-credit-port.ts` reads it. `tests/at/harness/project-credit.selftest.ts` passes on the local stack.
- Running: the persona vote, in `/mnt/project-files/ux-quorum/610/` (rule.md, key.json, seats, votes). Five Claude seats, three Codex seats.
- Next: build the winning option in `ProjectCreditPage.tsx` and `CreditSections.tsx`, also for a project that is deleted while its page is open; the sample-data scenario `deleted`; the acceptance test; the REQ-006 sentence; the vote in `design/canvas/ngo-credit/review.md`.
