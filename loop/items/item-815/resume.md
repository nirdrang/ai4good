# Resume: item 815 (card wrong after a match)

- Playbook: poteto-mode, Bug fix. pstack 1.23.0. Item claimed, brief written.
- Cause: `my_organizations()` returns only `volunteerMatched`, and the card has one old line for every moment after a match.
  An edit after publishing makes an unconfirmed revision, so the stage falls back to `discovery`, also after a match.
- Votes: all five choices settled, 8 of 8 each: a line for each moment, a button that follows the moment, the project page's
  label, and "finish the planning chat again" for a changed brief, before and after a match. Three lines wait for a second vote on their
  words: accepted, screens next, and changed brief after a match. Result: /mnt/project-files/ux-quorum/815/result.md.
- Reproduced on the real database: /mnt/project-files/card-after-match-815/repro.sql.
- Running: a writer lane builds the fix in this checkout with the present words (/tmp/lead/writer-815.md).
- Next: review its diff, final words, requirement text, AT-002.37 and decision d130, deslop, comment audit, Claude and
  Codex reviews, pull request, CI, hold check, merge, `/controller done 815`. No review before the final words.
- Not done here, so far: accepting an invitation sends the NGO no email (`match.consented` is never emitted), filed as its own item. The
  card and the project page promise "We email you when a volunteer accepts". The project page says "Nothing to do now"
  after an edit of a published brief, when no volunteer can be invited. Before the volunteer opens the requirements,
  the project page offers the NGO a workspace button that only the volunteer can use.
- Also not done: the card keeps "Not a fit" when the chat declines a request after a volunteer accepted, while the project page goes on.
  After an edit of a confirmed brief that was never published, the line can say that 0 questions wait.
