# Resume note: item 860 (gaps when a session ends)

State: brief and failing browser tests are on the branch. All three gaps reproduced on the real
database (AT-001.56, .57, .58 red at the expected step). Open: the wording vote, the fix, the check on
a production build, cleanup, reviews, pull request, merge, `/controller done 860`.

- Design: the intake gets the same `OpenSession` keep and take as the profile forms. The card text moves
  from `CardEdit` into the intake state. The volunteer save answers signed-out. The organisation home asks
  account-status when the account is the admin of no organisation.
- Wording vote: rule, screens and key in /mnt/project-files/ux-quorum/860. Eight volunteer seats. The four Codex
  seats all chose Q (the version with "Your invitations and your project are on your own page.").
  Four Claude seats are running.
- The writer builds with placeholder words. The lead sets the voted words.
- Gemini is a recorded dropout: no allowance until 2 January.
