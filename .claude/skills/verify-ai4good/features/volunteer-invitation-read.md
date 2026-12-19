# Volunteer invitation (read)

The matched volunteer's own invitation, in one call: who is reading, the project and its NGO,
the confirmed brief, the facts, the current volunteer terms, and the match state. The
invitation screen reads it on load and again after every accept or decline. It is a read: it
does not run the write pipeline. It expires overdue matches before it answers.

## Sub-features

- 405 `{ok: false, reason}` for a method other than POST. 401 when no caller resolves from the
  bearer. 400 `invalid-request` for a body that is not a JSON object or a `matchId` that is not
  a uuid.
- 404 `{ok: false, kind: "no-such-match", reason: "no such invitation"}` when the match does
  not exist, its project is deleted, or the caller is not the match's volunteer. The answer is
  byte-identical in all three cases, so another account (the project's own NGO admin
  included) learns nothing.
- 403 with `kind` from the database `DETAIL` (`account-deactivated`) for a deactivated caller.
- 200 `{ok: true, viewer, invitation, terms, match}`.
  - `viewer`: the volunteer's signer name, email and GitHub handle.
  - `invitation`: project title, NGO name, short name (the last word of the name, lower case),
    place (the organisation's country), `interestOn: null`, `answerBy`, the confirmed brief
    (sections and open questions of the highest confirmed revision), the facts (size, skills,
    causes, data tier from the current Discovery scope and the brief) and the file count.
  - `terms`: the highest row of `volunteer_terms_versions`.
  - `match.kind`: `invited` with the terms standing (`never`, `current` or `outdated`),
    `started` with the coordinator, the consent and the reference files, `declined` with the
    reason and note, or `expired`.
- Consent gate: before consent the answer carries no coordinator and no files, only the file
  count. After consent the coordinator is the NGO admin who signed the NGO acknowledgment
  (name and title), and the files are the project's `discovery_files` rows.
- Expiry: every call runs `expire_volunteer_matches()`. An `invited` row whose `answer_by` has
  passed becomes `expired` with `answered_at = answer_by`, and the event trigger writes an
  `expired` event with the reason `no answer by <yyyy-mm-dd>` and no actor.
- The database function `public.volunteer_invitation(uuid, uuid)` is `security definer` and
  executable by `service_role` only.

## How to get to it (user POV)

The `/invitations/<matchId>` screen calls it; see
[volunteer-invitation-screen.md](volunteer-invitation-screen.md).

## Driving it with the HTTP harness

Set up a volunteer and a match as in volunteer-invitation-screen.md. Then
`POST {API}/functions/v1/volunteer-invitation` with `Authorization: Bearer <access_token>`,
`apikey: <ANON_KEY>` and body `{"matchId": "<uuid>"}`.

- As the volunteer: 200, `match.kind` `invited`, no `coordinator` and no `files`.
- After `answer-match` `accept`: 200, `match.kind` `started` with the coordinator and the files.
- As the project's NGO admin, and as anyone for a made-up uuid: 404 `no-such-match`, the same
  bytes both times.
- After an operator moves `answer_by` into the past: 200, `match.kind` `expired`.

## What proves it

The answers above, with `volunteer_matches.state`, the `volunteer_terms` rows in
`acknowledgments` and the `volunteer_match_events` rows read back over `DB_URL`.

## Gotchas

- A new function on a stack started from another checkout answers 404 from the runtime.
  Serve this checkout with `bunx supabase functions serve --env-file supabase/functions/.env`.
- An operator expiry moves `answer_by` into the past, but the invited event keeps its real
  time. So the expired event, dated at `answer_by`, sorts before the invited event by
  `occurred_at`. Read the events as a set. Move `created_at` back seven days with `answer_by`,
  as the acceptance seed does, so the match row stays consistent.
