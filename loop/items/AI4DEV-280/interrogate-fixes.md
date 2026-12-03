# Interrogate and round 5 persona findings: what to fix

Repros: `.claude/worktrees/interrogate-codex/.interrogate-sign-in/browser.cjs <url> <scenario>` (Codex adversary), run against `design/astra/dist` served on any port. Each finding below was rerun by the lead on head e869cea and reproduces.

## Defects to fix

1. **GitHub can be linked to a second account** (scenario `github-link`). @samrivera is linked to sam.rivera@gmail.com; a second volunteer account links @samrivera too, and the next GitHub sign-in lands on the second account. In the app GitHub refuses an identity already linked to another account. The fixture world refuses that link; the screen says "This GitHub account is already linked to another ai4good account. Sign in with GitHub to use that account, or link a different GitHub account." and stays on the link step.
2. **The reset form inherits state from sign-in** (scenario `reset-address`). After a reset request for Dana, typing Sam's credentials on sign-in, then opening Dana's reset link: the new password field is not empty, and after saving, sign-in is prefilled with Sam's email. Opening a reset link starts the new password empty; after saving, sign-in is prefilled with the email of the account whose password changed.
3. **A late resend answer re-enables Finish sign-up while it saves** (scenario `confirm-resend-race`). Each pending call clears only its own busy state; one call's answer never re-enables a control another pending call disabled.
4. **A long organisation name scrolls the 320 px finish screen sideways** (scenario `ngo-overflow`). Consent text wraps inside the form at any name length.
5. **A send to a second address hides the first address's wait** (scenario `confirm-countdown`). The wait is per address and mail kind, as in the fixture world (round 2 lead call). The screen keeps the last send time for each address and kind it has seen, so returning to the first address shows its countdown and a disabled resend.
6. **Sign-in layout flips after a wrong password following Finish later** (scenario `finish-later-order`). The order of the email form and the provider buttons stays the same while the person corrects a password.
7. **Sign-in provider buttons keep idle labels while opening** (scenario `provider-labels`). The tapped one reads "Opening Google…" or "Opening GitHub…", as on sign-up and in the canvas review record (design/canvas/sign-in/review.md line 111).
8. **A Back button on "Choose a new password" that does nothing** (Codex Dana round 5): reset request, page Back, Send reset link again, open the preview reset link, press browser Back immediately. A Back button appears on Choose a new password; pressing it only hides it. On the reset step the header Back either works or is absent; after the reset link is opened it is absent (browser Back stays on the step, as now).

## Test gaps to close

9. AT-001.44 must fail when the Terms box stays ticked after the organisation name changes (the Codex adversary's `consent-mutation.ts` mutation passes it today).

## Declined (lead calls)

- Password length by visible characters (both adversaries): the design (design.md line 45) and the canvas pin `Array.from`; the auth service counts on its own terms, so screen wiring aligns the two. Raised to Nir in the PR.

## Done when

Each defect 1 to 8 has a loop-tier assertion in `tests/at/suites/req-001/g-sign-in-screens.test.ts` or a fixture-world selftest that fails before the fix and passes after; item 9 likewise. `bun run at:verify req-001 --tier loop --expect` exits 0, `bun run typecheck` exits 0, `bun run design:astra:build` builds, and every repro scenario above prints the expected values.

# Gemini adversary (report: codex-review/interrogate-agy.md, run on 4a16b8d)

Its findings 3, 4 and 7 match items above (3 and 4 fixed in 976e762; 7 declined). The lead checked the rest on head 7936b8c.

## Defects to fix

10. **Sign-in shows no port refusal** (Gemini 1, confirmed by reading: `SignInStep` and `SignUpStep` never render `draft.failure`). An `unavailable` refusal from Google or GitHub sign-in, from "Send the confirmation link again", or from sign-up is invisible. Every step that can receive a `failed` event renders `<Failure message={draft.failure} />`.
11. **A too-soon sign-up opens "Check your email" only because the fixture world changes the session on a refusal** (Gemini 2). The screen opens "Check your email" for that address with the countdown from `retryInSeconds` on its own, whatever `port.session()` says, and the fixture world no longer has to change the session on a refused sign-up (keep it consistent with the real service: a refused sign-up changes nothing).
12. **A late answer moves the person off a step they chose meanwhile** (Gemini 5, scenario 1A rerun by the lead: sign-up submitted at demo pace, then "Sign in" pressed: `#auth/sign-in -> #auth/check-email` 1.5 s later). An answer whose call started on another step than the one now shown neither navigates nor moves focus; it only clears its own busy state and stores data (wait times, session through `subscribe`). A session that the route rules force (signed in goes home, unfinished goes to finish) still applies through `resolveStep`, as now.
13. **A refused submit leaves a shown password visible** (Gemini 6): the `failed` event hides the password, as design.md says for every failed submit.

## Done when

As above: an assertion that fails before and passes after for each of 10 to 13 (a custom `AuthPort` in a selftest or the loop-tier screen test, using the existing `withSignIn`/screen host; no new harness machinery), typecheck, loop verify `--expect`, fixture selftests, design build.
