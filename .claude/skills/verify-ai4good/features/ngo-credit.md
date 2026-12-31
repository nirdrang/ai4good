# NGO credit (the admin's own credit read)

`ngo-credit` answers what an NGO admin's organisation can give to projects. It takes no
organisation id: the organisation is the caller's first admin membership. It writes nothing.

## How to get to it (user POV)

Settings calls it when it opens. See [credit-screen.md](credit-screen.md).

## Driving it with the HTTP harness

`POST {API}/functions/v1/ngo-credit`, headers `Authorization: Bearer <ngo access_token>` and
`apikey: <ANON_KEY>`, body `{}`.

200 `{ok: true, credit: {donatedMicros, boughtMicros, projects, drafts}}`:

- Amounts are micros of a US dollar; one cent is 10,000.
- `donatedMicros` is donated credit not yet given to a project. `boughtMicros` is 0.
- `projects` holds `{id, title, leftMicros, heldMicros, deleted}` in the order they were created.
  `heldMicros` is credit reserved by an open planning chat reply. `deleted` says that the project
  cannot take more credit.
- A draft is never in `projects`; its title is in `drafts`, or "Untitled draft".
- A declined or deleted project is listed only while it has one cent or more left, so that the
  credit can be moved back.

Refusals: 405 for a method other than POST, 401 without a signed-in caller, 403 `not-an-admin`
when the caller administers no organisation (every volunteer), 502 when the database read fails.

## What proves it

`donatedMicros` equals `org_donation_credit_micros(<org id>)`, and each `leftMicros` equals
`project_fuel_available_micros(<project id>)`, read over `DB_URL`.
