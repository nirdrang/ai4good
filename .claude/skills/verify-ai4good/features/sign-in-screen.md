# Wired sign-in screen

The `/sign-in` route mounts `AuthScreen` (`src/components/sign-in`) on `authPort`
(`src/lib/auth-port.ts`). The port calls Supabase Auth from the browser with the publishable
key, and the edge functions `account-status` (read) and `complete-signup` (write). The screen
reads no table and holds no secret. Steps are the `?step=` search value: `sign-up`,
`check-email`, `finish`, `sign-in`, `forgot`, `forgot-sent`, and the recovery form.

## Prepare and reach the screen

Run the Doctor checks in SKILL.md first. Start the functions from this checkout with
`bunx supabase functions serve --env-file supabase/functions/.env`. Start the app with
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set to the local status values and
`node node_modules/vite/bin/vite.js --host 127.0.0.1`. Open `/sign-in`. A signed-in browser is
sent on to its landing page, so clear `localStorage` and `sessionStorage` before the next
sign-up or reset in the same context.

## Drive it

`bun .claude/skills/verify-ai4good/scripts/drive-sign-in-screen.ts [outDir]` starts its own
Vite, runs every step below at 1280 by 800, then a phone pass at 390 by 844, and writes
screenshots and `transcript.json`. The mail catcher is Mailpit on the 44324 port.

1. Sign up as a nonprofit at `?step=sign-up` (`type-ngo`, `signup-email`, `signup-password`,
   `signup-submit`). The screen shows Check your email with the address (`check-email`).
2. Sign in before confirming. `signin-error` reads "Confirm your email before you sign in. Open
   the link we sent to <email>." with a button to send the link again.
3. Open the signup link from the mail catcher (HTTP GET, no redirect following). Sign in with a
   wrong password: "That email and password do not match. Try again, or reset your password."
4. Sign in with the right password. The Set up your organisation form shows (`finish-ngo-form`).
   Fill name, full name and role, tick both boxes, press Finish sign-up. The browser lands on
   `/projects/<organizationId>`. Read back over `DB_URL`: the organisation, the `admin`
   membership, and one acknowledgment with the signer name, the title and the attestation.
5. Reset. Clear browser storage, open `?step=forgot`, send the link (`forgot-email`,
   `forgot-submit`): `reset-sent` shows. Open the `recovery` link from the mail catcher in the
   browser. The Choose a new password form shows. Save the old password: "Choose a password
   different from your current one." Save a new one: sign-in shows "Password changed. Enter your
   new password below." The old password is now refused and the new one lands on the projects
   page.
6. Volunteer. Clear storage, sign up as a volunteer, confirm, sign in. The form says Link your
   GitHub account. A linked GitHub identity has no product path in a test run, so the operator
   inserts one into `auth.identities` for that user (`provider = 'github'`, `identity_data`
   with `user_name` and `full_name`, built with `jsonb_build_object`; a bound JSON string is
   stored as a string and the account reads as unlinked). The transcript says so. Reload: Review
   and finish shows with `github-linked`. Tick the terms, finish. `signed-in-home` shows "Your
   volunteer profile". The `acknowledgments` row has a null `signer_title` and a null
   `authority_attestation` (see [volunteer-signup-github-gate.md](volunteer-signup-github-gate.md)).
7. Sign out (`sign-out`). The URL is `/sign-in?step=sign-in`.
8. Phone pass: sign-in, the wrong-password error, sign-up, forgot, and the projects landing, with
   no horizontal overflow.

## What proves it

The text on screen after each step, the URL after finish, the rows read back for steps 4 and 6,
the mail catcher links, and screenshots at 1280 by 800 and 390 by 844.

## Gotchas

- The Google and GitHub consent steps are human browser steps and are not driven.
- Access tokens last 120 seconds; the drive signs in again when it needs a token.
- Mailpit holds every earlier message for the address. Use a fresh address per drive.
- `account-status` answers every screen render; see [account-status.md](account-status.md).
