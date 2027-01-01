# Interrogate: NGO trial screen build

Intent: the NGO's trial screen as real components on sample data, matching AT-026.43 to .47 and the canvas, with the coordinator screens unchanged when no trial is set.

Adversaries:
- Codex, gpt-6.2-sol, xhigh, isolated-write through pstack-runner, at 1a8e4921. Report: codex.md, receipt codex-receipt.json.
- Gemini (agy, gemini-4-neon, high): named dropout, no allowance until 2 January 21:55 Israel time.
- Claude, opus, medium (pstack-opus-medium), isolated-write in its own worktree, at 01905986. Report: claude.md.

Verified findings (each rerun by the lead from the report's own command, then rerun on the fix):
1. Undo of a fix check restored an unsent check stuck in the strip's discard question. Command 42. Fixed: the strip forgets its question when its draft is gone. Rerun: "strip buttons 1 1 ask 0".
2. The pinned message covered the fix link's target and the question link's target. Command 42. Fixed: leaving home and the fix link clear the message. Rerun: the targets hit-test as trial-report and the questions heading, messages 0.
3. After a send-back the building card and note stayed above the screen. Command 43. Fixed: after a send the page scrolls to the building card or to the reports, clear of the message. Rerun: card at y 108, note at y 229.

Dropped: none from Codex. Command 40 timed out on a locator in the rerun; its finding is the same as finding 1, proved by command 42.

Claude findings (each rerun by the lead from the adversary's scripts, with its one-line sample change, then rerun on the fix):
4. Undo of "works now" on one fix replaced a typed, unsent check of another fix. Script e-follow.mjs, scenario B. Fixed: a displaced check is kept under its report and comes back when that fix's check opens again. Rerun z-recover.mjs: "B recovered: B text for r9".
5. "Still not working" on a second fix dropped a typed check of the first fix (the canvas did the same). Scenario A. Same fix. Rerun: "A recovered: A text for r1".
6. The "works now" message lowercased the part name ("google sign-in"). Scenario C. Fixed. Rerun: "Google sign-in works now".
7. With the report form open, the coordinator's questions stayed under it, so two "Something else" choices showed. Script c-nav.mjs. Fixed: the home page shows the form alone while it is open, as the canvas's report page does. Rerun: only trial-report-part offers "Something else".
   Declined: the menu's "Questions and updates" does not leave the open form (d-navhome.mjs). The coordinator's navigation does nothing for the page already open; changing that is coordinator code. Discard and Send leave the form, and the draft survives leaving through any other page.

Dropped from Claude: none.

Comment audit (pstack:comment-sicko): no comments in the diff or in the files it imports. Report: comment-audit.md.
