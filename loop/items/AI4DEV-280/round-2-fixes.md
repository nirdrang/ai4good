# Round 2 persona review: what to fix

Reports: `loop/items/AI4DEV-280/codex-review/round-2-*.md`. Codex Sam and Gemini Dana: ALL WORKS. Codex Dana 7, Gemini Sam 1, Claude Dana 1, Claude Sam 1.

## Defects to fix

1. **The one-minute resend limit is not enforced** (Codex Dana 3-7). A second confirmation or reset mail goes out within seconds through another path: Resend right after the first send, "Send the confirmation link again" on sign-in, submitting sign-up or the reset form again. The auth service refuses a second mail to the same address within 60 seconds. Lead call: the fixture world enforces it per address and mail kind (confirmation, reset), and the port gets the refusal `{ kind: "too-soon"; retryInSeconds: number }`. Every resend control starts its wait from the last send of that mail, including the first send that opened "Check your email": it shows "Resend the email" disabled with "You can send another link in N seconds." counting down (this also answers the countdown hint from Claude Dana and Claude Sam), then enables. A form submit refused with too-soon (sign-up again, reset again) still opens its "Check your email" step, since a link is already on its way, with the countdown running. Keep the countdown timer in the screen, driven by the port's answer; the fixture world reads a clock it is given, so the tests can fast-forward with the page clock.
2. **Arrow keys on the account type cards after a click** (Gemini Sam 1): after clicking Nonprofit, ArrowDown moves the focus ring to Volunteer developer but leaves Nonprofit checked; the native radio-group rule is that arrow keys move focus and selection together. Find why (likely a separate focus target or a click handler that fights the native radio) and fix at the root, so click then arrows behaves like Tab then arrows.
3. **The simulated providers sign in as the sample people** (Claude Dana, Claude Sam): on sign-in, Google always means Dana and GitHub always means Sam, which reads as signing into someone else's account. This is a preview limit, not a screen defect. In the shell only, on the sign-in step, the preview box says: "Design preview only: Google signs in as Dana (dana@harborkitchen.org) and GitHub as Sam (@samrivera). In the app, each person uses their own Google or GitHub account."

## Hints to apply (lead calls)

4. Sign-in with a malformed email: keep the banner, and also mark `signin-email` invalid (`aria-invalid`, red border) and move focus to it (Claude Sam).
5. Focus after an action that removes or disables the focused control: after Link GitHub, focus goes to the `github-linked` box (make it focusable with tabindex -1 and a label); after a resend, focus stays on a live status line; after Sign out, the sign-in `signin-notice` gets focus (Claude Sam).
6. "Signed in as" shows the same line for the same person whatever the method: "Sam Rivera · @samrivera (sam.rivera@gmail.com)" for a volunteer, "Dana Okonkwo · Harbor Community Kitchen (dana@harborkitchen.org)" for an NGO (Claude Sam).
7. "Finish later" fills `signin-email` with the account's email on the sign-in step, on every start scenario (Claude Sam).
8. The sign-in GitHub note reads "For volunteers who have not linked GitHub yet, signing in with GitHub links it to your account for good." (Claude Sam).

## Declined (lead calls, no change)

- Sign-up with an email that already has an account shows "Check your email" (Codex Dana 1-2): intended, the app must not reveal whether an account exists; the shell's preview box already explains. Add this line to the personas' intended list.
- A confirm step before Link GitHub, Terms on the sign-up page, cancel on Choose a new password, plainer authority statement, account hand-over text, privacy line before choosing a type: product or legal copy for the founder, or GitHub's own consent page in the app.

## Done when

Defects 1 and 2 have loop-tier assertions in the sign-in screen tests (AT-001.43 or .48 for the resend wait through two paths; AT-001.49 for click then arrows), `bun run at:verify req-001 --tier loop --expect` exits 0 with AT-001.42 to .49 green, `bun run typecheck` exits 0, and `bun run design:astra:build` builds.
