# Wired volunteer invitation screen (desktop and phone)

A signed-in volunteer opens `/invitations/<matchId>`. The route mounts `InvitationScreen`
(`src/components/volunteer-invitation`) on `volunteerInvitationPort`
(`src/lib/volunteer-invitation-port.ts`), which calls edge functions only:
`volunteer-invitation` (read, see [volunteer-invitation-read.md](volunteer-invitation-read.md))
and `answer-match` (accept and decline). After an answer the port reads again, so the screen
shows the server's state. The screen holds no key and reads no table.

The screen has four states:

- Invited: the brief, the facts, the answer-by date, and a locked notice in place of the files
  (`brief-files-locked`, "2 reference files"). Accept opens the terms dialog when the volunteer
  has not agreed to the current terms; Decline opens the decline dialog.
- Started: `consent-confirmed`, the coordinator, and `reference-file-list`.
- Declined: `invitation-declined` with `declined-reason` and `declined-note`.
- Expired: `invitation-expired`, with no accept or decline button.

A caller who is not the match's volunteer gets 404 from the read, and the screen shows "Your
invitation could not be loaded". With no session the route goes to
`/sign-in?return=/invitations/<matchId>`.

## Prepare and reach the screen

Run the Doctor checks in SKILL.md first. A new edge function needs
`bunx supabase functions serve --env-file supabase/functions/.env` from this checkout. No
provider key is needed.

The volunteer and the match need three operator steps; the transcript names each one:

1. A linked GitHub identity has no product path (the OAuth consent step is a human browser
   step). After email signup and confirmation, insert an `auth.identities` row with
   `provider = 'github'` for the user, as the acceptance helper does, then call
   `complete-signup` with `accountType: "volunteer"` (a product path).
2. A confirmed brief comes from the Discovery chat, which needs the provider key. Without it,
   insert `brief_revisions` revision 1, `discovery_confirmations`, a current `discovery_scopes`
   row and `discovery_files` rows, as `tests/at/suites/req-007/_screen.ts` does.
3. A platform administrator (admin users API plus the `accounts` insert; see
   [README.md](README.md)) calls `match-volunteer` for each project. One volunteer can hold
   one invited match per project, so each match needs its own project.

To reach the expired state, update the match: `created_at` seven days and one minute ago,
`answer_by` one minute ago. The next read expires it.

## Drive it

`bun .claude/skills/verify-ai4good/scripts/drive-invitation-screen.ts [outDir]` makes one NGO
(signup, confirmation, completion, profile "Northside Community Kitchen" in United Kingdom),
three projects, one volunteer, the operator steps above and three matches. Then it starts its
own Vite and runs these steps at 1440 by 1000, with a phone pass at 390 by 844. It prints one
`PASS` line per step and never prints the credentials.

1. Sign in as the volunteer on `/sign-in` (it lands on `/volunteer`), open the first match. The title, NGO name and
   country, six brief sections, one open question and "Small tool" show.
   `brief-files-locked` shows and `reference-file-list` does not.
2. Phone: the same invitation, files still locked.
3. Accept (`consent-accept-button`), tick `terms-agree-checkbox`, `terms-submit-button`.
   `consent-confirmed` and two `reference-file-item`s show. The match row is `consented`, one
   `volunteer_terms` acknowledgment for version `1` exists, the project's
   `assigned_volunteer_id` is the volunteer, and the events are `invited` and `consented`.
4. Phone: reload shows the files.
5. Second match: Decline, reason `skills`, a note, `decline-submit-button`.
   `invitation-declined` shows the note. The row is `declined` with that reason and note, and
   the events are `invited` and `declined`.
6. Phone: the declined view.
7. Third match (answer-by passed by the operator): `invitation-expired` shows with no accept
   button. The row is `expired`, and the events are `invited` and `expired`, the expired one
   with the reason `no answer by <date>` and no actor.
8. Phone: the expired view.
9. The NGO admin reads the first match over HTTP: 404 `no-such-match`, byte-identical to a
   made-up match id, while the volunteer gets 200. Signed in on the app, the admin opens
   `/invitations/<first match>` and sees "Your invitation could not be loaded".

## What proves it

The URL and the view after each move, the `volunteer_matches`, `acknowledgments`,
`projects.assigned_volunteer_id` and `volunteer_match_events` rows after steps 3, 5 and 7,
the two 404 bodies in step 9, and the screenshots (`rows.json`, `transcript.json` and the PNGs in
the out dir).

## Gotchas

- The NGO short name is the last word of the organisation name, lower case. A name like
  "Discovery drive 1797625685904" makes it a number, so the drive sets a real name first.
- With no country, the place line reads "· ·".
- The header line always says "Vetted by ai4good"; the drive's organisation is not vetted.
- The acceptance suite's integration tier drives the same route
  (`tests/at/suites/req-007/_screen.ts`, AT-007.33 to .43).
