# Resume note for item 607 (data rating follows the latest answers)

- Built: the failing flow in AT-004.30 first, then the change in `discovery-brief.ts`, `discovery-reply.ts` and `discovery-turn.ts`.
- Rule: a data answer changed in the brief, or volunteered before the question, is Tier 2 with `awaitingReport` until the next AI reply reports on it. Undo restores the earlier rating. A reply without a report while the rating is out of date makes the app ask before it stores the reply.
- Why no AI call after an edit: AT-004.62 and AT-004.64 forbid it.
- Proven: loop tiers of req-004, 005, 007, 032 and 036 match their manifests. req-004 integration at 11:57Z matched except AT-004.30, where the new test helper sent a JSON null; fixed, and AT-004.26, .29 and .30 pass three times alone.
- deslop: nothing to remove.
- Next: comment audit, interrogate (Claude lane here, Codex in the review thread, Gemini is a dropout with no allowance until 2 January), a full req-004 integration run on the final code, pull request, merge under the brief's Closing section, `/controller done 607`.
- Reports: /mnt/project-files/data-rating-607/.
