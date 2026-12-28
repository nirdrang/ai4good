# Wired project page screen (desktop and phone)

Anyone opens `/projects/<org>/<project>`. The route
(`src/routes/projects/$organizationId_.$projectId.tsx`) mounts `ProjectPageScreen`
(`src/components/project-page`) on `projectPagePort` (`src/lib/project-page-port.ts`), which
calls one edge function, `project-page` (see [project-page.md](project-page.md)). The screen
holds no key and reads no table. Every viewer sees the project identity, the stage steps, the
need, the requirements and the reference files. The organisation's admin and the assigned
volunteer also see Your workspaces, and they and a platform administrator see the file Open
buttons.

The screen leaves for real routes, and browser Back returns to it with focus on the pressed
control (the route stores it in the history entry as `projectPageBack`):

- Answer now, Answer the questions, Open the requirements workspace, Read the requirements:
  `/prd/<org>/<project>`.
- Your projects (NGO admin): `/home`.
- Public projects, for the NGO admin and a signed-out visitor: `/projects/<org>?view=list`.
- Read the full brief, for the NGO admin outside the public preview:
  `/discovery/<org>/<project>#review`.
- Sign in: the Sign in dialog's first button goes to `/sign-in?return=<this path>`, which comes
  back to the page after a password, OAuth or email-link sign-in and replaces the `/sign-in`
  history entry. A return path that is not a same-origin path, holds a backslash or a control
  character, or is `/sign-in` itself is dropped, and the sign-in ends on `/home`.

These still open the screen's placeholder dialog, because no screen exists for them yet: UI
Design, Your work (the volunteer home), the brief for anyone but the NGO admin (and for the NGO
admin in the public preview), and Public projects for any other signed-in person, because the
organisation's list answers 404 to a non-member and no public list exists outside an
organisation. A file's Open
opens a dialog whose `file-download` button asks `project-file` for a short-lived signed link
with the caller's session and follows it.

## Prepare and reach the screen

Run the Doctor checks in SKILL.md first. The `project-page` function needs
`bunx supabase functions serve --env-file supabase/functions/.env` from this checkout. Start the
app with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set to the local status values
(`--host 127.0.0.1`). `scripts/prepare-project-page.ts` seeds the cast and one project for a
stage and prints the URL and the sign-in emails (never the password).

## Drive it

`bun .claude/skills/verify-ai4good/scripts/prepare-project-page.ts <looking|prd|design>`
prepares the data. Then, at 1440 by 1000 and at 390 by 844:

1. Open the printed URL signed out. `project-title` shows, no `workspaces`, no `file-open-*`.
2. Press Sign in, then "Sign in and come back", and sign in as the printed NGO admin: the page
   comes back. At `prd`,
   `ws-prd-state` reads "Waiting for you" and `prd-workspace-open` reads "Answer Maya's 2
   questions".
3. Press `prd-workspace-open`. The URL is `/prd/<org>/<project>`. Browser Back: the page shows
   and `prd-workspace-open` has focus.
4. Press "See what anyone sees" (`public-preview-open`): the body matches step 1.
5. Sign in as the volunteer: `ws-prd-state` reads "Now". Sign in as the other organisation's
   admin: the page body matches step 1.

## What proves it

The edge function's answer for each viewer (no `workspaces` for an outsider), the URL after
each move, and screenshots. The acceptance suite's integration tier drives every scenario
(`tests/at/suites/req-010/h-project-page-screen.test.ts`, AT-010.24, .25, .27 to .29, .31 and
.32; .26 and .30 wait for UI Design and requirement status).

## Gotchas

- The seed stores no file bytes. To prove a download, upload bytes first to
  `storage/v1/object/discovery-files/<project>/<file>` with the service role key, or
  the signed link answers 404.
- An OAuth or email-link return to `/sign-in?return=...` works locally because
  `additional_redirect_urls` in `supabase/config.toml` allows `http://127.0.0.1:*/**`. On a hosted
  project, check that its redirect URL list allows `/sign-in` with a query string.
