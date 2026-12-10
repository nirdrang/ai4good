# Account status (read)

The signed-in caller's own account, in one call. The sign-in screen reads it after every
session change to decide the step: confirmed or not, which type, finished or not, and who to
show as signed in. It is a read: it does not run the write pipeline.

## Sub-features

- 405 `{ok: false, reason}` for a method other than POST. 401 when no caller resolves from the
  bearer. 401 also when the auth user no longer exists (the database function returns null).
- 200 `{ok: true, email, emailConfirmed, type, finished, name, organizationId,
  organizationName, github}`.
  - `type` is the account row's type, else the sign-up choice in user metadata
    (`account_type`), else null. `finished` is true only when an `accounts` row exists.
  - `name` is the GitHub `full_name` or `name` for a non-NGO account, else the latest
    acknowledgment's signer name, else the metadata `full_name` or `name`.
  - `organizationId` and `organizationName` are the caller's first membership by organisation
    name, or null.
  - `github` is null without a linked identity. Otherwise `{handle, languages, repositories,
    contributions}`. A volunteer profile row gives the stored languages and count. A bare
    linked identity gives the handle and the stub stats for it. `contributions` is 0.
- The database function `public.account_status(uuid)` is `security definer` and executable by
  `service_role` only.

## How to get to it (user POV)

The `/sign-in` screen calls it; see [sign-in-screen.md](sign-in-screen.md).

## Driving it with the HTTP harness

Sign up, confirm and sign in as in email-signup-and-confirmation.md. Then
`POST {API}/functions/v1/account-status` with `Authorization: Bearer <access_token>`,
`apikey: <ANON_KEY>` and body `{}`.

- Right after confirmation: `emailConfirmed: true`, `finished: false`, `type` from metadata,
  `organizationId: null`.
- After NGO completion: `finished: true`, `type: "ngo"`, the organisation id and name, `name` the
  signer's name.
- With no bearer: 401.

## What proves it

The three answers above for one user, read in order, matching the rows in `accounts`,
`org_memberships` and `acknowledgments`.

## Gotchas

- An unconfirmed user can still call it with a session from a password grant only after
  confirmation is off; with confirmations ON there is no session, so `emailConfirmed: false`
  appears only for an OAuth or admin-created user.
