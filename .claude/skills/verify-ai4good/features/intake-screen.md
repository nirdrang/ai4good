# Wired intake screen ("New request")

A signed-in NGO admin opens `/projects/:organizationId`. The route mounts `IntakeScreen` on
`intakePort` (`src/lib/intake-port.ts`), which calls edge functions only: `project-intake`,
`project-need`, `public-projects`, `discovery-message` and `discovery-conversation`. The screen
holds no key and reads no table. A visitor without a session sees the public list, and Sign in
opens the real sign-in screen with the list as the return address. A signed-in person who is not a
member of the organisation (`project-intake` answers 404) also sees the public list. The port reads
`account-status` for their header: a volunteer gets Your work, another organisation's admin gets
Your projects, and both leave for their own page.

## Prepare and reach the screen

Run the Doctor checks in the verify skill first; the edge runtime must mount this checkout and
must boot (a runtime that cannot fetch its npm modules answers 503 `BOOT_ERROR` for every
function). Run `bun .claude/skills/verify-ai4good/scripts/prepare-intake-page.ts [outDir]`. It
signs up and confirms a throwaway NGO admin, completes the NGO, and prints the email, password
and page URL. Keep the credentials out of evidence. Start the app with `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` set to the local status values (`bun run dev`, with
`--host 127.0.0.1` where IPv6 is missing), open the URL and sign in.

## Drive it

`bun .claude/skills/verify-ai4good/scripts/drive-intake-screen.ts [outDir]` runs steps 1 to 5 on
desktop, checks the rows and answers after each, and takes a phone screenshot of Your projects and
the form.

1. Sign in from the public list. The new organisation's profile is unfinished, so `/home`
   opens the profile form first. After the profile is saved, the public list opens again
   (`?view=list`). Your projects is empty. Start a new project. Type a title: the draft saves itself, and
   `need_intakes` holds one `draft` row for the organisation. A second `start` while it exists
   is refused `draft-exists`.
2. Clear the title and description: the draft row and its project row are gone (`discard`).
3. Fill the form, preview, tick the confirmation and post. The need is `discovery_in_progress`,
   one `need_intake_submitted` audit row exists, `public-projects` lists the card first, and
   `public-project` answers 200 for it. The planning chat view shows the first AI message once
   the opening turn settles.
4. Put a phone number in the title: the screen blocks posting. The same text sent straight to
   `project-need` `submit` is refused 400 `personal-details`.
5. Edit the posted card from Your projects. The new title shows on the public list. Delete the
   project from the edit view: `projects.deleted_at` is set, the card leaves `public-projects`,
   and `public-project`, `need-intake` and `discovery-conversation` answer as for a missing
   project.
6. Decline a posted request (a `discovery_declines` row for a chat in the `declined` state). Its
   card in Your projects says Not a fit, with the date and a fold that holds the reason and the
   next step. It opens the past planning chat and the edit view, which does not ask for the
   urgency. The card leaves `public-projects`, and `public-project` still answers 200.

## What proves it

The rows after each step (`need_intakes`, `projects.deleted_at`, `audit_events`), the
`public-projects` answer before and after posting and deleting, and screenshots at 390 by 844
and 1440 by 1000.

## Gotchas

- The acceptance suite's integration tier drives the same route (AT-003.19 to .25, .28 and .29). It
  renames the seeded admin to `dana@harborkitchen.org` and soft-deletes the projects of its own
  earlier seeds so the shared public list matches the screen design's world.
- The planning chat link under the first AI message points at the project whose opening the
  screen asked for last.
