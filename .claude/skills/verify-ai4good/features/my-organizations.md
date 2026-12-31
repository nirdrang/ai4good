# My organisations (the caller's own organisations read)

A signed-in caller reads who they are and every organisation they hold a seat in, with each
organisation's profile, vetting state and projects. The organisation home screen (`/home`) loads
from this one read, so a returning NGO admin lands on Your projects.

## Sub-features

- 200 `{ok: true, person: {name, email}, organizations: [...]}`. Each organisation is
  `{id, name, role, mission, country, website, logo, vetted, projects}`, in the order the
  memberships were created. `mission`, `country`, `website` and `logo` are `null` until the
  profile is written. `vetted` is `false` without an `org_vetting` row.
- `projects` holds the organisation's not deleted needs, oldest first:
  `{id, title, stage, savedAt, submittedAt, finishedAt, briefPublished, match,
  declinedAt, reason, nextStep, waitingQuestions}`. `stage` is `draft` (need still a draft), `declined` (a
  `discovery_declines` row), `matched` (an assigned volunteer or a `prd_records` row), `brief-ready`
  (the latest brief revision is confirmed), otherwise `discovery`. `waitingQuestions` counts the
  latest brief revision's questions whose topic is not agreed.
- `match` is `null` without a match, otherwise `{volunteer, volunteerGithub, work, waiting}`: the
  name and the GitHub handle of the public project page, each can be `null`. `work` is `not-started`,
  `brief-changed` (the latest brief revision is not confirmed and the requirements are not
  started), `writing` (the requirements are open) or `screens` (they are closed). `waiting` counts
  the volunteer's questions that wait for the NGO.
- `person.name` is the signer name of the account's latest acknowledgment, then the auth
  user's `full_name` or `name` metadata, then the part of the email before `@`.
- A caller with no membership (a volunteer, or a confirmed user who never finished sign-up)
  gets `organizations: []`.
- The read runs as the service role through the definer `my_organizations(account)`, granted to
  `service_role` only (migration `20261211120000_org_home.sql`).

## How to get to it (user POV)

Sign in as an NGO admin; `/home` calls it on every load and after every write
(`src/lib/org-home-port.ts`).

## Driving it with the HTTP harness

`POST {API}/functions/v1/my-organizations`, headers `Authorization: Bearer <access_token>` and
`apikey: <ANON_KEY>`, body `{}`. The function reads no body field.

Refusals, all `{ok: false, reason}` with no `kind`:

- 401 without a bearer, or a bearer Auth does not accept (the gateway runs `verify_jwt = true`
  first, then the function's own caller check).
- 401 when the token names an auth user that no longer exists (`my_organizations` returns
  `null`).
- 405 for a method other than POST (OPTIONS answers 204 for CORS).
- 502 `my-organizations could not complete the request: ...` when the database call fails.

## What proves it

The answer before and after `set-organization-profile` (mission, country and logo appear),
`project-need` `start` and `submit` (a `draft` project, then `discovery`), and
`set-organization-vetting` (`vetted` turns `true`). `scripts/drive-org-home-screen.ts` proves the
same states through the screen.
