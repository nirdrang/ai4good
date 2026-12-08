# Interrogate verdict for the intake screen build

Three adversaries read the branch in their own worktrees: Codex gpt-6.2-sol at xhigh, Gemini 4 Neon at high, and Claude Opus at medium. A finding counts only when a run proves it.

## Fixed

- Ranges, dates, times, years and register numbers were flagged as phone numbers. They are masked before the phone check now.
- Some real phone numbers were missed (`9123-4567`, `01234 - 567890`). They are caught now.
- Street addresses with accents, curly apostrophes, unit letters, `St.`, lower-case street words or up to four words before the street word were missed. "3 volunteers drive" was flagged as an address. Both are fixed.
- Street words were reported as a person's name, and accented names were missed. Both are fixed.
- A save could land after sign-out, and a discarded draft could come back after a late save. Every call to the port now runs in order, and the signed-out view shows only after the sign-out finishes. A browser probe proves each race (`drafts 1, saved`; `drafts 1`; `drafts 0`).
- 55 cases in `tests/at/harness/intake-personal-checks.selftest.ts` keep these fixed.

## Kept on purpose

- "Sign in" in the header opens the sign-in screen directly. The sample shell signs in at once because the real sign-in screen is a separate item.

## Not done here

- A visitor who signs in from the preview step comes back to the form, not the preview. The step is not saved with the draft.
