# Resume: AI4DEV-333 (send queued emails)

- Built, live-tested and committed. Integration on 2026-12-30 matches the declarations for req-016 (13 green),
  002, 001, 005, 032 and 004.
- Suite 004 failed twice while each live adapter paused the notification job, once with the database out of
  connections. The runner now pauses the job once after its reset, and the next run matched. A control run on
  main was invalid (gateway 502). Run 004 again on the final head.
- After a reset the gateway can answer 502: `docker restart supabase_kong_poancmeitlmxejofwzuu`.
- The functions server dies when the lead's run ends. Start it again before an integration run.
- Pull request 449 is open. Claude lane: no findings. Codex lane: a stalled worker sent a second copy, AT-016.13
  accepted a retry that never comes, and an older race left an event `retrying`. All three are fixed and its
  repro scripts were rerun. Its lease.ts still prints two copies because it waits outside the worker.
- Gemini lane: a claim that lost a race stopped the worker early, and claim and recording could deadlock. Both are
  fixed and its repro scripts pass.
- Next: the integration suites on the final head, CI green, then merge.
- Worktrees made here and kept: .claude/worktrees/AI4DEV-333-interrogate-opus, AI4DEV-333-main-control.
- The coordinator was told that the match and PRD question emails have no producer; no answer yet.
