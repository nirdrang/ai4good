# Volunteer home (read)

The signed-in volunteer's own home, in one call: who they are, their newest open invitation,
their assigned project with its PRD step and NGO question counts, their private profile, and
the notice the home shows on arrival. The `/volunteer` screen reads it on load and after every
profile save. It is a read: it does not run the write pipeline. It expires overdue matches
before it answers, and it stores the caller's time zone.

## Sub-features

- 405 `{ok: false, reason}` for a method other than POST. 401 when no caller resolves from the
  bearer. 400 for a body that is not a JSON object. 403 `{ok: false, kind: "account-deactivated"}`
  for a deactivated account.
- 403 `{ok: false, kind: "not-a-volunteer"}` when the caller is not a volunteer with a linked
  GitHub profile (an NGO admin, for example).
- 200 `{ok: true, volunteer, invitation, project, profile, notice}`.
  - `volunteer`: the signer name (else the auth `full_name`, else the email's local part), the
    email and the GitHub login and URL.
  - `invitation`: the newest `invited` match on a project that is not deleted, or `null`:
    project id, title, NGO name, the first cause label, the scope summary and suggested stack,
    `matchedOn` (a date in the volunteer's time zone), `answerBy` (the match's stored
    `answer_by_date`), `matchId` and `organizationId`.
  - `project`: the newest project whose `assigned_volunteer_id` is the caller, or `null`:
    `repoUrl` (null until the PRD workspace first opens), `step` (`design` once the PRD record
    is `closed`, else `prd`), `prdStarted` (a `dev` message exists), and `questions`:
    `answered` (NGO questions `complete` or `used`), `unread` (answered NGO questions whose
    newest `prd_answers` row has a null `read_at`) and `waiting` (NGO questions `posted` or
    `answering`, each with its text and the date of its intro message).
  - `profile`: repository count, `recentActivity` (the contribution summary sentence as the
    importer wrote it), top languages, skills, cause labels, hours a week (0 when empty) and bio.
  - `notice`: `prd-closed` (the `prd_closes` row is less than 24 hours old), else `accepted`
    (a project and no repository yet), else `declined` (no invitation, no project, and the
    newest match was declined less than 7 days ago), else `null`.
- Time zone: the body's `timeZone` (an IANA name of at most 64 characters) is stored on
  `volunteer_profiles.time_zone` when Postgres knows it. Sign-up completion sends it too, so
  the zone is known before the first match. A new match stores `answer_by_date`, the seventh
  day after the match date in the zone stored then; that date never changes. `answer_by` is
  23:59:59 on that date in the stored zone, and a zone change moves it for the volunteer's
  `invited` matches only. The invitation page and the match log's `expired` reason
  (`no answer by <yyyy-mm-dd>`) read the stored date.
- The database function `public.volunteer_home(uuid, text)` is `security definer` and
  executable by `service_role` only.

## How to get to it (user POV)

The `/volunteer` screen calls it; see [volunteer-home-screen.md](volunteer-home-screen.md).

## Driving it with the HTTP harness

Set up a volunteer and a match as in
[volunteer-invitation-screen.md](volunteer-invitation-screen.md). Then
`POST {API}/functions/v1/volunteer-home` with `Authorization: Bearer <access_token>`,
`apikey: <ANON_KEY>` and body `{"timeZone": "Europe/Lisbon"}`.

- With no `Authorization` header: 401.
- As the project's NGO admin: 403 `not-a-volunteer`.
- As the volunteer: 200, `invitation.matchId` is the match, `project` is `null`.
- After `answer-match` `accept`: 200, `invitation` is `null`, `project.step` is `prd`, `notice`
  is `accepted`.

## What proves it

The answers above, with `volunteer_profiles.time_zone` read back over `DB_URL`.

## Gotchas

- A new function on a stack started from another checkout answers 404 from the runtime.
  Serve this checkout with `bunx supabase functions serve --env-file supabase/functions/.env`.
- `profile.github.recentActivity` is the importer's `contribution_summary` sentence, unchanged.
