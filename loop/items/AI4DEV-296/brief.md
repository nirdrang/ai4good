# Brief for AI4DEV-296 (volunteer profile fields)

Chain: AI4PM-31 (volunteer profile and matching) > AI4DEV-291 (volunteer matching: dev root) > AI4DEV-296 (volunteer profile fields)
Branch: claude/project-thread-nfqzou (cloud project thread; the Linear branch name is nirdrang/ai4dev-296-volunteer-profile-fields-skills-causes, and the pull request links the item with one line `Closes AI4DEV-296`)
PRD slice: loop/out/pure-s4-req-007-012.md, "REQ-007: Volunteer Profile & Concierge Matching", second bullet, verbatim:
"Profile: skills, causes (optional, chosen from the system's existing emergent set — never typed or invented), availability (hours/week), optional bio."
Manifest (loop/decomp/req-007.md, D1): "L2 profile fields (skills, causes, availability, optional bio) persist; causes are picker-only from the existing emergent set — never typed, optional [d90] · verify: AT-007.02,31 · blocked-by: L1 + cross-manifest: REQ-004 D4.L4 (the cause-taxonomy producer)". [d90]: the cause picker consumes REQ-004's emergent cause-taxonomy vocabulary (`public.cause_labels`, migration 20260924130000) as it stands at edit time, read-only.
Item text:
Deliverable D1 leaf L2 of the volunteer matching manifest (`loop/decomp/req-007.md`): profile fields (skills, causes, availability in hours a week, optional bio) persist; causes are optional and picked only from the existing emergent set, never typed.

Verify: AT-007.02, .31.
Acceptance tests: tests/at/suites/req-007/z-pending.test.ts, AT-007.02 and AT-007.31 (move them to a real suite file; update tests/at/expected/req-007.json). Specs in .taskmaster/docs/acceptance/at-req-007.md:
- AT-007.02: "Given a volunteer editing their profile, When they save skills, causes, and availability (hours/week) once without a bio and once with one, Then both saves succeed, the three fields persist, and the supplied bio is returned unchanged — bio is optional, not ignored."
- AT-007.31: "Given a volunteer editing their profile's causes, When the picker is inspected, Then it offers only the system's existing emergent cause labels — no free-text entry creates a new one — and saving with zero causes selected succeeds: causes are optional, chosen from what exists, never invented by the volunteer."
State on main: `public.volunteer_profiles` (migration 20260809090000) holds the GitHub import columns, written by `complete_signup`; RLS on with no policies. `public.cause_labels` holds the emergent vocabulary; no grants to client roles.
Board note: the GitHub stats import item (D1.L1) blocks this one on the board and is being built in parallel on claude/project-thread-otltew. The block was judged soft (coordinator, 2026-12-12; comment on the item). Use a migration version distinct from that branch's; whichever merges second rebases.
Founder direction (2026-12-12): be proactive on ready items. Decide routine choices; bring only product decisions.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no item id in the pull request title or body except the one closes-line. Before the pull request, run deslop, the comment audit (no-comments) and interrogate. Merge only when CI is green on the exact head and the founder says "merge". Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to say "merge". Both, never one.
2. Merge with `gh api` (squash). Delete no branch.
3. Invoke `/controller done AI4DEV-296`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background shell commands. Name each check, its exit code, its counts and its timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`; every integration run resets it. Edge functions in the cloud need the CA lines in supabase/functions/.env (see project memory) and `bunx supabase functions serve --env-file supabase/functions/.env`.
- codex and agy are not signed in in this container; ask the founder for the sign-in when a lane needs one.
- Run the acceptance suite yourself: `bun run at:verify req-007 --tier integration --expect` as a background command writing to a file.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- Code carries almost no comments (CLAUDE.md). UI never touches the DB directly; secrets live only in edge functions.
