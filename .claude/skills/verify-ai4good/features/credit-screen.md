# Wired NGO credit in Settings (desktop and phone)

An NGO admin opens Settings (`account-button`) on `/home`, the request form, the planning chat or
the project page and sees the organisation's credit. They add donated credit to a posted project and move unused credit back.
The root route (`src/routes/__root.tsx`) mounts one `CreditProvider` around every page except
`/sign-in`, on `ngoCreditPort` (`src/lib/ngo-credit-port.ts`). The port calls edge functions only:
`ngo-credit` (read, see [ngo-credit.md](ngo-credit.md)) and `move-project-credit` (move and
settle, see [move-project-credit.md](move-project-credit.md)).

The views:

- Settings: `credit-donated`, `credit-bought`, one `credit-project` for each posted project, and
  `credit-draft-note` for drafts.
- Project credit: `credit-project-left`, the add and `credit-back-tab` tabs, `credit-amount`,
  `credit-quick-amount`, the two amounts after the move, and `credit-move-submit`.
- The result of a move: `credit-moved`. It shows on the project, and also in Settings on another
  screen when the move ends there.

## Prepare and drive

Run the Doctor checks in SKILL.md first. No provider key is needed.

`bun .claude/skills/verify-ai4good/scripts/drive-credit-screen.ts [outDir]` makes two NGOs through
product routes (signup, confirmation, completion, profile, need start and submit). "Credit
Kitchen" has two posted projects and one draft, "Credit Shelter" has one posted project. Donated
credit has no product path, so the operator gives $180 and $40 with
`scripts/pilot-admin.ts credit`; the transcript names it. Then the script starts its own Vite and
runs these steps at 1280 by 900 and again at 390 by 844. It prints one `PASS` line for each step.

1. Sign in, open Settings: $180.00 donated, two projects, the draft note.
2. Add $12.50 to "Volunteer scheduling". The preview reads $12.50 and $167.50, `credit-moved`
   confirms, and the ledger gains one `project_allocation` entry.
3. The browser's Back shows Settings. After a reload the amounts are the same.
4. Add $5 while the browser drops the server's answer. The screen settles the order, shows the
   move as done, and the ledger gains one entry, not two.
5. Hold a $2 add, close Settings, open the draft's request form, then let the answer through.
   Settings there shows the result.
6. Move back, last quick amount (All): $19.50 returns, and `credit-nothing-to-move` shows.
7. Sign out from `/home` and sign in as the other NGO with no page reload. Settings shows $40.00
   and "Bed bookings" only.

## What proves it

The amounts on each screen, the `fuel_ledger_entries` and `project_credit_orders` rows in
`rows.json`, `transcript.json`, and the PNGs in the out dir.

## Gotchas

- After a click that changes the page, wait for an element of the new screen before you open
  Settings. The URL changes before the old screen unmounts, and Settings opened on the old screen
  closes with it.
- The phone pass starts at $180.00 again because the desktop pass moves everything back.
- A deleted project that still holds credit stays in the list so that the credit can move back. Its
  row says "Deleted project" and its page (`credit-deleted`) offers only the move back.
- `credit-bought` is always $0.00: payments are not open.
- The acceptance suite drives the same provider and functions at the integration tier
  (`tests/at/suites/req-007/_credit.ts`, AT-007.47 to .54).
