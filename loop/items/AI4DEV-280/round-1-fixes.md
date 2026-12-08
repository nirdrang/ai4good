# Round 1 persona review: what to fix

Reports: `loop/items/AI4DEV-280/codex-review/round-1-*.md` (Dana and Sam, each played by Codex, Gemini and Claude).

## Defects to fix

1. **Browser Back never leaves the site, and never shows a step the session may not see** (Codex Dana 1, Codex Sam 1-4, Claude Sam 1-2, Claude Dana 2). Today a session change navigates with `replace`, so browser Back after Continue with Google or GitHub, after the confirmation link, or on Choose a new password jumps out of ai4good to a blank page. Lead call: every step change pushes a history entry; the step table keeps deciding what a session may see, and when the requested step resolves to another one the screen replaces that entry with the resolved step. So Back from the finish step stays on the finish step (the account exists; Finish later is the way out, review record round 3), Back from Choose a new password stays there, and no Back press leaves the site while ai4good still has an entry behind it. The in-page `auth-back` keeps its current rule (shown only where the canvas shows it).
2. **Resend then a quick "Open the confirmation link" breaks the finish step** (Claude Dana 1: "Sign in again to finish signing up", 7 of 7 quick tries). Find the race between the pending resend and the confirmation in the fixture world or the screen, and fix the root cause.
3. **"Sent again" stays disabled for good** on "Resend the email" and on "Send another reset link" (Codex Dana 2-3). Lead call: show "Sending…" while the call runs, then "Sent again" with the status line; the button returns to its normal label and works again after 60 seconds (the auth service's resend limit). Keep the timer inside the screen; the fixture world needs no clock.
4. **A new password equal to the current one is accepted** (Codex Dana 4). The auth service refuses it. Add a refusal kind `same-password` to the port; the fixture world refuses it; the screen shows "Choose a password different from your current one." at the new-password field, as a field error.
5. **Sign-up with an email that already has an account** (Claude Dana 3): the screen shows "Check your email" (correct: the app must not reveal whether an account exists), but the shell's preview box shows nothing. In the shell only, the preview box says: "This email already has an account in this preview, so no confirmation link was sent. The real app sends nothing either. Sign in or reset the password instead." with the same layout as the unknown-email reset line.
6. **The desktop preview box covers the screen** when its text is long (Gemini Dana 1-3, Gemini Sam 1-2): it widens to fit one line and blocks clicks on Back, Send another reset link and Back to sign in. Give the shell's preview box a fixed maximum width with wrapping (`overflow-wrap:anywhere` for emails) so it never overlaps the screen or the brand panel on desktop, and sits directly under the screen's buttons on a phone with no blank gap (Gemini Dana hint).

## Hints to apply (lead calls)

7. Sign-in tab order: Email, Password, Show, then "Forgot password?" (keep its place visually next to the Password label; change only the DOM/tab order, e.g. render it after the input and position it). (Claude Sam, Claude Dana.)
8. The account type cards get a clearly visible focus ring when their radio has keyboard focus (Claude Sam).
9. On desktop, "Send the confirmation link again" wraps inside its button instead of spilling out (Codex Dana).
10. After Finish later, the notice names the method used: "…sign in with Google …", "…sign in with GitHub …", or "…sign in with your email and password …" (Codex Sam).
11. "Use a different email" keeps the account type the person chose (Claude Dana, Gemini Dana); on the standalone check scenario the seeded type is used.

## Declined (lead calls, no change)

- The old confirmation link still confirms the old address after "Use a different email" without a new send (Claude Sam 3): a link already sent in a real email keeps working; the round 4 fix (Back restores the sent address) stays.
- Showing the full GitHub link facts on the sign-up page, a confirm step before linking: the volunteer note already says required and permanent, and GitHub's own consent page asks in the app (review record rounds 2-4).
- Plainer authority statement, lockout counts, lost-email recovery, privacy note on sign-in: product or legal copy for the founder.

## Done when

Each defect above has a loop-tier assertion in the existing sign-in screen tests where the test text covers it (Back behaviour, resend re-enable, same-password refusal), `bun run at:verify req-001 --tier loop --expect` exits 0 with AT-001.42 to .49 green, `bun run typecheck` exits 0, and `bun run design:astra:build` builds.
