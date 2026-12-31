# Public project list (token-free read)

Anyone reads the list of public project cards, newest first. A signed-in caller also learns
which cards belong to their own organisations.

## Sub-features

- 200 `{ok: true, cards: [{id, title, description, urgency, orgName, state, postedAt, mine}]}`.
  `state` is `intake` for a submitted need and `open` for a project with no need row.
  `postedAt` is the submission time for an intake and the creation time for an open project.
  `urgency` is null for an open project.
- Drafts and soft-deleted projects never appear. Nor does a request ai4good has declined (a row in
  `discovery_declines`), matched or not.
- `mine` is true only when a valid bearer names a member of the card's organisation. Without a
  bearer, or with an expired one, every card says `mine: false`.
- `verify_jwt = false`. The read runs as the service role through the definer
  `public_project_cards(account)`, granted to `service_role` only.

## Driving it with the HTTP harness

`POST {API}/functions/v1/public-projects`, header `apikey: <ANON_KEY>`, body `{}`, with or
without `Authorization: Bearer <access_token>`.

## What proves it

The list before and after a `project-need` `submit` (the card appears first) and a `delete`
(it leaves), before and after a decline (it leaves), and the same list read with and without the owner's bearer (`mine` flips).
