# Mark the NGO answers read

The assigned volunteer marks the NGO answers they were shown read, named by their question ids. The volunteer
home counts an answered NGO question as unread until its newest answer is marked read, so this
call clears the home's "new answers" count and badge. A new answer version to the same
question counts as unread again.

## Sub-features

- 405 `{ok: false, reason}` for a method other than POST. 401 when no caller resolves from the
  bearer. 400 for a body that is not a JSON object, a `projectId` that is not a uuid, or a
  `questionIds` that is not a list of 1 to 100 uuids.
- 403 `{ok: false, kind: "refused"}` when the caller is not the project's assigned volunteer
  (the project's NGO admin included).
- 200 `{ok: true, read: <count>}`: `read_at` is set on every unread `prd_answers` row of the
  named NGO questions of the project, and on no other. A second call answers `read: 0`.
- `prd_answers` rows stay immutable except for this one change: `read_at` may go from null to a
  time once. Any other update or a delete raises "a PRD history row cannot be changed".
- The database function `public.mark_prd_answers_read(uuid, uuid, uuid[])` is `security definer` and
  executable by `service_role` only.

## How to get to it (user POV)

The PRD workspace calls it, as the assigned volunteer, each time its answer review shows an
answer ("View answer" on an answered NGO question), with that question's id. An NGO viewer's
review does not call it. The volunteer home only reads the counts.

## Driving it with the HTTP harness

Seat a volunteer on a project with answered NGO questions, as `scripts/drive-volunteer-home-screen.ts`
does. Then `POST {API}/functions/v1/prd-answers-read` with
`Authorization: Bearer <access_token>`, `apikey: <ANON_KEY>` and body
`{"projectId": "<uuid>", "questionIds": ["<uuid>", ...]}`.

- As the NGO admin: 403 `refused`.
- As the volunteer: 200 `{read: 2}`, then 200 `{read: 0}`.

## What proves it

The answers above, and `prd_answers.read_at` read back over `DB_URL`: null before, set after.

