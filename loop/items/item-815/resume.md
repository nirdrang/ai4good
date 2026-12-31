# Resume: item 815 (card wrong after a match)

- Playbook: poteto-mode, Bug fix. pstack 1.23.0. Item claimed, brief written.
- Cause: `my_organizations()` returns only `volunteerMatched`, and the card has one old line for every moment after a match.
  An edit after publishing makes an unconfirmed revision, so the stage falls back to `discovery`, also after a match.
- Votes: five choices and three reworded lines, 8 of 8 each: /mnt/project-files/ux-quorum/815/result.md. Decision d131.
- Fix: my_organizations() returns the stage "matched" with the volunteer, the work and the waiting questions, and the card
  has a label, a line and a button for each moment. Voters' problems handled: no finished-chat date on a changed brief, and
  the answer button stays dark.
- Lead decision: a matched project with an unpublished brief keeps Read the brief on the card. Its project page has no way
  to that brief, and a vote rejected a button there.
- Reproduced on the real database: /mnt/project-files/card-after-match-815/repro.sql.
- Reviews: comment audit clean. The Claude and the Codex reviewer found four small things. Fixed with failing checks first: card order, blank GitHub name,
  focus after Back. Not done here: a diverged requirements repository.
- Next: CI on the final head, hold check, merge, `/controller done 815`.
- Not done here, so far: accepting an invitation sends the NGO no email (`match.consented` is never emitted), filed as its own item. The
  card and the project page promise "We email you when a volunteer accepts". The project page says "Nothing to do now"
  after an edit of a published brief, when no volunteer can be invited. Before the volunteer opens the requirements,
  the project page offers the NGO a workspace button that only the volunteer can use.
- Also not done: the card keeps "Not a fit" when the chat declines a request after a volunteer accepted, while the project page goes on.
  After an edit of a confirmed brief that was never published, the line can say that 0 questions wait.
- When the NGO can review screens, "Nothing to do now" in the screens moment needs its own line.
- When the requirements repository has diverged, the card and the project page still ask for answers, but the workspace does not load until an operator repairs it.
