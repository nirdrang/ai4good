# Resume: item 585 (card tells the NGO to wait)

- Cause: my_organizations() gives the stage "brief-ready" to every project with a confirmed brief, also after
  publishing and after a match, and the card had one line for all of them.
- Fix: my_organizations() also returns briefPublished and volunteerMatched. The card picks its line from these and
  from the vetting state. The words are those of the project page (decision d126). After a match the line stays as it was.
- Proof: AT-002.37 failed at both tiers before the fix. After it, req-002 matches its declarations at the integration
  tier (26 green) and the loop tier (27 green).
- Next: comment audit, Claude and Codex reviews, CI, take in main if it moved, hold check, merge,
  `/controller done 585`. Prompts, pictures and reports: /mnt/project-files/card-next-step-585/.
