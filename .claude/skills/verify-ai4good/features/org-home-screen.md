# Wired organisation home screen (profile and Your projects)

A signed-in NGO admin opens `/home`. The route mounts `OrgHomeScreen`
(`src/components/org-home`) on `orgHomePort` (`src/lib/org-home-port.ts`), which calls edge
functions only: `my-organizations` (read), `set-organization-profile` and `project-need`
`discard` (writes). The screen holds no key and reads no table. An admin whose organisation has
no mission or no country sees the profile form; otherwise Your projects: the organisation card
with its vetting state, and each project with its stage and next action. An NGO sign-in on
`/sign-in` lands on `/home`.

The screen leaves for real routes and browser Back returns to it:

- Start a project, Continue the draft, Start a project like this: `/projects/<org>?view=form`.
- View the public card, Public projects: `/projects/<org>?view=list`.
- Continue the planning chat, Read the past planning chat: `/discovery/<org>/<project>`.
- Read the brief: `/discovery/<org>/<project>#review`.

Before leaving, the route stores the scroll position, the focused button, the open decline
notes and the open organisation details in the history entry (`orgHomeBack`). Back restores
them, so focus returns to the button that was pressed.

## Prepare and reach the screen

Run the Doctor checks in SKILL.md first. A new edge function needs
`bunx supabase functions serve --env-file supabase/functions/.env` from this checkout. The
Discovery step needs model settings in that `.env` (`DISCOVERY_PROVIDER`, `DISCOVERY_MODEL`,
the key and, for an OpenAI-compatible provider, `DISCOVERY_BASE_URL`); never print them.
`scripts/prepare-intake-page.ts` signs up, confirms and completes a throwaway NGO admin with a
name only, which is the state that opens the profile form. Start the app with
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set to the local status values, sign in
on `/sign-in`.

## Drive it

`bun .claude/skills/verify-ai4good/scripts/drive-org-home-screen.ts [outDir]` prepares the
admin, starts its own Vite, and runs these steps at 1440 by 1000, with a phone pass at 390 by
844. It prints one `PASS` line per step and never prints the credentials. It spends one free
Discovery opening.

1. Sign in on `/sign-in`. The URL is `/home` and the profile form shows (`org-profile-form`),
   with `org-name` prefilled with the sign-up name.
2. Choose a country, leave the mission empty, Save (`org-profile-save`). `org-mission-error`
   shows and `organizations.mission` stays `null`.
3. Type a mission, choose a logo file (a 1400 by 700 PNG into `org-logo-input`; the browser
   shrinks it to 512 px and stores WebP or PNG), Save. Your projects shows
   `profile-saved-banner`, `org-vetting` reads "Not vetted yet", and `projects-empty` shows. The
   row has the mission and country, `website` null, and `logo` starting `data:image/` and
   decoding to under 2 MB.
4. Start your first project (`projects-start-button`). The URL is
   `/projects/<org>?view=form`. Fill title, description and urgency, review, tick the
   confirmation and post, as in [intake-screen.md](intake-screen.md). Wait until
   `discovery-start` names the request: the opening has settled.
5. Go to `/home`. The project card (`project-card`) shows "Planning chat in progress".
6. Continue the planning chat (`project-continue-discovery`). The URL is
   `/discovery/<org>/<project>` and the first AI reply shows (`article` named "AI reply").
7. Browser Back. Your projects shows and the focused element is that card's
   `project-continue-discovery` (`data-testkey` is the project id).
8. A platform administrator vets the organisation (admin users API, the operator `accounts`
   insert, then `set-organization-vetting` `vet`; see [set-organization-vetting.md](set-organization-vetting.md)).
   Reload: `org-vetting` reads "Vetted by ai4good".
9. Phone: Your projects, the profile edit form (open "Organisation profile", then `org-edit`)
   and the planning chat render.
10. Account (`account-button`), Sign out (`account-sign-out`): `signed-out-sign-in` shows. Sign
    in again on `/sign-in`: `/home` shows Your projects with the project.

## What proves it

The URL after each move, the `organizations` row after steps 2 and 3, the `need_intakes` stage
after step 4, the `org_vetting` row after step 8, and the screenshots (`rows.json` and the PNGs in
the out dir).

## Gotchas

- The drive opens the planning chat while the request form's opening reply may still run. The
  Discovery route's own opening is then refused 409 `turn-not-open`, and the route waits for the
  first reply instead of showing "You can't open this planning chat" (fixed 2026-12-11 after 2
  of 5 earlier drives showed that page).
- The history entry keeps `orgHomeBack` after a reload, so a reload right after Back still
  focuses the pressed button.
- The acceptance suite's integration tier drives the same route
  (`tests/at/suites/req-002/g-org-home-screen.test.ts`, AT-002.32 to .37 and .39).
