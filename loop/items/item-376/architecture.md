# Architecture: item 376 (NGO credit screen wiring)

Goal: an NGO admin sees the real donated credit in Settings and moves it to and from projects. The screen components, their port type and `tests/at/suites/req-007/i-credit-screen.test.ts` stay byte for byte as they are.

## Data shape

One new table, `public.project_credit_orders`: `account_id`, `order_id`, `entry_id` (null, references `fuel_ledger_entries`), `created_at`, primary key `(account_id, order_id)`. A row is the final outcome of one order. `entry_id` is the ledger entry the order made; null means that the order moved nothing and never will. No client role can reach the table.

The primary key is the lock. The first request that names an order inserts its row, and a second request waits on that insert until the first transaction ends. It then reads the outcome. No organisation lock is needed to settle an order, so `settle` does not need to know the project.

Rejected: an order id column on the ledger plus a table of ended orders. Two places then say whether an order moved credit, and `settle` must find the organisation to lock it.

## SQL (one migration)

- `ngo_credit(p_account_id) returns jsonb`, stable, definer, service role only. The organisation is the caller's first admin membership (`created_at`, then id), the one that `/home` shows. Null when there is none. Answer: `donatedMicros` (`org_donation_credit_micros`), `boughtMicros` (0: nothing can be bought in the pilot), `projects` (`id`, `title`, `leftMicros` from `project_fuel_available_micros`, `heldMicros` = open `fuel` turns' `reserved_micros`, as `allocate_project_credit` counts them) and `drafts` (titles, "Untitled draft" when blank). Oldest project first, then id.
- Which projects: posted ones. A declined or deleted project is listed only while it has a whole cent or more, so that its credit is never out of reach.
- `move_project_credit(p_account_id, p_order_id, p_project_id, p_amount_micros) returns jsonb` `{moved, credit}`, volatile, definer, service role only. It calls `assert_account_active`, inserts the order row `on conflict do nothing`, and only when it inserted the row and a project is named calls `allocate_project_credit` and stores the entry id. The refusals `insufficient-donation-credit`, `insufficient-project-credit` and `project-not-posted` are outcomes: the row stays with a null entry. Every other error is raised, so the transaction leaves no row. `moved` is `entry_id is not null`, read from the row. A call with a null project settles the order.
- `allocate_project_credit` stays the only code that moves credit.

## Edge functions

- `ngo-credit`: a read like `my-organizations`. 401 without a caller; 403 when `ngo_credit` is null.
- `move-project-credit`: a row of `WRITE_ROUTES` (`admits: ['ngo']`), decided in `_shared/project-credit.ts`. Body `{action: "move", orderId, projectId, direction: "add" | "back", cents}` or `{action: "settle", orderId}`. Unknown keys, a bad uuid, or cents that are not a positive safe integer are 400 `invalid-request`. The bound on cents must keep the micros a safe integer.

## Browser

`src/lib/ngo-credit-port.ts` returns a `CreditPort`. It parses each answer; anything that is not a 200 with a well-formed body rejects, which the screen reads as a lost answer and settles.

`CreditProvider` stands in `RootComponent` (`src/routes/__root.tsx`), so a result survives a change of screen. It is not mounted on `/sign-in`: each account change goes through that page, so one account's amounts never show to the next. Read the active match, not the location, so that the old screen does not remount during the change.

## Tests at the integration tier

Only `_credit.ts` and new support files in the suite change; `tests/at/harness/` does not. `withCredit` seeds the real database from `CREDIT_GIVEN[scenario].credit` and opens `/home` (or the planning chat) of the real app with a stored session. A relay server in the suite stands between the app and the stack, and passes everything on. It causes what the scenario names, with real effects:

- refused: sends the real server an amount that is too big, so the refusal is real.
- other-moves-first, changed: a real `allocate_project_credit` before the request goes on.
- reply-starts-first: a real open `fuel` turn.
- applied-answer-lost: the server answers, the browser gets a cut-off response.
- lost-before-applied: the browser gets a cut-off response, and the request reaches the server just before the next move goes on.
- failed read, late read, failed settle: a cut-off or held response.

The two sample values with no real counterpart are the sample project ids (`data-testkey`, mapped from the seeded project's uuid) and the bought credit (no ledger entry can hold it, so the relay writes the scenario's value into the answer).

A selftest-style check of the order rules (repeat, settle before a late move, concurrent move and settle, foreign account) runs against the real functions.
