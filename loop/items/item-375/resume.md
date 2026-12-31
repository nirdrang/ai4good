# Resume note: item 375 (NGO credit screen build)

State on 2026-12-31: the screen and AT-007.47 to 53 are built and green at the loop tier (29 green, 21 declared red). The interrogate findings are recorded in design/canvas/ngo-credit/review.md; 23 deliberate breaks each turned the right test red. REQ-002, 004 and 010 match their manifests.

Design: a `CreditProvider` above the screens owns the amounts and the one move that can run; the Settings dialog owns only which credit page is open. The port has `read`, `move` and `settle`. `settle` says whether an order moved credit and ends it, so a late request can never move credit a second time. Screen wiring must build `settle` with that promise.

Interrogate is done with Claude, Codex and Gemini, and every finding is settled. The comment audit is clean.

Persona round 2 found two faults (Codex, Gemini); both are fixed.

Running: persona round 3 on /mnt/project-files/ngo-credit-build/round-3 with Claude, Codex and Gemini (a round without Gemini does not count, founder ruling 2026-12-17). Prompt: /mnt/project-files/ngo-credit-build/prompt-2.txt. Reports go to .../reports/round-3-<lane>.md.
Next: settle the round; repeat until ALL WORKS; pull request; merge after a check for holds in the thread; `/controller done 375`.
