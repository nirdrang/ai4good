# Mark the NGO answers read

The assigned volunteer marks every unread NGO answer of their project read. The volunteer
home counts an answered NGO question as unread until its newest answer is marked read, so this
call clears the home's "new answers" count and badge. A new answer version to the same
question counts as unread again.

## Sub-features

- 405 `{ok: false, reason}` for a method other than POST. 401 when no caller resolves from the
  bearer. 400 for a body that is not a JSON object or a `projectId` that is not a uuid.
- 403 `{ok: false, kind: "refused"}` when the caller is not the project's assigned volunteer
  (the project's NGO admin included).
- 200 `{ok: true, read: <count>}`: `read_at` is set on every unread `prd_answers` row of the
  project's NGO questions. A second call answers `read: 0`.
- `prd_answers` rows stay immutable except for this one change: `read_at` may go from null to a
  time once. Any other update or a delete raises "a PRD history row cannot be changed".
- The database function `public.mark_prd_answers_read(uuid, uuid)` is `security definer` and
  executable by `service_role` only.

## How to get to it (user POV)

No screen calls it yet. The PRD workspace shows the NGO answers one at a time in its answer
review, and it has no single moment where the volunteer has read all of them. The volunteer
home only reads the counts.

## Driving it with the HTTP harness

Seat a volunteer on a project with answered NGO questions, as `scripts/drive-volunteer-home-screen.ts`
does. Then `POST {API}/functions/v1/prd-answers-read` with
`Authorization: Bearer <access_token>`, `apikey: <ANON_KEY>` and body
`{"projectId": "<uuid>"}`.

- As the NGO admin: 403 `refused`.
- As the volunteer: 200 `{read: 2}`, then 200 `{read: 0}`.

## What proves it

The answers above, and `prd_answers.read_at` read back over `DB_URL`: null before, set after.

