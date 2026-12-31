# Resume: item 869 (volunteer accepts a declined request)

- Root cause: `answer_volunteer_match` read the decline record only to choose the NGO's email text. The new test AT-007.57
  got 200 on the old code. It passes with the refusal `project-stopped` in migration 20261231200000.
- Design: nothing new is stored. `projectStopped` is read from `discovery_declines`, so a reopened planning chat opens the
  invitation again. The match stays `invited`, expires on its date, and can still be declined.
- Vote 869 of 2026-12-31, decision d133: the page without the brief 7 of 8, the words 8 of 8, the home card stays 8 of 8.
  Result: `/mnt/project-files/ux-quorum/869/result.md`.
- Tests: AT-007.57 (server), AT-007.58 (invitation screen), AT-014.17 (home). Loop req-007 and req-014 match the
  declarations. The new tests pass alone at integration.
- Comment check: nothing to remove. Claude review (Opus): complete, two findings. Codex review: incomplete, OpenAI's safety
  filter stopped it after 4 minutes; one finding by then. No retry. Gemini has no allowance until 2 January.
- Findings fixed: a decline from a page opened before the stop said the wrong thing; a failed second read after a refused
  accept showed the brief again; no test guarded the race. AT-007.57 now holds the decline open while the accept waits, and
  fails on a function that checks before the project lock.
- Next: the full integration suites req-007 and req-014 with the gateway script, pull request, green CI, hold
  check, merge, `/controller done 869`.
