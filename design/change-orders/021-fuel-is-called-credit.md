# Change order 021: Fuel is called credit

Date: 2026-12-26. Decision d119.

## Founder ruling, in the founder's words

The coordinator asked: "From now on 'fuel' is 'credit', with no fuel icon. The live app, the requirements and the board still say 'fuel' in many places. Should I start a thread that renames them all?" The founder answered: "Yes".

## What this means

- The money a project spends on AI work is called credit, in every place a person reads it. The word fuel is not used, and no fuel icon is shown.
- The meaning does not change. Only the word changes.

## What changes, and where

- The requirement text: the pure sections, the assembled PRD, the requirement isolates, the acceptance files and the roadmap. The PRD assembly gate now refuses the word fuel.
- The screen rules in `ui-ux-instructions.md` and the planning chat contract.
- The words a person can see in the app: the daily-limit refusal says "add project credit to continue now", and the sign-up authority statement says "non-refundable AI credit purchases". The planning chat screens already said credit.
- The sample-data shell: its project credit page.

## What does not change

- Names inside the code and the database, such as `fuel_ledger_entries`, `matched_pending_fuel`, the `fuel` billing value and test ids. A person does not see them.
- Records of past work: item briefs, earlier change orders, decisions and review reports keep the word as it was written.
