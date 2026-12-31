# Resume: item 745 (project page wrong after a decline)

- Cause, proven on the local database: `project_page()` gives the same answer before and after a row in
  `discovery_declines`, so `stageOf` answers `chat`.
- Plan: `project_page()` returns whether the project is declined. The page gets one new stage, whose name does not say
  "declined", because anyone can read the answer. It comes before the brief states, as in `my_organizations()`, and
  only while no volunteer is matched.
- Words, settled by the first vote: the label "Not going ahead" with its line (7 of 8), and the page drops the later steps,
  "What the tool will do" and "Your workspaces" (8 of 8). A second vote settles the NGO's note, the line under the bar
  and the colour of the step number. Result: /mnt/project-files/ux-quorum/745/result.md. Do not guess these three.
- Failing checks are committed: AT-010.27 and AT-010.28 fail on the real server because the page says "Planning chat in
  progress". Voters' file, pictures, prototype and prompts: /mnt/project-files/declined-page-745/.
- Next: the fix (bug-fix writer lane, prompt fix-prompt.md in that folder), the three open words with their checks,
  REQ-010 and its tests, a decision record, deslop, comment audit, Claude and Codex reviews, CI, hold check, merge,
  `/controller done 745`.
