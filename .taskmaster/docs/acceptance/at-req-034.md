# AT-REQ-034 — Requirement-Level Attribution (telemetry, never gating)

> **[d93 PRD boundary]:** platform-owned PRD calls run in the backend and settle each model request's priced usage once in the money ledger. [d100: replaces OpenRouter] [d103: replaces Managed Agents sessions; no session runtime charge] Preserve the platform fee and pending reservations. Attribution retains tokens only. The Claude Code build gateway and assistant retain their existing accounting. PRD settlement and effort are verified by AT-036.05/07.

> **[d92 Discovery boundary]:** platform-owned paid Discovery prices response usage into a separate provisional money entry, then reconciles to provider billing. Free Discovery uses the platform budget and never debits NGO credit. The token log keeps no money fields. Replaying attribution rows cannot charge credit. Gateway and assistant accounting remain unchanged. Discovery settlement, free-first routing, and source isolation are verified by AT-004.04/05/48; this suite retains its other contracts.

> **[d82 AMENDED — two-tree model + requirement-level granularity, 2026-07-19]:** this suite now tests attribution at the PM-TREE REQUIREMENT level (REQ-026): bindings target pulled requirement items, never dev-tree items; burn and baselines are per-requirement; the recorded granularity IS the NGO-displayed granularity. Task-level assertions were retargeted; the per-volunteer-per-task coordinator detail was retired with the granularity.

Source: requirements/req-034.md (prd-mvp.md REQ-034, incl. d77 layered-Skill ceiling). Dependencies: REQ-004, REQ-006, REQ-013, REQ-026, REQ-028, REQ-033.

**Boundary note:** REQ-034 owns the telemetry classification, the binding/attribution semantics, the one usage log, the two-meter separation, the steering ceiling, and the aggregation boundary. The Skill's binding mechanics and its local pause are REQ-028's (d77); credit money truth REQ-006, RM-66's; the NGO dashboard surface REQ-013's — `[cross:]` here.

## A. Binding & soft degradation

- **AT-034.01 (P0)** — Given a metered request carrying a valid binding to a pulled PM-tree requirement and one carrying none, When both flow, Then BOTH are served; the bound request's row attributes to its pulled PM requirement, the unbound row records "unattributed" — no resolvable binding is never a rejection reason.
- **AT-034.02 (P0)** — Given an UNRESOLVABLE binding (a requirement item from another project, and a nonexistent item — two fixtures), When each request flows, Then each is served and its row is recorded EXACTLY as "unattributed" with NO requirement association stored; and Given a RESOLVABLE but dishonest binding (a real, CURRENTLY PULLED PM requirement of this project the work does not belong to — third fixture), Then the request is served and the row records against THAT pulled requirement — the telemetry is spoofable by design and never a gate; no truth-checking layer is asserted; and Given a same-project DEV-TREE item (incl. one related to a pulled requirement) and a same-project PM requirement WITHOUT an active pull (two more fixtures), Then each request is served, records exactly unattributed with no dev or PM association and no implicit dev-to-PM roll-up, and raises the binding-failure signal — the two-tree boundary of resolvability. [cx: unattributed pinned] [cx r2: unresolvable vs spoofed separated] [d82v: spoof target = pulled PM requirement; dev-item and unpulled-PM fixtures added]
- **AT-034.03 (P0)** — Given the taskless values, When a session starts without a pulled requirement, Then "exploration" and "onboarding" are offered PROACTIVELY as first-class choices [cross: AT-028.07], and rows from such sessions carry the chosen bucket.
- **AT-034.04 (P0)** — Given an induced attribution failure of any kind (binding resolution error, log-degradation sentinel), When the metered request flows, Then the request itself is served — attribution failure degrades the DATA, never the request.

## B. The one usage log

- **AT-034.05 (P0)** — Given one metered request on each surface — a gateway volunteer request, a funded Discovery turn, and an assistant turn — plus a controlled NON-SUCCESS provider response on the gateway and on a direct handler (five fixtures), When the log is read, Then each produced exactly ONE row carrying: surface/actor, project, request id, the ACTUAL provider status (including the non-success statuses), and the provider's echoed token usage as supplied by the fixture; and with background workers/event delivery PAUSED, each row exists BEFORE its request handler returns, the instrumented writer identity is the handling component itself (gateway row by the gateway; direct rows by the platform backend), and an absence probe finds NO second usage store and NO usage-event publication. [cx r2: provider-failure rows tested; in-line/single-log made observable — an async queue or shadow log could have passed]
- **AT-034.06 (P0)** — Given the log rows and their schema, When inspected, Then no row holds request or response BODIES and no MONEY-denominated field exists anywhere in the log — metadata only, token-denominated only.
- **AT-034.07 (P0)** — Given the log, When its consumers are probed, Then attribution, the NGO burn views, and reconciliation are READS over it and no subscriber/trigger reacts to row writes; and Given an existing recorded row, When update, overwrite, and deletion are each attempted (three probes), Then each is rejected and the original row is byte-unchanged — append-only proven by negative, not asserted. [cx: append-only had no mutation-attempt test]

## C. Two meters, never mixed

- **AT-034.08 (P0)** — Given seeded ATTRIBUTION-LOG rows while both provider snapshots — Anthropic billed cost AND usage reporting — are held constant (controlled fixtures), When the project credit meter renders, Then it is UNCHANGED — credit is never derived from attribution-log rows or per-request attribution token math (the PRD-required pricing of the provider's own usage REPORT at official rates, REQ-006, RM-66, is a different, permitted path); the positive mapping — provider truth moves the meter — is owned by the credit suites [cross: AT-010.14/AT-006.48]; the Lovable credit status likewise does not move on attribution-row writes, its positive mapping owned by AT-021; and the attribution views display tokens with NO money figure anywhere. [cx] [cx r2: "never from token math" scoped to attribution rows — RM-66's provisional gauge prices the provider report; positive mappings delegated to their owning P0 tests]
- **AT-034.09 (P0)** — Given reconciliation, token rows reconcile with provider usage and money records with billed cost and Stripe. Only the platform-owned paid Discovery billing handler may price its response usage, under REQ-004/006. Gateway attribution rows cannot create charges. The token log keeps no money fields. [d92]

## D. Both billable surfaces & reconciliation of categories

- **AT-034.10 (P0)** — Given free Discovery, paid Discovery, and assistant replies, their usage rows retain project and category. Discovery rows retain turn, provider request, and funding mode. Sponsored usage remains outside the NGO money ledger and outside build burn. [d92]
- **AT-034.11 (P0)** — Given a fixture set of rows across pulled requirements, taskless buckets, and direct categories on one project, When totals are computed, Then the sum of all attributed lines equals the project's total token usage — every metered request carries project + category, and the categories reconcile to the total.

## D2. Pull-interval validity [d82v]

- **AT-034.17 (P0)** — Given the binding lifecycle, When probed across four moments: an UNAUTHORIZED manual PM In-Progress edit (no pull) does NOT make that item a resolvable binding target; a dev-tree merge-to-Done leaves the worktree binding on the pulled PM requirement unchanged; after VERIFIED PM completion, reuse of the stale binding records as unattributed (the pull interval ended); and throughout, every request is served — pull AUTHORITY defines validity, never apparent status; attribution never gates. [d82v: added — the pull-interval oracle]

## E. Steering ceiling (d77)

- **AT-034.12 (P0)** — Given the platform and gateway, When an otherwise-valid metered request arrives with any attribution state (bound, unbound, spoofed), Then forwarding is never gated for attribution reasons — steering is conversational nudging only; the ONE permitted pause is the Skill's own guided workflow [cross: AT-028.07/08]; and Given the Skill is disabled MID-SESSION during an active guided pause, Then the very next otherwise-valid request flows IMMEDIATELY — no residual pause, no penalty — recorded as unattributed. [cx: "immediate" was untested]
- **AT-034.16 (P0)** — Given an exploration-bucket session in which implementation intent appears (edits toward a known PM requirement's scope — fixture), When the conversational steering acts, Then a NON-BLOCKING nudge to select the matching requirement is shown, and When the nudge is NOT followed, Then forwarding remains fully available — nudged, never enforced. [cx r2: added — the nudge clause itself had no test; the Skill-local pause layer is AT-028.08's] [cross: AT-028.08]

## F. Aggregation boundary

- **AT-034.13 (P0)** — Given the NGO burn view, When it renders, Then burn appears per REQUIREMENT and per NGO-facing category, token-denominated, with exploration, onboarding, and unattributed as their OWN visible lines summing to the total (usage never hidden or folded into a requirement); no finer-than-requirement ATTRIBUTION exists — the log holds no dev-item attribution field or association and no NGO surface shows a finer-than-requirement burn line (required surface/actor row metadata remains permitted — the ban is on attribution targets and displayed aggregation, not operational metadata); and Given a POPULATED dev tree (uniquely identifiable seeded dev items with vendor-native status/merge events), Then those items create no attribution target, no baseline dimension, and no NGO burn line — only their pulled PM requirement receives burn; and the rendered view carries NO celebratory copy, badge, animation, or equivalent success treatment — data only. [cx: the no-celebration clause had no assertion]
- **AT-034.14 (P0)** — Given the coordinator-side view, When read, Then it exposes the per-project unattributed-% and binding-failure signals — both absent from PUBLIC and other non-coordinator surfaces (volunteer-by-task detail is RETIRED with d82's granularity; no such data exists); and Given wide per-requirement burn variation (a 10x spread fixture), Then no anomaly flag or alert fires — expected data, not an anomaly (absence probe). [cx: coordinator access proven] [cx r2: NGO-absence duplication with .13 removed]
- **AT-034.15 (P0)** — Given seeded burn history across several REQUIREMENTS, When the per-requirement baseline is computed/read, Then it exists, its values derive from the seeded token history, and its displayed units are TOKENS with no currency conversion anywhere in the computation or display. [cx: added — "per-task baselines are token-based" had no test]

## Coverage map

| REQ-034 clause | Tests |
|---|---|
| Binding optional; unattributed recorded, never rejected | 01 |
| Soft-degrading (unresolvable → exactly "unattributed") + SPOOFABLE (resolvable-but-dishonest records, never gates) | 02 [cx r2] |
| Exploration/onboarding first-class, offered proactively | 03 |
| Attribution failure never blocks a request | 04 |
| One log, one row per metered request incl. provider non-success; in-line write + writer identity + no-second-store proven | 05 [cx r2] |
| Metadata only — no bodies, no money fields (token-denominated) | 06 |
| Reads-only consumers; nothing subscribes; APPEND-ONLY proven by mutation rejection | 07 [cx] |
| Two meters never mixed; money never from ATTRIBUTION-ROW token math (provider-report pricing permitted per REQ-006, RM-66; positive mappings → AT-010.14/006.48/021); per-requirement baselines token-based | 08 [cx r2], 15 [cx] |
| Same-unit reconciliation only; no cross-conversion | 09 |
| Direct-surface project categories; never folded into build burn | 10 |
| All categories reconcile to project total | 11 |
| d77 ceiling: never gate forwarding; Skill-local pause only; disable IMMEDIATE mid-session → unattributed; conversational nudge shown + ignorable | 12 [cx], 16 [cx r2] |
| Pull-interval validity: only the active pull binds; unauthorized PM status ≠ authority; dev merge leaves binding intact until verified completion; stale completed binding → unattributed | 17 [d82v] |
| NGO aggregation: per-deliverable + categories, honest buckets, totals reconcile, no per-volunteer detail, NO celebration | 13 [cx] |
| Coordinator-side signals only (volunteer-by-task detail retired, d82); wide variation is not an anomaly | 14 [cx r2] |
| v1 = capture + NGO burn-per-deliverable view | 01–16 (capture) + 13 (view) |
