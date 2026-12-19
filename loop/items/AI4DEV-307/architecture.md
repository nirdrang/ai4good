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
| invitation | the caller's newest `volunteer_matches` row in state `invited`, after `expire_volunteer_matches()` |
| invitation.projectId, title, ngoName | `projects.id`, `projects.name`, `organizations.name` |
| invitation.cause | the first of `discovery_scopes.cause_labels` (current scope), first letter upper-cased |
| invitation.summary, skills | current `discovery_scopes.contract->>'summary'`, `contract->'suggestedStack'` |
| invitation.matchedOn, answerBy | `volunteer_matches.created_at`, `answer_by`, as dates in the volunteer's time zone |
| project | the project with `projects.assigned_volunteer_id` = caller, not deleted, newest first |
| project.repoUrl | `prd_records.repo_url` (null until the PRD workspace first opens) |
| project.step | `design` when `prd_records.state = 'closed'`, else `prd` |
| project.prdStarted | a `prd_messages` row with `actor_kind = 'dev'` exists for the project |
| project.questions.answered | NGO-audience `prd_questions` in status `complete` or `used` |
| project.questions.waiting | NGO-audience `prd_questions` in status `posted` or `answering`: text = `body`, askedOn = the intro message's `created_at` date in the volunteer's time zone |
| project.questions.unread | answered NGO questions whose newest `prd_answers` row has `read_at` null |
| profile.github | `volunteer_profiles.repository_count`, the leading number of `contribution_summary`, `top_languages` |
| profile.skills, hours, bio | `volunteer_profiles.skills`, `availability_hours_per_week`, `bio` |
| profile.causes | `volunteer_profile_causes.label`, mapped to the screen's cause ids by the port |
| notice | derived, see below |

Notice (the banner the home shows on arrival), derived in SQL, newest fact wins:
- `prd-closed`: the project's PRD closed (the `prd_revisions` row of `closed_revision`) less than 24 hours ago.
- `accepted`: a project is assigned and its PRD workspace has never opened (`repo_url` null).
- `declined`: no invitation and no project, and the newest match was declined less than 7 days ago.

## The writes

- Profile save: the existing `set-volunteer-profile` (body `skills`, `causes` as labels,
  `availabilityHoursPerWeek`, `bio`). Its contract fits; the port reloads the home after it.
- Answers read: new `prd-answers-read` (POST `{ projectId }`, verify_jwt) calls
  `public.mark_prd_answers_read(p_account_id, p_project_id)`, which sets `read_at` on every
  unread answer of the project's NGO questions. Only the assigned volunteer may call it. It is
  not a `WRITE_ROUTES` row (that would pull it into the account-standing inventory of every
  write); it checks the caller in SQL. The PRD workspace is the caller: it marks the answers
  read when the volunteer reads them there. That call in the PRD workspace is not built here.
- Time zone: `volunteer-home` takes `{ timeZone }` (the browser's IANA name) and stores it on
  `volunteer_profiles.time_zone` when it is a known zone and differs.

## Gap a: unread NGO answers

`prd_answers.read_at timestamptz` (null = unread). Set only by `mark_prd_answers_read`, called
by the `prd-answers-read` function. Opening the answers target from the home does not mark them read: AT-014.11 says a visit
without reading keeps the counts. Lead call: the marker is on the answer version, so a new
answer version to the same question counts as unread again.

## Gap b: the answer-by cutoff

`volunteer_profiles.time_zone text not null default 'UTC'`, valid when Postgres knows the name
(`pg_timezone_names`). The `volunteer_matches` insert trigger now sets
`answer_by = ((created_at in the volunteer's zone)::date + 7 days + 23:59:59) in that zone`.
With UTC, the answer-by date stays the date of `created_at + 7 days`, so the req-007 tests keep
their dates. Existing open invitations are recomputed in the migration. The invitation page
reads a new `answer_by_date` (the local date) instead of formatting `answer_by` in UTC, so a
volunteer west of UTC sees the right day.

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
  `1284 public GitHub activities in the last 90 days`, TypeScript and Python, the fixture
  profile. The email `maya.chen@example.org` is moved to the newest seeded volunteer, so the
  literal email holds across many seeds in one run.
- `invited`: a real match through `match-volunteer` on the fixture project.
- `new`, `profile`: no match (`profile` opens with `?view=profile`).
- `declined`: a match declined through `answer-match`.
- `prd`, `design`: the project assigned to the volunteer, a `prd_records` row (`open` or
  `closed`) with the repository URL.

Placeholder actions at the integration tier: accept and decline are `answer-match`, read
answers is `prd-answers-read`, close PRD is a seed step. See the next section.

## The screen tests at the integration tier

Lead ruling: the screen tests are adapted the way the invitation wiring adapted
`tests/at/suites/req-007/h-invitation-screen.test.ts`. Every behavior asserted at the loop tier
is asserted at the integration tier; the sample literals stay under `TIER === "loop"`.

- Cards are keyed by the seeded project id. The invitation dates are read from the seed, in
  the volunteer's time zone (the seed stores the host's zone before the match), and the
  answer-by and cutoff lines are checked against them.
- A press of a design-shell stand-in becomes the real action, then browser Back to the home:
  accept and decline call `answer-match`; reading the answers calls `prd-answers-read`;
  closing the PRD is a seed step (a revision, a close row, the record `closed`), because the
  real close needs the PRD chat. The first open of the PRD workspace is a seed step that writes
  the repository URL, because `prd-open` needs a GitHub App.
- Opening a target checks the real page's path and that it replaced the home. The read-only
  PRD is the real workspace's closed banner. The answered invitation is the real invitation
  page's "Accepted" status with no accept or decline button.
- Signing in again goes through `/sign-in?return=/volunteer` with the password.
- A save "in flight" is held by a row lock on `volunteer_profiles`, released after the leave.
- The `prd` seed has four NGO questions (two answered, two waiting since 9 and 10 December).
- One fixture world serves every seed of a test, so the stack's connection slots last.

## What the real app needed beyond the read

- `prd_answers` was immutable, so `mark_prd_answers_read` failed. The trigger now allows one
  change: `read_at` from null to a time.
- The match log's `expired` reason formats the answer-by date in the volunteer's zone
  (`20261219130000_match_log_local_answer_by.sql`).
- The route opens an outside page with `replace` and keeps the screen's history entry, so the
  browser's Back returns to the home in one step and a history jump from unsaved profile edits
  still asks first. A router blocker waits up to 250 ms for the screen's own answer on a move
  to an outside page. The router does not restore scroll on `/volunteer`; the screen places
  focus itself. A remount on a return passes `focusHeading`, so focus goes back to the button
  that left.
- A volunteer who signs in lands on `/volunteer` (one who has just finished sign-up still sees
  the "Sign-up complete" page).
- The PRD workspace does not call `prd-answers-read`: it shows NGO answers one at a time in its
  answer review and has no moment where all answers are read, so the call needs a product
  decision first.

Lead call: `/volunteer` is the route.
Lead call: UI Design opens the project page until UI Design has a page.
Lead call: the time zone is captured on every home load, not at sign-up, so
`set-volunteer-profile` keeps its contract.
Lead call: answer_by is 23:59:59 local on the seventh day after the local match date.
Lead call: the platform's eight causes are added to `cause_labels` (lower-case labels), so a
volunteer can pick a cause no project has used yet.
Lead call: "Contributions this year" shows the count in `contribution_summary`, which is public
GitHub activity in the last 90 days. The label and the figure do not match; the founder decides.
Lead call: an empty hours value shows as 0 and the editor asks for a value on save.
Lead call: notices are derived from stored facts with the time windows above, no new table.
