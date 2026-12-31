# Resume note for item 573 (work counts miss coordinator questions)

- Built: the test, then the trigger in `supabase/migrations/20261231073000_coordinator_ask_work_states.sql`. No other code changes.
- Reviewed: comment audit clean. Claude lane found nothing. Codex lane found one fault (the wait was dated by the trigger, not by the question's own `since`); fixed with a test.
- Next: one Gemini run on the final version, automatic checks, merge under the brief's Closing section, `/controller done 573`.
- Reports: /mnt/project-files/coordinator-questions-573/.
