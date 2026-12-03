# Round 3 persona review: what to fix

Reports: `loop/items/AI4DEV-280/codex-review/round-3-*.md`. ALL WORKS: Gemini Dana, Gemini Sam, Claude Dana. Codex Dana 3, Codex Sam 4, Claude Sam 2.

## Defects to fix

1. **A GitHub sign-in finds the account by email, not by the linked GitHub identity** (Codex Sam 1). Sam confirmed `sam.rivera+linkedagain@gmail.com`, linked @samrivera, finished, signed out; Sign in with GitHub then opened a second, unfinished account under `sam.rivera@gmail.com`. In the app a linked identity signs in to the account it is linked to. The fixture world looks up a GitHub sign-in by the linked handle first, and a Google sign-in by the Google email; it creates a new account only when no account holds that identity.
2. **A late answer overrides a session that changed meanwhile** (Codex Sam 3). While "Creating your account…" was pending, the outbox link confirmed the account; the late sign-up answer then sent the screen back to "Check your email". Root cause in the screen: it applies a call's session result even when the port reported a newer session through `subscribe` while the call was pending. Rule: a call result never replaces a session that changed after the call started (track a session version, or have the port return results that the world has already superseded as refusals). Fix in the screen (the real transport will have the same race) and make the fixture world consistent.
3. **A reset link works twice** (Codex Sam 4). After a too-soon second reset request, the outbox still offered the link that had already been used. A reset link works once: using it removes it from the outbox, whatever happened to later requests.
4. **A stale confirmation link after switching to GitHub** (Claude Sam 1). After "Use a different email" and then Continue with GitHub, the outbox still offered the confirmation link for the first, unconfirmed address; opening it only hid the box. In the app that link confirms that other account and signs it in. In the fixture world, opening it confirms that account and makes it the session (the screen then shows its finish step), and the outbox says which address it confirmed.
5. **The sign-up sample has no accounts, so the sample emails sign up as new there** (Claude Sam 2). Keep the sign-up sample empty (it is where Dana and Sam sign up fresh), and say so in the shell's preview box on the sign-up step: "Design preview only: this sample starts with no accounts, so Dana and Sam can sign up from the start. Google signs up as Dana for a nonprofit and as Sam for a volunteer; GitHub signs up as Sam."

## Declined (lead calls, no change)

- Google signing up a volunteer as Sam (Codex Dana 1-2): by design of the sample; item 5's preview text says so.
- Tab from Show goes to "Forgot password?" before Sign in (Codex Dana 3): the round 1 hint set this order on purpose (Email, Password, Show, Forgot password?, Sign in).

## Done when

Each defect has a loop-tier assertion or a harness selftest of the fixture world where it is observable without timing tricks (1, 3, 4; 2 through the world's pace or a pending call held open by the test), `bun run at:verify req-001 --tier loop --expect` exits 0 with AT-001.42 to .49 green, `bun run typecheck` exits 0, and `bun run design:astra:build` builds.
