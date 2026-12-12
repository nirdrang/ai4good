# AT-REQ-014 — Volunteer Dashboard + Completion Credit (v1 minimal)

Source: requirements/req-014.md (prd-mvp.md REQ-014). Dependencies: REQ-005.5, REQ-006, REQ-012, REQ-021, REQ-024.

**Boundary note:** REQ-014 owns the volunteer dashboard's content, the completion-credit event semantics, and the no-public-reputation posture. The key reveal's mechanics are RM-66's; completion firing REQ-005.5/012's; blocker data REQ-024's — `[cross:]` here.

## A. Dashboard

- **AT-014.01 (P0)** — Given a volunteer with MIXED fixtures — TWO current projects AND three decoys (a completed, a cancelled, and a formerly-assigned/released project); in-progress AND queued/done tasks; unresolved AND resolved blockers/clarifications — When their dashboard renders, Then the current-projects section equals EXACTLY the two current projects (set equality) and each shows its exact fixture status, fuel balance, Lovable credit status, in-progress-task set, and unresolved-blocker/clarification set; none of the three decoys appears; the tasks and blockers sections carry ONLY the in-progress/unresolved items; and the key reveal is reachable from the dashboard. [cx: negative halves] [cx r2: cancelled + released decoys (completed-only filtering would have passed); two-project set equality + full per-project oracles restored] [cross: RM-66 owns reveal mechanics]
- **AT-014.02 (P0)** — Given volunteer A and volunteer B on different projects, each seeded with sentinel tasks, blockers, clarifications, AND key-reveal controls, When A's dashboard renders, Then only A's projects appear and NONE of B's sentinels — task, blocker, clarification, or key control — appears in ANY section of A's dashboard: per-volunteer scoping covers every section, not just the project list. [cx r2: section-level cross-volunteer leakage was untested]

## B. No public reputation

- **AT-014.03 (P0)** — Given the platform's public surfaces (routes, project pages, showcase, marketplace), When probed for volunteer reputation, Then NO public volunteer profile page exists (the route is absent), NO badge display appears anywhere public, NO star or numerical rating for a volunteer renders on any surface, AND no OTHER public reputation primitive exists either (no endorsement, rank label, or equivalent — probe) — "completion-credit-only public reputation" means any public reputation primitive that exists must be completion-credit-derived, and in v1 none is displayed at all (the display itself is deferred, RM-3), so the enforceable assertion is the absence of every non-credit primitive. [cx: blanket rule removed] [cx r2: the other-primitives exclusion restored; a positive public-credit oracle would contradict the v1 no-display clause — RM-3 defers it]

## C. Completion credit (durable events)

- **AT-014.04 (P0)** — Given project P1 completes at controlled time T1 for volunteer V (pinned IDs), When the credit event is read, Then exactly one append-only event exists carrying V's id, P1's id, timestamp T1, and eligibility=ELIGIBLE (first tool); When overwrite, update, and delete are each attempted (three probes), Then each is rejected and the event unchanged; When the ACTUAL service/storage restarts WITHOUT reseeding, Then the same event identity and exact semantic field values remain (byte equality NOT required — reserialization/migration is compliant); When P2 completes at controlled T2, Then a NEW event appends carrying V, P2, T2, eligibility=NOT-ELIGIBLE, with the first event unchanged; When controlled out-of-band corruption EDITS a stored event, Then it is DETECTED; and When an out-of-band DELETION removes an event, Then integrity verification detects the missing event — tamper-evident against edits AND silent loss. [cx: durability set] [cx r2: pinned IDs/timestamps/eligibility values per event; restart-without-reseed; byte-equality over-assertion dropped; out-of-band deletion detection added]
- **AT-014.05 (P0)** — Given the volunteer's FIRST project completion on a fresh account AND a LATER completion (two fixtures), When each completion transition commits, Then EACH has its credit event and its private "credit earned" confirmation observable by the time the completion transition completes (the observation boundary) — per-project, not once-per-volunteer; the confirmation is visible to the volunteer only (absent from every public and NGO surface), and the volunteer-facing credit copy carries the recorded-from-day-one framing. [cx: framing] [cx r2: the confirmation is per-completion (a send-once implementation would have passed); "immediately" bounded at the transition commit]

## D. No satisfaction machinery

- **AT-014.06 (P0)** — Given a project reaching completion, When the completion flow runs for both parties, Then NO satisfaction modal appears at any step (absence probe); and When the platform's admin surfaces are probed, Then no satisfaction aggregate exists.
- **AT-014.07 (P0)** — Given any satisfaction-scoring data the platform may hold, When every volunteer-visible surface renders (dashboard, notifications, confirmations), Then no satisfaction score of their own is ever shown to the volunteer.

## E. Volunteer home screen (screen design 2026-12-11)

Bound to the `data-testid` handles on the canvas copy `design/canvas/volunteer-home/project/`. Each test runs at phone (390 × 844) and desktop (1280 × 900) unless it says otherwise.

- **AT-014.08 (P0)** — Given a volunteer with one open invitation and no project, When the home renders, Then `invitation-card` (keyed by the project) shows the project title, the NGO name, its cause, the public listing summary and needed skills, `invitation-status` "Invitation · waiting for your answer", and `invitation-answer-by` with the answer-by date; the card offers no accept or decline control; and When the volunteer presses `invitation-open`, Then the invitation page for that project opens. [cross: REQ-007 owns the invitation page, consent and the answer-by rule]
- **AT-014.09 (P0)** — Given the volunteer accepts that invitation on the invitation page, When they return to the home, Then `invitation-card` is gone and `project-card` shows the project with `project-stage-prd` current, `project-open-prd` enabled and `project-ngo-questions-summary` saying no questions yet; and Given they decline instead, Then neither card shows and `home-empty` appears.
- **AT-014.10 (P0)** — Given an assigned project whose PRD is open, When the home renders, Then `project-stage-prd` is current, `project-open-prd` opens the project's PRD workspace, and `project-open-design` is announced as unavailable (aria-disabled, still focusable) with `project-design-locked` "Opens when you close the PRD."; pressing it opens nothing and `project-design-locked` explains that UI Design opens when the PRD is closed in the PRD workspace; Given the PRD is closed, Then `project-stage-design` is current, `project-open-design` opens UI Design, and `project-open-prd` reads "Read the PRD" and opens the read-only PRD. [cross: REQ-036 owns Close PRD]
- **AT-014.11 (P0)** — Given the volunteer's NGO questions on that project (2 answered since their last visit, 1 waiting since a known date), When the home renders, Then `project-ngo-questions-summary` states the new-answer count, the waiting count and answered of total, `project-ngo-question-waiting` quotes the oldest waiting question with its date, and `project-ngo-answers-open` opens the PRD workspace; When the volunteer reads the new answers in the PRD workspace and returns, Then the new-answer count is gone and the waiting question still shows; opening the PRD workspace without reading them, or closing the PRD, leaves the new-answer and waiting counts as they were.
- **AT-014.12 (P0)** — Given a volunteer with no invitation and no current project, When the home renders, Then `home-empty` explains that ai4good matches by hand and that the invitation will show here and arrive by email, and `home-empty-edit-profile` opens the profile editor.
- **AT-014.13 (P0)** — Given any home state, When `profile-card` renders, Then it shows the volunteer's name, `profile-github` linking to their GitHub account in a new tab, `profile-github-stats` (public repositories, contributions this year, top languages), `profile-skills`, `profile-causes`, `profile-hours`, the bio when present, and `profile-private-note` saying only ai4good sees the profile; and no public profile route exists for it. [cross: AT-014.03 owns the public sweep]
- **AT-014.14 (P0)** — Given the profile editor (`profile-form`), When the volunteer adds a skill with `profile-form-skill-add` or Enter, removes one with `profile-form-skill-remove`, ticks causes from the platform's existing set (`profile-form-cause`), sets `profile-form-hours` and edits `profile-form-bio`, and presses `profile-form-save`, Then `home-banner` says the profile is saved, the card carries the new values, and reopening the editor shows them; and When the volunteer saves with no skills, hours outside whole numbers 1 to 40, or a skill over 40 characters, Then nothing saves and `profile-error-summary` lists each problem as a `profile-error-link` that moves focus to its field; a duplicate skill (any case) is not added and `profile-form-skill-note` says so; the bio stops at 500 characters with `profile-form-bio-count`.
- **AT-014.15 (P0)** — Given unsaved profile edits, When the volunteer leaves by `profile-form-cancel`, `profile-back` (phone), `nav-work` (desktop), `account-work`, or `account-sign-out`, Then `profile-form-discard` asks first, as a dialog that holds focus, and names what they are doing; `profile-form-discard-no`, Escape or a click outside keeps the edits; `profile-form-discard-yes` completes the move and drops them; with no edits, every way leaves at once.
- **AT-014.16 (P0)** — Given the home, When the volunteer opens `account-button`, Then `account-dialog` shows their name, email and GitHub account with `account-work`, `account-profile` and `account-sign-out`; Tab and Shift+Tab stay inside it; Escape, `account-close` and a click outside close it and return focus to `account-button`; and after `account-sign-out` then `signed-out-sign-in`, the volunteer is back on the home in the same state. On desktop, `nav-work` and `nav-profile` switch between the home and the editor and mark the current one.

## Coverage map

| REQ-014 clause | Tests |
|---|---|
| Dashboard: exact current-project SET (completed/cancelled/released decoys excluded) + full per-project oracles + key reveal | 01 [cx r2] |
| Per-volunteer scoping across EVERY section (sentinel leakage probes) | 02 [cx r2] |
| No public profile/badge/star/numerical rating AND no other public reputation primitive (credit-only rule; display deferred RM-3) | 03 [cx r2] |
| Credit event: pinned field oracles, restart-without-reseed durability, append-alongside, eligibility values, edit + deletion tamper detection | 04 [cx r2] |
| Per-completion event + private confirmation at the transition-commit boundary; day-one first case; framing copy | 05 [cx r2] |
| No satisfaction modal; no admin aggregate | 06 |
| Volunteer never sees own satisfaction scores | 07 |
| Volunteer home: invitation card and the way to the invitation page | 08 |
| Volunteer home: after accept or decline | 09 |
| Volunteer home: PRD step, UI Design locked until the PRD is closed | 10 |
| Volunteer home: NGO question counts and the oldest waiting question | 11 |
| Volunteer home: no project yet | 12 |
| Volunteer home: private profile card | 13 |
| Volunteer home: profile edit, validation and save | 14 |
| Volunteer home: unsaved profile edits are never dropped without asking | 15 |
| Volunteer home: Account dialog, sign out, desktop nav | 16 |
| "Portfolio already exists on GitHub" — public-MIT fact delegated [cross: AT-008.03]; the framing copy asserted in .05 | 05 [cx] |
