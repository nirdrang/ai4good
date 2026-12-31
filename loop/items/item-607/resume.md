# Resume note for item 607 (data rating follows the latest answers)

- Built: the failing flow in AT-004.30 first, then the change in `discovery-brief.ts`, `discovery-reply.ts` and `discovery-turn.ts`.
- Rule: a data answer changed in the brief, or volunteered before the question, is Tier 2 with `awaitingReport` until the next AI reply reports on it. A withdrawn answer is Tier 2 until the NGO answers again. A report without a changed answer can raise the rating but not lower it. Undo restores the earlier rating. A reply without a report while the rating is out of date makes the app ask before it stores the reply.
- Why no AI call after an edit: AT-004.62 and AT-004.64 forbid it.
- First review: Claude lane 2 findings, Codex lane 3, all reproduced and fixed. Gemini is a dropout with no allowance until 2 January. Comment audit: nothing to remove.
- Proven on a879484c, with main merged in: typecheck, self tests, loop tiers of req-004, 005, 007, 032 and 036, and 60,000 random sequences. Integration: req-005 and req-032 match. req-004 at 12:41Z matched except AT-004.76 and AT-004.77. Alone, AT-004.76 passes twice and AT-004.77 gives its declared result twice; the cause of the one-time failures is not known.
- Next: second review of the fixes (Claude lane here, Codex in the review thread), checks on the pull request, merge under the brief's Closing section, `/controller done 607`.
- Reports: /mnt/project-files/data-rating-607/.
