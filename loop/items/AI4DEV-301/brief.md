# Brief for AI4DEV-301 (volunteer home design)

Chain: AI4DEV-49 (design work) > AI4DEV-301 (volunteer home design)
Branch: claude/project-thread-04uq81 (cloud project thread; the Linear branch name is nirdrang/ai4dev-301-screen-design-volunteer-home, and the pull request links the item with one line `Closes AI4DEV-301`)
PRD slice: loop/out/pure-s6-req-027-036.md, line 59, "REQ-014: Volunteer Dashboard + Completion Credit (v1 minimal)", verbatim:

#### REQ-014: Volunteer Dashboard + Completion Credit (v1 minimal)
A dashboard plus completion-credit-only public reputation: no public star or numerical ratings.
- v1 dashboard: current projects (status, the fuel balance and the Lovable credit status, in-progress tasks, unresolved blockers/clarifications) and the key reveal (RM-66) (→ RM-22).
- **No public profile page or badge display in v1** (→ RM-3). Completion credit is captured from day one as durable, append-only per-project events (non-overwritable, non-deletable, tamper-evident: volunteer, project, completion timestamp, first-tool eligibility), with a private "credit earned" confirmation at completion. The framing is "credit recorded from day one" — every repo is public MIT, so the portfolio already exists on GitHub.
- No satisfaction modal at completion and no admin aggregate; the volunteer never sees their own satisfaction scores (→ RM-24).
- (→ RM-3)

---

Also read: .taskmaster/docs/requirements/req-007.md (volunteer profile), the matching and consent requirements the invitation comes from, design/ui-ux-instructions.md rows 4 and the volunteer navigation, design/prd-ui-contract.md and design/design-ui-contract.md (the PRD and UI Design workspaces the home leads into), and design/canvas/org-home/ (the NGO home this screen should feel consistent with).

Item text:

The screen design stage of the Volunteer home screen, for REQ-014. The ui-design skill runs this item.

It makes the screen on a Claude Design canvas from the PRD, in desktop and phone sizes. The canvas is a design, not app code, and this stage commits nothing under src/ or supabase/. The lead decides each design choice, and persona lanes review it as the screen's user until every interaction works. When the lead decides the screen is complete, it updates the PRD for contract changes and big changes or additions, and it writes the acceptance tests. It adds their ids to the `verify:` field of the screen wiring leaf of the screen's deliverable in the manifest. That field lists the acceptance tests that leaf must turn green.

The manifest `loop/decomp/req-014.md` has no deliverable for this screen yet. This stage adds `### D4 — Volunteer home [ui-screen: volunteer-home]` with its three leaves. Pilot scope: the volunteer's open invitation, their assigned project, the way into its PRD and UI Design workspaces, and their profile; no completion credit, fuel or Lovable columns.

Done when: the lead has decided the screen is complete, the canvas copy is in design/canvas/volunteer-home/project/, and the new acceptance tests are pending stubs.
Acceptance tests: none turn green in this stage. New ids register as pending.

Acceptance tests: .taskmaster/docs/acceptance/at-req-014.md (AT-014.01-.07, no suite under tests/at/suites/ yet); new ids register as pending stubs in tests/at/suites/req-014/.

## The ask
Follow the ui-design skill. It opens the pull request and closes the item.
In the pull request title and body, name no item id except this branch's own.

## Environment facts
- One database, the stack `supabase/config.toml` describes. This item commits no app code and needs no database.
- codex needs `codex login --device-auth` once per fresh VM; agy needs a pasted Google code. The session banner says when.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- The `mechanical` agent takes the merge commands; spawn it with no `model` parameter.
