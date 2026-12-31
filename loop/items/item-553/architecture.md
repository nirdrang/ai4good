# Item 553 architecture: screen work spends project credit

## Data shape
One piece of paid screen work is one row. Each model request in it is one row.

`screen_work`
- `id`, `project_id`, `kind` (`first-draft`, `volunteer-chat`, `ngo-chat`), `request_id`, `created_at`
- frozen when the work starts: `model`, `rate_version`, `fee_basis_points`, `hold_usd`
- `ended_at` and `estimated_usd`, both null while the work is open, both set when it ends
- unique `(project_id, request_id)`

`screen_work_requests`
- `event_id` (primary key), `work_id`, `created_at`
- `provider_usd`, `fee_usd`, `rate_card`, four token counts and `settled_at`: all null while the request is pending, all set once it is settled

The settled request row is the ledger entry, so no second table can drift from it. The fee stays in its own column. Rates, the fee setting and the size of the hold come from the PRD money tables.

## Functions
| Function | What it does |
|---|---|
| `screen_work_start(project, kind, request_id, model)` | Locks the project's `prd_records` row. Needs a closed PRD and a project that is not deleted. Refuses with detail `funds` when the credit minus everything held is less than the hold. A repeat of the same request returns the same work and holds nothing more. |
| `screen_work_call(work, event_id)` returns boolean | Asks to make one model request. True at most once per event id, and only while the work is open, has spent less than its hold and has no other request pending. Without that last rule, several open requests could share one hold. It also refuses when the project credit is at or below zero, because other work can cost more than its own hold. It records the request as pending. |
| `screen_work_settle(work, event_id, usage)` | Charges the tokens of a request that `screen_work_call` allowed, once. Ignored after the work has ended, because the end already charged an estimate. |
| `screen_work_end(work)` | Ends the work once and frees the rest of the hold. If a request is still pending, it charges what is left of the hold as an estimate. |

Start, settle and end return the same record: `workId`, `kind`, `state`, `holdMicros`, `spentMicros`.

Internal: `screen_work_spend(work)`, `screen_project_spend(project)`, `screen_project_held(project)`, and `project_credit_held_micros(project)`, which adds the open planning-chat holds, the PRD holds and the screen holds. It reads the PRD reservations itself and not `prd_funds`, because `prd_funds` also counts the screen holds.

`prd_request_price(...)` is taken out of `prd_settle_event`, so the price of a request is written once for PRD and screens. It takes the rate card from `prd_rate_card`, so a new price version needs no change here.

## One balance
- `project_fuel_available_micros` gets one more term: minus `screen_project_spend`.
- `allocate_project_credit` checks a move back against `project_credit_held_micros`. Nothing else in it changes.
- `ngo_credit`, which feeds the NGO credit screen, shows `project_credit_held_micros` as held. It counted planning-chat holds only, so it offered credit that a move back would then refuse.
- Start, call, settle and end lock `prd_records` first, as PRD turns and credit moves do. So a move back never reads a balance from before a charge and a hold from after it.
- `prd_funds` counts screen spend as settled and screen holds as pending, so the funds card on a closed PRD keeps the same total. PRD admission needs nothing more: screen work needs a closed PRD, and a closed PRD takes no turn and never reopens.

## What the caller owns
Item 554 (screens and first drafts) and the screen chats call this layer.
- They check who may act.
- They call `screen_work_end` for work that crashed, as the PRD catch-up does. Until then the hold stays.
- They settle a request that the provider refused outright with zero tokens. Otherwise the end charges the estimate.
- A retry after a failure uses a new request id. A finished screen keeps its old one, so it is not charged again.

## Rejected shapes
- **Rows in `fuel_ledger_entries`.** Item 611 rejected this for PRD turns: two ledgers that can drift, and a foreign key that points at planning-chat turns.
- **Make the PRD reservation and ledger tables serve both.** Their key is a PRD turn, and a closed PRD has no turns. It would change every PRD money function while item 611 is still open on the same code.
