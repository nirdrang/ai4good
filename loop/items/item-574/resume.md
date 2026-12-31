# Resume: item 574 (match email)

- Design: the match route passes a prepared `match.created` notice to `match_volunteer`, which fills in the answer-by
  date and calls `emit_notification` in the transaction that inserts the match. A trigger was rejected: it would
  need the wording a second time in SQL.
- Next: the writer lane builds it, then the integration suites, deslop, comment audit, interrogate, pull request.
