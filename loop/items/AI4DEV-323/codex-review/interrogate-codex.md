I found four reproducible issues in the credit boards. Both required checks passed. The seven new acceptance tests are pending, so the checks don’t exercise the boards yet.

### 1. A malformed amount moves $5.00

In [Main.dc.html](/home/user/reviews/323-int/codex/design/canvas/ngo-credit/project/Main.dc.html:156), the parser strips a leading comma before validating the amount. I entered `,005` and pressed Enter. The board moved credit without a second confirmation.

**Command** `node review.cjs`

```text
,005  $5.00 added to Volunteer scheduling. credit-amount
```

**Expected** — Show an amount error, keep focus in the field, and move $0.00. AT-007.50 covers invalid amounts and valid thousands separators but misses malformed grouping.

### 2. “All” can request more than the ledger allows or leave credit behind

I ran the [board’s amount logic](/home/user/reviews/323-int/codex/design/canvas/ngo-credit/project/Main.dc.html:169) with two fractional-cent balances. The probe converts the displayed “All” amount back through the board’s parser and compares it with the ledger balance.

**Command** `node extra.cjs`

```text
4996000 $5.00 All $5.00 typed All minus balance (micros) 4000
4994000 $4.99 All $4.99 typed All minus balance (micros) -4000
```

**Expected** — Both differences should be `0`. With $4.996 available, the [ledger’s balance check](/home/user/reviews/323-int/codex/supabase/migrations/20261219070000_pilot_fuel_credit.sql:141) rejects $5.00. With $4.994 available, moving $4.99 leaves $0.004 behind. REQ-006 requires fractional cents to survive settlement, and AT-007.49 requires “All” to move the full unheld balance. The probe ran the board code with injected balances. I checked the SQL condition directly.

### 3. Returning to Settings loses the source project from the receipt

I moved all available credit back while a reply held $0.60, then pressed Back during the move. The [success message](/home/user/reviews/323-int/codex/design/canvas/ngo-credit/project/Main.dc.html:189) dropped the project name.

**Command** `node review.cjs`

```text
running Moving credit back from Volunteer scheduling…
receipt $4.40 moved back to your donated credit.
```

**Expected** — `$4.40 moved back from Volunteer scheduling to your donated credit.` AT-007.48 requires the receipt to name the amount and project. AT-007.49 and AT-007.51 omit that check when moving back and returning to Settings.

### 4. Tab leaves the Settings dialog after Submit

I opened a project on the phone board and pressed Tab repeatedly. Focus reached the document body before returning to Back.

**Command** `node keyboard.cjs`

```text
opened H1
credit-add-tab
credit-back-tab
credit-amount
credit-quick-amount
credit-quick-amount
credit-quick-amount
credit-move-submit
BODY
credit-back
credit-add-tab
```

**Expected** — `credit-back` immediately after `credit-move-submit`. AT-007.53 requires focus to stay inside the dialog.

### Verification

- `bun run at:check req-007` printed `RESULT: 50 P0 ids in bijection`.
- `bun run at:verify req-007 --tier loop --expect` printed `50 P0: 22 green, 28 red, 0 missing` and matched the expected results exactly.
- The three copies of the new credit paragraph were identical. The diff preserved the earlier requirement text and showed no changes under `src/` or `supabase/`.

The checkout was detached at the requested commit. I used the existing worktree and left the repros there. The [command log and outputs](/home/user/reviews/323-int/codex/review-log.txt) includes the inspection commands, checks, board server, and repros. The scripts are [review.cjs](/home/user/reviews/323-int/codex/review.cjs), [extra.cjs](/home/user/reviews/323-int/codex/extra.cjs), and [keyboard.cjs](/home/user/reviews/323-int/codex/keyboard.cjs).