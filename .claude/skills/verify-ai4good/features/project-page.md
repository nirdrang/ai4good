# Project page (the page snapshot read)

Anyone, signed in or not, reads one project's page: the public projection every viewer gets, and
the private parts only for the viewer who may see them. The project page screen
(`/projects/<org>/<project>`) loads from this one read.

## Sub-features

- 200 `{ok: true, viewer, person, asOf, page}`, the shape of `ProjectPageSnapshot` in
  `src/components/project-page/port.ts`. The server builds it in
  `supabase/functions/_shared/project-page.ts` from the `public-project` answer
  (`PublicProjectView`) and one definer read, `project_page(account, project)`
  (migration `20261217120000_project_page.sql`, granted to `service_role` only).
- The server decides the viewer. No token or a token Auth does not accept: `public`, `person`
  `null`. A platform administrator: `platform-admin`. An admin seat in the project's
  organisation: `ngo-admin`. Any other volunteer account: `volunteer`. Anyone else signed in,
  and any deactivated account: `public` with their `person`.
- Private parts. `page.workspaces` is set only for the organisation's admin and the assigned
  volunteer; it is `null` for everyone else, so an outsider never receives it. `page.canOpenFiles`
  is `true` only for those two and a platform administrator. Every other field of `page` is the
  same for every viewer.
- `page.stage`: `looking` (no assigned volunteer), `prd` (a volunteer, the PRD not closed),
  `design` (`prd_records.state = 'closed'`).
- `workspaces.prd`: `not-started` while looking; `closed` with `closedAt` from
  `prd_closes.created_at`; otherwise `open` with `topicsTotal` (required `prd_sections`),
  `topicsAgreed` (those with `state = 'confirmed'`) and `waiting` (`prd_questions` with
  `audience = 'ngo'` and `status` `posted` or `answering`; the oldest asked time is the
  earliest `posted_at`, which a trigger sets when the question's status becomes `posted`).
- `workspaces.design`: `locked` until the PRD is closed, then `open` with `0` of `0` screens and
  no waiting question. UI Design has no screen records yet.
- `page.requirements`: `null` until the PRD is closed, then the PRD's sections in order, a
  required section as `must` and any other as `could`, every status `not-started`.
- `page.files`: the project's `discovery_files` that are not removed: name, type (`PDF`,
  `Picture`, otherwise `File`), size, `created_at` as the date added, and the file's digest facts
  as the description.
- Derived fields with no column of their own: the organisation's short name is the last word of
  its name in lower case, its initials the first letters of its first two words,
  `workspaces.adminName` the first word of the admin's person name, and the volunteer's
  accepted date `projects.volunteer_assigned_at`, which a trigger sets when the seat is filled.

## How to get to it (user POV)

Open `/projects/<org>/<project>`; the screen calls it on every load and after a sign-out
(`src/lib/project-page-port.ts`).

## Driving it with the HTTP harness

`POST {API}/functions/v1/project-page`, header `apikey: <ANON_KEY>`, and
`Authorization: Bearer <access_token>` for a signed-in caller; body
`{organizationId, projectId}`. The gateway runs `verify_jwt = false`.

Refusals, all `{ok: false, reason}` with no `kind`:

- 400 when either id is missing or not a uuid.
- 404 `no such project page is public` for a draft, a deleted or an unknown project, and for an
  organisation id that is not the project's.
- 405 for a method other than POST (OPTIONS answers 204 for CORS).
- 502 when the public read fails; 502 `project-page could not complete the request: ...` when
  the page read fails.

## What proves it

The same project read four ways: no token (no `workspaces`, `canOpenFiles` false), the
organisation's admin and the assigned volunteer (`workspaces` with their `role`), and another
organisation's admin (the anonymous answer's `page`, word for word). The acceptance suite's
integration tier drives it through the screen (`tests/at/suites/req-010/h-project-page-screen.test.ts`).
