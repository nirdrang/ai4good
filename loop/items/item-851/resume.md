# Resume: item 851 (email when a volunteer accepts)

- Design: the answer route prepares two `match.consented` notices, one for a finished brief and one for a changed
  brief. `answer_volunteer_match` picks one, fills the names and calls `emit_notification` in the accept's transaction.
- Built. Without the fix, AT-007.12 failed with no notice. With it, integration matches the declarations: req-007 32 green and
  19 red as declared, req-016 13 green (2026-12-31 13:26Z).
- Vote of 2026-12-31: the text with the line about questions won 8 of 8, and the text for a changed brief is clear to
  8 of 8. The subject split 5 (volunteer's name) to 3 (project's name, the one in the code now), so a fresh judge
  decides: `/mnt/project-files/ux-quorum/judge/851/ruling.md`.
- Reviews at 262385c5, all proven findings fixed: a name with a slot in it, an encoded-word title in the subject, a declined
  planning chat, and test gaps. AT-007.56 fails on five broken versions of the function and passes on the real one.
  Integration req-007: 34 green and 19 red as declared (16:58Z).
- Main is merged in up to a6c103cd.
- Next: apply the ruling to code and tests, decision d131 in `loop/state/decisions.jsonl`, req-007 and req-016
  integration, pull request, hold check, merge, `/controller done 851`. Gemini has no allowance until 2 January.
