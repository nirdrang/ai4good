# Resume: item 574 (match email)

- Design: the match route passes a prepared `match.created` notice to `match_volunteer`, which
  calls `emit_notification` in the transaction that inserts the match. A trigger was rejected: it would
  need the wording a second time in SQL.
- Built. The first version put the answer-by date in the email; it was removed because the date can still change.
- Integration on 2026-12-31 matches the declarations: req-016 13 green, 001 32, 014 9, 004 48, and 007 24 on the
  newest test change. Pull request 582 is open.
- Next: comment audit, Claude and Codex reviews, then one Gemini run on the final version, CI green, hold check, merge,
  `/controller done 574`.
- Worktree made here and kept: .claude/worktrees/item-574-interrogate-opus.
