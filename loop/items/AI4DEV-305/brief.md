# Brief for AI4DEV-305 (project page build)

Chain: AI4PM-36 (project page) > AI4DEV-293 (project page: dev root) > AI4DEV-305 (project page build)
Branch: claude/project-thread-uxcd7a (cloud project thread; the Linear branch name is nirdrang/ai4dev-305-screen-build-project-page, and the pull request links the item with one line `Closes AI4DEV-305`)
PRD slice: loop/out/pure-s4-req-007-012.md, line 41 onward, "REQ-010: Project Page (single view) & Cadence Stats". The clause this screen builds, verbatim (line 49):
- **Your workspaces (pilot):** the project's NGO admin and its assigned volunteer, and no one else, see a private panel on this page; the panel, the NGO's reminder to answer and the file Open buttons sit outside the identical public projection with two entries in order: the PRD workspace, then UI Design. Each entry states its stage in words and what happens next. While the PRD is open, the NGO sees how many of the developer's questions wait for its answer and how old the oldest is, with one control that leads straight to answering them, and the same for a screen question in UI Design; UI Design stays visible but locked, naming who opens it by closing the PRD. After the PRD is closed, UI Design comes first and the closed PRD stays readable. Before a volunteer is matched, the panel offers no workspace and says a volunteer starts it. A participant can preview the page exactly as anyone else sees it, without signing out. Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief; the requirement list, read from the closed PRD, appears once the PRD is closed; reference files name the organisation, never a person, as the uploader. Activity, the Q&A log, fuel and Lovable status, cadence and repo-derived signals join the page after the pilot; their clauses below stand.
Design: canvas copy design/canvas/project-page/project/ (11 boards, Main.dc.html props device/viewer/stage/waiting), review record design/canvas/project-page/review.md, decision d112, manifest loop/decomp/req-010.md D6.
Item text:
The screen build stage of the Project page screen, for REQ-010. poteto-mode runs this item, with its feature playbook and these steps.

1. Read the canvas copy in design/canvas/project-page/project/ and the review record design/canvas/project-page/review.md. Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
2. Build the real components in src/components/project-page/, with the app's own UI stack: TanStack Start routes, shadcn/ui components, Tailwind with the tokens in src/styles.css, and the Vercel AI SDK for any chat. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board. Rebuild each part in the app's stack; copy only the data-testid handles.
3. Put only the sample-data transport and the sample data in design/astra/. No screen logic lives there.
4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
5. Bind the screen tests to the data-testid handles on the canvas copy.
6. Run `bun run at:verify req-010 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
7. Run the Codex review on the running sample-data shell, as .claude/skills/ui-design/codex-review.md says, until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
8. Run the comment audit over the diff and over each file under src/ that the screen imports.

Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.
Acceptance tests: tests/at/suites/req-010/ (AT-010.24 to .32 are the screen's tests, pending today in z-pending.test.ts; loop tier, --expect manifest tests/at/expected/req-010.json).

## Cross-screen note
The locked UI Design button explains itself when pressed on this page (review record decision 4); the volunteer home design (not merged, being designed in another thread) makes the same button do nothing. Reconcile at build: keep explain-on-press here, and tell the founder which way the two screens now agree.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule. Name no item id in the pull request title or body except the one closes-line. Before the pull request, run deslop, the comment audit and interrogate. Merge only when CI is green on the exact head and the founder says "merge"; then `/controller done AI4DEV-305` steers the board.

## Cloud facts
- Parallel threads build the signed-in permission fix and the planning chat wiring; expect small conflicts in shared files such as loop/state/decisions.jsonl, and keep both sides.
- codex and agy need a sign-in once in this container; the founder approves the code.
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer unless the founder asks.
- Run the acceptance suite yourself as background shell commands, never in a lane.
