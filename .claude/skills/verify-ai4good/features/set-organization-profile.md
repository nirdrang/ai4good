# Set organization profile (name, mission and country required; website and logo optional)

An NGO admin fills in the organization's profile: name, mission, country, website and logo.
Signup created the organization with a name only; this is the first completion and every later
edit, from the profile form on `/home` (see org-home-screen.md). Name, mission and country are
required; website and logo are optional. The five fields travel in one request and one
database write, so a refused request changes nothing. An absent, `null` or blank website or
logo is stored as `null`, which clears an earlier value. It overlaps `update-organization` on
`name` on purpose (`write-routes.ts` lists both routes). The rename stays a one-field action;
the profile is the five-field door. See update-organization.md.

## Sub-features

- Admin caller writes the profile; the 200 body echoes the trimmed values, with `null` for an
  omitted website or logo.
- A missing or blank name, mission or country refuses the whole request, and the row keeps
  every old value. `name` refuses as `invalid-name`; `mission` and `country` as
  `invalid-request`, each naming its field.
- Limits: the name has at most 120 characters and the mission at most 600 (counted as
  graphemes), refused as `invalid-name` and `invalid-request`.
- `website` and `logo`, when present, are strings (a number refuses `invalid-request`). The
  logo is a `data:image/png;base64,...` or `data:image/webp;base64,...` URL whose decoded size
  is under 2 MB; anything else, JPEG included, refuses `invalid-request`. The browser converts
  a chosen PNG, JPEG or WebP file to one of these before it saves.
- A caller with no membership in the target organization is refused `not-a-member` (403). A
  `member` seat would be refused `not-an-admin` (403), but no product path writes that role.

## How to get to it (user POV)

A signed-in, completed NGO admin edits the organization profile. The API is the
`set-organization-profile` edge function.

## Driving it with the HTTP harness

`POST {API}/functions/v1/set-organization-profile`, headers `Authorization: Bearer
<access_token>` and `apikey: <ANON_KEY>`, body
`{"organizationId": "<uuid>", "name", "mission", "country", "website"?, "logo"?}`. Name,
mission and country are non-empty strings; website and logo are optional. The shared module
trims each value.

- As the org's admin: expect 200 `{ok: true, organizationId, name, mission, country, website,
  logo}` with the trimmed values.
- With name, mission or country blank or missing: expect 400. `kind` is `invalid-name` for
  `name`, and `invalid-request` for the other two ("an organisation needs a non-empty
  mission").
- With a logo that is not a PNG or WebP data URL, or decodes to 2 MB or more: expect 400
  `invalid-request`.
- Against an organization the caller is not in, including a well-formed id that no longer
  exists: expect 403 `not-a-member`. The decision reads the caller's role in the target only. It
  never reads whether the organization exists. So the SQL `no-such-organisation` (409) backstop
  is not reachable through the edge.
- With a non-uuid `organizationId`: 400 `invalid-request` from the id shape check, before any
  standing read. With `organizationId` missing or blank: 400 `invalid-request` from the
  decision.
- The write gate runs first and its refusals come before all of the above. It answers 502
  `refused` when the caller's standing cannot be read. It answers 403 `account-deactivated`. It
  answers 409 `no-account`. It answers 403 `not-an-ngo-account`.

Every refusal is `{ok: false, kind, reason}`. Transport refusals (405 not POST, 401 no bearer,
400 malformed JSON) carry `reason` and no `kind`.

Readback over `DB_URL`:

```sql
select id, name, mission, country, website, logo
  from public.organizations where id = '<organizationId>';
```

The shipped drive `scripts/drive-vetting.ts` runs the write with all five fields (step 2, then
the five-column readback). `scripts/drive-org-home-screen.ts` drives it from the screen: the
empty-mission refusal on screen, then mission, country and a logo with no website. Neither
drives `not-a-member` or `not-an-admin`.

## What proves it

The 200 response pair and the row carrying the driven values, with `website` or `logo` `null`
when omitted. For a refusal, the 4xx pair and the row unchanged — including `name`, which the
refused request also carried.

## Gotchas

- The four profile columns are nullable; a signup-created row has `null` in them until this
  write. A `CHECK` on each column refuses an empty string when a value is present.
- The edge function checks the logo's data URL shape and size; the database stores any
  non-empty text. There is no URL check on `website`; do not assert one.
- `not-an-admin` needs a membership row with role `member`. No product surface writes it, and
  the one-seat index leaves no room for a second member beside the admin. Drive `not-a-member`
  and say which case ran.
