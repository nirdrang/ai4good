# Resume note for item 573 (work counts miss coordinator questions)

- Built: the failing test, then the trigger in `supabase/migrations/20261231073000_coordinator_ask_work_states.sql`. No other code changes.
- Checked: req-010 and req-026 integration match their lists; req-001, req-010 and req-026 loop match; typecheck and selftests pass.
- Next: comment audit, interrogate (Claude and Codex first, one Gemini run on the final version), pull request, merge under the brief's Closing section, `/controller done 573`.
- Lane files: /tmp/lead/ on the VM, reports in /mnt/project-files/coordinator-questions-573/.
