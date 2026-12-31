# Resume: item 584 (brief called public too early)

- Cause: the page answer carried nothing about publishing, so NeedSection and the public preview notice always called the
  brief public.
- Fix: project_page() returns briefPublished (a row in discovery_publications), and the two texts read it.
- Built with option A: the line "<NGO> has not published a fuller brief yet." and no button. A persona vote decides
  between A, no text at all, and a grey button. Material: /mnt/project-files/brief-public-584/.
- Proof: AT-010.29 and AT-010.31 failed before the fix. After it, req-010 matches its declarations at the loop tier
  (12 green) and the integration tier (11 green).
- Left alone because item 572 (planning chat shown finished too early) is on hold: the step line "<NGO> and the AI wrote
  the brief." in src/components/project-page/model.ts. The coordinator was asked whether item 584 may close without it.
- Next: apply the vote, add the publishing condition to AT-010.29 and AT-010.31 in at-req-010.md, take in main, comment
  audit, Claude and Codex reviews, pull request, CI, hold check, merge, `/controller done 584`.
