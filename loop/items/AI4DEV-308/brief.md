# Brief for AI4DEV-308 (project page wiring)

Chain: AI4PM-36 (project page) > AI4DEV-293 (project page: dev root) > AI4DEV-308 (project page wiring)
Branch: claude/project-thread-uxcd7a (cloud project thread, restarted from main 5651fac; the Linear branch name is nirdrang/ai4dev-308-screen-wiring-project-page, and the pull request links the item with one line `Closes AI4DEV-308`)
PRD slice: loop/out/pure-s4-req-007-012.md, line 41 onward, "REQ-010: Project Page (single view) & Cadence Stats". The clause this screen builds, verbatim (line 49):
- **Your workspaces (pilot):** the project's NGO admin and its assigned volunteer, and no one else, see a private panel on this page; the panel, the NGO's reminder to answer and the file Open buttons sit outside the identical public projection with two entries in order: the PRD workspace, then UI Design. Each entry states its stage in words and what happens next. While the PRD is open, the NGO sees how many of the developer's questions wait for its answer and how old the oldest is, with one control that leads straight to answering them, and the same for a screen question in UI Design; UI Design stays visible but locked, naming who opens it by closing the PRD. After the PRD is closed, UI Design comes first and the closed PRD stays readable. Before a volunteer is matched, the panel offers no workspace and says a volunteer starts it. A participant can preview the page exactly as anyone else sees it, without signing out. Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief; the requirement list, read from the closed PRD, appears once the PRD is closed; reference files name the organisation, never a person, as the uploader. Activity, the Q&A log, fuel and Lovable status, cadence and repo-derived signals join the page after the pilot; their clauses below stand.
Manifest: loop/decomp/req-010.md D6.L3: "connect the page to edge functions that return the public projection, the participant's workspace states with the waiting question counts, the requirement list after PRD close, and the file metadata", verify AT-010.24 to .32, cross-manifest REQ-036 (PRD and UI Design workspaces) and REQ-032 (file listing).
What the earlier stages produced: the screen and its port in src/components/project-page/ (view model model.ts, port.ts), the sample-data port in design/astra/src/project-page-fixture-port.ts (14 scenarios), the screen tests tests/at/suites/req-010/h-project-page-screen.test.ts (green at loop, pending at integration), the build record loop/items/AI4DEV-305/ and PR 146. The identity fields (status, volunteer, repository, complexity tier, causes) are on main in supabase/functions/_shared/public-project.ts (PublicProjectView, REPOSITORY_PENDING_COPY), migration 20261212073000_public_project_identity.sql, PR 149. Fields the screen reads beyond those: the NGO's short name, the volunteer's accept date, the admin's first name, the snapshot's "as of" time.
Item text:
The screen wiring stage of the Project page screen, for REQ-010. poteto-mode runs this item, with its feature playbook and these steps.

1. Write the edge functions and the migrations the screen needs, on the local database.
2. Replace the sample-data transport with the real one. Do not change the screen components or the screen tests.
3. Run `bun run at:verify req-010 --tier integration --expect`. The screen's acceptance tests are in this leaf's `verify:` field in the manifest, so they must pass here.
4. Teach the verify-ai4good skill the new screen: one file in .claude/skills/verify-ai4good/features/ for the screen and one for each new edge function, as features/README.md says, with a row for each in its table. If the screen needs prepared data, add a script in .claude/skills/verify-ai4good/scripts/.
5. Use the verify-ai4good skill to drive the real screen through the new feature file, and capture the evidence.
6. Remove or move each test that the screen design stage marked to retire.

Done when: the screen's acceptance tests pass at the integration tier, the verify-ai4good feature map lists the screen, and its evidence is in the pull request.
Acceptance tests: tests/at/suites/req-010/h-project-page-screen.test.ts (AT-010.24 to .32 at the integration tier; --expect manifest tests/at/expected/req-010.json).

## Open usability hints from the build (PR 146 body, unanswered at merge)
1. Before a match, say "Nothing to do now. We email you when a volunteer accepts."
2. Say on the public page that the volunteer agreed to show their name and GitHub name.
3. The files section warns about private details but the page has no way to add a file.
4. In UI Design a must-have can be Done while the Building step reads "not yet". Should Building show as started?
5. A green mark for Done requirements.
6. "PRD" appears before the page explains it.
7. The "everything is public except" line is small.
8. "Answer now" moves focus (two taps); open the PRD workspace directly instead?
Bring these to the founder with the wiring PR; build none without an answer.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule. Name no item id in the pull request title or body except the one closes-line. Before the pull request, run deslop, the comment audit and interrogate. Merge only when CI is green on the exact head and the founder says "merge"; then `/controller done AI4DEV-308` steers the board.

## Cloud facts
- Integration in this container: dockerd, `bun run db:start`, `bunx supabase functions serve --env-file supabase/functions/.env` (CA bundle lines per project memory cloud-build-environment). Give any new migration a unique version.
- codex and agy are signed in in this container; the Gemini quota is shared and may run out (then note the skipped lane in the PR).
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer unless the founder asks.
- Run the acceptance suite yourself as background shell commands, never in a lane.
