# Resume note, item 553 (charge screen work to credit)

State: design settled in architecture.md. Writer lane 1 builds it (prompt /tmp/lead/writer-1.md, report /tmp/lead/writer-1.out.md).

Throughput checkpoint
- Blocking first steps: the migration, before its tests.
- Independent workstreams: n/a, one migration and its test.
- Shared mutable state: the one local database, so nothing else runs against it while the writer works.
- Smallest safe decomposition: one writer, because the test pins the migration's behaviour.

Next: review the diff, deslop, no-comments, interrogate (Opus lane from the host, Codex and Gemini through the thread "Run Codex and Gemini reviews"), pull request.
Holds: no merge before item 611 merges and Nir answers the platform fee question (coordinator, 2026-12-31T07:08:13Z).
This branch is stacked on claude/project-thread-olatqn at d6232dda. After 611 merges, rebase only the item-553 commits on main.
