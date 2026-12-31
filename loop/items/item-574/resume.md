# Resume: item 574 (match email)

- Design: the match route passes a prepared `match.created` notice to `match_volunteer`, which
  calls `emit_notification` in the transaction that inserts the match. A trigger was rejected: it would
  need the wording a second time in SQL.
- Built. The first version put the answer-by date in the email; it was removed because the date can still change.
- Next: the integration suites on the final head, deslop, comment audit, interrogate, pull request.
