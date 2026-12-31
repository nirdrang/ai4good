# Resume note: item 375 (NGO credit screen build)

State on 2026-12-31: the screen and AT-007.47 to 53 are built and green at the loop tier (29 green, 21 declared red). The lead reviewed the code.

Design: a `CreditProvider` above the screens owns the amounts and the one move that can run; the Settings dialog owns only which credit page is open. The port has `read`, `move` and `settle`. `settle` says whether an order moved credit and ends it, so a late request can never move credit a second time. Screen wiring must build `settle` with that promise.

Running: interrogate with Claude and Codex on 2b41db21 (prompt in /mnt/project-files/ngo-credit-build/interrogate). Persona round 1 was early feedback only, without Gemini; its findings are fixed and recorded in design/canvas/ngo-credit/review.md.
Next: settle the findings; then on the final head a full persona round with Claude, Codex and Gemini (a round without Gemini does not count, founder ruling 2026-12-17) and the Gemini interrogate lane; comment audit again; pull request; merge after a check for holds in the thread; `/controller done 375`.
Gemini runs in the final review only.
