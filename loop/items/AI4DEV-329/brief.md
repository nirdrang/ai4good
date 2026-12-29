# Brief for AI4DEV-329 (public list error for other users)

Chain: AI4PM-19 (authentication and org membership) > AI4DEV-50 (authentication dev root) > AI4DEV-329 (public list error for other users)
Branch: claude/project-thread-2ol51a (cloud thread branch; the board's own branch name is nirdrang/ai4dev-329-public-list-works-for-a-signed-in, and the pull request links the item with one `Closes AI4DEV-329` line)
PRD slice: loop/out/pure-s4-req-007-012.md, the public listing line, verbatim up to its first stop:

> - **Public listing (read-only v1):** every project is listed newest-first from intake submission (REQ-011); volunteers may mark interest from the intake card onward, and the concierge matches only once the project is `open`.

Acceptance test text (.taskmaster/docs/acceptance/at-req-001.md):

> AT-001.24 (P0) — Given a logged-out visitor, When they browse, Then only public surfaces render (listings, project pages); every authenticated surface redirects to sign-in.

Item text:

> A signed-in volunteer, or an admin of a different organisation, who opens another organisation's public list (/projects/<org>) gets the error "This is not available right now. Try again in a minute." and a header that says "Not signed in". The list of projects does not show.
>
> Cause: src/lib/intake-port.ts load() calls project-intake for the page's organisation whenever the person is signed in. For a non-member it answers 404 ("no such thing is visible to this caller"), and the whole screen fails.
>
> This already happens on main for a direct visit. The sign-in return address (PR 182) adds one more way in: Sign in on that list now returns the person to it.
>
> **Needs a UI decision before build:** how the public list looks to a signed-in non-member (header label, Account button, whether "Your projects" shows, where Sign in goes). Per the project rule, bring Nir the options as phone screens or a video clip after the reviewers.
>
> Found by the Gemini reviewer while checking PR 182 (repro: volunteer opens /projects/<orgA>, taps Sign in, signs in, lands on the error).

Acceptance tests: no test id names this case yet. Register the next free AT-001 id through
`atTest`, beside AT-001.50 in tests/at/suites/req-001/h-sign-in-return.test.ts, and add it to
tests/at/expected/req-001.json. AT-001.24, AT-001.50 and AT-003.25 to .28 must stay green.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
**The first step is phone screens of the options, for Nir to pick from.** Reproduce the error on
the running app, render today's screen and each option at 390 by 844, publish them as one
artifact with a recommendation, and ask with a decision card. Write the product code after Nir
answers.
The open pull request that turns the Account pop-up into a Settings page edits the same header.
Take its merged form as the base when the build starts.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, and no open question
   to Nir. Nir's ruling of 2026-12-26 lets such a pull request merge without a separate "merge".
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-329`.

## The evidence bar
- `bun run at:verify req-001 --tier loop --expect` and `--tier integration --expect` pass on the
  final head, and so does req-003. Name each check, its exit code, its counts and its timestamp.
- The running app shows the list to a signed-in volunteer and to another organisation's admin.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. In the cloud, serve functions with
  `bunx supabase functions serve --env-file supabase/functions/.env` (needs the CA bundle lines).
- Vite in the cloud needs `vite dev --host 127.0.0.1`.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
