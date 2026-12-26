# Brief for AI4DEV-318 (sign-in returns to start page)

Chain: AI4PM-19 (authentication and org membership) > AI4DEV-50 (authentication dev root) > AI4DEV-318 (sign-in returns to start page)
Branch: claude/project-thread-cbgqvs (cloud thread branch; the board's own branch name is nirdrang/ai4dev-318-sign-in-returns-you-to-the-page-you, and the pull request links the item with one `Closes AI4DEV-318` line)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-001, the lines this item touches, verbatim:

> - Sign-in by email/password, GitHub, or Google. [...]
> - Sign-up starts with the account type, NGO or volunteer; platform admin is never offered. [...] Sign-up is complete only after its finish step [...] A sign-in to an account that has not finished returns to that step. [...]

Acceptance test text (.taskmaster/docs/acceptance/at-req-001.md):

> AT-001.24 (P0) — Given a logged-out visitor, When they browse, Then only public surfaces render (listings, project pages); every authenticated surface redirects to sign-in.

Item text:

> After sign-in, a person goes back to the page they started from. The planning chat also stops using its own old sign-in form.
>
> Today:
> * Sign in on the public list (/projects/<org>) opens the real sign-in screen, but a successful sign-in always lands on /home. The person loses the list they were reading.
> * A signed-out person who opens a planning chat link (/discovery/<org>/<project>) sees an old plain form. It has email and password only: no Google or GitHub, no "Forgot password", no way to create an account.
>
> Wanted:
> * The sign-in screen keeps a "return to" address. After a successful sign-in, it opens that page. With no address, it lands on /home as today.
> * A new organisation still finishes its profile first. After that it returns to the page it came from.
> * The planning chat sends a signed-out person to the real sign-in screen, with the chat as the return address. The old form (src/components/password-sign-in.tsx) is deleted once nothing uses it.
> * Only same-site paths are accepted as a return address.
>
> Visual proposal with real phone screenshots: https://claude.ai/artifact/CAQR1AJxDu5ch4bBAjZVUs (Nir approved it 2026-12-19: "File it I like you proposal").
>
> Agent notes: The public-list route calls navigate({ to: "/sign-in" }) in src/routes/projects/$organizationId.tsx. src/routes/sign-in.tsx sends a signed-in person to /home at about line 79. src/routes/discovery/$organizationId.$projectId.tsx renders PasswordSignIn when signed out. The verify-ai4good drive drive-intake-screen.mjs signs in and then opens /projects/<org> by hand; it can drop that step once return works. drive-discovery-screen.mjs and drive-prd-screen.mjs fill the old form by label and must move to the real sign-in screen's testids (signin-email, signin-password, signin-submit).

Acceptance tests: no test id names the return address yet. Register a new id in
.taskmaster/docs/acceptance/at-req-001.md through `atTest` (next free AT-001 number), body in
tests/at/suites/req-001/g-sign-in-screens.test.ts beside AT-001.42-.49, and add it to
tests/at/expected/req-001.json. AT-001.42-.49 must stay green.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
The screen effect was approved by Nir in the linked proposal; a new UI choice beyond it goes
to Nir as a video clip of the options, after several reviewers.
Send lookups that do not depend on each other together in one message.
In the pull request title and body, name no item id except this branch's own (`Closes AI4DEV-318` alone on its line).
Before the pull request, run deslop, the comment audit and interrogate.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Merge with `gh api` squash merge. The merge closes the item on the board through the
   pull request link. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-318`.

## The evidence bar
- `bun run at:verify req-001 --tier loop --expect` and `--tier integration --expect` pass on
  the final head, run as background shell commands. Name each check, its exit code, its counts
  and its timestamp in the Verification section.
- The verify-ai4good drives for the sign-in, intake and planning chat screens pass against the
  running app.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. In the cloud, serve functions with
  `bunx supabase functions serve --env-file supabase/functions/.env` (needs the CA bundle lines).
- Vite in the cloud needs `vite dev --host 127.0.0.1`.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
