# Brief for AI4DEV-250 (UI Design screen design)

Chain: AI4DEV-49 (the product's screens) > AI4DEV-250 (UI Design screen design)
Branch: claude/project-thread-hn9rao (cloud project thread; the Linear branch name is nirdrang/ai4dev-250-screen-design-ui-design, and the pull request links the item with one line `Closes AI4DEV-250`)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, lines 86 ("After close"), 90 ("Interface and access"), and 111-129 ("Design review after PRD close" and "Design acceptance criteria"), on main 2dd2e1e. Also loop/out/pure-s5-req-021-026.md line 94 ("UI work from Design sign-off") and line 98 ("Decomposition (from the closed PRD)"). The manifest extension is loop/decomp/req-036.md, section "Design workspace implementation". Earlier accepted mock: design/design-ui-contract.md, design/astra/design-review.md, design/astra/design-review-preview.html.
Item text:
The screen design stage of the UI Design screen, the step after the PRD in the project's process bar (Intake, Discovery, Volunteer match, PRD, UI Design, Build plan, Build, Handoff). The ui-design skill runs this item.

Where it comes from: the PRD workspace design session (canvas versions 52 to 54, 2026-10-12). There, Close PRD became a freeze only. The workspace shows "PRD closed at revision 15 · UI Design starts from it" with an Open UI Design button, and nothing is written to the board at close. That session named this screen as its own item.

What this screen owns, according to that session:

* It reads its screen list straight from the closed PRD.
* Each screen is designed and signed off here. A sign-off updates the PRD once.
* After the last screen is signed off, one job writes the requirements, the board, the acceptance cases and the development items. That job's progress and its Retry belong to this screen.

It makes the screen on a Claude Design canvas from the PRD, in desktop and phone sizes. The canvas is a design, not app code, and this stage commits nothing under src/ or supabase/. The founder changes it in chat, and Codex reviews it as the screen's user until every interaction works. When the founder agrees the screen is complete, it updates the PRD for contract changes and big changes or additions, and it writes the acceptance tests as pending stubs.

Open point: the older post-PRD Design workspace mock in design/astra/ and its approval item cover the same step. Decide at the start whether this item replaces that mock.

Done when: the founder agrees the screen is complete, the canvas copy is in design/canvas/ui-design/project/, and the new acceptance tests are pending stubs.
Acceptance tests: none turn green in this stage. New ids register as pending under tests/at/suites/req-036/, and go in the `verify:` field of the screen wiring leaf (Screen wiring: UI Design) in loop/decomp/req-036.md.
Founder direction for this run (2026-12-11, through the coordinator): keep working through the dev board without waiting to be pushed. As in the intake, sign-in and org/home design runs, the lead makes the design calls and the founder reviews once, at the pull request.

## The ask
Follow the ui-design skill. It opens the pull request and closes the item. Before the pull request, run deslop, the comment audit and interrogate. Name no item id in the pull request title or body except the one closes-line. Merge only when CI is green on the exact head and the founder says "merge".

## Cloud facts
- codex and agy are not signed in at start; persona lanes need `codex login --device-auth` with the founder's code. Do not swap a lane's model silently.
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer.
- AskUserQuestion does not reach the founder from a project thread; a decision card stands in for it.
