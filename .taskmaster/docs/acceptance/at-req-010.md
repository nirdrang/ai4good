# AT-REQ-010 — Project Page (single view) & Cadence Stats

Source: requirements/req-010.md (prd-mvp.md REQ-010 + Promise §2/§5/§6). Dependencies: REQ-008.

**Boundary note:** REQ-010 owns the project page's content, visibility rules, and cadence presentation. The assistant's behavior is REQ-033's; reference-file storage/ACL mechanics REQ-032's; blocker/Q&A mechanics REQ-024's; project-credit-truth plumbing RM-66/006's; Lovable credit reading REQ-021's — each appears here only as what the PAGE must show, marked `[cross:]`.

## A. One public page, identical for every viewer

- **AT-010.01 (P0)** — Given one project, When its page is rendered as the NGO admin, the assigned volunteer, an UNASSIGNED volunteer, ANOTHER NGO's account, a platform admin, and a logged-out visitor, Then the PUBLIC STATUS PROJECTION is identical across all six — project identity, the full requirement tree, activity, the blocker signal, the Q&A log, reference-file metadata, credit/Lovable status, cadence, and repo-derived signals — while the role-gated elements (the participants-only comment thread REQ-015, file downloads REQ-032, the NGO assistant REQ-033) differ per their owning requirements and are NOT part of the equality comparison. [cx: unassigned volunteer + foreign NGO added] [d80: equality scoped to the projection — exception-counting replaced by the two-layer contract]
- **AT-010.02 (P0)** — Given the same project in `in_progress` or later (the assistant's availability window, REQ-033), When each viewer class is probed for the project-assistant interface, Then it is present for the project's NGO account only and absent for the volunteer, other NGOs, platform visitors, and logged-out viewers (UI and API); pre-`in_progress` absence is owned by REQ-033. [cx: lifecycle precondition pinned] [cross: REQ-033]
- **AT-010.03 (P0)** — Given the routing surface, When probed for a separate developer view/route/variant of the project page, Then none exists — the platform surface is PM/coordination; the dev workflow lives on GitHub.
- **AT-010.04 (P0)** — Given a project with all attributes set, When the page renders, Then it identifies the project: title, NGO, status, assigned volunteer, repo URL, complexity tier, and cause tags.
- **AT-010.05 (P0)** — Given a project whose repo setup is still pending, When the page renders, Then the repo slot shows a plain-language empty state — no broken link, no technical jargon.

## B. Requirement tree as primary content

- **AT-010.06 (P0)** — Given a fixture requirement tree with nested requirements in mixed statuses and one requirement in progress, When the page renders, Then the hierarchy, each requirement's status, and the work currently underway are all conveyed, AND the requirement tree occupies the page's primary/main content region — primary, not merely present (no DOM/layout ordering constraint beyond the main region). [cx: primacy made observable] [cx r2: ahead-of-every-panel ordering dropped — an invented layout rule]
- **AT-010.07 (P0)** — Given 3 of 5 P0 requirements done plus several done P1 requirements, and a GitHub Issues fixture asserting a different count, When overall progress renders, Then it represents exactly the 60% ratio (3/5, "3 of 5", or an accessible progress value of 60% all pass — the RATIO is asserted, not a display format) — P1 requirements and GitHub Issues never move it. [cx: display format un-invented]
- **AT-010.08 (P0)** — Given a logged-out visitor on any project, When the page renders, Then the full requirement tree is visible — public on every project. [Promise §2]

## C. Plain-language activity

- **AT-010.09 (P0)** — Given three activity fixtures — a commit titled with raw jargon (SHA, `fix(api):` prefix, PR number), a PM task progression, and a PR-merge event — each linked to a task, When the activity feed renders, Then every entry is phrased in plain language tied to its task title, and no raw commit hash, PR number, status jargon, or commit-message jargon appears anywhere in the feed. [cx r2: task-progression + PR/merge fixtures added — commit-only left two activity sources unexercised]

## D. Reference files

- **AT-010.10 (P0)** — Given reference files on the project, When the page renders, Then the files are listed with their descriptions; and When download is attempted by the assigned volunteer, an NGO admin, and a platform admin, Then each succeeds, while an unassigned volunteer, another NGO, and a logged-out visitor are each denied — despite the public repo. [cross: REQ-032 owns storage/ACL]
- **AT-010.11 (P0)** — Given a pre-completion project, When the NGO adds and removes a reference file, Then both succeed; after completion, Then add/remove are unavailable. [cross: REQ-032]

## E. Clarifications Q&A log

- **AT-010.12 (P0)** — Given a clarification asked and later resolved, When the page renders at any later point in the project's life, Then the Q&A log entry persists recording who asked, who answered, and when. [cross: REQ-024 owns blocker mechanics]
- **AT-010.13 (P0)** — Given an unresolved clarification, When the page renders, Then it is clearly flagged as unresolved — visually distinct from resolved entries.

## F. Credit gauge

- **AT-010.14 (P0)** — Given an authoritative provider usage fixture priced at the official rate card against the project's provider budget (remaining = budget − priced usage), a conflicting local value seeded against it, and the provider usage then changed (two-step fixture), When the page's credit balance is read after each step, Then the displayed REMAINING BALANCE matches that provider-derived oracle within the bounded freshness interval (provisional ≤5 minutes — the AT-006.48 bound; founder to pin) in both steps, ignoring the conflicting local value. [cx: bounded interval + conflict fixtures] [cx r2: unit corrected] [d69: oracle = budget − priced usage (the spend-limit quantity no longer exists)] [cross: RM-66/006]

## G. GitHub absence

- **AT-010.15 (P0)** — Given a project repo with open Issues, PRs, and commits, When the page renders, Then no GitHub Issue list, PR list, or raw commit log appears — the repo link is the only GitHub touchpoint.

## H. Cadence stats (v1 minimal)

- **AT-010.16 (P0)** — Given one project with ONLY requirement progression (no commits) and another with ONLY commit activity (no requirement movement) inside the current period, When liveness renders, Then both read as live — liveness draws on both signals, not commits alone.
- **AT-010.17 (P0)** — Given a controlled-clock fixture with exactly 4 task movements + 2 commits in the current period and 1 task movement + 3 commits in the prior period, When cadence renders, Then each SIGNAL's current-vs-prior values are reflected (tasks 4 vs 1; commits 2 vs 3 — no aggregate sum is prescribed, the PRD defines none); and Given competing timestamps in BOTH orders — a task movement at 6h with the last commit at 20h, and a commit at 3h with the last task movement at 15h (two fixtures) — Then time-since-last reads 6h and 3h respectively, always from the newer signal whichever kind it is. [cx: exact fixtures] [cx r2: invented 6-vs-4 aggregation dropped; mirrored newer-commit case added — always-prefer-task code would have passed]
- **AT-010.18 (P0)** — Given the authoritative staleness-threshold configuration and two controlled-clock `in_progress` fixtures — one with its last activity just INSIDE the threshold, one just PAST it — When each page renders, Then the fresh one shows NO stale indication and the stale one shows it — both sides of the configured boundary, so an always-on warning fails. [cx r2: threshold pinned to the authoritative config + fresh-side control added]

## I. Repo-derived signals

- **AT-010.19 (P0)** — Given an `in_progress` project with a live repo AND a `completed` project with a live repo (two fixtures — "in-progress onward" includes completed), When each page renders, Then both convey the language/stack in use, time since last activity, the assigned contributor, the license, and completion-readiness. [cx: completed-state fixture added]
- **AT-010.20 (P0)** — Given the project repo has nonzero stars, forks, and watchers (fixture), When any project surface renders, Then none of these popularity metrics appears anywhere. [Promise §5]

## J. Two funding states

- **AT-010.21 (P0)** — Given a funded project with a connected Lovable workspace, When the page renders, Then the Claude Code credit balance and the Lovable credit status appear as two distinct displays — never merged, summed, or interchangeable. [cx: split — lifecycle states moved to .23]
- **AT-010.23 (P0)** — Given a funded project BEFORE its Lovable connection, When the page renders, Then the Lovable slot shows the setup state AND the Claude Code credit balance is simultaneously present and distinct from it; When the connection then completes (explicit transition in the fixture), Then the same slot shows Lovable status, workspace access, and top-up — the slot's two states observed across a real transition, with the credit purse visible throughout. [cx: added] [cx r2: pre-connection credit-balance presence asserted — the split had dropped it]
- **AT-010.22 (P0)** — Given the Lovable-side credit value changes (fixture via the workspace), When the platform's display refreshes, Then the new value appears without any hand-entered input — the status is read via ai4good's monitoring account. [cross: REQ-021 owns the read mechanism]

## K. The project page in the pilot (screen design 2026-12-11, d112)

The canvas copy in `design/canvas/project-page/project/` is the visual target. Sample: the project "Volunteer shift scheduling" of Harbor Community Kitchen, its admin Dana and the matched volunteer Maya.

- **AT-010.24 (P0)** — Given a matched project, When the page renders for the NGO admin and for the assigned volunteer, Then each sees the private "Your workspaces" panel (`workspaces`) with two entries, the PRD workspace (`ws-prd`) and UI Design (`ws-design`), each with a written state (`ws-prd-state`, `ws-design-state`) and one line on what happens next; When the same page renders for an unassigned volunteer, another NGO's admin, a signed-in user with no role on the project and a logged-out visitor, Then no workspaces panel, no workspace control, no waiting control (`ngo-waiting-jump`) and no file Open button is present (UI and API); When the platform admin opens it, Then no workspaces panel and no waiting control is present, and the file Open button is. The panel, the waiting control, the file Open button, the public-scope note (`public-scope-note`) and the NGO admin's file advice (`files-ngo-advice`) sit outside the AT-010.01 equality rule; every other section reads the same for every viewer. [d112]
- **AT-010.25 (P0)** — Given a project whose PRD is open with 4 of 9 topics agreed and 2 volunteer questions waiting for the NGO, the oldest asked 2 days ago, When the NGO admin opens the page, Then the PRD entry is marked "Waiting for you", says how many topics are agreed, how many questions wait and how old the oldest is, and its button reads "Answer Maya's 2 questions" (`prd-workspace-open`) and opens the PRD workspace; a "Maya is waiting for 2 answers from you" control near the title (`ngo-waiting-jump`) moves focus to that button; When the assigned volunteer opens the page, Then the same entry reads "Now", says how many questions wait for the NGO and that only the volunteer closes the PRD, and its button reads "Open the PRD workspace". Given no question waits for the NGO, When the NGO admin opens the page, Then the PRD entry reads "Now" and says no question waits, its button reads "Open the PRD workspace", and the waiting control is absent. [d112]
- **AT-010.26 (P0)** — Given a project whose PRD is open, When a participant looks at UI Design, Then it is marked "Locked" with a line naming who opens it by closing the PRD, and pressing `design-workspace-open` opens nothing and shows `ws-design-locked-note` with the same reason; Given the PRD is then closed, When the page renders, Then UI Design is listed first, marked for the NGO as "Waiting for you" when a screen question waits (otherwise "Now"), with how many screens are signed off, and its button opens UI Design ("Review Maya's screens" for the NGO, "Open UI Design" for the volunteer); while a screen question waits, the NGO's waiting control near the title (`ngo-waiting-jump`) names it and moves focus to that button, and with none waiting the control is absent; while the PRD entry reads "Closed" with the close date and a "Read the PRD" button (`prd-read-open`) that opens the frozen PRD. [d112] [cross: REQ-036]
- **AT-010.27 (P0)** — Given a published project with no matched volunteer, When the NGO admin opens the page, Then the volunteer slot reads "Not matched yet", the repo slot shows its plain-language empty state (`project-repo-empty`), the PRD and UI Design entries carry no button, the PRD entry says it starts after a volunteer accepts, and UI Design reads "Locked" and says it opens when the volunteer closes the PRD, and the private note says only the admin sees the panel until a volunteer is matched. [d112]
- **AT-010.28 (P0)** — Given each project stage of the pilot (looking for a volunteer, writing the requirements, designing the screens), When the page renders for any viewer, Then "Where the project is" (`project-steps`) lists the six steps (request posted, planning chat, volunteer matched or looking for a volunteer, requirements, UI Design, building) with each step's state (done, now, not yet) shown by its mark and given in words to screen readers, exactly one step carrying `aria-current="step"`, and the status chip (`project-status`) naming the same stage. [d112]
- **AT-010.29 (P0)** — Given a participant on the page, When they press "See what anyone sees" (`public-preview-open`), Then the page body below the header shows exactly what a logged-out visitor sees on the same project (no workspaces panel, no waiting control, no file Open button), while the header keeps their own account, under a notice (`public-preview-notice`) that says the brief, file names and descriptions are public; When they press "Back to your view" (`public-preview-exit`) or the phone header Back, Then their own view returns with focus on `public-preview-open`. A participant's page says near the title that everything is public except the workspaces, the NGO's reminder to answer and opening the files (`public-scope-note`). [d112]
- **AT-010.30 (P0)** — Given a project before its PRD is closed, When the page renders for any viewer, Then the requirements section (`requirements`) shows a plain-language empty state (`requirements-empty`) that says the list appears when the volunteer closes the PRD; Given the PRD is closed, Then the section lists every requirement of the closed PRD (`requirements-list`) with its title, its priority in words and its status, and the progress line (`requirements-progress`) reads as done must-haves out of all must-haves — the same for every viewer. [d112] [cross: REQ-036 writes the PM requirements after the last screen sign-off; AT-010.06/.07 own the full tree]
- **AT-010.31 (P0)** — Given a published project with reference files, When the page renders for any viewer, Then each file shows its name, type, size, the date it was added and its description, and the uploader is named as the organisation, never as a person — identical for every viewer; the file Open button (`file-open-*`) is present only for the NGO admin, the assigned volunteer and the platform admin, the description of the project need and a "Read the full brief" button (`discovery-brief-open`) are present for every viewer, and only the NGO admin sees a note (`files-ngo-advice`) that says to add only files without real names or private details. [d112] [cross: REQ-032, d96]
- **AT-010.32 (P0)** — Given the page on a 390 px phone and a 1280 px desktop, When it renders in each stage and for each viewer, Then every control is at least 44 px high, nothing scrolls sideways, the header Back (phone) and the top navigation (desktop) lead to Your projects for the NGO admin, Your work for the volunteer and Public projects for a visitor, the Account dialog keeps Tab inside it and Escape closes it with focus back on Account, and signing out from it shows the public page from the top with a signed-out notice (`signed-out-notice`) and focus on Sign in. [d112]

## Coverage map

| REQ-010 clause | Tests |
|---|---|
| One public page; identical public STATUS PROJECTION for all viewers (role-gated thread/downloads/assistant outside the rule, d80); no developer view | 01 [d80], 03 |
| Assistant surfaced only to the project's NGO account | 02 |
| Identity fields incl. repo empty state | 04, 05 |
| Requirement tree PRIMARY (main content region): hierarchy, statuses, current work, P0-only progress ratio from the tree (never GitHub issues) | 06, 07 |
| Full task tree public on every project | 08 |
| Plain-language activity tied to requirement titles, no raw jargon | 09 |
| Reference files listed w/ descriptions; restricted downloads; NGO add/remove pre-completion | 10, 11 |
| Lifetime Q&A log (who/who/when); unresolved flagged | 12, 13 |
| Credit balance = real-time provider truth, stays reconciled (bounded freshness, conflict + change fixtures) | 14 |
| No Issues/PRs/commit logs; repo link the only GitHub touchpoint | 15 |
| Cadence from BOTH requirement progression and commits; recent-vs-prior + time-since-last; stale indication | 16–18 |
| Repo-derived signals, in_progress AND completed (language, last activity, contributor, license, completion-readiness) | 19 |
| Popularity metrics never shown | 20 |
| Two purses shown distinctly; Lovable slot state machine across a real transition (setup → status/access/top-up); read via monitoring account | 21, 22, 23 [cx] |
| Project page in the pilot: private workspaces panel for the NGO admin and the assigned volunteer, PRD then UI Design with lock and waiting signals, stage steps, public preview, requirements list after PRD close, file metadata naming the organisation, layout (screen design 2026-12-11) | 24–32 [d112] |
