# Resume: item 815 (card wrong after a match)

- Playbook: poteto-mode, Bug fix. pstack 1.23.0. Item claimed, brief written, nothing built yet.
- Cause: `my_organizations()` returns only `volunteerMatched`, and the card has one old line for every moment after a match.
  An edit after publishing makes an unconfirmed revision, so the stage falls back to `discovery`, also after a match.
- Waiting: persona vote on five choices (line, button, label, edit before a match, edit after a match).
  Ballot facts and pictures: /mnt/project-files/card-after-match-815/. Result: /mnt/project-files/ux-quorum/815/result.md.
- Next: show the failure in AT-002.37 at both tiers, then a bug-fix writer lane (claude opus high), requirement text and
  decision record, deslop, comment audit, Claude and Codex reviews, pull request, CI, hold check, merge, `/controller done 815`.
- Not done here, so far: accepting an invitation sends the NGO no email (`match.consented` is never emitted), although the
  card and the project page promise "We email you when a volunteer accepts". The project page says "Nothing to do now"
  after an edit of a published brief, when no volunteer can be invited. Before the volunteer opens the requirements,
  the project page offers the NGO a workspace button that only the volunteer can use.
