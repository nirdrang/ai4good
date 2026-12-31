# Item 611 architecture: PRD chats spend project credit

## Data shape
- Project credit stays one derived number: `project_fuel_available_micros(project)`.
  Today it is `sum(project_allocation) + sum(reply_spend)` over `fuel_ledger_entries`.
  After this item it also subtracts the PRD charged spend of the project.
- PRD charged spend is owned only by `prd_ledger_entries`: components `provider`, `fee`, and
  `adjustment` rows whose `source_key` starts with `estimate:`. This is the same filter
  `prd_turn_spend` and `prd_funds` already use. Overrun adjustments are a report of spend
  already counted in `provider` and `fee`, so they are not subtracted again.
- One new SQL function, `prd_project_spend(project) returns numeric` (dollars, as the PRD ledger
  stores them), is the one place that filter lives for a whole project. `prd_funds` and
  `project_fuel_available_micros` both call it.
- `prd_funds(project)`:
  - credited (the `allocationMicros` field) = project credit available + PRD settled spend, in
    dollars, which is what the PRD phase had to spend.
  - settled = PRD settled spend; held = unreleased PRD reservations minus their spend (unchanged).
  - available = credited - settled - held, which equals project credit available - PRD held.
  - band and `replyFunded` rules are unchanged.
- `prd_fund_credits` and `prd_fund_credit` are dropped. No caller remains.
- `allocate_project_credit` is replaced with the same body plus two changes:
  - moving credit back also respects unreleased PRD holds (the same amount `prd_funds` calls
    held), next to the open planning-chat holds it already respects;
  - after the ledger insert it bumps `prd_records.snapshot_sequence` for the project, so an open
    PRD workspace sees a top-up (this is what `prd_fund_credit` did).

## Fee
The fee rate stays the one setting `prd_money_config` key `fee-basis-points`, today 1000
(10%, placeholder). Fee rows are part of PRD charged spend, so whatever that setting holds comes
off the project credit. If Nir rules "no fee", the change is one line in a new migration:
`update public.prd_money_config set value = 0 where key = 'fee-basis-points';`
The tests read the rate from the setting and never hard-code it.

## Rejected shape
Writing a copy of each PRD charge into `fuel_ledger_entries` under a new kind. Every charge
would live in two ledgers that can drift; it needs a new enum value that the same migration
cannot use, and a change to the turn foreign key, which points at planning-chat turns.
