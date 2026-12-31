# Resume: item 575 (tests fail after midnight)

- Cause: the sample PRD chat dated its newest messages 10, 9 and 8 minutes before now, so just after midnight
  they belonged to the previous day and the page showed no Today heading.
- Fix: those messages carry the current moment, as the first-entry sample already does.
- Proof: with the browser clock set to 00:03 UTC on 2026-12-31, AT-036.02 and AT-036.10 failed before the fix and passed
  after it. They also pass at 00:00 and 12:00. The clock was set by a temporary line in screen-host.mjs, not committed.
- Next: comment audit, Claude and Codex reviews, at most one Gemini run on the final version, CI green, hold check,
  merge, `/controller done 575`.
- Worktree made for the Claude reviewer and kept: .claude/worktrees/item-575-interrogate-opus.
