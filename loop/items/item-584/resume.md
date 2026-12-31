# Resume: item 584 (brief called public too early)

- Cause: the page answer carried nothing about publishing, so NeedSection and the public preview notice always called the
  brief public.
- Fix: project_page() returns briefPublished (a row in discovery_publications), and the two texts read it.
- Words: a persona vote chose one line, "<NGO> has not published a fuller brief.", and no button (7 of 8).
- Proof: AT-010.29 and AT-010.31 failed before the fix. After it, req-010 matches its declarations at the loop tier
  (12 green) and the integration tier (11 green).
- Left alone because item 572 (planning chat shown finished too early) is on hold: the step line "<NGO> and the AI wrote
  the brief." in src/components/project-page/model.ts. The coordinator ruled that item 584 closes without it, and the
  comment on item 572 names the line.
- AT-010.29 and AT-010.31 name the published brief as the condition, agreed by the coordinator.
- Next: comment audit, Claude and Codex reviews on the pull request, CI, take in main if it moved, hold check, merge,
  `/controller done 584`. Prompts and reports: /mnt/project-files/brief-public-584/.
