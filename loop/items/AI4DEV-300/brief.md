# Brief for AI4DEV-300 (volunteer invitation design)

Chain: AI4DEV-49 (design of the product's screens) > AI4DEV-300 (volunteer invitation design). PM requirement: AI4PM-31 (volunteer profile and matching, REQ-007), per loop/decomp/req-007.md.
Branch: claude/project-thread-m8txfy (cloud project thread; the Linear branch name is nirdrang/ai4dev-300-screen-design-volunteer-invitation-and, and the pull request links the item with one line `Closes AI4DEV-300`). The cloud thread works in the main folder on this branch; no worktree.
PRD slice: loop/out/pure-s4-req-007-012.md, lines 1-18, "REQ-007: Volunteer Profile & Concierge Matching" (on main 2dd2e1e). The screen's part: "Admin enforce-match (from the candidate pool): binding; no NGO approve/decline. Two consent gates: (a) the volunteer explicitly confirms, which fires the first-project disclaimer if unsigned — no repo/key/Linear access or Tier-2 introduction before that disclaimer; (b) the NGO acknowledges the match (fuel ≠ deliverable, no SLA, names the volunteer) at funding. Kickoff fires only on funding (match-to-fund); a consented match is kickoff-ready." and "Concierge match log (admin-only): records every match event (candidacy, invitation, consent, decline/expiry/release) with timestamps and reason".
Item text:
The screen design stage of the Volunteer invitation and consent screen, for REQ-007. The ui-design skill runs this item.

It makes the screen on a Claude Design canvas from the PRD, in desktop and phone sizes. The canvas is a design, not app code, and this stage commits nothing under src/ or supabase/. The lead decides each design choice, and persona lanes review it as the screen's user until every interaction works. When the lead decides the screen is complete, it updates the PRD for contract changes and big changes or additions, and it writes the acceptance tests. It adds their ids to the `verify:` field of the screen wiring leaf of the screen's deliverable in the manifest. That field lists the acceptance tests that leaf must turn green.

The manifest `loop/decomp/req-007.md` has no deliverable for this screen yet. This stage adds `### D6 — Volunteer invitation and consent [ui-screen: volunteer-invitation]` with its three leaves. Pilot scope: the volunteer sees the project's confirmed brief, accepts or declines, and signs the first-project disclaimer; no funding step.

Done when: the lead has decided the screen is complete, the canvas copy is in design/canvas/volunteer-invitation/project/, and the new acceptance tests are pending stubs.
Acceptance tests: none turn green in this stage. New ids register as pending, in tests/at/suites/req-007/ and tests/at/expected/.

Founder direction (2026-12-11, through the project chat): keep working through the boards without waiting; the pilot now goes past Discovery. Design runs are autonomous; the founder reviews the screen once, at the pull request.

## The ask
Follow the ui-design skill. It opens the pull request and closes the item.

## Cloud facts
- codex and agy are not signed in at thread start; the persona lanes need Nir's device code (codex) and Google code (agy).
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer.
- Earlier designs to follow: intake (design/canvas/project-intake/), sign-in (design/canvas/sign-in/), org/home (design/canvas/org-home/).
