# Resume note for item 607 (data rating follows the latest answers)

- Built: the failing flow in AT-004.30 first, then the change in `discovery-brief.ts`, `discovery-reply.ts` and `discovery-turn.ts`.
- Rule: a data answer changed in the brief, or volunteered before the question, is Tier 2 with `awaitingReport` until the next AI reply reports on it. A withdrawn answer is Tier 2 until the NGO answers again. A report without a changed answer can raise the rating but not lower it. Undo restores the earlier rating. A reply without a report while the rating is out of date makes the app ask before it stores the reply.
- Why no AI call after an edit: AT-004.62 and AT-004.64 forbid it.
- First review: Claude lane 2 findings, Codex lane 3. Second review: Claude lane 2 and one case to judge, Codex lane 3, the same three subjects. All reproduced and fixed. Gemini is a dropout with no allowance until 2 January. Comment audit: nothing to remove.
- Proven on 318b6f0d, with main merged in: typecheck, self tests, loop tiers of req-004, 005, 007, 032 and 036, the reviewers' repros and random sequences. Integration on a879484c: req-005 and req-032 match; req-004 had one-time failures in AT-004.76 and AT-004.77, which gave their declared results alone.
- Next: req-004 integration on the final code, checks on pull request 855, merge under the brief's Closing section, `/controller done 607`.
- Reports: /mnt/project-files/data-rating-607/.
