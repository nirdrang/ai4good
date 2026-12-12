I found eight issues in the volunteer invitation handoff. The [findings report](/tmp/volunteer-invitation-audit.3CA8Xf/findings.md) gives the exact command, observed output, and expected behavior for each. The [command transcript](/tmp/volunteer-invitation-audit.3CA8Xf/commands.md) includes the passing checks and setup attempts.

1. **Shift+Tab escapes Decline on phone and desktop.** Two presses from the note field land on the background terms button. Enter opens Terms and dismisses Decline, violating AT-007.43.
2. **The pilot’s accepted view assumes kickoff while the funding rule stays open.** AT-007.40 shows the PRD workspace for a consented match. AT-006.45 still requires consent to enter the waiting-for-funding state without kickoff.
3. **The accepted screen gives the wrong AI-key timing.** It says the key comes with Build. REQ-016 says it is issued at kickoff.
4. **The invitation drops parts of the confirmed brief.** The boards have six fixed sections and omit kept open questions that the Discovery publish preview tells NGOs volunteers will see.
5. **The expiry rule uses two different starting events.** AT-007.33 counts seven days from the match. REQ-007 counts from when the invitation is sent.
6. **Escape during a save differs from the test.** Chromium showed the Decline dialog staying open during saving. AT-007.43 says Escape closes it.
7. **Several working interactions lack acceptance assertions.** These include sign-out and sign-in, backdrop behavior, Browse and Help after decline, and opening the selected reference file.
8. **The review record is unfinished.** The canvas version, persona review table, and completion call are still template markers.

The acceptance ID check passed with 41 IDs in bijection, and the loop-tier run matched all 41 pending declarations. PRD assembly reproduced the file exactly, with only the two intended source edits. The tree check passed for the volunteer invitation requirement and reproduced the same pre-existing Discovery manifest failure at both the merge base and HEAD. The worktree stayed clean.