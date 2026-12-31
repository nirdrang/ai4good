# Resume note for item 581 (detailed plan uses the confirmed document)

- Claimed with the label pilot on 2026-12-31. Brief in brief.md. Playbook: poteto-mode, Feature.
- Shape: AT-004.52 moves to n-prd-freeze.test.ts and drives the shipped `runPrdTurn` and `runCompletionCheck`
  with a recording model. At integration the SQL is real and three brief revisions exist: an older confirmed one,
  the confirmed one, and a later unconfirmed one. The need text tells them apart, because the opening PRD
  sections hold answers but no need.
- Architect: not run. No product type or signature changes; the only code change is a deletion.
- Checkpoint. Blocking first steps: none. Independent workstreams: n/a, one test file. Shared state: one database,
  so only the lead runs integration. Smallest safe split: one writer, because the deletion and the test go together.
- Now: writer lane 1 (writer-1.prompt.md) writes the change without a commit.
- Next: lead reviews the diff, runs both tiers, breaks the SQL revision join to see red, then deslop, no-comments,
  interrogate, pull request, merge, /controller done 581.
