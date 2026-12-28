# Brief for AI4DEV-304 (volunteer home build)

Chain: AI4PM-39 (volunteer dashboard) > AI4DEV-292 (volunteer dashboard: dev root) > AI4DEV-304 (volunteer home build)
Branch: claude/project-thread-w733z3 (cloud project thread; the Linear branch name is nirdrang/ai4dev-304-screen-build-volunteer-home, and the pull request links the item with one line `Closes AI4DEV-304`)
PRD slice: loop/out/pure-s6-req-027-036.md, lines 59-65, "REQ-014: Volunteer Dashboard + Completion Credit (v1 minimal)". The screen-facing line, verbatim:
- **Volunteer home (the dashboard's first screen):** an open invitation shows as a card with the project's public listing details, the match date and the answer-by date, and leads to the invitation page, where the volunteer accepts or declines (REQ-007). The assigned project shows its workspace step (PRD, then UI Design), the NGO question counts with the oldest waiting question, and the ways into the PRD workspace, UI Design (shown locked, with its reason, until the PRD is closed — REQ-036), the project page and the repository. With neither, the home explains that ai4good matches by hand and links to the profile. The volunteer's own profile (GitHub-imported stats, skills, causes, hours per week, bio) is shown and edited here and is marked private; profile edits are never discarded without asking. The fuel balance, the Lovable credit status, completion credit and the key reveal join the home when their requirements ship.
Design: canvas copy design/canvas/volunteer-home/project/, review record design/canvas/volunteer-home/review.md (28 decisions), decision d114, canvas https://claude.ai/artifact/Am7bTs4hNp8i2U2s4QFhd4 (v15).
Rules settled in the design, to keep: new NGO answers stay unread until the volunteer reads them in the PRD workspace (opening the workspace, coming back, or closing the PRD leaves the counts); the unread badge is a button; the locked "Open UI Design" explains itself when pressed, as the project page build does; "Code on GitHub" shows once the repository exists (after the first PRD workspace open); the volunteer, not the NGO, signs off screens; the discard prompt is a modal. Browser Back with an unsaved-edits guard, and page scrolling, are in scope for this build.
Item text:
The screen build stage of the Volunteer home screen, for REQ-014. poteto-mode runs this item, with its feature playbook and these steps.

1. Read the canvas copy in design/canvas/volunteer-home/project/ and the review record design/canvas/volunteer-home/review.md. Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
2. Build the real components in src/components/volunteer-home/, with the app's own UI stack: TanStack Start routes, shadcn/ui components, Tailwind with the tokens in src/styles.css, and the Vercel AI SDK for any chat. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board. Rebuild each part in the app's stack; copy only the data-testid handles.
3. Put only the sample-data transport and the sample data in design/astra/. No screen logic lives there.
4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
5. Bind the screen tests to the data-testid handles on the canvas copy.
6. Run `bun run at:verify req-014 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
7. Run the Codex review on the running sample-data shell, as .claude/skills/ui-design/codex-review.md says, until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
8. Run the comment audit over the diff and over each file under src/ that the screen imports.

Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.
Acceptance tests: AT-014.08 to AT-014.16, pending today in tests/at/suites/req-014/z-pending.test.ts; move them to a screen test file under tests/at/suites/req-014/ (loop tier, --expect manifest tests/at/expected/req-014.json). AT-014.01 to .07 stay pending.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule. Name no item id in the pull request title or body except the one closes-line. Before the pull request, run deslop, the comment audit (no-comments) and interrogate, and announce each skill invocation in the thread. Merge only when CI is green on the exact head and the founder says "merge"; then `/controller done AI4DEV-304` steers the board.

## Cloud facts
- Patterns to follow: the org home build (merged, dbcc3fb) and the project page build (pull request 146): src/components/<screen>/ with model.ts, port.ts, a navigation state machine; a shell route in design/astra with ?scenario= scenarios.
- Parallel threads build the invitation screen and the project page; expect small conflicts in shared files (design/astra/src/App.tsx, loop/state/decisions.jsonl) and keep both sides.
- codex and agy need a sign-in once in this container; the founder approves the code in the thread. If Gemini (agy) is out of quota, carry on with Codex and Claude and say so in the pull request.
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer unless the founder asks.
- Run the acceptance suite yourself as background shell commands, never in a lane.
