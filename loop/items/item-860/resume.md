# Resume note: item 860 (gaps when a session ends)

State: the three fixes, their tests, both reviews (Codex: two findings, Claude: one, all fixed) and the
comment audit are done. Main is merged in. Open: full runs on the real database, merge, `/controller done 860`.

- Review fixes: the tab's own Sign out drops card changes even when a draft save is refused at that moment.
  A draft cleared as the session ends stays cleared. A volunteer's Save followed by Sign out still signs out
  when the save is refused.
- The intake has one `OpenSession` for each organisation. It keeps the changed card and the unsaved draft
  together. A refused save, or a sign-out in another tab, goes through one `ended()` in `use-intake.ts`.
- A restored draft goes through the normal autosave, so it reaches the server.
- The volunteer save answers signed-out, and the screen keeps the edits as for a sign-out in another tab.
- The organisation home asks account-status only when the account is the admin of no organisation.
- Wording vote settled, 6 of 8 (/mnt/project-files/ux-quorum/860/result.md). Four seats noted that "your project"
  sounds as if the volunteer already has one; not built, because new words need their own vote.
- The first red run of AT-001.58 had the wrong cause (the profile had no skill). The test was corrected and run
  again on the old source.
- Known limit: a post that succeeds after another tab signed out can bring its unsaved draft back.
- Gemini is a recorded dropout: no allowance until 2 January.
