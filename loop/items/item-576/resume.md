# Resume note for item 576 (planning chat test that timed out once)

State: cause proven, fix and test on the branch, main merged in. Reviews are next, then the pull request.

- Cause: the phone review's "Go to Finish chat" bar took 69 px from the scroll area. When it hid between
  press and release at the bottom of the page, the click went to another element and a tick was lost.
- Before the fix: 0 of 13 failures alone, 1 of 16 under load, 7 of 400 focused scenes under load.
- After: 0 of 24 under load, 0 of 800 scenes (the bar hid during a press 21 times), 0 of 11 on the real database.
- Loop tier before main was merged in: req-004, req-005 and req-032 match. Run them again on the final head.
- The error text of the original failure is not found, so its link to this cause is inferred.
- Evidence: /mnt/project-files/item-576/. Gemini has no allowance until 2 January: record a dropout.
- After a database reset, restart the gateway container, or sign-up answers 502.
