# Move project credit (add, move back, settle)

`move-project-credit` moves donated credit between an NGO's organisation and one of its posted
projects. The caller names each move with its own order id, so the same request sent twice moves
the credit once.

## How to get to it (user POV)

The Add and Move back buttons in Settings. See [credit-screen.md](credit-screen.md).

## Driving it with the HTTP harness

`POST {API}/functions/v1/move-project-credit`, headers `Authorization: Bearer <ngo access_token>`
and `apikey: <ANON_KEY>`. Two bodies, and no other keys:

- `{"action": "move", "orderId": "<uuid>", "projectId": "<uuid>", "direction": "add" | "back",
  "cents": <whole number above 0>}`
- `{"action": "settle", "orderId": "<uuid>"}` asks for the final outcome of an order whose answer
  was lost. An order the server has not seen is closed: a late move with that id moves nothing.

Both answer 200 `{ok: true, moved, credit}`. `credit` has the shape in
[ngo-credit.md](ngo-credit.md). `moved: false` means that the order moved nothing and never will:
too little credit, or the project is not posted.

The write gate runs first (see [README.md](README.md)); the route admits NGO accounts only. Then:

- 400 `invalid-request` for a wrong action, an extra key, an id that is not a uuid, a wrong
  direction, or `cents` that is not a whole number above 0.
- 409 `not-an-admin` and 409 `no-such-project` from the database, for a move. These save no order.

A settle from an NGO account that administers no organisation answers 200 with `moved: false` and
`credit: null`. A declined project can still take credit; a deleted one or a draft cannot.

Sequence with $180 donated: add 1250 cents → `moved: true`, project 12,500,000 micros. The same
body again → the same answer and still one ledger entry. Settle a new id → `moved: false`. Then
move with that id → `moved: false` and no entry.

## What proves it

One `project_allocation` row in `fuel_ledger_entries` for each order that moved, negative for
`back`, and one `project_credit_orders` row for each order, with `entry_id` null when nothing
moved. The order rules also run live in `tests/at/harness/project-credit.selftest.ts`.
