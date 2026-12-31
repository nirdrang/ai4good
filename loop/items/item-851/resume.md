# Resume: item 851 (email when a volunteer accepts)

- Design: the answer route prepares two `match.consented` notices, one for a finished brief and one for a changed
  brief. `answer_volunteer_match` picks one, fills the names and calls `emit_notification` in the accept's transaction.
- Built. Without the fix, AT-007.12 failed with no notice. With it, integration matches the declarations: req-007 32 green and
  19 red as declared, req-016 13 green (2026-12-31 13:26Z).
- The words are provisional until the persona vote: `/mnt/project-files/ux-quorum/votes/851`.
- Next: vote, reviews (comment audit, Claude, Codex; no Gemini allowance until 2 January), decision d131 in
  `loop/state/decisions.jsonl` (another open branch holds d130), pull request, hold check, merge, `/controller done 851`.
