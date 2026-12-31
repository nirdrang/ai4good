# Resume note: item 859 (planning chat when the AI is down)

- Cause: the server passed the provider's raw error to the chat, and the loader turned every failed load into "You can't open this planning chat".
- Fix, built: a provider failure has its own kind, `ai-unavailable` (`supabase/functions/_shared/ai-unavailable.ts`); the raw reason goes to the function log; `AiUnavailable.tsx` is the new-chat screen. A tab that waits for an opening started elsewhere shows the same screen when it never arrives.
- Tests: AT-004.84 (browser, loop tier), two loader selftests, one server selftest. The failing tests are committed before the fix.
- The words are provisional. Persona vote: batch 859 in /mnt/project-files/ux-quorum (rule.md, ballots, votes, `python3 tally.py 859`). Claude seats N1, N2, N5, V1 through the host; Codex seats N3, N4, V2, V3 through the reviews thread. Gemini has no allowance until 2 January.
- Next: tally, final words, drive the real app with a stand-in AI, update docs/pilot-runbook.md, deslop, comment audit, interrogate, pull request.
