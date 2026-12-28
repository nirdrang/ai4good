# Change order 023: The NGO moves donated credit in Settings

Date: 2026-12-28. Decision d122. Builds on d117 and change order 020.

## Founder ruling, in the founder's words

Change order 020 records the ruling of 2026-12-19: "All project top up is from a single page of the ngo account. There users can buy credit or use the platform donated credits ." It left the design of that page open.

## What this means

- That page is the NGO's Settings. Donated credit, bought credit and each posted project's credit stand there.
- A tap on a project opens its credit page. The NGO adds donated credit or moves unused credit back.
- The screen design run chose the rest: no second confirmation, no minimum, held credit is named, and a draft cannot take credit. The review record is `design/canvas/ngo-credit/review.md`.
- Buying credit is a later piece of work.

## What changes, and where

- REQ-006: a new paragraph, "Pilot credit in Settings".
- AT-REQ-007 section I: AT-007.47 to AT-007.53.
- `design/ui-ux-instructions.md`: the screen's row in the funding batch.

## Known gaps

These sentences describe paid credit, so they change with the work on buying credit.

- REQ-006 still says "v1 top-up is manual — the 20% warning and 0% blocker drive top-up from the project page". The ruling of 2026-12-19 puts top-up on the account page. 
- REQ-006 and AT-006.04 say "Credit is fundable from `draft` onward". Donated credit cannot go into a draft: the ledger refuses it.
- REQ-006 says "Only at completion or cancellation does leftover credit release to the general balance". Unused donated credit can move back at any time (d117).
