# Volunteer home wiring: shape

Goal: the volunteer home (src/components/volunteer-home/) runs on the real backend in the app,
so its acceptance tests AT-014.08 to .16 can run at the integration tier.

## The read: one edge function, one SQL function

`volunteer-home` (POST, verify_jwt) resolves the caller, then calls
`public.volunteer_home(p_account_id uuid, p_time_zone text) returns jsonb`. The SQL function
returns the whole `ReadyHome` shape except the cause ids (the port maps labels to ids), or
`null` when the caller is not a volunteer with a linked GitHub profile (the function answers
403 `not-a-volunteer`). No caller: 401, and the port shows the signed-out page.

| Snapshot field | Source |
| --- | --- |
| volunteer.name | the newest `acknowledgments.signer_name` (kind `platform_tos_and_promise`), else `auth.users.raw_user_meta_data->>'full_name'`, else the email's local part (the same rule as `volunteer_invitation`'s viewer) |
| volunteer.email | `auth.users.email` |
| volunteer.github | `volunteer_profiles.github_handle`, url `https://github.com/<handle>` |
| invitation | the caller's newest `volunteer_matches` row in state `invited` on a project that is not deleted, after `expire_volunteer_matches()` |
| invitation.projectId, title, ngoName | `projects.id`, `projects.name`, `organizations.name` |
| invitation.cause | the first of `discovery_scopes.cause_labels` (current scope), first letter upper-cased |
| invitation.summary, skills | current `discovery_scopes.contract->>'summary'`, `contract->'suggestedStack'` |
| invitation.matchedOn, answerBy | `volunteer_matches.created_at` as a date in the volunteer's time zone, and the stored `answer_by_date` |
| project | the project with `projects.assigned_volunteer_id` = caller, not deleted, newest first |
| project.repoUrl | `prd_records.repo_url` (null until the PRD workspace first opens) |
| project.step | `design` when `prd_records.state = 'closed'`, else `prd` |
| project.prdStarted | a `prd_messages` row with `actor_kind = 'dev'` exists for the project |
| project.questions.answered | NGO-audience `prd_questions` in status `complete` or `used` |
| project.questions.waiting | NGO-audience `prd_questions` in status `posted` or `answering`: text = `body`, askedOn = the intro message's `created_at` date in the volunteer's time zone |
| project.questions.unread | answered NGO questions whose newest `prd_answers` row has `read_at` null |
| profile.github | `volunteer_profiles.repository_count`, `contribution_summary` as the importer wrote it (`recentActivity`), `top_languages` |
| profile.skills, hours, bio | `volunteer_profiles.skills`, `availability_hours_per_week`, `bio` |
| profile.causes | `volunteer_profile_causes.label`, mapped to the screen's cause ids by the port |
| notice | derived, see below |

Notice (the banner the home shows on arrival), derived in SQL, newest fact wins:
- `prd-closed`: the project's PRD closed (`prd_closes.created_at`) less than 24 hours ago.
- `accepted`: a project is assigned and its PRD workspace has never opened (`repo_url` null).
- `declined`: no invitation and no project, and the newest match was declined less than 7 days ago.

## The writes

- Profile save: the existing `set-volunteer-profile` (body `skills`, `causes` as labels,
  `availabilityHoursPerWeek`, `bio`). Its contract fits; the port reloads the home after it.
  The port sends back the cause labels the editor does not show, unchanged. A 4xx refusal
  throws `ProfileNotSaved` with the function's reason, and a missing session throws it with a
  signed-out reason; the editor keeps the draft and shows the reason.
- Answers read: new `prd-answers-read` (POST `{ projectId, questionIds }`, verify_jwt) calls
  `public.mark_prd_answers_read(p_account_id, p_project_id, p_question_ids)`, which sets
  `read_at` on the unread answers of the named NGO questions only. Only the assigned volunteer
  may call it. It is not a `WRITE_ROUTES` row (that would pull it into the account-standing
  inventory of every write); it checks the caller in SQL. The PRD workspace's answer review
  calls it (`PrdPort.answersShown`) as the volunteer, once per question it shows.
- Time zone: `volunteer-home` takes `{ timeZone }` (the browser's IANA name) and stores it on
  `volunteer_profiles.time_zone` when it is a known zone and differs. The auth port calls it
  the same way right after a volunteer completes sign-up.

## Gap a: unread NGO answers

`prd_answers.read_at timestamptz` (null = unread). Set only by `mark_prd_answers_read`, called
by the `prd-answers-read` function. Opening the answers target from the home does not mark them read: AT-014.11 says a visit
without reading keeps the counts. Lead call: the marker is on the answer version, so a new
answer version to the same question counts as unread again.

## Gap b: the answer-by cutoff

`volunteer_profiles.time_zone text not null default 'UTC'`, valid when Postgres knows the name
(`pg_timezone_names`). The `volunteer_matches` insert trigger stores
`answer_by_date = (created_at in the volunteer's zone)::date + 7` and sets
`answer_by = (answer_by_date + 23:59:59) in that zone`. The date never changes. When
`volunteer_home` stores a new zone, it recomputes `answer_by` from `answer_by_date` in the new
zone for that volunteer's `invited` matches only. The home, the invitation page
(`answer_by_date`) and the match log's `expired` reason read the stored date. The migration
fills `answer_by_date` for existing rows (from `created_at` for open invitations, from
`answer_by` for answered ones).

## The app route

`/volunteer` (`src/routes/volunteer.tsx`) mounts `VolunteerHomeScreen` with the real port
`src/lib/volunteer-home-port.ts`. `today` is the browser's local date. `?view=profile` starts
on the profile editor. The read also returns `matchId` and `organizationId` beside the
invitation and the project; the port keeps them to build the links. `onOpen` goes to the real pages: invitation to `/invitations/<matchId>`,
the PRD targets to `/prd/<org>/<project>` (`#answers` for the answers target), project page to `/projects/<org>/<project>`. UI
Design has no page yet, so it opens the project page. Sign in goes to
`/sign-in?return=/volunteer`. The design shell keeps its fixture port.

## Integration tier (tests/at/suites/req-014/_screen.ts)

At the integration tier the harness serves the real app and opens `/volunteer` signed in as a
seeded volunteer (`_home-seed.ts`), the same way req-007 opens `/invitations/<id>`.

Seeds per scenario:
- every scenario: a volunteer named Maya Chen, GitHub `mayachen-dev`, 42 repositories,
  `37 public GitHub activities in the last 30 days`, TypeScript and Python, the fixture
  profile. The email `maya.chen@example.org` is moved to the newest seeded volunteer, so the
  literal email holds across many seeds in one run.
- `invited`: a real match through `match-volunteer` on the fixture project.
- `new`, `profile`: no match (`profile` opens with `?view=profile`).
- `declined`: a match declined through `answer-match`.
- `prd`, `design`: the project assigned to the volunteer, a `prd_records` row (`open` or
  `closed`) with the repository URL.

Placeholder actions at the integration tier: accept and decline are `answer-match`, read
answers opens each answered question's review in the real PRD workspace, close PRD is a seed
step. See the next section.

## The screen tests at the integration tier

Lead ruling: the screen tests are adapted the way the invitation wiring adapted
`tests/at/suites/req-007/h-invitation-screen.test.ts`. Every behavior asserted at the loop tier
is asserted at the integration tier; the sample literals stay under `TIER === "loop"`.

- Cards are keyed by the seeded project id. The invitation dates are read from the seed, in
  the volunteer's time zone (the seed stores the host's zone before the match), and the
  answer-by and cutoff lines are checked against them.
- A press of a design-shell stand-in becomes the real action, then browser Back to the home:
  accept and decline call `answer-match`; reading the answers opens each answer review in the
  real workspace, which calls `prd-answers-read`, and the test waits for `read_at` on both;
  closing the PRD is a seed step (a revision, a close row, the record `closed`), because the
  real close needs the PRD chat. The first open of the PRD workspace is a seed step that writes
  the repository URL, because `prd-open` needs a GitHub App.
- Opening a target checks the real page's path and that it replaced the home. The read-only
  PRD is the real workspace's closed banner. The answered invitation is the real invitation
  page's "Accepted" status with no accept or decline button.
- Signing in again goes through `/sign-in?return=/volunteer` with the password. One AT-014.15
  case starts on `/sign-in` and signs in there, so the sign-in page is a history entry the
  profile editor can jump back to.
- A save "in flight" is held by a row lock on `volunteer_profiles`, released after the leave.
- The `prd` seed has four NGO questions (two answered, two waiting since 9 and 10 December).
- One fixture world serves every seed of a test, so the stack's connection slots last.

## What the real app needed beyond the read

- `prd_answers` was immutable, so `mark_prd_answers_read` failed. The trigger now allows one
  change: `read_at` from null to a time.
- The match log's `expired` reason formats the answer-by date in the volunteer's zone
  (`20261219130000_match_log_local_answer_by.sql`).
- The route opens an outside page with `replace` and keeps the screen's history entry, so the
  browser's Back returns to the home in one step. The screen reports through `onEditsHeld`
  when it holds unsaved edits. While it does, the router blocker refuses any move to a page
  outside `/volunteer` (Back, Forward, a history jump, a push or a replace) and asks the screen
  to open its discard question; Keep editing keeps the draft, Discard completes the move. The
  screen handles only the entries at its own path. Entries it pushes carry the router's next
  `__TSR_index`, so the router reverts a refused jump by the right number of steps. The router
  does not restore scroll on `/volunteer`; the screen places focus itself. A mount on an entry
  that already holds the screen's history state passes `focusHeading`, so focus goes back to
  the button that left.
- A volunteer who signs in lands on `/volunteer` (one who has just finished sign-up still sees
  the "Sign-up complete" page).
- The PRD workspace's answer review calls `prd-answers-read` for the answer it shows.

Lead call: `/volunteer` is the route.
Lead call: UI Design opens the project page until UI Design has a page.
Lead call: the time zone is captured at sign-up completion (the auth port calls
`volunteer-home` with it) and on every home load, so `set-volunteer-profile` and
`complete-signup` keep their contracts.
Lead call: a match stores its answer-by date, the seventh day after the local match date in the
zone known at match time; the date never changes on any surface. The cutoff is 23:59:59 on that
date in the volunteer's current zone; a zone change recomputes it for `invited` matches only.
Lead call: the platform's eight causes are added to `cause_labels` (lower-case labels), so a
volunteer can pick a cause no project has used yet.
Lead call: the profile shows "Recent GitHub activity" with the importer's own
`contribution_summary` sentence (for example "1 public GitHub activity in the last 30 days").
Lead call: the home never deletes or alters profile data it does not show: a save keeps the
causes outside the eight shown. The editor takes up to 20 skills and a 500 character bio (Nir 2026-12-19: bio 500, backend tightened to match), the
limits of `set-volunteer-profile` (the REQ-007 text names no numbers). A refusal shows the
function's reason.
Lead call: an answer is marked read by its question id; the newest answer version is the one
the review shows.
Lead call: an empty hours value shows as 0 and the editor asks for a value on save.
Lead call: notices are derived from stored facts with the time windows above, no new table.
