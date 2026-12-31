# Resume: item 850 (lists show declined requests as new)

- Playbook: poteto-mode, Bug fix. pstack 1.23.0. Item claimed, brief pushed. No hold in the thread at 2026-12-31 17:30Z.
- Cause: `public_project_cards()` and `intake_home()` never read `discovery_declines`, so both lists treat every posted
  project as a running planning chat. Reproduced on the local database: /mnt/project-files/lists-after-decline-850/repro.sql.
- Decided by the requirement (AT-004.54), no vote: the NGO's list beside the request form keeps the request with its decline
  record. It copies the "Not a fit" card of Your projects.
- Vote asked: the public list (leave or stay), the urgency and size on the project page, and the words of the edit screen.
  Voters' file, pictures and script: /mnt/project-files/lists-after-decline-850/. Result: /mnt/project-files/ux-quorum/850/result.md.
- Rule for the build: the project page ends only while no volunteer is matched, so the lists follow the same rule.
- Noticed, not done here: both lists also show a published or matched project as "New request" or "Planning chat in progress".
- Next: after the vote, failing checks, fix, reviews, pull request.
