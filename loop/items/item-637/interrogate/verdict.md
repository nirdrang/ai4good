# Interrogate: NGO trial screen build

Intent: the NGO's trial screen as real components on sample data, matching AT-026.43 to .47 and the canvas, with the coordinator screens unchanged when no trial is set.

Adversaries:
- Codex, gpt-6.2-sol, xhigh, isolated-write through pstack-runner, at 1a8e4921. Report: codex.md, receipt codex-receipt.json.
- Gemini (agy, gemini-4-neon, high): named dropout, no allowance until 2 January 21:55 Israel time.
- Claude, opus, medium: see claude.md when it reports.

Verified findings (each rerun by the lead from the report's own command, then rerun on the fix):
1. Undo of a fix check restored an unsent check stuck in the strip's discard question. Command 42. Fixed: the strip forgets its question when its draft is gone. Rerun: "strip buttons 1 1 ask 0".
2. The pinned message covered the fix link's target and the question link's target. Command 42. Fixed: leaving home and the fix link clear the message. Rerun: the targets hit-test as trial-report and the questions heading, messages 0.
3. After a send-back the building card and note stayed above the screen. Command 43. Fixed: after a send the page scrolls to the building card or to the reports, clear of the message. Rerun: card at y 108, note at y 229.

Dropped: none from Codex. Command 40 timed out on a locator in the rerun; its finding is the same as finding 1, proved by command 42.
