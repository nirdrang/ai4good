# Project need intake (start, autosave, submit, snapshot)

An NGO admin describes a project's need: a title, a problem description and an urgency. Intake
takes no files (decision d101); reference files are added in Discovery. The need starts as a draft, autosaves as the admin types, and moves to
Discovery only when a description is present. Once submitted, a permanent audit snapshot of the
submitted text is kept, even as the admin keeps editing afterward.

## Sub-features

- NGO admin caller, `start`: a new project and its need row are created together, in the
  `draft` stage. An organisation holds one draft at a time: a second `start` while a draft
  exists is 409 `draft-exists`. `start` needs the
  account's platform terms acknowledgment (written by `complete-signup`); without it, 409
  `platform-acknowledgment-missing`. `save` and `submit` do not check it. A draft may hold a
  blank title: `start` accepts one when a description or an urgency is present.
- NGO admin caller, `save`: a partial patch (title, description, urgency) is applied. An
  identical save is a no-op (`changed: false`, the same `updatedAt`). Whitespace-only text
  collapses to `null`. On a submitted need, a blank title is 409 `invalid-name`, a blank
  description 409 `missing-description` and a cleared urgency 409 `invalid-request`.
- NGO admin caller, `submit`: refused as `missing-description` while the description is empty,
  and 409 `invalid-name` while the title is blank.
  Once a description is present, submit moves the need to `discovery_in_progress` and stamps
  `submittedAt`. It also writes one `audit_events` row (`event_kind = 'need_intake_submitted'`).
  That row holds a snapshot of the title, description and urgency at that
  moment. A second submit is a no-op and the audit table still holds exactly one row for the
  project. Edits made after submission change the live need but never the audit snapshot.
- `submit`, and `save` on a submitted need, are refused 400 `personal-details` when the
  resulting title or description holds an email address, a phone number or a street address
  (`contactsIn` in `supabase/functions/_shared/personal-details.ts`, the detector the intake
  screen uses). A `save` on a draft is not checked: a draft is private. The check is bound to
  the `updatedAt` it read: when the need changed before the write took its lock, the write is
  409 `need-changed`.
- NGO admin caller, `discard`: deletes a draft and its project row. Refused 400
  `invalid-request` for a submitted need.
- NGO admin caller, `delete`: soft-deletes a submitted project (`projects.deleted_at`). The
  project then answers as absent everywhere: the tenant reads, `need-intake`, Discovery,
  `public-project` and `public-projects`, its files (`project-file`, `discovery-file`), its brief
  and the REST reads of its child rows. Refused 400 `invalid-request` for a draft.
- Tier-2 classification (`need_intakes.tier2_classified_at`) is monotonic: clearing or
  rewriting it is refused by a database trigger (SQLSTATE `42501`).
- Read-only caller, `need-intake`: an organisation member or a platform administrator reads the
  need back by project id. Row-level security decides; the read checks no account type. Any
  other caller, and an unknown project, gets the tenant 404 `{ok: false, reason: "no such thing
  is visible to this caller"}` with no `kind`. A non-uuid id is 400 with no `kind`. An
  unauthenticated call is refused with 401.
- Public project page: a draft is not public (404 on `public-project`). A submitted need is
  public at once (decision d96): 200 on `public-project`, and a card on `public-projects`.
- Write refusals on `project-need`, after the common write gate (403 `not-an-ngo-account` among
  them): 403 `not-a-member` or `not-an-admin` for the target organisation. 400 `invalid-name` for
  a `start` with no text title, or with a blank title, description and urgency. 400
  `invalid-request` for a non-uuid project
  id, an unknown body or `patch` key, an `attach` or other unknown action, or an urgency other
  than `urgent`, `soon` or `flexible`. 409 `no-such-need` for a caller
  with no matching need in its own organisation (a different NGO's project, or a stale project
  id). The read side never answers `no-such-need`; see the read bullet above.

## How to get to it (user POV)

A signed-in, completed NGO admin starts a need for one of their organisation's projects. The
admin types into the description as Discovery reads it back, and submits when ready. The API
is two edge functions: `project-need` (the actions above) and `need-intake` (the read). The
intake screen reads through `project-intake` (see `intake-screen.md`).

## Driving it with the HTTP harness

`POST {API}/functions/v1/project-need`, headers `Authorization: Bearer <access_token>` and
`apikey: <ANON_KEY>`, body `{"organizationId", "action": "start"|"save"|"submit"|"discard"|"delete", ...}`:

- `start`: `{organizationId, action: "start", title, description?, urgency?}` → 200, a new
  `need` in `draft`.
- `save`: `{organizationId, action: "save", projectId, patch: {title?, description?, urgency?}}`
  → 200, `changed` true or false.
- `submit`: `{organizationId, action: "submit", projectId}` → 200 once a description exists, or
  409 `missing-description` before that.
- `discard` and `delete`: `{organizationId, action, projectId}` → 200 `{ok: true, changed: true,
  need: null}`.

`POST {API}/functions/v1/need-intake`, headers as above, body `{"projectId"}` → 200 with the
same `need` shape as `project-need`'s response, or 401 with no bearer.

`POST {API}/functions/v1/public-project`, no auth required, body `{"projectId"}` → 404 for a
draft, `{"ok":false,"reason":"no such project page is public"}`, and 200 once submitted.

Readback: `public.need_intakes` joined to `public.projects` for the title. `public.audit_events`
where `event_kind = 'need_intake_submitted' and detail->>'project_id' = <id>` for the
submission snapshot.

## What proves it

The response pair for each action, and the `need_intakes` row after each write. For
submission, the single `audit_events` row whose `detail` matches the description at the moment
of submit. That row is unchanged by any later edit.

## Gotchas

- `description` is kept verbatim, leading/trailing whitespace and line breaks included. Only an
  all-whitespace string collapses to `null`, which is what the submission gate checks. The
  title is trimmed.
- `causeLabels` on the need stays `[]` until a scope commit writes it (`discovery-scope.md`).
- The Tier-2 classification is set directly over SQL in this drive (`update ... set
  tier2_classified_at = now()`), because the classifier is a separate, unbuilt operator surface.
  See `create-organization.md`'s note on driving what the surface can produce itself. Here no
  surface exists yet, so a direct SQL write is the only way to reach the state.
- `public-project` answers the same 404 whether the project does not exist or simply is not
  public. The drive cannot and should not try to tell the two apart.
