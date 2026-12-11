# Brief for AI4DEV-283 (org profile and home wiring)

Chain: AI4PM-22 (NGO profile and vetting) > AI4DEV-99 (org profile and vetting: dev root) > AI4DEV-283 (org profile and home wiring)
Branch: claude/project-thread-ggd4ha (cloud project thread; the Linear branch name is nirdrang/ai4dev-283-screen-wiring-create-organization-and, and the pull request links the item with one line `Closes AI4DEV-283`)
PRD slice: loop/out/pure-s3-req-001-006.md, lines 17-37, "REQ-002: NGO Organization Profile & Founder Vetting". The screen-facing lines, verbatim:
- Sign-up creates the NGO account and the organisation with its name (REQ-001). The NGO admin then finishes the profile: the mission and the country are required, the website and the logo are optional. The name has at most 120 characters and the mission at most 600. The logo is a PNG, JPEG or WebP image of any size; before it is saved, the browser shrinks it to at most 512 px on its longest side and stores it as a PNG or WebP image under 2 MB. Without a logo the organisation's initials show. The admin edits all five fields later.
- The organisation's name, mission, country, website and logo show beside each project the NGO posts. The admin's own name and email stay private.
- After sign-in, an NGO admin whose profile is not finished opens the profile page. Otherwise the admin opens Your projects: the organisation, its vetting state, and its projects, each with its stage (draft, Discovery chat in progress, brief ready, or not a fit) and the next action (screen design 2026-11-28). The pilot NGO is the single admin account; members come after the pilot (founder 2026-11-28).
- **No public "verified" claim in v1** — the flag may show only as "Vetted by ai4good" (→ RM-6).
Design: canvas copy design/canvas/org-home/project/, review record design/canvas/org-home/review.md, decisions d108 and d109. Screen build: src/components/org-home/, sample-data shell #org-home in design/astra/ (merged in the pull request that closed the build stage, dbcc3fb).
Manifest leaf: loop/decomp/req-002.md D6.L3 "Screen wiring: connect the profile page and Your projects to edge functions, relax set-organization-profile to the required mission and country, and add the edge function that returns the caller's own organisations · verify: AT-002.32,33,34,35,36,37,39 [d108]". The build stage deferred browser Back and real routes to this stage.
Item text:
The screen wiring stage of the Create organization and home screen, for REQ-002. poteto-mode runs this item, with its feature playbook and these steps.

1. Write the edge functions and the migrations the screen needs, on the local database. This includes the edge function that returns the caller's own organizations, so a returning user lands on their projects.
2. Replace the sample-data transport with the real one. Do not change the screen components or the screen tests.
3. Run `bun run at:verify req-002 --tier integration --expect`. The screen's acceptance tests are in this leaf's `verify:` field, so they must pass here.
4. Teach the verify-ai4good skill the new screen. Add or update one file in .claude/skills/verify-ai4good/features/ for the screen, and one for each new edge function. Each file says what the feature is, how to reach it, how to drive it, and what end state proves it works, as features/README.md says. Add a row for each file to the table in features/README.md. If the screen needs prepared data, add a script in .claude/skills/verify-ai4good/scripts/.
5. Use the verify-ai4good skill to drive the real screen through the new feature file, and capture the evidence.
6. Remove or move each test that the screen design stage marked to retire.

Done when: the screen's acceptance tests pass at the integration tier, the verify-ai4good feature map lists the screen, and its evidence is in the pull request.
Acceptance tests: tests/at/suites/req-002/g-org-home-screen.test.ts (AT-002.32, .33, .34, .35, .36, .37, .39; integration tier, --expect manifest tests/at/expected/req-002.json).

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule. Name no item id in the pull request title or body except the one closes-line. Before the pull request, run deslop, the comment audit and interrogate. Merge only when CI is green on the exact head and the founder says "merge"; then `/controller done AI4DEV-283` steers the board.

## Cloud facts
- UI never touches the database directly and never holds a secret: reads and writes go through edge functions (CLAUDE.md).
- The sign-in wiring (merged, 2a68d4f) added the real AuthPort (src/lib/auth-port.ts) and the /sign-in route; the intake wiring added the real intake transport. Reuse their patterns.
- A new edge function needs `bunx supabase functions serve --env-file supabase/functions/.env` (db:start's runtime only serves functions present at start). The .env needs the CA bundle lines described in project memory.
- codex and agy need sign-in once in this container; the founder approves the code.
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer unless the founder asks.
- Run the acceptance suite yourself as background shell commands, never in a lane.
