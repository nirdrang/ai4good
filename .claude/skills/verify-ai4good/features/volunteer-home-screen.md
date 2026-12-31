# Wired volunteer home screen (desktop and phone)

A signed-in volunteer opens `/volunteer`. A volunteer who signs in on `/sign-in` lands there
(a volunteer who has just finished sign-up still sees the "Sign-up complete" page first). The
route mounts `VolunteerHomeScreen` (`src/components/volunteer-home`) on `volunteerHomePort`
(`src/lib/volunteer-home-port.ts`), which calls edge functions only: `volunteer-home` (read,
see [volunteer-home-read.md](volunteer-home-read.md)) and `set-volunteer-profile` (save). After
a save the port reads again. The screen holds no key and reads no table. `?view=profile`
starts on the profile editor.

The home shows:

- An open invitation as a card (`invitation-card`, keyed `inv-<projectId>`): title, NGO, cause,
  summary, skills, the match date, and "Read the brief and answer by <date> (<n> days left)."
  Its one button, Read and answer (`invitation-open`), opens `/invitations/<matchId>`.
- The assigned project (`project-card`): the step (PRD, then UI Design), the repository link once
  the PRD workspace has opened, the NGO question counts with the oldest waiting question, and
  the unread-answers badge. The PRD buttons open `/prd/<organizationId>/<projectId>`, UI Design
  and Project page open `/projects/<organizationId>/<projectId>` (UI Design has no page yet).
  UI Design is announced as unavailable until the PRD is closed.
- With neither, `home-empty`: ai4good matches by hand, and Check your profile.
- The private profile card and its editor. Leaving the editor with unsaved changes asks first,
  also on a browser Back, Forward or history jump to another page.
- The banner: "You accepted.", "You declined…", "You closed the PRD." or "Your profile is
  saved."

With no session the route goes to `/sign-in?return=/volunteer`. After Sign out the screen shows
`signed-out-sign-in`, which goes to the same address.

## Prepare and reach the screen

Run the Doctor checks in SKILL.md first. A new edge function needs
`bunx supabase functions serve --env-file supabase/functions/.env` from this checkout. No
provider key is needed.

The volunteer and the match need the three operator steps of
[volunteer-invitation-screen.md](volunteer-invitation-screen.md) (the linked GitHub identity,
the confirmed brief rows, the platform administrator). The project's PRD needs one more:
`prd-open` creates the repository through a GitHub App, which the local stack does not have,
and NGO questions come from PRD chat turns that need a model key. So the operator inserts the
`prd_records` row with its `repo_url`, one `prd_sections` row, a main `prd_chats` row, the
questions' intro `prd_messages`, four NGO `prd_questions` (two `complete`, two `posted`) and
the two `prd_answers`. The transcript names it.

## Drive it

`bun .claude/skills/verify-ai4good/scripts/drive-volunteer-home-screen.ts [outDir]` makes one
NGO (signup, confirmation, completion, profile "Northside Community Kitchen"), two projects,
one volunteer, the operator steps and one match. Then it starts its own Vite and runs these
steps at 1440 by 1000, with a phone pass at 390 by 844 in the `Pacific/Kiritimati` time zone.
It prints one `PASS` line per step and never prints the credentials.

1. Sign in as the volunteer on `/sign-in`. The URL becomes `/volunteer`. The invitation card
   names the project and the NGO, with 7 days left. No project card.
2. `volunteer-home` over HTTP: 401 with no bearer, 403 `not-a-volunteer` for the NGO admin,
   200 with the invitation for the volunteer.
3. Read and answer opens `/invitations/<matchId>`. Accept through the terms dialog, then
   browser Back. The project card shows at the PRD step with "You accepted.", the repository
   pending note, and UI Design announced as unavailable.
4. The operator PRD step above, then reload. The repository link, "2 new answers you have not
   read · 2 questions still waiting for the NGO. 2 of 4 answered.", "Waiting since 11
   December:" and the "2 unread answers" badge show.
5. `prd-answers-read` (see [prd-answers-read.md](prd-answers-read.md)): 403 for the NGO admin,
   then `read: 2` and `read: 0` for the volunteer. Reload: "No unread answers", no badge.
6. Edit the profile: add the skill TypeScript (a new volunteer has none, and the editor asks
   for one), hours 10 and a new bio, Save. "Your profile is saved." and "10 hours a week" show,
   and the `volunteer_profiles` row holds all three.
7. Phone in `Pacific/Kiritimati`: the home renders, and `volunteer_profiles.time_zone` becomes
   `Pacific/Kiritimati`.
8. A second match after that: its `answer_by` is 23:59:59 in Kiritimati. The operator moves it
   into the past (as in the invitation recipe). The read drops the invitation, and the
   `expired` event's reason is `no answer by <the Kiritimati date>`, a day after the UTC date.

## What proves it

The URL and the view after each move, the HTTP answers in steps 2 and 5, the
`volunteer_matches`, `projects.assigned_volunteer_id`, `prd_answers.read_at`,
`volunteer_profiles` and `volunteer_match_events` rows, and the screenshots (`rows.json`,
`transcript.json` and the PNGs in the out dir).

## Gotchas

- "Recent GitHub activity" shows the importer's `contribution_summary` sentence as it is, for
  example "1 public GitHub activity in the last 30 days".
- Reading an answer in the PRD workspace's answer review marks it read; opening the workspace
  from the home does not.
- The acceptance suite's integration tier drives the same route
  (`tests/at/suites/req-014/_screen.ts`, AT-014.08 to .16).
