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
- Done: comment check (nothing to remove) and interrogate round 1. Claude and Codex showed that the test knew the document
  by its need only. It now checks every confirmed field and each answer beside its topic. Claude also found that the PRD
  chat never received the confirmed data handling and constraint; `briefLines` now sends both. The lead made these small
  fixes. All 17 breaks from both reviewers turn the test red.
- Done on a2824004: loop 61 green and 8 red, as declared. Integration 46 green and 23 red: AT-004.52 is green, and
  AT-004.59, .61 and .81 went red on live AI replies. Each one then passed 3 of 3 alone (.59 after its label was removed
  from the shared list). Kong needs a restart when the reset restarts the sign-in service: /tmp/lead/kongwatch.sh.
- Codex round 2 (on a2824004) settled its first two findings and found two more test gaps: a wrong data tier, and lost open
  questions at integration. Both fixed. The replay of all breaks is red, and the unbroken app is green.
- Now: full runs on the merged head, pull request, one Gemini review of the final head.
- Next: merge, /controller done 581.
