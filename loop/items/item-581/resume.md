# Resume note for item 581 (detailed plan uses the confirmed document)

- Claimed with the label pilot on 2026-12-31. Brief in brief.md. Playbook: poteto-mode, Feature.
- Shape: AT-004.52 moves to n-prd-freeze.test.ts and drives the shipped `runPrdTurn` and `runCompletionCheck`
  with a recording model. At integration the SQL is real and three brief revisions exist: an older confirmed one,
  the confirmed one, and a later unconfirmed one. The need text tells them apart, because the opening PRD
  sections hold answers but no need.
- Architect: not run. No product type or signature changes; the only code change is a deletion.
- Checkpoint. Blocking first steps: none. Independent workstreams: n/a, one test file. Shared state: one database,
  so only the lead runs integration. Smallest safe split: one writer, because the deletion and the test go together.
- Done: writer lane 1 landed the change. AT-004.52 passes alone at integration. Four breaks of the database functions
  (chat and check, each reading the newest or the first confirmed revision) turn it red. Deslop found nothing.
- Now: comment check and interrogate round 1 (Claude Opus, Codex). Gemini runs once, on the final version.
- Next: settle findings, full loop and integration runs on the final head, pull request, merge, /controller done 581.
