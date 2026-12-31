# Resume: item 745 (project page wrong after a decline)

- Cause, proven on the local database: `project_page()` gives the same answer before and after a row in
  `discovery_declines`, so `stageOf` answers `chat`.
- Plan: `project_page()` returns whether the project is declined. The page gets one new stage, whose name does not say
  "declined", because anyone can read the answer. It comes before the brief states, as in `my_organizations()`, and
  only while no volunteer is matched.
- Words, all settled by two votes: the label "Not going ahead" with its line (7 of 8), the later parts of the page go
  (8 of 8), the NGO's note (8 of 8), no bar under the ended step (7 of 8), grey number and black title (8 of 8).
  Result: /mnt/project-files/ux-quorum/745/result.md. My own choice: "Each bar counts that step's own work." goes too,
  because three voters found it odd beside one bar.
- Failing checks are committed: AT-010.27 and AT-010.28 fail on the real server because the page says "Planning chat in
  progress". Voters' file, pictures, prototype and prompts: /mnt/project-files/declined-page-745/.
- The fix is in, and pull request 847 is open. The migration is a copy of the newest project_page() on main plus one
  field. If main replaces project_page() again, rebuild it from that version, with a later number.
- Local stack: after a container restart the gateway can answer 502 after a database reset. `bun run db:stop` and
  `bun run db:start` fix it.
- Next: comment audit, Claude and Codex reviews (prompts and reports in the folder above), CI, take in main, hold check,
  merge, `/controller done 745`.
