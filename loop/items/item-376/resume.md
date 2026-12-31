# Resume note: item 376 (NGO credit screen wiring)

State on 2026-12-31: board item In Progress, brief and architecture written. No code yet.

Throughput checkpoint:
- Blocking first step: the migration and the two edge functions; the screen tests need them.
- Independent workstreams: none worth splitting. The port, the suite support and the functions share one contract.
- Shared mutable state: the one local database, so one lane at a time.
- Smallest safe decomposition: one writer lane, prompt /tmp/lead/writer-1.md, report /tmp/lead/writer-1.out.md.

Next: review the writer's diff against architecture.md; the verify-ai4good feature files (ngo-credit screen, ngo-credit, move-project-credit) and a drive script; evidence; deslop; no-comments; interrogate (Claude lane through the host, Codex and Gemini in the thread "Run Codex and Gemini reviews", Gemini on the final version only); pull request; CI; hold check; merge; /controller done 376.
