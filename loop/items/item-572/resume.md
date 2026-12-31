# Resume: item 572 (planning chat shown finished too early)

- Cause: the page answer mapped every project without a volunteer to the stage "looking", published or not.
- Fix: project_page() also returns briefConfirmed (the newest revision is confirmed), and the page has two new stages,
  chat and brief-written. The label, the step line, the bar and the NGO's note follow the stage.
- Words: two persona votes, listed in brief.md.
- Requirement: REQ-004, REQ-010, four acceptance tests, two architecture notes and two design lines. Decision d126.
- The vetting email the note promises is already covered: AT-016.13 vets an NGO and finds the email in the mail server.
- Proof: AT-010.27, .28 and .35 failed on the real server before the fix. After it, req-010 matches its declarations at
  the integration tier (11 green) and the loop tier (12 green).
- Next: comment audit, Claude and Codex reviews, CI, take in main if it moved, hold check, merge,
  `/controller done 572`. Prompts and reports: /mnt/project-files/planning-chat-step-572/.
