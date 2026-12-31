# Resume note for item 612 (project stages after the PRD)

State: 2026-12-31, lead in project thread cmsg_01NG9wx5DWLeT9BV68uXZnZPKiUL1kM2KQmy4RfRjdBE2W, branch claude/project-thread-mquesu.

Done:
- /controller 612: item In Progress, brief committed (b25723e8), first push done.
- Trace and architect done. Shape: append-only `build_stage_moves` owns the stage; closed
  `build_stage_rules` table; one door `move_build_stage(project, to, account|null, note)`;
  `requirement_done` written only by `mark_requirement_done` (system); completion gate =
  repo_url bound AND every required PRD section done, reached only from `online`; trigger on PRD
  close starts `building`; `buildStage` added to project_page and coord_turn_context; edge function
  `project-stage`; PRD decision d126; suite tests/at/suites/req-005.5 (.25/.26/.27/.58 and new
  .63 to .68 live, the rest pending).
- Rejected: a stage column guarded by an update trigger (hidden actor setting); a switchable
  online check stub (a later answer adds a precondition without a new stage or record migration).

Next:
- Writer lane writer-1 (prompt /tmp/lead/writer-1.md, result /tmp/lead/writer-1.out.md).
- Then review the diff, verify loop and integration, deslop, comment audit, open the PR,
  interrogate (Gemini at most one run on the final version), CI, merge, /controller done 612.

Open with the founder (do not decide): NGO OK before online; who merges a change.
