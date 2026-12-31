# Resume: item 869 (volunteer accepts a declined request)

- Root cause: `answer_volunteer_match` read the decline record only to choose the NGO's email text. The new test AT-007.57
  got 200 on the old code. It passes with the refusal `project-stopped` in migration 20261231200000.
- Design: nothing new is stored. `projectStopped` is read from `discovery_declines`, so a reopened planning chat opens the
  invitation again. The match stays `invited`, expires on its date, and can still be declined.
- Built: refusal, `projectStopped` on the invitation and home answers, the stopped page, the home card, fixtures.
- Vote 869 runs (`/mnt/project-files/ux-quorum`, batch 869): page with or without the brief, words, home card, three texts.
  The code holds option A of each until the vote is in.
- Next: apply the vote. Then the screen test AT-007.58, a home test, the acceptance and requirement text with a decision
  record, the expected manifests, deslop, no-comments, interrogate (Claude and Codex, Gemini has no allowance),
  the integration suites (no full start used yet), pull request.
