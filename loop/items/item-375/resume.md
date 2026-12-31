# Resume note: item 375 (NGO credit screen build)

State on 2026-12-31: the screen and AT-007.47 to 53 are built and green at the loop tier (29 green, 21 declared red). The Claude and Codex interrogate findings are settled and recorded in design/canvas/ngo-credit/review.md; 14 deliberate breaks each turned the right test red. REQ-002, 004 and 010 match their manifests.

Design: a `CreditProvider` above the screens owns the amounts and the one move that can run; the Settings dialog owns only which credit page is open. The port has `read`, `move` and `settle`. `settle` says whether an order moved credit and ends it, so a late request can never move credit a second time. Screen wiring must build `settle` with that promise.

Running: comment audit, and the Gemini interrogate lane (prompt in /mnt/project-files/ngo-credit-build/interrogate/prompt-final.txt).
Next: settle those; then a full persona round on the final build with Claude, Codex and Gemini (a round without Gemini does not count, founder ruling 2026-12-17), until ALL WORKS; pull request; merge after a check for holds in the thread; `/controller done 375`.
