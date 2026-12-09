# Design: wiring the intake screen (AI4DEV-130)

Goal: the intake screen (src/components/project-intake, port.ts `IntakePort`) runs on real edge functions, and AT-003.19-.28 pass at the integration tier. Screen components and the test assertions do not change.

## Data shape decisions

1. **One urgency vocabulary: the screen's.** Rename the `need_urgency` enum values in a migration, in this order: `soon` -> `urgent`, `this_quarter` -> `soon`, `no_deadline` -> `flexible` (`alter type ... rename value`). Update every live SQL check that lists the old values (re-create the latest function definitions), `NEED_URGENCIES` in supabase/functions/_shared/need-intake.ts, the feature file .claude/skills/verify-ai4good/features/need-intake.md, and the test data in tests/at/suites/req-003/{b,e,f}-*.test.ts. Old audit rows keep their old strings; do not touch them.
2. **One draft per organization.** A partial unique index on need_intakes (org_id) where stage = 'draft' and the project is not deleted (or enforce in project_need start with refusal kind `draft-exists`). Check the existing req-003 tests still pass; if one starts two drafts in one org, give it a second org instead.
3. **Project lifecycle on the need, plus deletion.**
   - Draft never posted: `discard` action hard-deletes the project row (need_intakes cascades). Used by discardDraft and by saveDraft with a blank title and description.
   - Posted project: `delete` action. Pending founder decision; build the recommended option: soft delete, `projects.deleted_at timestamptz`. A deleted project is invisible everywhere: organization reads, the intake load, the public list and public page, discovery-conversation/-message/-brief/-file (they answer `no-such-project`). Prefer one choke point (RLS policy on projects for authenticated, plus the service-role public reads and the definer functions that read projects). If the founder picks hard delete, this becomes a privileged delete; keep the action name `delete` so only SQL changes.
   - New refusal kinds go in WRITE_REFUSAL_KINDS.
4. **Public on submission (d96).** A submitted, not-deleted need is public. Change `projectIsPublic` (supabase/functions/_shared/public-project.ts) so `discovery_in_progress` is public and `draft` is not. Check whether AT-003.18's capability (`publish.flow`) can then be granted; if yes, turn it green, if it needs the REQ-011 card render, leave it pending and say so.
5. **Personal details are refused by the server**, not only by the screen. Move the contact detector (email, phone, street address: `contactsIn` and helpers in src/components/project-intake/model.ts) into supabase/functions/_shared/personal-details.ts and import it from model.ts (src already imports from supabase/functions/_shared, see src/lib/prd-stream.ts). Behaviour stays identical, except: also catch a lower-case street address such as "14 maple drive" (add drive/way/close/place etc. to the case-insensitive pattern without breaking AT-003.23's non-address cases). The server refuses kind `personal-details` on `submit` and on `save` of a submitted need when the resulting title or description holds a contact detail. Use writeRoute `prepare` (it has caller reads) for that check.

## Edge functions

- `project-need` (existing writeRoute): actions start, save, submit, plus discard and delete.
- `project-intake` (new, read): body `{ organizationId }`, caller must be a member. Answers `{ ok, viewer: { name, email, orgName }, draft: {projectId,title,description,urgency} | null, projects: [{ id, title, description, urgency }] }` (submitted, not deleted). The viewer name comes from the auth user's metadata (`full_name` or `name`) and falls back to the email's local part; check what the sign-up screen (src/components/sign-in) collects and use that key.
- `public-projects` (new, read, no account needed): the public card list, newest first: submitted intakes and existing open projects, not deleted. Each card: id, title, description, urgency (null for open projects without one), orgName, state `intake`|`open`, postedAt ISO. When a bearer token is present, `mine` is true for the caller's organizations. Service-role read through a SQL function, like read_public_project.

## Transport and route

- `src/lib/intake-port.ts`: `intakePort({ organizationId }): IntakePort`, in the style of src/lib/discovery-port.ts (edge functions only, no table reads, no secrets). Holds the draft's projectId; saveDraft starts on the first non-blank save and saves after; maps refusals to `IntakeRefusal` kinds (personal-details, invalid, signed-out, unavailable). `posted` text ("Posted today", "Posted 3 days ago") formats from postedAt the way the fixture does. `post` saves the draft text, then submits. `discoveryOpening` calls discovery-message mode opening (as discovery-port's load does) then discovery-conversation, and returns the first assistant message text. `signOut` calls supabase auth signOut.
- A route `src/routes/projects/$organizationId.tsx` (ssr false) renders `IntakeScreen` with the real port; signed-out shows the public list start and a sign-in path, like the Discovery route. `discoveryChat` links to `/discovery/<org>/<project>`.

## Tests

- tests/at/suites/req-003/_screen.ts: at the integration tier, serve the real app (`useScreenDriver` with `appEnv`, as tests/at/suites/req-004/_screen.ts does), seed each scenario (intake-empty, intake-filled, intake-posted, intake-signed-out) through the req-003 live adapter, put the session in localStorage, and open `/projects/<org>`. Each AT-003.19-.28 test runs its loop body at the integration tier too; replace `default: wiringPending(...)`. Do not change assertions. If an assertion depends on fixture-only data (Dana's name, the two other NGOs' cards), seed equivalent data; if impossible, stop and report which assertion.
- Update tests/at/expected/req-003.json: .19-.28 green at integration.
- Add a selftest under tests/at/harness/ for the personal-details detector if the move needs one (loop tier).
