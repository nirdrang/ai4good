# Resume note: item 375 (NGO credit screen build)

State on 2026-12-31: item claimed, brief written, canvas boards used once, req-007 loop baseline as declared (22 green, 28 red).

Design, decided with the architect skill: a `CreditProvider` above the screens owns the amounts and the one move that can run; the Settings dialog owns only which credit page is open and what is typed. The port has `read`, `move` and `check`. `check` says whether an order moved credit, so a lost answer is never guessed. Rejected: move state inside the dialog, because a result would be lost when Settings closes.

Next: the writer lane builds it, then review, persona review, deslop, no-comments, interrogate, pull request.
Codex and Gemini lanes run in the thread "Run Codex and Gemini reviews"; Gemini in the final review only.
