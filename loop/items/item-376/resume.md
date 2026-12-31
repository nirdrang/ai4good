# Resume note: item 376 (NGO credit screen wiring)

State on 2026-12-31, 06:50 UTC: built, driven, reviewed by Claude and Codex, and checked at 4a4cbbca with main merged in. Every later commit is a record only.

Review findings:
- A missing move outcome was answered as a refusal. Fixed, with a test.
- A deleted project that still holds credit offers Add, which the server refuses, and its next-project button goes away with it (Claude and Codex). Real, no credit is lost, Move back works. The screen is outside this item, and "deleting returns the credit" needs the founder's rule. Named in the pull request.
- A declined project may take credit. This is the rule on main, and it is not changed here.
- A negative hold. Dropped: the server sums token bounds, so it cannot send one.
- Comment audit: nothing to remove.

Waiting for: Gemini's one run (report in the project folder, `ngo-credit-wiring/review/gemini.md`) and CI.
Then: settle Gemini's findings; hold check; squash merge; hold check; /controller done 376.
