# Brief for AI4DEV-302 (project page design)

Chain: AI4DEV-49 (design work) > AI4DEV-302 (project page design)
Branch: claude/project-thread-q6l0af (cloud project thread; the Linear branch name is nirdrang/ai4dev-302-screen-design-project-page, and the pull request links the item with one line `Closes AI4DEV-302`)
PRD slice: loop/out/pure-s4-req-007-012.md, line 40, "REQ-010: Project Page (single view) & Cadence Stats", verbatim:

#### REQ-010: Project Page (single view) & Cadence Stats

One **public page** per project, whose public project-status PROJECTION is identical for every viewer — NGO admins, the assigned volunteer, platform admins, and logged-out visitors. The private Design workspace described below sits outside that public projection.

- The public projection comprises the expressly public surfaces of this page: project identity, the full requirement tree (Platform Promise §2), activity, the blocker signal, the Q&A log, reference-file metadata, fuel/Lovable status, cadence, and repo-derived signals — identical for every viewer. Role-gated communication content and action controls sit OUTSIDE this equality rule and follow their owning requirements: the comment thread (REQ-015, participants only), reference-file downloads (REQ-032), and the NGO project assistant (REQ-033) — an interactive bot interface surfaced **only to the project's NGO account**, never to the volunteer, platform visitors, or the public.
- The page identifies the project (title, NGO, status, assigned volunteer, repo URL with a plain-language empty state while setup pends, complexity tier, cause tags).
- **Private PRD workspace:** the assigned developer and NGO share the PRD, its topic progress, the main chat, a chat per topic, and the side chats of the questions posted to the NGO (REQ-036). There are no turns: the developer drives, and the NGO answers the questions posted to it. Only the developer closes the PRD, at any time; closing freezes it and opens UI Design. The NGO sees PRD progress without development board access. Follow `design/prd-ui-contract.md`.
- **Private Design workspace:** after PRD close, the assigned developer and NGO can review screen mockups through ai4good (REQ-036). This workspace includes actor-specific conversation controls and explicit NGO handoff. Only the developer can sign off a screen or open its generated UI development item in Build (REQ-026). Screen review status is authoring data, not development task status. Public and NGO task projections continue to exclude development board content. Follow `design/design-ui-contract.md` for the accepted interface.
- **The requirement tree is the primary content:** the page must convey the requirement hierarchy, each requirement's status, the work currently underway, and overall progress, where progress reflects completed P0 requirements against all P0 requirements (from the PM tree, never GitHub issues).
- **Activity is shown in plain language** tied to requirement titles, never raw PR/commit jargon.
- Reference files (REQ-032) are listed with descriptions; downloads are restricted to the assigned volunteer, NGO admins, and platform admin despite the public repo; the NGO can add/remove them before completion.
- Resolved clarifications (REQ-024) persist as a lifetime Q&A log recording who asked, who answered, and when; an unresolved clarification is clearly flagged.
- The fuel balance shown reflects real-time provider truth and stays reconciled with Anthropic's authoritative usage reporting.
- **No GitHub Issues, PR lists, or raw commit logs appear on the page** — the repo link is the only GitHub touchpoint.
- **Cadence stats (v1 minimal):** liveness is measured from **both PM-requirement progression and commit activity** (not commits alone) — recent movement versus the prior period, and time since the last of either — with a stale-activity indication during build (→ RM-23). Promise §6's two progress signals (the requirement view and commit cadence) stay intact.
- **Repo-derived activity signals (in-progress onward):** where a project has a live repo, the page conveys informational build signals — the language/stack in use, time since last activity, the assigned contributor, the license, and completion-readiness — modeled on a code-host's project view. **Popularity metrics (stars, forks, watchers) are never shown** — reputation is completion credit, not popularity (Promise §5).
- **Both funding states are shown distinctly (REQ-021):** the Claude Code fuel balance and the separate Lovable-credit status — Lovable setup before connection, then Lovable status, workspace access, and top-up after — so the two purses are never conflated; the Lovable-credit status is read from Lovable via ai4good's monitoring account, not hand-entered (REQ-021) (→ RM-58).

Dependencies: REQ-008.

---


Also read: .taskmaster/docs/requirements/req-010.md, req-036.md (PRD and UI Design workspaces), req-032.md (reference files), req-033.md (NGO assistant, check pilot scope), req-015.md (comment thread). Contracts: design/prd-ui-contract.md, design/design-ui-contract.md. Screen rows: design/ui-ux-instructions.md, row 13 "Project page" and row 19 "Volunteer actions on the project page". Manifest: loop/decomp/req-010.md (no screen deliverable yet; this stage adds `### D6 — Project page [ui-screen: project-page]` with its three leaves). Keep the visual language of the intake, sign-in and org/home designs (design/canvas/project-intake, sign-in, org-home), and agree with the org/home project cards that link to this page.

Item text (Linear AI4DEV-302, verbatim):

The screen design stage of the Project page screen, for REQ-010. The ui-design skill runs this item.

It makes the screen on a Claude Design canvas from the PRD, in desktop and phone sizes. The canvas is a design, not app code, and this stage commits nothing under src/ or supabase/. The lead decides each design choice, and persona lanes review it as the screen's user until every interaction works. When the lead decides the screen is complete, it updates the PRD for contract changes and big changes or additions, and it writes the acceptance tests. It adds their ids to the `verify:` field of the screen wiring leaf of the screen's deliverable in the manifest. That field lists the acceptance tests that leaf must turn green.

The manifest `loop/decomp/req-010.md` has no deliverable for this screen yet. This stage adds `### D6 — Project page [ui-screen: project-page]` with its three leaves. Pilot scope: project identity and the entry to the PRD and UI Design workspaces for the NGO and the assigned volunteer; the requirement tree, activity, cadence and money displays wait for the build stage.

Done when: the lead has decided the screen is complete, the canvas copy is in design/canvas/project-page/project/, and the new acceptance tests are pending stubs.
Acceptance tests: none turn green in this stage. New ids register as pending.

Acceptance tests: .taskmaster/docs/acceptance/at-req-010.md; tests/at/suites/req-010/ (new folder). None turn green in this stage. New ids register as pending.

Founder direction for this run (2026-12-11, relayed by the coordinator): keep working through the boards without waiting; the pilot now goes past Discovery. Follow the persona-review practice of the intake, sign-in and org/home designs (Codex gpt-6.2-sol and agy lanes). Before the pull request run deslop, the comment audit and interrogate. Merge only on the founder's "merge".

## The ask
Follow the ui-design skill. It opens the pull request and closes the item.
