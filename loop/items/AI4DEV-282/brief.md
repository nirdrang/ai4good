# Brief for AI4DEV-282 (org profile and home build)

Chain: AI4PM-22 (NGO profile and vetting) > AI4DEV-99 (org profile and vetting: dev root) > AI4DEV-282 (org profile and home build)
Branch: claude/project-thread-bq90g4 (cloud project thread; the Linear branch name is nirdrang/ai4dev-282-screen-build-create-organization-and, and the pull request links the item with one line `Closes AI4DEV-282`)
PRD slice: loop/out/pure-s3-req-001-006.md, lines 17-37, "REQ-002: NGO Organization Profile & Founder Vetting". The screen-facing lines, verbatim:
- Sign-up creates the NGO account and the organisation with its name (REQ-001). The NGO admin then finishes the profile: the mission and the country are required, the website and the logo are optional. The name has at most 120 characters and the mission at most 600. The logo is a PNG, JPEG or WebP image of at most 2 MB; without one the organisation's initials show. The admin edits all five fields later.
- The organisation's name, mission, country, website and logo show beside each project the NGO posts. The admin's own name and email stay private.
- After sign-in, an NGO admin whose profile is not finished opens the profile page. Otherwise the admin opens Your projects: the organisation, its vetting state, and its projects, each with its stage (draft, Discovery chat in progress, brief ready, or not a fit) and the next action (screen design 2026-11-28). The pilot NGO is the single admin account; members come after the pilot (founder 2026-11-28).
- **No public "verified" claim in v1** — the flag may show only as "founder-vetted" (→ RM-6).
Design: canvas copy design/canvas/org-home/project/, review record design/canvas/org-home/review.md, decision d108.
Item text:
The screen build stage of the Create organization and home screen, for REQ-002. poteto-mode runs this item, with its feature playbook and these steps.

1. Read the canvas copy in design/canvas/org-home/project/ and the review record design/canvas/org-home/review.md. Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
2. Build the real components in src/components/org-home/, with the app's own UI stack: the code that ships, not a mock. That means TanStack Start routes, shadcn/ui components, Tailwind with the tokens in src/styles.css, and the Vercel AI SDK (`useChat` from `@ai-sdk/react`) for chat. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board, and build any viewport that the review record moves to this stage. The canvas copy is a specification of what the screen shows and does, not source to paste: rebuild each part in the app's stack, and carry over no canvas comment, class name, inline style, or fixture shortcut. Copy only the data-testid handles.
3. Put only the sample-data transport and the sample data in design/astra/. The shell there imports the real components. No screen logic lives in design/astra/.
4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
5. Bind the screen tests to the data-testid handles on the canvas copy, so that the same test file runs on the sample-data shell and on the real route.
6. Run `bun run at:verify req-002 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
7. Run the Codex review on the running sample-data shell, with the prompt, the model, and the command in .claude/skills/ui-design/codex-review.md and the persona and tasks in the review record. Start Codex directly, not through provider dispatch. Fix each interaction that does not work, and run both checks again until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
8. Run the comment audit over the diff and also over each file under src/ that the screen imports and this diff does not change. A comment that an earlier stage left in such a file is in scope.

Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.
Acceptance tests: tests/at/suites/req-002/g-org-home-screen.test.ts (AT-002.32, .33, .34, .35, .36, .37, .39; loop tier, --expect manifest tests/at/expected/req-002.json).

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule. Name no item id in the pull request title or body except the one closes-line. Before the pull request, run deslop, the comment audit and interrogate. Merge only when CI is green on the exact head and the founder says "merge"; then `/controller done AI4DEV-282` steers the board.

## Cloud facts
- A parallel thread builds the sign-in screens; expect small conflicts in shared files such as loop/state/decisions.jsonl and design/ui-ux-instructions.md, and keep both sides.
- codex needs `codex login --device-auth` once in this container; the founder approves the code.
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer unless the founder asks.
- Run the acceptance suite yourself as background shell commands, never in a lane.
