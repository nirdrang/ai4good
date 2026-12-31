# Resume note: item 375 (NGO credit screen build)

State on 2026-12-31: the screen and AT-007.47 to 53 are built and green at the loop tier (29 green, 21 declared red). The lead reviewed the code.

Design: a `CreditProvider` above the screens owns the amounts and the one move that can run; the Settings dialog owns only which credit page is open. The port has `read`, `move` and `settle`. `settle` says whether an order moved credit and ends it, so a late request can never move credit a second time. Screen wiring must build `settle` with that promise.

Running: persona round 1 (Claude here, Codex in the thread "Run Codex and Gemini reviews") on the build in /mnt/project-files/ngo-credit-build/round-1, prompt and reports beside it; the comment audit.
Next: settle findings, interrogate (Codex, Gemini, Claude), a final Gemini persona run, pull request, merge, `/controller done 375`.
Gemini runs in the final review only.
