# PRD: ai4good — MVP (v1 build spec)

> Pure v1 scope; deferrals in roadmap.md (RM-N).

## Executive Summary

NGOs need custom internal tools (scheduling, CRMs, grant trackers, dashboards) but cannot afford bespoke development. **ai4good: a nonprofit-operated, open-source marketplace turning NGO software needs into volunteer-built, AI-powered tools the NGO runs and keeps evolving itself.** A volunteer builds the first version via Claude Code orchestrating Lovable (the UI/app layer); the NGO then evolves the deployed app via chat. "Credit" (prepaid, fully-consumable, non-cash metered Stripe credits) funds build-phase AI compute; the platform share (the "skim") is configurable (default ~15%), taken at consumption, not pay-in. Revenue is blended — skim, grants, and donations, never skim alone. Target: 25 NGOs with a working deployed tool and 100 active volunteer developers in the first 12 months.

---

## Platform Promise & Disclaimers

A nonprofit coordination layer, explicitly not a service provider with delivery commitments — hence free Discovery, credit-on-match, open-source-by-default, no public ratings, tip-not-pay.

**Legal posture:** a plain-language ToS — warm in tone, real in force — carries the no-warranty/no-SLA/limitation-of-liability terms (enforceable only inside a contract); the MVP pilot runs on the un-reviewed draft, risk accepted (→ RM-1). ai4good asserts a limited, genuine coordination relationship, not "no contract exists." Volunteers donate time; they are never employees, contractors, or subcontractors of ai4good or the NGO.

### 1. A limited coordination relationship — no delivery obligation
ai4good connects the parties and funds AI compute; no party owes any specific outcome; volunteers donate their time.

### 2. Work is fully open-source (public MIT)
Every repo remains MIT-licensed (a public volunteer portfolio): a repo is born private — the platform creates it private when the developer opens the project PRD — and the platform flips it public at setup validation, within the first days of the build; from then on its canonical GitHub visibility is public unless an active, audited founder break-glass hide (REQ-031) requires it to be private. **v1 is public-only:** needs genuinely requiring a closed/confidential codebase are declined at Discovery (→ RM-2) — the hide is an emergency action, never a private-project option. A hide limits FUTURE access through ai4good-controlled surfaces and the canonical repo only; it cannot recall clones or forks, revoke rights in copies already obtained, or provide retroactive confidentiality. Throughout this PRD, statements that projects, pages, listings, showcases, requirement trees, portfolios, or repos are public describe their normal state, subject only to this exception. This is separate from data sensitivity — a tool handling sensitive *data* is still served with public code and synthetic fixtures, and the NGO connects real Tier-2 data itself post-completion, never into the repo (REQ-004). Never allowed: commercial or closed-source-for-resale work, surveillance tooling, spam infrastructure, illegal use, acceptable-use violations.

### 3. Credit funds AI usage on this project — not deliverables
Project credit pays for AI compute: NGO Discovery scoping past the free credit pool and volunteer build work. Lovable credits are separate — the NGO pays Lovable directly from its own workspace, never through project credit (REQ-021). Credit does NOT buy a working tool, a fixed scope, or an outcome; the NGO or volunteer may spend it in full without a viable deliverable, a risk NGOs knowingly assume.

### 4. No SLA, no completion guarantee
No project is guaranteed to reach completion: volunteers may ghost (inactivity → auto-release + rematch, REQ-027), AI may consume credit without progress, scopes may prove infeasible, NGOs may cancel. Inactivity flows surface stalls early, and the platform always strives to attribute every token consumed to a specific work item (REQ-034) — even when the outcome disappoints, the NGO sees exactly what its credit was spent attempting.

### 5. What ai4good does promise
- Bounded financial risk: NGO-chosen per-project credit budgets; nothing charged beyond commitment.
- A transparent volunteer track record: completion credit from day one (→ RM-3), never stars; every repo is MIT from setup validation onward and normally public, so the portfolio is normally visible on GitHub throughout the build — an active REQ-031 hide may interrupt canonical visibility, never MIT licensing or already-distributed copies.
- Open-source IP norms: MIT rights are never revoked — copies and forks already made persist; no lock-in.
- NGO-side vetting (REQ-002, "Vetted by ai4good" in v1) that gates against fraudulent and abusive demand.
- Escalation paths on stalls: messaging (REQ-015) and notifications (REQ-016); post-completion issue surfacing (→ RM-4; in v1, re-engage via a new project).
- A genuine attempt to ship: motivated volunteers, AI leverage, real NGO problems.

### 6. Progress over promises (stepwise funding by design)
NGOs are steered toward small, frequent funding steps; each credit run-out is a review of visible work — the PM task view (REQ-026), the work-state cadence (REQ-010), and the volunteer's next steps — before top-up. Low-credit blockers (REQ-024) make stepwise funding the path of least resistance.

### 7. Project credit is non-cash and project-scoped — it stays yours and working
Credit is fundable from draft onward — typically at match acceptance, or earlier to continue Discovery past the free pool. It is project-scoped: unused credit survives a volunteer change (the successor inherits it, REQ-027). On genuine finish or abandonment, leftover credit becomes redeployable NGO general-balance credit that auto-applies at any NGO funding checkout, can satisfy the $50 minimum, with any remainder on card. There is no donation flow and no cash-out or withdrawal — no money-out path means no laundering risk and no ACH/AML/KYC machinery. Nothing is ever silently removed. The funding flow discloses plainly, before commitment, that credit funds AI work, is not cash-refundable, and that unused credit stays available for the NGO's projects.

### 8. Minimize admin intervention
The target is under 10 minutes of admin time per active project per week at steady state. Automation comes first — only ambiguous cases reach an admin, with one deliberate v1 exception: every project is human-reviewed once in the background when it first goes public (REQ-023), a governance stance chosen over automation at pilot volume that never delays visibility; manual work is batched, never on a kickoff's critical path, with the wait stated upfront (NGO vetting is batched). Virtual keys mint automatically at kickoff. Loss is bounded by caps plus regular human review (→ RM-5). Lovable setup is volunteer-driven (REQ-021); credit top-up and key rotation are NGO self-serve; vetting is one audited admin action in concierge onboarding (→ RM-6, RM-7); reconciliation is fully automatic, with corrections conforming to provider-authoritative records and only undecidable drift surfacing. Any feature needing routine admin involvement is weighed against this principle before it is added, and a standing review inventories every manual procedure against the target, automates the automatable, and re-audits whenever a manual step is added.

### 9. Acknowledgment cadence
Explicit, audit-logged acknowledgments:
- **NGO at signup:** the full ToS + Promise (all clauses); required before project creation.
- **NGO at first funding on a project and at every match acceptance:** credit ≠ deliverable, no SLA, non-cash credit, and data-responsibility for the tier. The first per-project funding names the project and its cap; match acceptance names the volunteer; separate acknowledgments, never reused.
- **Volunteer at first match consent:** one combined account-held disclaimer — limited coordination relationship, open-source-by-default, per-project key use, and a standing data-confidentiality undertaking (when a project handles real data, the NGO's synthetic/anonymized fixtures only, with confidentiality over anything seen). Sworn once, binding before any sensitive-data project; re-prompted only on a material text change.

Later same-project top-ups do not require renewed acknowledgment, while the Promise stays readily accessible. Every acknowledgment records timestamp, IP, and text version; a material text change re-triggers it.

### 10. The deliverable: a tool the NGO can run and keep evolving
The deliverable is not "a repo" but a deployed, running tool the non-technical NGO keeps evolving itself. **There is exactly one delivery model:** the durable home is an AI app-builder (Lovable in v1), evolved via chat after completion; the volunteer builds the first version through Claude Code orchestrating Lovable. Discovery (REQ-004) checks fit — a need requiring ongoing developer maintenance (custom logic or integrations a non-developer cannot evolve via chat) is **declined at Discovery** with plain messaging, each decline recorded for founder review. No second track, no waitlist.

The NGO owns the code outright (portable, no lock-in) and self-maintains via chat for roughly the AI-builder's subscription (~$25/mo); stopping payment keeps a deployable app but ends hands-free chat maintenance. This is set as an expectation at kickoff, with a spend cap so metered edit costs never blindside a non-technical owner.

---

## Problem Statement

NGOs run a chronic software deficit (spreadsheets, generic SaaS, ill-fitting donated point-solutions); vendors price for corporate budgets, pro-bono shops are oversubscribed, and volunteer one-offs stall without a shared backbone (scope, funding, PM, delivery). AI-augmented developers now ship 5-10x faster than the pre-AI baseline but lack an aggregated channel into social-impact work — a coordination failure, not unwillingness.

**Impact:** NGOs and other mission-driven organizations lose staff hours, miss reporting deadlines, and cannot scale (cf. Code for America: 30-60% productivity loss to manual processes); volunteers lack scoped, token-funded, deliverable projects; NGOs spend $1B+/year on partially-fitting SaaS plus multiples in staff time.

**Why now:** (1) an AI coding inflection — a single developer ships production software in days, not months; (2) token-metered APIs make per-project dollar budgeting tractable for the first time; (3) GitHub-native norms give a free, transparent PM spine; (4) Stripe primitives make a credit ledger feasible for a small team.

---

## Goals & Success Metrics

### Goal 1: Ship Working, Deployed NGO Tools
Deployed tools NGOs use, end-to-end (post → discovery → match → build → deploy → completion), not just published repos. Metric: projects reaching completion — all P0 requirements done (REQ-012). Baseline 0. Target: 25 NGOs with working deployed tools in the first 12 months.

### Goal 2: Volunteer Engagement & Retention
Metrics: active volunteers (1+ committed task/month) and the repeat-project rate. Baseline 0. Target (month 12): 100 active monthly volunteers; 30% complete a second project within 90 days of their first.

### Goal 3: Blended Sustainability
Validate blended funding (skim + grants + charitable donations) covering costs: Anthropic pay-as-you-go usage billing, infrastructure, and deliberately-manual concierge/admin labor. v1 is expected to run net-negative on skim alone; the target is a credible blended path, not skim profitability. Metrics: net contribution and its inputs — credit throughput, skim, and grant/donation intake (org-level; the leftover-credit donation flow is removed). Target: $250k credit throughput; grant/donor runway covering the projected year-1 net gap.

### Goal 4: Discovery Quality
Validate volunteer-executable Discovery scopes. Metric: % of scoped projects reaching completion without major scope renegotiation (more than one scope-doc reopen). Target (months 3-12): >70% ship against the original scope, with at most one minor revision.

### Goal 5: Volunteer Supply (the #1 launch gate)
Launch concierge-first: pre-recruit a volunteer bench and hand-match the first ~10-15 curated projects before organic browse (REQ-007). Metrics: the activation funnel (signup → first-match-consent → first-completion (→RM-8)) and time-to-first-match per open project, both fed by the concierge match log (REQ-007). Target: a pre-launch bench of ≥20 volunteers; ≥80% of first-cohort open projects matched within 7 days; signup→completion activation ≥25%. A project unmatched past 7 days goes to the concierge queue (REQ-016) (→RM-8).

## User Stories

### Story 1: NGO Posts a Need
An NGO program manager turns a plain-language need into a buildable scope that gets funded and built into a real tool; no technical spec. (Depends: REQ-001, REQ-002, REQ-004, REQ-005.)
- Org-profile signup (name, mission, contact); vetting happens in concierge onboarding (REQ-002). Explicit ToS + Platform-Promise acceptance (limited coordination relationship, open-source by default, credit = non-cash AI-usage credit, no SLA), recorded for audit, gates project creation.
- The AI Discovery Agent refines a free-text need over 5-10 turns into a Discovery document about the need, with the NGO's reference files read along the way; a data-sensitivity tier and handling guideline (Tier-2: fixtures-only during build); and a maintainability-fit check (maintain via Lovable chat; needs requiring ongoing developer maintenance are declined at Discovery and recorded for founder review). The complexity tier (small/medium/large — no dollar estimate in v1), suggested stack, and acceptance criteria come later, in the PRD step (REQ-036).
- The project is public from intake submission as an intake card; the founder reviews it once in the background (REQ-023). The NGO reviews and edits the Discovery document in the Discovery screen until the matched volunteer starts PRD work; publishing makes it open for matching; the NGO is emailed on publish and match.

### Story 2: NGO Funds a Project with Credit
Card-purchased credit is assigned per project, with no platform-wide commitment. (Depends: REQ-001, REQ-006.)
- One-time Stripe Checkout top-ups, no subscription; the Promise & Disclaimers are accessible, and the hard acknowledgment fires once at match acceptance, not per top-up.
- Credit is USD-denominated and displayed gross ($100 = $100 credit); there is no skim at top-up — the platform share (default 15%) is recognized as AI spend is consumed (REQ-006/RM-66).
- A real-time per-project ledger shows purchases, consumption, and balance; failed payments get clear feedback; EU/UK NGOs get valid VAT invoices.

### Story 3: Volunteer Joins and Gets Matched
An AI-augmented developer joins the bench, marks interest on projects, gets concierge-matched from that pool, and consents in one action. (Depends: REQ-007, REQ-008.)
- A GitHub link is mandatory at signup, which imports the volunteer's stats; the volunteer self-declares skills, availability, and preferred causes.
- The volunteer browses public listings and marks candidacies; the concierge matches from the interested pool at its own judgment — no candidacy window or matching deadline in v1.
- First match consent (the first-commitment moment, REQ-007) requires the ToS + Platform-Promise: coordination layer only, no obligated outcomes; volunteering, not employment; all work public open-source (MIT); the per-project key used only for that project; fixtures-only and confidentiality on Tier-2 data; and violations risking deactivation and completion-credit forfeiture. It is per-account, re-accepted once on a material text change, and the disclaimer always precedes any project access or Tier-2 introduction; the volunteer may read the project's confirmed brief, without Tier-2 data, before it.
- v1 matching is concierge: admin-created, binding, no NGO approve/decline; one-action volunteer consent; the NGO's per-match acknowledgment rides the funding screen (→RM-8); consent does NOT trigger kickoff — the project waits for funding (match-to-fund, REQ-006).
- On funding, kickoff fires with no admin ops tasks: the NGO and volunteer run the Lovable setup against the repo the platform creates when the developer opens the PRD (Lovable mandatory, REQ-021; repo creation, REQ-008); per-project AI keys are issued (RM-66); and the comment thread opens (REQ-015). There is no dev backlog at kickoff — the PM tree is seeded (the scope requirement items plus the bootstrap item, REQ-026) and the volunteer pulls the bootstrap and authors the project PRD from the Discovery scope (REQ-036), raising NGO clarifying questions; an automated completion check compares the PRD with Discovery and warns about gaps without blocking. The developer closes the PRD at any time, which freezes it and opens UI Design. After the last screen sign-off in UI Design, one background job writes the planning package and dev-tree decomposition (REQ-026; GitHub Issues stay dev-internal, REQ-008). Repo setup and key issuance never wait on it. The starter kit is a build guide plus the pull-based workflow.

### Story 4: Volunteer Builds — Claude Code as the entry point (orchestrating Lovable)
Claude Code is the single entry point: backend/logic/tests are metered against credit, and Lovable is orchestrated for the app/UI layer. (Depends: REQ-010, REQ-021, REQ-026, REQ-028.)
- A platform-issued virtual key per volunteer-project pair keeps the real provider key on the platform; standard Claude Code is unmodified. The Starter Kit and Skill (REQ-028) load project context and connect the Linear task flow (REQ-026) and the Lovable MCP.
- The credit stop executes at the provider: a platform monitor reads the provider's usage — the single source of truth — and fires the thresholds: below 20% the NGO gets a top-up prompt (REQ-024), below 5% the volunteer is warned, and at exhaustion the platform sets the project's provider key inactive so the provider declines further requests while the gateway proxies the rejection (both parties notified). Top-up re-arms the key and restores service with no human step (RM-66).
- The volunteer drives Lovable from Claude Code via Lovable's MCP, audit-trailed, driving Lovable in-browser if the MCP is unavailable; their Lovable spend is bounded only by the NGO-set native credit cap (REQ-021). The NGO owns the Lovable workspace and pays Lovable directly, never from project credit; the platform reads Lovable credit status through its monitoring account (REQ-021), with a volunteer flag as fallback.
- The project page shows both funding states distinctly — the Claude Code credit balance and the Lovable status (REQ-010); further abuse protections are documented, not built (→RM-9).

### Story 5: Project Management via the Linear-Backed PM Task Tree (REQ-026)
A plain-language hierarchical view; status comes only from deterministic events — the pull and verified completion on the PM tree, vendor merge events on the dev tree — never agent self-report; pull-then-complete at the requirement level (pull a PM item before working on it) is **enforced by the Skill (REQ-028)**, so every metered request carries requirement-level attribution context. (Depends: REQ-008, REQ-026, REQ-028.)
- The tree is written from the frozen PRD after the developer closes it and the last screen in UI Design is signed off (REQ-036): one parent per story, one sub-issue per acceptance criterion; Discovery is the PRD's source, never decomposed directly; automation drafts and pushes and the coordinator spot-checks during the pilot.
- The ai4good project page is the primary view (current work, task list, activity); NGOs never need Linear seats.
- The pull marks a PM requirement in progress; verified completion is the only path to PM done, while dev-tree items flip on PR merge vendor-natively (revert-exempt, never NGO-facing); agents may comment and pull but never move PM status by hand (violations are detected and reverted); percent complete is done over total must-have PM items.
- No GitHub Issues are auto-created from scope — they stay dev-internal, never in the NGO view (REQ-008/REQ-026); volunteer-added sub-issues join the tree; an accepted scope addition is a volunteer-created linked task (REQ-025 →RM-10).
- Post-completion the tree is read-only with a snapshot preserved in the repo; follow-ups go through a new project (→RM-4).

### Story 6: Project Completion
The NGO already owns everything throughout (single delivery model): the live Lovable app it has chat-edited, plus the bound git repo (two-way synced, in the platform org; the code is the NGO's from the first commit via MIT + two-way sync, with NGO admin access at completion — REQ-008). Because there is no delivery or transfer, completion is **offboarding the volunteer and ai4good's read-only monitoring account** plus bookkeeping — no formal ceremony in v1 (REQ-012). (Depends: REQ-008, REQ-012.)
- The volunteer marks the project done once all must-have (P0) PM tasks are done; open GitHub Issues never block.
- On completion the access change is automated: write access ends; virtual keys terminate and the provider workspace is archived (RM-66); Linear membership is removed and the final trees (requirement + dev) preserved. The NGO removes both the volunteer and ai4good's read-only monitoring account from the Lovable workspace. The NGO decides whether the dev keeps read-only repo access. The project is archived `completed`, and the volunteer earns completion credit (counter +1; a "Shipped first tool" badge on the first completion; no public star rating). There is no GitHub-transfer step — the repo is already the NGO's, to fork or export anytime.
- Remaining credit goes to the NGO general balance as non-cash credit: no decay clock, no cash refund, no auto-renew; it persists indefinitely and auto-applies at the next funding checkout on any of its projects (no donation flow in v1); nothing is ever silently removed (Promise §7).
- Post-completion the NGO may use GitHub Issues on its repo; ai4good does not surface or fund follow-ups in v1 (→RM-4); new paid work is a new project.
- The completion checklist gate, sign-off/acceptance flow, rejection loop, attribution capture, and post-completion health are deferred (→ RM-62).

#### REQ-001: User Authentication & Org Membership

Two-layer authorization: a global account type (NGO / volunteer / platform admin) plus a per-NGO role (admin / member, NGO accounts only); "NGO admin" means the admin role in that NGO. NGO users may belong to multiple NGOs; volunteers are individual accounts.

- Sign-in by email/password, GitHub, or Google. A GitHub link is mandatory at volunteer signup; linking runs volunteer GitHub onboarding (REQ-007). Once volunteer signup is complete, that GitHub link is permanent: the volunteer cannot unlink the GitHub identity.
- **Single-seat NGO in v1:** one NGO is one account performing every NGO-side action — funding, acknowledgments, scope edits, volunteer offboarding — without precluding later multi-member support (→ RM-12). Guards: every acknowledgment captures the acting person's name, title, and authority attestation (to bind the NGO, fund non-refundable credit, accept no-SLA); an org email is preferred and shared credentials are prohibited (acknowledgments are per named human); an audited platform-admin contact-transfer/recovery path moves ownership to a new account, deactivates the old one, and preserves history; one non-login escalation contact is captured at concierge onboarding.
- **Single-dev projects in v1:** one volunteer per project; no collaborator seats or co-volunteers (→ RM-13). (OD-1's "peer volunteer" is a bench reviewer, not a second project member.)
- NGO data is visible only to its own account and the assigned volunteer, plus the platform admin (whose role spans all accounts for operations and support).
- Password reset, email verification, and session management.
- Sign-up starts with the account type, NGO or volunteer; platform admin is never offered. Passwords have at least 8 characters. An email sign-up confirms its email before it can sign in. Sign-up is complete only after its finish step: for an NGO, the organisation name, the signer's name, title and authority, and the ToS + Platform-Promise acceptance; for a volunteer, the GitHub link and the ToS + Platform-Promise acceptance. A sign-in to an account that has not finished returns to that step. A password-reset request gives the same answer whether or not the email has an account (screen design 2026-11-27).
- Lifecycle state (active/deactivated) gates every write (REQ-007 AUP) (→ RM-14).

Dependencies: none.

---

#### REQ-002: NGO Organization Profile & Founder Vetting

NGOs sign up (email-verified) and complete an org profile. v1 trust is a vetted flag, shown as "Vetted by ai4good": during concierge onboarding the ai4good team checks the organisation's registration details, not by a call, and records the result with the audited vet action. The automated verification machinery is deferred (→ RM-6). Two tiers:

1. **Unverified** — email-verified, the Discovery access floor. May draft projects and use an enrolled project's daily allowance or paid credit. Cannot publish.
2. **Vetted** — one audited admin action at concierge onboarding, after the ai4good team checks the organisation's registration details. In v1 that check is manual: the vet action records the evidence type, and there is no automated KYC workflow. May publish and fund. The default for admitted pilot NGOs. Vetting raises the daily Discovery grant from 10 to 30 free turns.

- Sign-up creates the NGO account and the organisation with its name (REQ-001). The NGO admin then finishes the profile: the mission and the country are required, the website and the logo are optional. The name has at most 120 characters and the mission at most 600. The logo is a PNG, JPEG or WebP image of any size; before it is saved, the browser shrinks it to at most 512 px on its longest side and stores it as a PNG or WebP image under 2 MB. Without a logo the organisation's initials show. The admin edits all five fields later.
- The organisation's name, mission, country, website and logo show beside each project the NGO posts. The admin's own name and email stay private.
- After sign-in, an NGO admin whose profile is not finished opens the profile page. Otherwise the admin opens Your projects: the organisation, its vetting state, and its projects, each with its stage (draft, Discovery chat in progress, brief ready, or not a fit) and the next action (screen design 2026-11-28). The pilot NGO is the single admin account; members come after the pilot (founder 2026-11-28).
- The profile's mission text is one input the Discovery pass reads to generate cause labels (REQ-004); there is no separate cause-category field or admin taxonomy surface here.
- Email verification precedes any Discovery message; vetting gates publishing, never Discovery.
- **The vetting action is audited:** it records who vetted and when, the NGO legal/display name, a public reference link, the contact's name + title + authority attestation, the evidence type, and a note; unvet/revoke exists; vet/unvet emits the verification-outcome notification through the normal event path (REQ-016).
- **Evidence rule (PII-minimizing):** public evidence is preferred (registry, website, EIN); emailed registration documents have only their metadata recorded and the copy deleted after vetting; no sensitive personal identity documents in v1; nothing may imply a document review that did not occur.
- **No public "verified" claim in v1** — the flag may show only as "Vetted by ai4good" (→ RM-6).
- **Pilot enrollment:** the initial cohort contains at most 20 NGOs, with one sponsored project per NGO. Each enrolled project receives 10 free turns per UTC day, or 30 when its NGO is vetted. There is no lifetime turn cap. Enrollment records the NGO and project. Additional projects receive no new grant. Vetting raises the daily grant from 10 to 30 without resetting consumed turns. Re-vetting, project recreation, or reopening Discovery never resets consumed turns or creates another sponsorship.
- Only vetted NGOs publish; an unvetted NGO may reach `scoped` with publishing disabled.
- The daily allowance resets at 00:00 UTC without rollover to 10 free turns, or 30 when the NGO is vetted. Free capacity is the daily grant minus turns used today. Existing v1 membership remains single-seat; future members share the sponsored project's daily allowance.
- A paid "Discovery wallet" is excluded in v1 and v1.5 (→ RM-6).

Dependencies: REQ-001.

---

#### REQ-003: Project Need Creation (free-text intake)

An NGO admin starts a "Project Need" with a free-text problem description, which begins Discovery.

- Intake captures a title, problem description, and urgency — no cause field exists at intake. Cause labels are machine-generated by Discovery, not entered here (REQ-004); a draft shown before Discovery runs legitimately carries none. The NGO may remove a wrongly generated label from its project; it may never type or invent one — correction is deletion-only, invention stays machine-owned.
- Intake takes no file uploads. Reference files are added during Discovery, when the agent asks for them, or from the project page before completion (REQ-032).
- Drafts persist automatically without an explicit save. An NGO keeps one intake draft at a time and can discard it after a confirmation; on submission Discovery begins and the raw intake is retained for audit.
- Before submission the admin sees the exact public card and confirms it holds no personal details. An email address, a phone number, or a street address in the title or description blocks submission until it is removed; text that looks like a person's name gives a warning and does not block (screen design 2026-11-27).
- **On submission the intake is public** as the project's intake card (REQ-005.5, REQ-011): title, problem description, urgency, NGO name, state "Intake", and posted date. The form says plainly, before submission, that the description will be public and must not contain names, health details, or other personal details of beneficiaries.

Dependencies: REQ-001, REQ-002.

---

#### REQ-004: AI Discovery Agent (free, rate-limited)

A conversational agent, on Claude Opus, turns intake into a confirmed Discovery document about the need over 5–10 structured turns.

**Discovery pilot funding:** one free credit covers one completed AI reply, regardless of token usage or internal model calls; the reply to an unchanged "I'm not sure" is free (founder 2026-11-18). The enrolled project receives 10 free turns per UTC day, or 30 when its NGO is vetted (REQ-002). While daily capacity remains, Discovery uses a free turn first, including on funded projects. Otherwise, it uses available project credit in USD. When neither source is available, the draft persists and sending stops. Show the next daily reset. Show ordinary credit checkout for paid continuation. Vetting raises the daily grant from 10 to 30 without resetting consumed turns.

- Discovery elicits enough from a non-technical NGO to describe the need: who uses the tool, how they work today, what must change, and how the NGO will know it works. Discovery is about the need, not the technology. The stack, complexity tier, Lovable recommendation, build split, and story acceptance criteria belong to the PRD step (REQ-036). Only the NGO and AI participate in this chat. The conversation persists and resumes with its question, answer, brief, and funding state intact.
- **Question progression:** reuse intake facts. Ask the next unresolved question and explain why it matters. Independent questions may share a round. Dependent questions wait for prerequisite answers. Offer suggested answers, a custom answer, and an explicit uncertainty option. The agent records uncertainty instead of inventing an answer. Answers update the visible Discovery brief. If an answer changes, mark affected dependent answers for review.
- **Live brief:** each AI reply updates the brief in the same model call. The update records the questions asked with their options, the suggested option, and an importance; the answers agreed, with their source turn; facts proposed from file digests; and the open questions with their importance. Importance is one of: needed before build, a suggestion exists, or can wait. A fact from a file stays a suggestion until the NGO agrees. The live brief is the Discovery record; no closing model call rebuilds it.
- **Discovery completion:** show the percentage and count of agreed topics, the remaining topics, and Finish Discovery. Progress measures resolved topics, not messages, tokens, credit, or elapsed time. Use a stable topic checklist; conditional follow-up questions belong to their topic. Finish Discovery stays reachable from the start, also with no credit, but completion needs an agreed answer to each key topic (founder 2026-11-18): the main priority, the information the tool handles, and who maintains the tool. "I'm not sure" does not settle a key topic. The key flag is set by code on the topic, not by the AI. Finish Discovery opens one review page with the current brief and makes no model call. The open questions come first, each with its importance, why it matters, and any suggested answer; on a phone the brief comes first and a line jumps to the open questions (founder 2026-11-18). The NGO can accept a suggestion, return to the chat to answer, or keep the question open. The NGO can edit any brief section on the review page; saving is free, creates a new revision, and clears the review acknowledgment. The NGO can return to the conversation or acknowledge the gaps and confirm completion anyway. Other unresolved topics and an empty summary do not block acknowledged completion. Keep accepted gaps in the confirmed brief for project review and volunteer matching. Progress retains actual topic coverage; confirmation does not invent answers or force 100%. The agent stops asking when required topics are resolved or the NGO confirms completion. Optional detail does not prolong Discovery. Existing human review holds and data responsibilities remain separate from missing information. Reading, review, and completion require no turns or paid credit. A changed answer reopens affected topics and invalidates approval. The shared process bar remains separate.
- **After Discovery:** the shared project step becomes Volunteer match. Find a volunteer first shows what volunteers will see, and Publish brief then publishes the project (REQ-005; founder 2026-11-18): vetted NGOs only, listed at once, with the founder's background review following (REQ-023). ai4good coordinates the match, and the volunteer must consent. PRD work starts after consent and funding kickoff (REQ-005.5, REQ-036). Matching does not add a lifecycle state or extend the Discovery chat.
- **NGO confirmation:** the NGO reviews and confirms the current brief before Discovery completes (REQ-005.5). If information remains missing, require explicit acknowledgment of those gaps alongside the existing scope and data acknowledgments. Record the approver, brief revision, timestamp, and the accepted gaps with their reasons. Confirmation with accepted gaps survives reload. The AI cannot approve for the NGO. Edits invalidate approval of an older revision. Reading, manual edits, reviews, and approval consume no free turns or paid AI usage.
- **Reference files:** while the project has fewer than three Discovery files, the first AI reply asks for files that show how the NGO works today, names the kinds that would help this need, and says to use sample or redacted data, not real records, because the volunteer will see it. On a phone, a Your files button stays in view at the top of the chat and opens a page with the files, the sample-data warning and Add a file. Adding a file starts the read at once; no question comes first. One read processes the whole file in one request and stores a digest: the facts that matter for the need and the questions the file raises. The read consumes no turn and no credit, and the NGO keeps using the chat during it; the file list shows reading progress and then the number of facts found. When the read ends, the chat shows a message at once: what the AI took from the file, and an invitation to add or correct, which says that a reply uses one free reply or credit and never shows a price. The message calls no model and is not a turn. The NGO may ignore it and answer the next question. A reply about the file is one Discovery turn, free or paid. It updates that file's digest, the brief follows in the same revision, and the AI reply lists what changed. It leaves the open questions and the NGO's own brief edits as they are. A digest never agrees a topic. The NGO can correct a file until Discovery is finished, also when every topic is agreed. Later turns receive the digests, not the files, and the AI may cite files. Every uploaded file is read; there is no visibility choice. While the project is not funded, the NGO can add at most three files in Discovery; intake files do not count (REQ-032).
- **Discovery document:** the confirmed live brief, rendered by code. It holds the need in the NGO's words; who uses the tool and how they work today; the agreed answers with their sources; how the NGO will know it works; the open questions kept, with their importance; each file with what the AI took from it; the data-sensitivity tier; the maintainability-fit verdict; and zero to three normalized cause labels. It shows no stack, complexity tier, build split, or cost. The NGO changes it through the chat or by editing the brief; the AI never rewrites the document. The Discovery screen is the one place the NGO reviews and edits the Discovery document, before and after publishing and after a match. The first time the matched volunteer opens the PRD workspace (REQ-036), Discovery closes: the document is captured as the PRD's source, frozen, and the screen becomes read-only — no chat turn, edit, or file change is accepted.
- **Discovery output is the need contract:** the source for the dev-authored PRD (REQ-036) and the scorer's reference for the need; never decomposed into tasks directly.
- **Data-sensitivity tiers** (Discovery asks what data the tool will handle before assigning one): Tier 0 (no restriction); Tier 1 (ordinary PII — a minimization reminder and NGO data-responsibility acknowledgment); Tier 2 (special-category or high-volume PII — synthetic/anonymized fixtures only during build, the NGO connecting real data itself after completion; real Tier-2 data never reaches Anthropic, Lovable, or the volunteer). The NGO owns the exposure risk and the founder's background review confirms the tier; when unsure, Tier 2; health, immigration, abuse-victim, and financial data are never below Tier 2.
- **Maintainability fit check:** the criterion is who evolves the tool after the volunteer leaves — the maintainer, not the technology. A fit means a non-technical staffer can maintain the live app by chat, with Lovable as the durable home; internal tools (intake forms, CRUD trackers, directories, dashboards) fit by default. A need requiring ongoing developer maintenance — developer-grade, one-off, pure-backend, or Tier-2 data that cannot live in Lovable — is declined plainly, with Discovery explaining the limitation and never producing a publishable scope. No waitlist, no second track. Confidential-codebase needs are likewise declined (public-only → RM-2). Sensitive *data* is never a decline reason.
- **Decline-then-review — every fit decline is read by a person.** The fit decline is the only consequential AI judgment in v1 that reaches a decision on its own, and it is the one an unhappy party never contests, because a declined NGO simply leaves; a miscalibrated decline evaluator would therefore be invisible by construction. So the decline is delivered and reviewed, in that order. **To the NGO:** the decline arrives immediately — kind, plainly reasoned, final in the moment, no waiting state and no service-level promise — and its copy says outright that a person reads every decline and will reach out if it was wrong. **On the project:** a durable decline record — cause, date, and the reshaping suggestion — so the declined project stays visible in the NGO's project list instead of existing only as a chat message. **To the platform:** the decline opens a platform-admin ops item carrying the project, the decline cause, and the full Discovery conversation, with an admin notification (REQ-016). The item stays open until the founder disposes it **upheld** or **overturned**; an overturn reopens Discovery and notifies the NGO. Dispositions are recorded and are the decline evaluator's calibration dataset, exactly as the background-review records are the publication screener's (REQ-023). No decline is auto-approved and none is unauditable.
- **Cause-taxonomy generation is self-generated and normalizing, never curated.** Discovery emits the project's cause labels (zero to three) from the org profile's mission text, the intake description, and the Discovery conversation itself — no NGO, admin, or platform staff ever curates or types a category list, and there is no admin taxonomy-management surface. Generation must normalize, not invent freely: it sees the labels that already exist across the system and reuses one that fits rather than minting a synonym, growing the vocabulary only when a need is genuinely new — emergent but converging, so that a volunteer tagged one way lines up with a project tagged another. Causes are optional throughout — v1 matching is concierge (a human reading the problem description), so a cause is a coarse aid, never a required input for intake, Discovery, or matching. The NGO may remove a wrongly generated label; it may never type or invent one. A project shown before Discovery has run (a `draft`) legitimately carries no cause labels at all.
- System-error retries cost zero credits.
- **One charge per turn:** reserve one free turn atomically before dispatch and consume it only when the reply completes. Automatic retries belong to that turn. Failed turns release the reservation. The funding mode stays fixed throughout the turn. Never convert part of a free reply into a paid charge. Uploading and reading a file consume no turn and require no spending confirmation. Each reply about a file is a turn in the selected mode.
- **Free-first routing:** after the daily reset, eligible replies use free turns again. Buying credit does not increase the daily allowance. Free calls use a platform-funded provider budget. Paid calls use the project credit budget. Paid credit exhaustion cannot block eligible free calls. Provider reconciliation must never charge free usage to the NGO.
- **Paid Discovery metering:** the API reports usage; the backend calculates USD from each call's model, service configuration, and versioned rates. Price uncached input, cache reads, cache writes by duration, output, and separately billed tools without overlap. Sum internal calls once. Preserve fractional cents. Reserve an authorized paid amount before dispatch. Settle reported usage once per request and turn. Missing usage remains pending. Apply the existing 15% configurable platform fee, locked per turn, at consumption and show it separately. Provider billing reconciliation posts visible adjustments, never a second charge for the same usage (REQ-006/034).
- **Discovery interface:** use the agreed question workspace and live brief in `design/discovery-ui-contract.md`. Inherit the application font and shared theme variables from `src/styles.css`. Show only the current gate's usage gauge. Show today's free turns left of the daily grant and the credit available in USD; in credit mode say "Using project credit". Free quota has no dollar conversion. Never show a price for one reply, before Send or after it [founder 2026-12-10: no price per reply]. Gauge colors use the unrounded percentage consumed: green below 80%, yellow from 80% through 95%, and red above 95% through 100%. Keep text labels alongside color. No other gate's gauge appears inside Discovery. Remaining paid allocation becomes available to the next gate after NGO approval, retaining pending reservations. No transfer creates money, changes the project's total credit, or converts free quota into dollars.
- **Free-turn limits:** there is no per-conversation turn ceiling: the NGO can say stop at any time, and Discovery then wraps up with the open questions listed. When a free-turn quota runs out, Discovery offers brief review or paid continuation. A new conversation does not replenish daily usage. Off-topic handling (scope redirects, the repeated-request notice and flag) is postponed until after MVP (→ RM-65).
- **Abuse guardrails:** email verification precedes every Discovery message. Cohort admission and daily allowances bound the number of sponsored replies, not their dollar cost. Funding changes no model, service priority, or allowance. A per-NGO admin kill switch exists. Admins cannot issue supplemental free grants. The cohort admission cap does not stop other enrolled NGOs when one NGO exhausts its quota. Free counters stay outside the money ledger. Free credits are never purchased.

**No dollar estimation in v1:** the Discovery document shows no cost. The NGO picks its credit amount at funding ($50 minimum), topping up reactively (→ RM-16). The Discovery document explains the data tier plainly (Tier 2 renders fixtures-only). The complexity tier, maintenance expectations, and Lovable pricing are explained in the PRD step (REQ-036).

Dependencies: REQ-003.

---

#### REQ-005.5: Project Lifecycle State-Transition Table

Eight states: `draft`, `discovery_in_progress`, `scoped`, `open`, `matched_pending_fuel`, `in_progress`, `completed`, `cancelled`. Every transition has an actor, preconditions, side effects, and failure handling. Abandonment/rematch (`in_progress → open`, REQ-027) is a transition, not a ninth state. The founder's review of a publication is background work on an `open` project, never a state.

> **No `paused` state in v1.** A pause is a support conversation: pre-match, the NGO unpublishes or cancels; mid-build, an admin revokes access with a note, or the project is cancelled. (→ RM-17)

Transition rules:

- Any NGO — including unvetted — can create a draft. Vetting gates publishing, never Discovery.
- draft → Discovery requires submitted intake, an email-verified NGO admin, and Discovery capacity (free credits or funded project credit); otherwise the transition is blocked and the NGO is shown its remedies (verify, fund now, or return later).
- Discovery completion → `scoped` requires valid output and the NGO's explicit confirmation of that output revision. Record the actor, revision, and timestamp. Before confirmation, remain `discovery_in_progress`. A stale approval or approval from another actor cannot advance the project. Invalid output receives bounded retries, then admin escalation. A valid retry still requires NGO confirmation.
- **`discovery_in_progress` → `cancelled` on a Discovery fit decline** (REQ-004): a maintainability or confidential-codebase decline lands in the same terminal state a review decline does, rather than inventing a ninth state. Actor: the Discovery fit check — the only machine-initiated cancellation in the table. Side effects: the durable decline record on the project, the platform-admin ops item and its notification, the NGO's decline message, and the ordinary cancellation effects for a Discovery-stage project — no keys or volunteer exist yet, and any funded credit returns to the NGO's general balance, which auto-applies at its next funding.
- **`cancelled` → `discovery_in_progress` — the one reverse transition, admin-only, machine-declines only.** Available solely to the platform admin, solely when disposing a fit-decline ops item as *overturned*, and audited. Every cancellation a human chose stays irreversibly terminal: the NGO's own cancellation below, and the background-review decline (REQ-023). The asymmetry is the point — only a cancellation that no human decided can be undone.
- **Public from intake.** From intake submission every project — vetted or not — shows on the marketplace as an intake card (REQ-011): the intake need, shown as state "Intake", until the NGO publishes. Volunteers may mark interest on it; matching and consent wait for `open`. The card first going public adds the project's one item to the founder's background review queue (an AI advisory pass attaches per-check evidence, never a decision — REQ-023); nothing waits on it. A `cancelled` project leaves every public surface.
- `scoped` → `open` on Publish (vetted only, owning NGO only). The card switches from the intake need to the confirmed Discovery document. No new review item. The reviewer keeps a project (no transition), returns an `open` project → `scoped` with a reason note while no volunteer has consented (a pending match is notified and released), or declines a project → `cancelled` from any pre-completion state (terminal; only for needs that editing cannot fix; ordinary cancellation side effects). The break-glass hide (REQ-031) covers everything else, including a project still in intake or Discovery and any project after consent.
- `open` → `matched_pending_fuel` on volunteer consent to a concierge match (admin-created, binding, no NGO approve/decline; drawn from the candidate pool). The first-match disclaimer is satisfied at the consent click (GitHub is already linked at signup). One match at a time per project; the match log tracks the rest.
- `matched_pending_fuel` → `in_progress` on funding (≥ $50): kickoff fires. If unfunded after 7 days the project returns to `open`, the volunteer is freed and notified, and the NGO gets the funding-expired notice with a restart CTA (REQ-016). The NGO may cancel pre-payment.
- `in_progress` → `completed` when all P0 requirements are done and the repo exists (no formal handoff ceremony — REQ-012): leftover credit → general-balance credit; keys revoked and the provider workspace archived; Linear membership removed and the final task history preserved; completion credit and first-tool badge recorded. The NGO owns the live app and repo throughout and offboards the volunteer and ai4good's monitoring account self-serve. No tip in v1.
- Abandonment/rematch (REQ-027): after 21 days of no code/task activity, or a manual release, the ex-volunteer's platform-controlled access — repo, keys, Linear — is revoked automatically, never waiting on the NGO; Lovable membership has no removal API, so the NGO removes the ex-volunteer on the platform's prompt. **Remaining credit stays on the project.** The departing volunteer's assigned tasks return to the backlog; blockers tied to the departed volunteer or their setup are archived or retargeted before the project re-lists (REQ-024); the departure is flagged ghosted vs released-for-cause; the project re-opens with rematch priority.
- `open` → `scoped` ("unpublish to revise") any time before consent; a pending match is notified and released, and the card returns to the intake need.
- Any pre-completion state → `cancelled` by the NGO: keys revoked; credit → general balance; the volunteer notified; the thread read-only (terminal).
- Operational blockers (REQ-024) are independent of `in_progress`, never lifecycle states.

Match records track their own states — invited / consented / declined / expired / released — in the match log (REQ-007); an unfunded expiry frees the volunteer for re-match. (→ RM-8)

**Kickoff sequence** (side effects fire in parallel on funding):
- The project's reserved provider workspace+key pair (reserved at checkout, RM-66) is bound and its virtual key issued, with no ops task.
- A Linear workspace is assigned; unavailability raises an urgent ops task + blocker.
- The repo is established by the NGO and volunteer with no platform-admin involvement (REQ-021, required before completion).
- The Linear workspace is seeded with the one bootstrap item — author the project PRD from the Discovery scope (REQ-036); the build backlog is written only after the developer closes the PRD and the last screen in UI Design is signed off (REQ-036).
- The funded/kickoff status is announced, the comment thread opens, and the volunteer is notified with setup instructions.

Provisioning failures never invent a sub-state — the project stays `in_progress` and gaps surface as blockers/ops tasks, gating the volunteer only from the pending resource.

---

#### REQ-005: Project Publishing

The NGO publishes the confirmed Discovery document (REQ-004), which makes the project `open` for matching. The project has been visible since intake as an intake card (REQ-005.5); publishing replaces the intake need on it with the Discovery document. There is no separate scope editor: the NGO reviews and edits the document in the Discovery screen until the matched volunteer starts PRD work. Publishing needs no pre-funded credit (credit is required only before a volunteer's invitation is sent) and waits on no review.

- **All projects are public MIT (Platform Promise §2):** no visibility choice. Confidential-codebase needs are declined at Discovery (→ RM-2); sensitive *data* is served as Tier-2 fixtures-only (REQ-004).
- A project may stay `scoped` indefinitely; the NGO picks its credit amount after the concierge picks a volunteer, before the invitation is sent.
- Publishing requires vetted status and no credit deposit; it moves the project directly to `open`. Publishing waits on nothing; the founder's background review began when the intake card went public (REQ-023).
- The project page of a published project shows the latest confirmed revision of the Discovery document; an unconfirmed edit never reaches it. The card shows the project's state, never that edits happened.
- Unpublish to `scoped` any time before consent. A return to `scoped` by the founder's background review carries the reason note; the NGO edits in the Discovery screen and republishes.

Dependencies: REQ-004, REQ-023.

---

#### REQ-006: Stripe Credit Top-Up & Ledger

NGOs buy credit via Stripe Checkout (one-time, no subscription). The full gross amount credits the specified project or, at the NGO's choice, its general balance. The platform share (15%, configurable, locked per consumption — never retroactive) is recognized at consumption, not top-up: a $100 top-up shows $100 of credit, and a never-consuming project leaves the NGO its full balance and the platform nothing (Promise §3/§7). Credit is fundable from `draft` onward; the consumers — the NGO (Discovery, and after kickoff the project assistant, REQ-033) and the volunteer (build) — pay the same share, and the ledger labels each consumption kind separately.

**Two funding moments** (either first): (1) Discovery funding — the expedite when free credits run out (it buys continuation, not speed); (2) match funding — the default, after the concierge picks a volunteer and before the invitation is sent.

**Fund-before-invite flow:**

1. The concierge picks a volunteer for an `open` project. The project stays `open`, and no invitation is sent until the NGO's per-match acknowledgment is recorded and the project holds at least the minimum credit.
2. **An acknowledgment gate precedes the funding CTA,** naming the volunteer: coordination layer only, no obligation to deliver a finished tool; credit funds AI compute and may be consumed without a viable deliverable; credit is non-cash, not cash-refundable, and unused credit remains available for the NGO's projects; the data tier and NGO data responsibility (Tier-2 = fixtures-only); and the chosen amount is the hard maximum exposure. It is recorded per match with timestamp and IP, and it also carries the Lovable setup reminder where Lovable is recommended.
3. **The NGO picks its own amount** — no prefilled estimate; the complexity tier is context only, with start-small, top-up-stepwise guidance. Minimum $50. **First-fund cap:** with no completed-project history, funding is capped per project (default $200) and per day, with caps rising as history accrues — bounding any fraud/chargeback incident to roughly one cap of compute.
4. There are 7 calendar days from the pick to fund the minimum. Once the project holds it and the per-match acknowledgment is recorded, the invitation is sent (REQ-007); the volunteer's consent moves the project to `in_progress` and fires kickoff, and credit spending starts then. If the invitation cannot be sent by the end of the 7 days, the pick is cancelled, the volunteer returns to the pool, and the funding-expired notice with a restart CTA is sent (REQ-016). The no-refund rule is disclosed upfront on the funding screen.

**Acknowledgment cadence:** the full disclaimer at signup (gates project creation); a hard per-project acknowledgment at first funding; a per-match acknowledgment naming the volunteer before each match's invitation is sent (never reused across the two); later top-ups carry a passive Promise link only.

**Ledger:** every money movement lands in one auditable ledger and all balances derive from it. Paid project usage remains isolated by provider workspace. Free Discovery uses a separate platform-funded budget and never reduces NGO credit. Platform-owned paid Discovery and PRD have explicit request-settlement paths. Build gateway accounting remains unchanged.
- **Paid Discovery exception:** response usage and versioned rates create provisional consumption with a separately recorded platform fee. Reserve before dispatch, settle each request once, and retain unresolved reservations while usage is pending. Nightly provider reconciliation adjusts those entries to billed cost without duplicating consumption. Free calls never enter the NGO money ledger. Transfers between approved gate allocations move available authority only; pending consumption stays reserved. Project credit returns to the general balance only under the existing completion and cancellation rules.
- **PRD chats:** the backend reserves project USD before each turn and settles each model request's usage once, priced with versioned rates for the model that served it. Keep the existing platform fee separate and lock its rate at consumption. Preserve fractional cents. Missing usage retains a pending reservation; replaying a usage record cannot debit again. Record PRD authoring, scoring, and materialization as PRD consumption with their operation identified. No free Discovery allowance applies. Deduct from one shared project ledger so concurrent surfaces cannot spend the same available funds. This settlement is separate from the attribution token log (REQ-036).
- **Provider-truth (build and assistant), two speeds:** the provider's reporting **per workspace** is the single source of truth for each project's AI spend and credit state — the platform monitor prices the provider's per-workspace usage report at the provider's official rate card each minute for the live gauge and the 20/5/0% thresholds (provisional), and the books conform nightly to the provider's billed cost (final; Stripe is the same truth for money-in). A payment's gross amount funds a provider budget of gross ÷ (1 + share rate); the share is recognized only at consumption. Corrections are audited and visible; only undecidable drift needs a human — it never touches the books and is surfaced to the platform admin (REQ-030).
- **The zero-credit stop executes at the provider:** when the project's provider budget is consumed, the platform sets the project's provider key inactive and the provider rejects further requests (RM-66); the gateway does not gate — it proxies the provider's rejection. Any per-request usage the gateway captures is attribution telemetry (REQ-034), never the money ledger.
- **Checkout requires reserved provider inventory:** a funding checkout opens only when a pre-created provider workspace+key pair and a workspace slot are reserved for the project (RM-66); with none available, checkout is blocked BEFORE payment — money is never taken against missing capacity.

Control totals are reconciled and auto-repaired by the same provider-truth rules (→ RM-18). Match expiry (7 days) is automatic.

**Unused credit — non-cash (Promise §7):**

- **Nothing is ever pre-committed to Anthropic:** the platform pays Anthropic only for actual usage (pay-as-you-go), and each project's usage is isolated in and reported per its own provider workspace. Neither cancellation nor volunteer release strands money at Anthropic — the unconsumed balance never left the platform. On cancellation (as at completion) the workspace is archived, freeing its slot; on a volunteer release the workspace persists so the successor inherits it with the project's credit and spend history intact (RM-66).
- **There is no cash-out or withdrawal in v1** — no money-out path; only chargeback risk survives.
- Leftover credit **stays on the project** across a volunteer change.
- Only at completion or cancellation does leftover credit release to the **general balance**, and only after the provider's final cost settlement for the workspace has landed (so late billing can never over-credit): non-cash, with no decay clock, no silent auto-renew, and never silently removed; it auto-applies at any of the NGO's funding checkouts, satisfying the $50 minimum with any remainder on card. The release is a ledger operation under control totals, never a manual balance tweak, and it respects chargeback clawback. No donation flow, manual conversions, or tax receipts.
- No cash refunds of any kind, not even admin-initiated. A genuinely-wronged NGO is made whole in general-balance credit; the only money-out surface is Stripe's dispute process.
- The NGO dashboard shows the general balance as redeployable credit with no expiry.

**Pilot credit in Settings (d122):** in the pilot, the NGO manages its donated credit in its Settings, the single account page for credit. Settings shows the donated credit not yet given to a project, the credit the NGO bought, and what each posted project has left. The NGO opens a project's credit page there to add donated credit to it or to move unused credit back. Both amounts after the move show before the NGO confirms. A move has no minimum amount and no second confirmation, because unused credit can move back. A draft cannot take credit until it is posted. Credit that an open reply holds cannot move back, and the page names it. Only ai4good adds donated credit, and it cannot be paid out as money. Buying credit opens after the pilot.

**v1 top-up is manual** — the 20% warning and 0% blocker drive top-up from the project page (→ RM-7).

**Chargebacks:** on a dispute the platform immediately freezes the NGO (no new funding or matching), cuts the project's AI access, claws back the unconsumed balance, books the consumed portion as loss, and opens an admin review; the audit-logged acknowledgment (timestamp + IP) is submitted as the Stripe dispute evidence. Loss is bounded by no-cash-out, the first-fund cap, and rapid cutoff (→ RM-19); pilot losses are absorbed from operating funds. Collusion / shared payment-fingerprint detection is out of v1 — concierge hand-vetting of every pairing, no-cash-out, and caps are the control (→ RM-20).

Concierge/admin work items (vetting, task-system provisioning, chargeback reviews, incidents) are tracked and prioritized against their service targets.

Dependencies: REQ-001, REQ-002, REQ-004, REQ-008.

#### REQ-007: Volunteer Profile & Concierge Matching

Volunteers sign up with a mandatory GitHub link and build a profile. **v1 matching is concierge-only**; the first cohort is hand-matched (Goal 5 → RM-8). Project pages are public (Platform Promise §2); **volunteers mark interest in-product ("candidate for this project"), and the concierge matches from the interested pool at its own judgment — there is no candidacy window or matching deadline in v1; a project with no candidates stays open under Goal-5 aging.** The organic marketplace apply-flow is deferred (→ RM-8).

- Sign-up via GitHub, Google, or email; **a GitHub link is mandatory at signup — no unlinked volunteer accounts**; a linked account's public GitHub stats (top languages, repository count, contribution summary) populate the profile.
- Profile: skills, causes (optional, chosen from the system's existing emergent set — never typed or invented), availability (hours/week), optional bio.
- **Admin enforce-match (from the candidate pool):** binding; no NGO approve/decline. Two consent gates: (a) the volunteer reads the invitation, which shows the project's confirmed brief without Tier-2 data, and explicitly confirms, which fires the first-project disclaimer if unsigned — no repo/key/Linear access, reference files, coordinator identity, project messages or Tier-2 introduction before that disclaimer; the invitation has an answer-by date seven days after it is sent and expires at 23:59 on that date in the volunteer's own time zone, after which the concierge may match the project with another volunteer, and the expiry is logged; a decline records one of a fixed set of reasons and an optional note of at most 300 characters (required when the reason is "something else"), seen only by the admin and never by the NGO; (b) the NGO acknowledges the match (credit ≠ deliverable, no SLA, names the volunteer) and the project holds at least the minimum credit before the invitation is sent (fund-before-invite). The volunteer's consent fires kickoff with no further step, and credit spending starts then; no consented match waits for funding.
- **Pilot match gate [d111, founder 2026-12-11]:** while the lifecycle engine (REQ-005.5) stays parked, the pilot has no `open` state and no funding step: the NGO pays nothing, and the platform instead grants the NGO a credit, usable only inside ai4good, which the project holds before its invitation is sent [d117, founder 2026-12-18]. After the pilot, credit is money the NGO loads (REQ-006). The founder may match a volunteer to a project once its Discovery brief is confirmed and the project holds that credit; the volunteer's consent assigns the project, credit spending starts then, and the PRD workspace (REQ-036) opens to that volunteer. The candidate pool, the NGO's funding acknowledgment and kickoff apply when the lifecycle engine returns.
- **Concierge match log (admin-only):** records every match event (candidacy, invitation, consent, decline/expiry/release) with timestamps and reason — Goal-5 evidence for opening organic browse; not a public queue; candidacies never surface to the NGO.
- **At first match consent** the volunteer is added to the platform GitHub org with repo-creation rights (REQ-008/021); org membership is never granted at signup. Recorded + audited.
- **Org removal by cause:** (a) voluntary deactivation — membership removed; per-project access on active projects persists; (b) **AUP enforcement:** the admin deactivates the account (lifecycle state gates every platform write), immediately revoking account writes and the project's virtual keys; residual repo/Linear/org access is then promptly removed and audited, and the NGO removes Lovable workspace access on the platform's prompt (Lovable has no removal API); reversal is manual re-enable + key re-issue (→ RM-14); (c) 24-month inactivity — soft removal, as (a).
- The volunteer's dashboard shows their linked GitHub handle and open candidacies.
- **Public listing (read-only v1):** every project is listed newest-first from intake submission (REQ-011); volunteers may mark interest from the intake card onward, and the concierge matches only once the project is `open`. Each open project exposes its title, summary, complexity tier, needed skills, cause tags, NGO name, and posted date; browse/sort/filter and any public verification badge are deferred (→ RM-8, RM-6).
- (→ RM-8, RM-21)

Dependencies: REQ-001, REQ-005, REQ-008.

---

#### REQ-008: GitHub Integration (Code substrate + dev-internal issue tracker)

Every funded project has a public-MIT repository in the platform GitHub org (all public), created by the platform, private, when the developer opens the project PRD (REQ-036).

- **Uniform repo home:** repositories remain in the platform org permanently — no transfer; MIT licensing + Lovable's two-way sync keep the code forkable and exportable; the NGO admin holds admin access from completion onward.
- Access: the volunteer maintains the repo; the NGO admin has read + comment, never push.
- Code events feed task linkage from repo creation (they are not a cadence input; cadence reads work states, REQ-010); on the DEV tree, a leaf flips done on its PR merge via the GitHub integration (vendor-native); NO GitHub event moves a PM item — PM In Progress comes only from the pull, PM Done only from verified completion, and every other PM transition only from authorized platform actions, never manual edits (REQ-026).
- **GitHub Issues are dev-internal only** (bugs, refactors, tech debt), never NGO-visible; the Linear requirement (PM) tree is the source of truth for NGO-visible deliverables. No issues are auto-created from the scope doc.
- **Repo seeding:** each repo is seeded with the platform's session guidance and working conventions — the project-binding marker (RM-66), requirement-binding conventions (REQ-034), the Linear working norms (one issue in progress, assign before starting, comment when blocked, never move status by hand), commit conventions that link work to its task, a reviewer-agent skill, and env-file hygiene. Platform API credentials are never committed; they are shown once and are separately revocable from the virtual key.
- The platform holds only short-lived, on-demand GitHub credentials; no user PATs.
- **One-time org setup at launch:** the platform and Lovable GitHub Apps are installed org-wide under least-privilege scopes, with credential rotation and a break-glass org-compromise runbook. Org membership grants no repo access by default (explicit adds only); orphan repos matching no active project are monitored; NGO admins are per-project outside collaborators, never members.
- **Continuously-asserted base-permission invariant (P0):** members have no default repo access; repository visibility changes are limited to owners and platform automation; desired repo visibility is EXACT — private before setup validation of the repo URL, public after validation when no active REQ-031 hide exists, and private while an audited hide is active — and scheduled verification continuously remediates to that exact state in both directions, never inferring authorization from private visibility alone (RM-66 org-namespace guard). The hide exception relaxes nothing else: base permissions, change authority, participant access, secret scanning, and push protection stay in force.
- **Repo creation:** no repo is created at funding. When the developer opens the PRD, the platform GitHub App creates the repo, private, records its URL, and writes the PRD files through the GitHub API (REQ-036).
- **Lovable path (v1 default):** the Lovable→GitHub setup is volunteer-driven with no admin involvement and connects to that existing repo; the platform validates the setup, and unresolved setup is surfaced for follow-up. A recorded repo URL is a hard precondition for completion.
- The seeded README carries the title, NGO name, plain-language summary, license, and project-page link.
- **At completion:** the volunteer drops to read/triage and the NGO admin holds admin — no org transfer; the NGO removes both the volunteer and ai4good's read-only monitoring account from the Lovable workspace.

Dependencies: REQ-006, REQ-007, REQ-021, REQ-026.

---

#### REQ-010: Project Page (single view) & Cadence Stats

One **public page** per project, whose public project-status PROJECTION is identical for every viewer — NGO admins, the assigned volunteer, platform admins, and logged-out visitors. The private Design workspace described below sits outside that public projection.

- The public projection comprises the expressly public surfaces of this page: project identity, the full requirement tree (Platform Promise §2), activity, the blocker signal, the Q&A log, reference-file metadata, credit/Lovable status, cadence, and repo-derived signals — identical for every viewer. Role-gated communication content and action controls sit OUTSIDE this equality rule and follow their owning requirements: the comment thread (REQ-015, participants only), reference-file downloads (REQ-032), and the NGO project assistant (REQ-033) — an interactive bot interface surfaced **only to the project's NGO account**, never to the volunteer, platform visitors, or the public.
- The page identifies the project (title, NGO, status, assigned volunteer, repo URL with a plain-language empty state while setup pends, complexity tier, cause tags).
- **Private PRD workspace:** the assigned developer and NGO share the PRD, its topic progress, the main chat, a chat per topic, and the side chats of the questions posted to the NGO (REQ-036). There are no turns: the developer drives, and the NGO answers the questions posted to it. Only the developer closes the PRD, at any time; closing freezes it and opens UI Design. The NGO sees PRD progress without development board access. Follow `design/prd-ui-contract.md`.
- **Private Design workspace:** after PRD close, the assigned developer and NGO can review screen mockups through ai4good (REQ-036). This workspace includes actor-specific conversation controls and explicit NGO handoff. Only the developer can sign off a screen or open its generated UI development item in Build (REQ-026). Screen review status is authoring data, not development task status. Public and NGO task projections continue to exclude development board content. Follow `design/design-ui-contract.md` for the accepted interface.
- **Your workspaces (pilot):** the project's NGO admin and its assigned volunteer, and no one else, see a private panel on this page; the panel, the NGO's reminder to answer and the file Open buttons sit outside the identical public projection with two entries in order: the PRD workspace, then UI Design. Each entry states its stage in words and what happens next. While the PRD is open, the NGO sees how many of the developer's questions wait for its answer and how old the oldest is, with one control that leads straight to answering them, and the same for a screen question in UI Design; UI Design stays visible but locked, naming who opens it by closing the PRD. After the PRD is closed, UI Design comes first and the closed PRD stays readable. Before a volunteer is matched, the panel offers no workspace and says a volunteer starts it. A participant can preview the page exactly as anyone else sees it, without signing out. Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief; the requirement list, read from the closed PRD, appears once the PRD is closed; reference files name the organisation, never a person, as the uploader. Activity, the Q&A log, credit and Lovable status, cadence and repo-derived signals join the page after the pilot; their clauses below stand.
- **The requirement tree is the primary content:** the page must convey the requirement hierarchy, each requirement's status, the work currently underway, and overall progress, where progress reflects completed P0 requirements against all P0 requirements (from the PM tree, never GitHub issues).
- **Activity is shown in plain language** tied to requirement titles, never raw PR/commit jargon.
- Reference files (REQ-032) are listed with descriptions; downloads are restricted to the assigned volunteer, NGO admins, and platform admin despite the public repo; the NGO can add/remove them before completion.
- Resolved clarifications (REQ-024) persist as a lifetime Q&A log recording who asked, who answered, and when; an unresolved clarification is clearly flagged.
- The project credit balance shown reflects real-time provider truth and stays reconciled with Anthropic's authoritative usage reporting.
- **No GitHub Issues, PR lists, or raw commit logs appear on the page** — the repo link is the only GitHub touchpoint.
- **Progress on each step:** every step in the project's list of steps carries its own bar, and no bar sums the whole project. A finished step reads 100%. A step that is not finished counts its own work against a goal that is written under it: topics agreed in the requirements, screen steps in UI Design, and must-haves built and checked in Building (must-haves, never development items). Looking for a volunteer has nothing to count and shows no percent. In UI Design each screen has three steps that count the same: drafted, the NGO says "Looks right", and the volunteer signs off; the goal is the number of screens times three. A change request returns its screen to Drafted, so the percent goes down while the goal stays, and one line names the screen and says that a new version is being made, in words that do not blame the person who asked. A volunteer's open question stops "Looks right" on that screen until it is settled; the NGO can always reply "Not sure", which hands the question back to the volunteer (the review rules are REQ-036's). A step whose goal is not known yet shows no percent and says when the goal is set. Every counted step that is not finished, Building included, shows the date of its last move: in UI Design the newest event on any screen, in Building the last time that work on the project's board was started or finished. Before the first such event the step says that no move is recorded yet; work that was already started or finished when the platform first saw it has no recorded date. Nothing on the bars shows a pace or guesses the time left. The list ends with one more step, ready to hand off; what it counts waits on the handoff target, and until that is decided it shows no percent and says that the checks will be listed later.
- **Cadence stats (v1 minimal):** cadence is read from the project's **work states**, recorded in the platform's own database; it needs no GitHub event feed, and **commits are not a cadence input**. Every work item of the project (each PM requirement, each development item, and each question waiting for a person's answer) is in exactly one state: **working**, **waiting** (naming whom it waits on: the NGO, the volunteer, or credit), **idle** (open, with nobody working it and nobody named; shown in two groups, ready to start, and queued with the title of the work it comes after), or **done**; a cancelled item leaves the counts. An item shows one state in every place that lists it, and each count equals the number of items shown in that state. Each state change is recorded with its time by the platform action or project coordinator that made it. Cadence shows the count of items in each state, the state changes in the current period versus the prior period, the time since the last state change, and the oldest waiting item with its age and whom it waits on, with a stale-activity indication during build when no item changed state past the threshold (→ RM-23). Promise §6's two progress signals are the requirement view and the work-state cadence.
- **Repo-derived activity signals (in-progress onward):** where a project has a live repo, the page conveys informational build signals — the language/stack in use, time since last activity, the assigned contributor, the license, and completion-readiness — modeled on a code-host's project view. **Popularity metrics (stars, forks, watchers) are never shown** — reputation is completion credit, not popularity (Promise §5).
- **Both funding states are shown distinctly (REQ-021):** the Claude Code credit balance and the separate Lovable-credit status — Lovable setup before connection, then Lovable status, workspace access, and top-up after — so the two purses are never conflated; the Lovable-credit status is read from Lovable via ai4good's monitoring account, not hand-entered (REQ-021) (→ RM-58).

Dependencies: REQ-008.

---

#### REQ-011: Public Project Listings (v1 read-only; browse/sort/filter machinery v1.5)

v1 is a public, read-only listing of projects (newest-first), from intake submission onward, with exactly one volunteer action: marking interest ("candidate for this project"), which feeds the admin match log only. Matching is concierge (REQ-007); there is no NGO-facing apply queue, no filters/sort/scoring, and no NGO accept/decline (enforce-match). No algorithmic ranking or NGO-satisfaction weighting in v1.
- **Intake card** (from intake submission until the NGO publishes): title, problem description, urgency, NGO name, state "Intake", and posted date — the intake need as submitted, never the Discovery conversation, files, or edit activity. title, summary, complexity tier, needed skills, cause tags (zero to three, whatever Discovery generated; display only — no cause-based filter or sort exists in v1), NGO name, and posted date — static attributes only, with no live stats, no dollar figure, and no candidate/interest count (candidacies are admin-only).
- **In-progress showcase** (public): a project under build surfaces a live card modeled on a code-host's project view — requirement-tree progress, cadence (work-state counts and recent state changes, REQ-010), the language/stack, time since last activity, the assigned contributor, and the blocker chip (noninteractive; count + `info / warning / blocking` severity only — REQ-024) — so the public sees what ai4good is building. The open-project card stays identity-only (no blocker signal, no liveness beyond the posted date). Browse/sort/filter machinery stays v1.5; **popularity metrics (stars/forks/watchers) are never shown**.
- (→ RM-8, RM-21, RM-24)

Dependencies: REQ-007.

---

#### REQ-012: Project Completion

A project completes when all top-priority PM requirements are done (REQ-026). Because Lovable is enforced and git-bound, the NGO already owns the live app and repo throughout — there is no delivery or transfer, and **no formal handoff ceremony in v1**: the completion checklist gate, sign-off/acceptance flow, guided-maintenance walkthrough, rejection loop, live-URL gate, and post-completion attribution + health are all deferred (→ RM-62).

- The volunteer marks the project done once all top-priority PM requirements are complete; open GitHub Issues never block it. A PM requirement reaches done only through verified completion — its linked dev work merged and its acceptance evidenced (REQ-026) — so every done requirement carries shipped code.
- On completion the project enters `completed`: leftover credit is released to the NGO's general balance as non-cash credit (REQ-006); the volunteer's completion-credit event is recorded with a private confirmation (→ RM-3); all project virtual keys terminate and the project's provider workspace is archived (RM-66); Linear membership is removed and the final task history is preserved (REQ-026).
- **Offboarding is self-serve:** the NGO removes or downgrades the volunteer's repo and Lovable access whenever it chooses — the repo stays in the platform org with NGO admin, and MIT + two-way sync already make the code the NGO's to fork or export. In the Lovable workspace the NGO removes both the volunteer and ai4good's read-only monitoring account (REQ-021).
- The deliverable is a deployed, running tool the NGO owns and evolves via chat (Promise §10); the live URL is captured as project metadata (auto from Lovable), not gated.
- No tip flow in v1 (→ RM-11).

Dependencies: REQ-006, REQ-021, REQ-026.

#### REQ-021: Lovable Integration — Durable Home + Claude-Code-Orchestrated Build

Lovable is the deliverable vehicle and the NGO's durable maintenance home: after completion the non-technical NGO evolves the live app via Lovable chat, no developer needed. During build, Claude Code is the volunteer's single entry point — it orchestrates Lovable for the UI and handles backend/logic/tests/docs — while ai4good metering, scope enforcement, and audit stay authoritative. Every project uses Lovable (→ RM-26).

**Orchestration posture:**
- Lovable is an external vendor surface outside platform control, driven from the volunteer's Claude Code session via Lovable's own MCP; a break degrades to in-browser manual work, never a dead build.
- Primary path: Claude Code drives Lovable; on breakage the volunteer drives Lovable in-browser; both commit to the shared repo. UI work spends the NGO's Lovable credits; Claude Code work burns project credit. UI-heavy and backend-heavy mixes are both fine; only a pure-backend tool with no Lovable app fails the fit check and is declined at Discovery.
- Orchestrated calls bill the NGO's workspace, are audit-logged, and attribute to the volunteer, who connects their own account; the volunteer's spend is bounded only by the NGO-set credit cap, native to Lovable — no platform-side caps.
- After completion the NGO owns the workspace outright, with no dependency on orchestration or Claude Code.

**Why NGO-self-provisioned:** Lovable exposes no per-project metering API and no BYOK, and bills per workspace; NGO self-provisioning gives zero infrastructure dependency, no markup, and day-one NGO ownership. There is no ai4good connector inside Lovable — Lovable never talks to ai4good.

**Lifecycle:**
- Discovery recommends Lovable with rationale and no project-specific dollar estimate; the scope doc states that Lovable is paid directly, never from credit, and carries the standard ~$25/month Lovable subscription disclosure (REQ-004, Promise §10) — the one dollar figure it must show. The NGO is reminded before kickoff to set up the workspace and invite the volunteer.
- Setup is mandatory at kickoff and self-served with no platform-admin involvement and no NGO GitHub account:
  1. **NGO (account + billing only):** creates the workspace, funds it, sets the volunteer's credit cap, and invites two members — the volunteer as a **build-only member with no billing access**, and **ai4good's read-only monitoring account** (no billing or admin access; it can only observe, surfacing Lovable credit consumption and workspace state to the platform).
  2. **Gate:** both memberships are validated before the volunteer starts.
  3. **Volunteer (all technical setup):** their session provisions the project, enables its database, connects GitHub sync to the project repo, which already exists in the platform org because the platform created it when the developer opened the PRD (REQ-008), and injects ai4good's conventions and the reviewer skill so Lovable's own agent follows them.
  4. **Platform (validation):** repo in the org, flipped public after validation, GitHub App installed, name collisions surfaced, and the volunteer's repo permission reduced to the standard role so collaborators cannot be added unnoticed — then both parties are notified.
  - A workspace-level connector a specific project needs (for example, payments) is added by the NGO owner.
- The volunteer's Lovable access is **build-only**: they build, connect GitHub, and publish, but the workspace subscription, top-up, and payment method are owner-gated and never visible or accessible to the volunteer. The NGO can cap the volunteer's Lovable credit consumption natively.
- Stuck parties raise clarifying blockers with standard aging; an admin is involved only after prolonged mutual silence. The volunteer works locally immediately after setup, with no further approval.
- Lovable credit status is **read from Lovable programmatically** via ai4good's read-only monitoring account (→ RM-58), with a manual report as fallback; low or exhausted is surfaced in-platform and prompts the NGO with a direct route to Lovable top-up. Top-up itself stays a Lovable billing action — no programmatic purchase (→ RM-27).
- At completion the NGO keeps the workspace and billing alone. Because the Lovable MCP exposes no member-management, offboarding is manual: the NGO removes both the volunteer and ai4good's read-only monitoring account, with the platform prompting and confirming. The repo stays in the platform org with NGO admin access (no transfer) and GitHub sync continues.

**Acceptance criteria:**
- [ ] Discovery output recommends Lovable with rationale and no project-specific dollar fields; the rendered scope doc carries the paid-directly disclaimer, the standard ~$25/month subscription disclosure, and no project-specific dollar estimate or credit-budget figure.
- [ ] Setup is required at kickoff (no opt-in/out) and resolves only on platform validation; a failed check surfaces the specific failure and fix and the item stays open.
- [ ] The setup guide documents the steps; the guide and project page let the parties transfer the required setup information accurately (scope summary, volunteer email, an optional commit-reference snippet — best-effort only, since status moves on PR merges, never parsing), with a validated paste-back and who-acts-next progress.
- [ ] Lovable credit status is pulled from Lovable (with a manual fallback), surfaces low/exhausted, notifies, and offers a direct route to Lovable top-up. No mail parser in v1.
- [ ] Repo-creation permission is granted at volunteer onboarding, not per project.
- [ ] The volunteer is invited at a build-only role; the NGO's Lovable billing (subscription, top-up, payment method) is never accessible to the volunteer, and the NGO can cap the volunteer's credit consumption.
- [ ] The NGO invites both the volunteer and ai4good's read-only monitoring account at kickoff; both memberships are validated before the volunteer starts.
- [ ] At completion the NGO removes both the volunteer and ai4good's read-only monitoring account (no MCP member-management path exists); the platform prompts and confirms.

**Non-goals (v1):** no Lovable subscriptions bought for NGOs; no per-task metering or attribution of Lovable credit consumption (only workspace-level status is read); Lovable cost is never debited from project credit; no Lovable credit reselling (→ RM-28); Lovable credit visibility is read-only via ai4good's monitoring account — ai4good has no Lovable billing control (no charging, no plan changes).

---

#### REQ-023: Platform Background Review (governance guardrail after a project goes public)

Visibility is never gated. A project is public from intake submission (REQ-005.5); the founder reviews it afterwards as a background governance guardrail, catching policy violations and taking the project down when needed. **v1: every project is read by the founder-reviewer once, when its intake card first goes public; an AI advisory pass assists but holds no authority.** Discovery, publishing, later edits, and republishes are not queued. The autonomous screener is deferred (→ RM-64), where the v1 review records become its calibration dataset.

**Advisory pass (evidence, never authority):** when the intake card first goes public, a structured AI review evaluates the public intake snapshot on five dimensions — open-source alignment (all projects public MIT; commercial or closed-source-for-resale work is prohibited; a confidential-codebase need is flagged categorical); nonprofit purpose against the NGO's profile and its vetting state; scope reasonableness against the stated need (abusive scope caught here); acceptable use (no surveillance, spam, illegal use); and personal data in the public text (names, health, or other personal details of beneficiaries). The data-sensitivity tier is Discovery's and final (REQ-004); the review does not confirm it. It attaches versioned per-check evidence to the queue item. It never transitions project state, never emits a keep/return/decline recommendation (evidence only), and its unavailability never blocks review — the reviewer proceeds unaided.

**Acceptance criteria:**
- [ ] The intake card going public adds the project's one item to the review queue; Discovery, publishing, later edits, and republishes add none. Nothing in intake, Discovery, publishing, listing, or matching waits on the queue.
- [ ] The reviewer has exactly three actions: **keep** (no transition), **return to `scoped`** (only while `open` with no volunteer consent; closes matching and returns the card to the intake need, releases a pending match, and sends the NGO a reason note; the NGO edits in the Discovery screen and republishes without a new queue item; prior notes visible), or **terminal decline** (→ `cancelled` from any pre-completion state, with the ordinary cancellation side effects; non-remediable — cannot be edited and resubmitted). A project still in intake or Discovery, or past consent, that needs taking down without a decline is hidden with break-glass (REQ-031).
- [ ] Every decision is recorded: reviewer, timestamp, decision, reason, per-check dispositions, policy version, advisory output + version (or its recorded absence), the public intake snapshot — the record doubles as RM-64's evaluation dataset.
- [ ] Queue items expose their age; the internal review target is end of the next business day (an ops target, never an NGO-facing SLA). v1 names no backup reviewer — the queue waits during founder absence while projects stay listed, a knowingly accepted limit.
- [ ] A break-glass hide recovers a project kept in error (REQ-031).
- [ ] NGO copy: intake submission and publishing say the project is public; no "under review" state exists. A return or decline reaches the NGO with its reason (REQ-016).

---

#### REQ-024: Project Blockers (operational health, independent of lifecycle)

Blockers are independent of lifecycle status, separating "ghosting" from "waiting on someone else"; they feed reputation and escalation and never reduce public completion credit.

**Types (v1):** clarifying question (dev-raised, manually resolved); awaiting NGO review; external dependency; GitHub collaborator needed (a rare edge case, resolved when the NGO confirms access); Lovable setup pending (auto-resolves on validation, REQ-021); credit top-up needed (auto-raised at the 20% warning and 0% blocking, auto-resolving above 20%); and Lovable credits (status read from Lovable, NGO-resolved) (→ RM-5). An auto-raised type keeps one unresolved instance per project, upgrading its severity in place when the condition worsens rather than creating a duplicate; manual types may have several open.

**Notifications and aging:** raising a blocker notifies the NGO admins (a blocking credit blocker also notifies an admin); resolution notifies both. An unresolved blocker gets a reminder at 48h and escalates to an admin at 7d, with the project flagged at-risk; Lovable-setup aging notifies the NGO and volunteer, reaching an admin only after 7d of mutual silence. Open blockers auto-archive at completion.

- The volunteer raises a blocker (type, severity, title, body); resolution requires a note; the conversation is the blocker's Q&A plus the project comment thread (no separate chat channel). A manual catch-all type carries a per-instance action-owner, and choosing admin/ops creates the ops item immediately. Every NGO-facing free-text surface of a blocker carries the Tier-1/Tier-2 warning: never paste beneficiary data, passwords, keys, or live credentials.
- Clarifying questions are first-class, project-level or requirement-anchored — anchored to a PM-tree requirement item, the unit the NGO sees; dev-tree items are never NGO-facing anchors (topic, what was tried, what is needed). While one is unresolved, its requirement is marked awaiting NGO clarification on the NGO-facing panel and the volunteer may continue other work. Resolved pairs persist in a lifetime Clarifications log (who asked, who answered, when).
- A blocker's presence, count, and highest severity are observable on the project page, the in-progress showcase card, and the NGO dashboard; the dashboard aggregates them by severity then age with prominence past 48h; cadence names whom each waiting item waits on, so work blocked on NGO action or on project credit reads as such. On the showcase card the signal is a noninteractive chip carrying count and a public severity from the enum `info / warning / blocking` — never a blocker's type, title, body, or acting party. **The open-project marketplace card carries no blocker signal** (it stays identity-only; blockers on an `open` project are visible on its public project page and the NGO dashboard).
- **Release cleanup:** when a project returns to `open` on abandonment/release (REQ-005.5), blockers tied to the departed volunteer or their setup are archived or retargeted before the project re-lists — no stale or ownerless blocker survives onto any public surface.

**Acceptance criteria:** raising and resolving work for both roles; credit blockers auto-raise and auto-resolve at their thresholds with in-place severity; Lovable-credit blockers follow the NGO-reported status; notifications and 48h/7d aging fire as above; blockers auto-archive on completion; all surfaces reflect current state.

---

#### REQ-025: Mid-Build Scope Additions (structured CR surface deferred to v1.5)

**v1 is informal:** nothing interrupts the volunteer and nothing auto-assigns; the volunteer is the sole work-acceptance authority (enforced socially at concierge scale, not mechanically). The NGO raises ideas in the comment thread. Protocol:
- Nothing enters scope until the volunteer accepts in-thread AND creates the linked requirement item on the PM tree (an accepted addition is new scope, so it lands at requirement level per REQ-026's write authority) — before material credit is spent (REQ-034).
- An accepted addition is either top-priority (completion-blocking) or explicitly NGO-acknowledged as optional and non-blocking before completion.
- One active scope-addition discussion per project; further asks wait or become a follow-up project.
- The NGO is told that additions consume existing credit, may extend the timeline, and are volunteer-optional; never paste beneficiary data, secrets, or credentials.
- An addition that changes data sensitivity, AUP/compliance posture, or open-source fit pauses for founder review before work starts.

(→ RM-10, RM-29)

---

#### REQ-026: Platform Task Management (Linear as system of record)

Linear is the task system of record: real-time signals per event and per actor; an enforceable read/write split; no merge conflicts under parallel worktrees; a hosted backlog that exists before any code is cloned; and per-volunteer attribution.

**Model (two trees):** task state lives in Linear — one free workspace per project carrying TWO trees. The **PM tree** holds requirement-level items deduced from the Discovery scope doc (seeded at kickoff alongside the PRD bootstrap item); it is the ONLY tree the NGO-facing panel and assistant read (via the platform's read-only mirror), and the only tree carrying NGO-facing authority. The **dev tree** holds the volunteer's generated decomposition (REQ-036) and working items; it is the volunteer's working space — its state is working data, never NGO-facing authority. Volunteers and their agents (under the volunteer's identity) read, self-assign, and comment. **PM-tree status authorities, no others:** a pull authorizes In Progress on a requirement item (the volunteer's explicit pull via the Skill, or the coordinator's pull under that volunteer's push), and only verified completion — the requirement's linked dev work merged and its acceptance evidenced, recorded against the pull — authorizes Done; every other PM-tree status change is reverted. Dev-tree items use Linear's vendor-native mechanics as shipped, including the GitHub integration's merge-to-Done. The NGO never touches Linear; its Linear-visibility surfaces are exactly two PM-projection consumers — the status panel and the read-only project assistant (REQ-033) — and the panel is the only structured-tree surface. The NGO's coordinator pages add no third consumer: "Your app so far" shows the panel's data, and the NGO's chat answers as the assistant does, from the same mirror. Two things from the build reach the NGO through the coordinator screens: the number of parts and steps done for each requirement, which the coordinator records on the PM-tree item when a step ends, so the PM tree stays the source; and a thread the volunteer invites the NGO into, told in plain words. Dev item ids, relations, comments, and agent logs never reach the NGO. GitHub Issues (dev-internal code work: bugs, refactors, technical debt — never deliverable or scope authority; anything required for P0 acceptance must be represented in Linear) and Linear comments stay dev-internal; NGO conversation stays on the comment thread, except a requirement-anchored NGO comment is relayed onto that requirement's PM-tree item for the volunteer (REQ-015).

**Ownership asymmetry (deliberate):** delivery infrastructure is NGO-owned (the Lovable workspace, the repo); coordination infrastructure is platform-owned (Linear, the gateway) and never transfers. After completion the workspace sits dormant at $0 and the final tree is preserved with the repo. Any paid tier is paid by the platform.

**UI work from Design sign-off:** The closed PRD supplies the screens for UI Design review (REQ-036). A developer's sign-off creates or updates one UI development item for that screen. The item links to its PM requirement and the exact accepted screen revision, with the review decisions and sign-off actor and time. Retries and later sign-off update the same item. Reopening a screen retains the item's last accepted revision until the next sign-off. Updating the revision preserves existing work state and history. A signed-off screen becomes available in Build subject to its own dependencies, without waiting for other screens. There is no overall Ready to build gate. Screen sign-off does not complete development work or change PM requirement status. The NGO sees Design discussions and review status, never the generated development board.

**Provisioning:** each project is assigned its Linear workspace at kickoff with no manual step on the kickoff critical path — the volunteer is invited and the PRD bootstrap item is seeded (REQ-036). Provisioning that cannot complete surfaces as an external-dependency blocker rather than stalling silently or inventing a sub-state. The pilot runs on Linear's free tier, risk accepted (→ RM-30).

**Decomposition (from the closed PRD):** kickoff seeds the PM scope requirements and bootstrap, with an empty development tree. After the developer closes the PRD and the last screen in UI Design is signed off, one background job writes the plan from the frozen PRD (REQ-036). Update PM requirements in place using stable requirement identifiers. Create or update one development parent per story and one sub-issue per acceptance criterion, with PM requirement links, priorities, and blocking relations. Retain session-sized briefs and coverage manifests. Reuse stable project, revision, requirement, and work identifiers on retry. UI work that needs a screen keeps its Design dependency; sign-off updates that planned item instead of duplicating it. The coordinator retains the pilot spot-check. Package completion supplies bootstrap evidence but does not complete product requirements.

**Pull and push workflow:** the pull operates on the PM TREE — pulling a requirement item is the commitment signal (marking it in progress) and binds attribution to it; volunteers pull the next unblocked requirement. **Push:** the project coordinator is the project's AI agent (not the platform's human coordinator role). A volunteer may ask it once to push the project. While that push is on, the coordinator acts like a project manager that keeps both boards moving: when the push is asked for or resumed, and each time an item is done or becomes unblocked, it starts all unblocked work without a further request — on the PM tree as a pull made for the volunteer who asked (the standing push request is that pull's authority, and the pull binds attribution to that volunteer), on the dev tree by starting the next unblocked dev item under a pulled requirement. Each dev item the coordinator starts runs in its own coordinator thread with its own branch; the threads of one requirement share that requirement's binding and count together as its one worktree for the one-in-progress norm. It stops and asks only at a major decision: a merge, a deploy, spending beyond the project's credit, a delete, an unanswered product question, a conflict with an earlier ruling, or a message outside the project. The volunteer can pause or resume the push at any time; paused, the coordinator starts nothing. Pausing the push does not pause threads that are already running; the coordinator says so, and the volunteer can pause or stop running threads too. A thread the volunteer stopped is never restarted by the push; only the volunteer starts it again. A new piece of work the NGO asks for becomes a suggestion on the PM tree and turns into work only when the volunteer accepts it under the scope-addition rules (REQ-025): accepting records the volunteer's acceptance in the project discussion and creates the linked requirement item in the volunteer's name, both before any work starts. The push ends when its volunteer is released or removed from the project. It reports each board action it takes to the volunteer. Without a push request the coordinator never starts work. PM items carry their OWN blocking relations (seeded from the scope doc's dependencies); a PM requirement is pullable when its PM-level blockers are done — dev-tree relations never determine PM pullability. Within a pulled requirement, the volunteer works its dev-tree items with vendor-native tooling at their own discretion. Norms: one PM requirement in progress (one per worktree if parallel), pull before starting, comment when blocked, never move PM-tree status by hand. Onboarding: match → invite → browse the PM tree (before cloning anything) → the first work session connects task access → the first pull activates attribution. An in-progress issue with no branch activity for N days raises a coordinator flag proposing return to the backlog. Agentic loops are permitted (handling is loop-agnostic); the template ships a reviewer agent; a loop degrades on auth failure and its PRs never auto-merge. **[DECISION: OD-1 — reviewer identity + merge authority, per project.]**

**Write authority (real-signals enforcement, PM tree):** volunteers and agents read, comment, and pull — never change PM-tree status directly. In Progress flows from a pull — the volunteer's own, or one the coordinator makes under that volunteer's push; Done flows from verified completion; the platform creates PM items (kickoff seeding; v1 scope-addition items are volunteer-created, REQ-025), invites, reverts, and cancels. The NGO holds no Linear seat. Vendor permissions cannot allow pull-and-comment while blocking status changes, so PM-tree enforcement is detect-and-revert: any PM-tree status change not backed by its authority is reverted with an explanatory comment and a low-tone notification to the volunteer. The dev tree is exempt — its vendor-native automations run as shipped and are never reverted. Agent actions attribute to the volunteer, who owns them.

**Lifecycle hooks:** accepted scope additions are volunteer-created linked tasks (REQ-025) (→ RM-10). At completion, lower-priority not-started issues cancel while top-priority never auto-cancels (completion requires all done, REQ-012); volunteer membership is removed, the final tree is preserved with the repo, and the mirror goes read-only. On abandonment, the ex-volunteer's in-progress issues return to the backlog.

**Acceptance criteria:**
- [ ] NGO-visible task state derives solely from observed PM-TREE Linear events and platform lifecycle actions, and is public; dev-tree state never reaches an NGO surface, apart from the step counts recorded on PM-tree items and a thread the volunteer invited the NGO into.
- [ ] A Linear workspace is assigned at kickoff with no manual step on the critical path; if none can be assigned, an external-dependency blocker is raised.
- [ ] Kickoff seeds the PM tree (scope requirements + bootstrap); post-gate decomposition pushes the dev tree's session-sized briefs with blocking relations (pilot spot-check), each related to its PM requirement.
- [ ] Screen sign-off creates or updates one UI development item with its requirement, accepted revision, review decisions, actor, and time. Repeated requests do not create duplicates.
- [ ] Build can use one signed-off screen while other screens remain in review or wait for NGO input. Reopening and re-signing preserve the item's identity, work state, and history.
- [ ] PM-tree In Progress flows only from a pull: the volunteer's explicit pull, or a pull the coordinator makes while that volunteer's push is on; PM-tree Done flows only from verified completion; detect-and-revert enforces both and notifies. Dev-tree items use vendor-native mechanics (incl. merge-to-Done), exempt from revert.
- [ ] The status panel conveys current work, the PM-tree hierarchy, and recent activity. Panel scope beyond that and NGO-introduction mechanics: **[DECISION: OD-2.]**
- [ ] While a volunteer's push is on, the coordinator starts every unblocked PM requirement and dev item without a further request, including work already unblocked when the push is asked for or resumed and except an item the volunteer stopped, stops only at a major decision, and reports each board action; paused, ended, or never requested, it starts nothing.

---

#### REQ-028: ai4good Claude Code Skill (the volunteer's single operating surface)

An ai4good-shipped Skill makes the volunteer's local Claude Code the default operating environment — conventions, helper commands, and session governance as installable, auto-updating agent code shipped through the standard Skill channel (written docs drift out of date; a Skill re-applies itself every session). One-command install; it auto-runs in every session opened in an ai4good repo.

**v1 scope:**
- One-command install, open-source (MIT). Non-secret project config is seeded at repo creation; one login per project. Three separately-revocable credentials: the platform token (blockers, comments, credit), the task-system OAuth (backlog), and the gateway key (metered LLM traffic).
- Session bootstrap loads the scope summary, status, in-progress tasks, unresolved blockers, recent NGO comments, and credit runway; verifies task access; reads the binding; and prints a concise session banner (project, active task and its age, credit, unread comments). (→ RM-10)
- Task binding + degradation (load-bearing): pulling a PM-TREE REQUIREMENT binds it per worktree, and that binding rides every metered request as the attribution mechanism (REQ-034) — attribution is requirement-level; dev-tree items are never bound. **The Skill enforces pull-then-complete Skill-locally, at the PM-tree level:** before substantial work, an explicit choice — pull a requirement or enter the exploration bucket — so every session carries attribution context, and exploration turning into implementation forces binding the matching requirement; the enforcement lever is the Skill's OWN guided assistance only — the platform and gateway never block a metered request for attribution reasons (REQ-034). Within a pulled requirement, dev-tree work needs no Skill ceremony. Completion is an explicit dev act at the PM level: the dev invokes the Skill's complete flow, which verifies the requirement's completion evidence (its dev-tree work merged, its acceptance evidenced) and records the verified completion that flips the PM item (REQ-026); dev-tree leaves flip on merge via the vendor integration, no Skill act involved. On task-system auth failure the session degrades without stopping — updates queue locally and surface at session end, and binding floors to unattributed (an attribution floor for the auth-failure path — never a metering or access bypass: credit, project binding, and revocation controls (RM-66) remain in force).
- Helper commands: pick the next requirement (highest-priority unblocked PM-tree item, full context shown, self-assigns on confirm); credit status (balance, burn rate, projected runway); list blockers (with suggested actions); raise a requirement-anchored clarifying question; a completion-readiness check (top-priority done, README + runbook, repo and deployment URLs set, work pushed); and disable/enable. Reference files download from the project page. (→ RM-31)
- Branch/commit conventions (dev-item identifiers + linking keywords) are auto-applied so the GitHub integration links and closes DEV leaves on merge (vendor-native); conventions never touch PM status — the pull and the complete flow are its only authorities (REQ-026). The volunteer can override anything the Skill generates. A manual fallback always exists — the Linear app and project page cover every behavior, and a disabled Skill still operates, with attribution degrading to unattributed and norms arriving via the injected prompt.

**Lovable orchestration (v1 core):**
- Orchestration is run by the volunteer, not the Skill: from their Claude Code session the volunteer drives Lovable over Lovable's own MCP (REQ-021), choosing per task between building locally and delegating to Lovable — Discovery's build split is guidance, never binding. After a delegation they pull, test, and iterate, or fix locally.
- No Skill-side budget guardrails (no per-task caps, no burn estimates, no refusal thresholds): the volunteer's Lovable spend is bounded by the NGO-set credit cap, native to Lovable (REQ-021), and surfaced by the workspace-level credit status the platform reads. Orchestrated calls are audit-logged.

(→ RM-32, RM-33)

**Acceptance criteria:** install works end-to-end; bootstrap auto-runs with the banner; binding follows the PM-requirement pull per worktree; auth failure degrades without blocking; helper commands work; conventions apply with override (dev leaves only, never PM status); disable/enable persists; and docs cover install, configuration, troubleshooting, opt-out, and the disabling implication.

#### REQ-027: Abandonment / Rematch (volunteer ghosts mid-project)
Adds a release + rematch edge (in_progress → open) plus a partial-credit rule.
- Triggers: inactivity (no repo activity AND no task movement) — a reminder at 14 days and auto-release at 21 days — or a manual release by either party, with a reason. The clock runs only while in_progress.
- A release revokes all platform-controlled ex-volunteer access (repo, AI keys, Linear) as its own action, with no dependency on suspension; the NGO removes Lovable workspace access on the platform's prompt (Lovable has no removal API); in-progress tasks return to the backlog; done work and history are preserved; and remaining credit STAYS on the project — no refund.
- A ghosting (timeout) is recorded distinctly from a release-for-cause; ghosting affects the outreach/reputation signal, and a for-cause release carries no automatic penalty.
- The project re-opens with concierge rematch priority, the NGO is notified, and prior matches are closed in the match log. Notifications: reminder, released, rematch available (REQ-016).

#### REQ-030: Operations, Incident Response & Admin Correction Tooling
Names the operating model. (The audited-reversal requirement is removed — undoing enforcement is an ordinary admin ability.)
- An on-call and escalation model is named (the founder in the pilot, with a documented tree); incidents are first-class ops items.
- The one v1 dashboard is the money dashboard (funding, consumption, platform share, reconciliation, chargebacks), founder-read daily (→ RM-34).
- No general monitoring framework in v1 — no job heartbeats, invariant pagers, or operator paging (→ RM-63); detection is the daily dashboard read, error-spike alerts (NFR), and automatic reconciliation, plus one named fail-closed interlock: the RM-66 gateway watchdog, whose failed-closed event notifies the platform admin through REQ-016 — no paging integration exists. Risk accepted at pilot scale: a silently-failed job or money-path bug is caught by the daily read or a user report.
- **Runbooks (v1 = three):** backup restore within the 4-hour objective; gateway real-key rotation plus mass virtual-key revocation; and Lovable outage fallback. One-page cards cover credential-compromise break-glass, PM-tool outage degraded mode, and chargeback spike. The credential-compromise card must freeze reference-file access, start the breach clock (discovery time, with counsel/statutory assessment if PII may be exposed), and reconcile Stripe against the credit ledger for the window before unfreezing money movement. (→ RM-35)
- **Money corrections are fully automatic — no correction UI, no human step.** Reconciliation auto-conforms the ledger to provider truth (Stripe wins money-in including top-ups and chargebacks; Anthropic wins AI spend; pairing arithmetic resolves internal gaps), and every correction is balanced and traceable to its authoritative source, posting only through the one guarded, idempotent, audited function, with direct ledger writes revoked from every role. The founder gets visibility, never approval: corrections show on the money dashboard, and large drift additionally notifies the platform admin (REQ-016). **Refusal-to-guess backstop:** undecidable drift (provider data missing or self-contradictory) is never auto-resolved — the books are untouched, it surfaces on the money dashboard, and the platform admin is notified (REQ-016).
- Account deactivation (v1 AUP): a documented recovery — manually re-enable and re-issue keys (→ RM-14).

#### REQ-031: Content Moderation, Takedown & Secret Scanning
v1 needs no automated takedown surface; the one real exposure — secrets in public repos — is covered.
- v1: secret scanning and push protection org-wide; a founder **break-glass** emergency-takedown action (not a private-project feature). Break-glass is an audited, reversible VISIBILITY switch, never a lifecycle transition: one action hides the project from every public surface — the marketplace listing, the showcase card, and the public project page — and hides the repository when one exists. The project keeps its lifecycle state while hidden; the follow-up (return to the NGO, cancel, or un-hide) flows through the normal paths, and un-hide is the same audited action in reverse. It also recovers a project the background review kept in error (REQ-023).
- The audited hide remains active across lifecycle transitions until founder reversal and applies whenever a repo exists — including one created or validated after a repo-less project was hidden; un-hide restores each controlled surface to the visibility appropriate for the project's CURRENT lifecycle state. Reversibility refers to controlled surfaces and canonical-repo visibility only — never prior copies, forks, granted MIT rights, or retroactive confidentiality (Promise §2). Secret scanning, push protection, and participant repo access continue unchanged while a hide is active.
- (→ RM-36)

#### REQ-032: Project Need Attachments (NGO reference files for Discovery + build)
The NGO uploads reference files (screenshots, sample forms/data, mockups, requirements PDFs); Discovery reads them multimodally and the volunteer uses them at build.
- Files can be uploaded during Discovery (the agent may ask) or from the project page pre-completion; intake takes no files. At this stage the supported types are PDF and images (PNG, JPEG, GIF, WebP), and each file is read whole; other formats are deferred, and a file of another type is refused with a message that names the supported types. Files are under per-file and per-project size caps. While the project is not funded, the NGO can add at most three files during Discovery.
- Access is limited to the project's NGO account, the assigned volunteer, and the platform admin (the repo is public but the files are restricted); access is via short-lived authorized links and the UI never holds storage credentials.
- PII is governed by disclosure: the NGO is told to provide redacted/sample data only, not real beneficiary records, and that ai4good and the volunteer will see the files. Tier-2 adds a hard acknowledgment restating fixtures-only — the NGO connects real data itself, in its own environment, after completion. There is no upload scanning in v1; the NGO owns the risk per the data-responsibility acknowledgment (→ RM-37).
- Discovery reads every uploaded file into a stored digest, and the NGO can add to or correct that digest in the chat (REQ-004); there is no visibility choice. The digests, with those corrections, ride its context, and Discovery may cite files in its questions and the Discovery document. A file read never consumes free credits or project credit and never interrupts; an NGO reply about a file is a Discovery turn.
- The volunteer downloads files from the project page (→ RM-31); downloaded files are kept out of the repo's normal contents (an accidental-commit residual is accepted at pilot scale, mitigated by secret scanning and the fixtures-only rule).
- The project page lists reference files with their metadata (name, type, uploader, description); deleted files remain recoverable and deletion history remains auditable; uploads and deletes are audited.

#### REQ-033: Post-Discovery NGO Project Assistant (funded, credit-metered)
At the project's first kickoff (first entry into `in_progress`), the Discovery chat reframes as a read-only project assistant (status, open blockers explained, recent progress summarized, credit runway).
- It is available on the project page from the project's first entry into `in_progress` until the project enters `completed` or `cancelled` — including any intervening post-kickoff nonterminal state (abandonment/rematch, re-opened) — and is surfaced **only to the project's NGO account** — the bot interface never appears for the volunteer, platform visitors, or the public; at a terminal state the bot interface ends while the project's static task and activity surfaces remain; unfunded or pre-scoped projects have no assistant, and there Discovery is the only NGO↔AI chat.
- It is project-credit-metered with no free credits: the per-turn cost is shown, remaining credit is visible, and at zero credit it stops accepting billable requests and offers top-up.
- It is strictly read-only over a snapshot of requirements, blockers, credit, and activity: it cannot set status, resolve blockers, accept scope additions, or move money. A scope or priority ask is answered by explaining the REQ-025 protocol, optionally pre-filling a draft the NGO submits.
- It reuses the Discovery surface and model — no new chat infrastructure; v1 is on-demand text Q&A (→ RM-38). It carries no scope guardrail: paid usage is the NGO's call and the cost display is the control.

#### REQ-034: Requirement-Level Attribution (telemetry, never gating)
Classification (load-bearing): this is telemetry, NOT a security control — it is spoofable, soft-degrading, and never gates a request. Its purpose is the NGO burn-per-requirement view, per-requirement burn baselines, and usage reconciliation. Attribution granularity is the PM-tree REQUIREMENT — the same items the NGO tracks — never finer.
- A metered request may carry a binding to a pulled PM-TREE REQUIREMENT (REQ-026's requirement-level items — the attribution granularity; dev-tree items are never attribution targets), and burn is attributed when recorded; capture ships in v1 (→ RM-39). A request with no resolvable binding is recorded as "unattributed," never rejected.
- "Exploration" and "onboarding" are first-class taskless values, offered proactively, because falsely-attributed burn corrupts baselines.
- **One usage log, not an event system:** every metered AI request — gateway or direct — is recorded as a single row in one append-only usage log, written in-line by the component already handling that request (the gateway for volunteer traffic; the platform backend for its own Discovery/assistant calls). A row carries surface/actor, project, request id, provider status, and the provider's echoed token usage by category (record the provider token fields only, even when its response also includes cost) — metadata only, never bodies, and **no money fields: the log is token-denominated**.
- **Money and attribution remain separate:** attribution displays tokens. Build and assistant credit follow provider workspace reporting and billed cost (REQ-006, RM-66). Platform-owned paid Discovery is the explicit exception: its billing handler prices response usage with versioned rates and records provisional USD in the money ledger (REQ-004/006). The token log still has no money fields. Billing records reference provider request identifiers; copying or replaying attribution rows cannot create charges. Reconcile token totals to provider usage and money entries to billed cost. Free Discovery usage remains attributed to its project but never becomes NGO credit consumption.
- **PRD attribution:** PRD agent sessions record actor, project, session and model-request identifiers, operation, and token usage against the pulled PRD bootstrap, or the existing degraded bucket. The PRD billing handler records priced usage only in the money ledger (REQ-006/036). Attribution gaps never block an otherwise authorized funded request. Replaying token rows cannot debit money.
- **Attribution spans all AI usage:** gateway traffic attributes to a task or taskless bucket. Direct NGO-facing calls attribute to the Discovery or NGO-assistant project category. Record both free and paid Discovery with the funding mode, project, turn, and provider request identifiers. Keep sponsored usage distinguishable from paid usage when reconciling provider accounts. Never fold Discovery into build burn.
- Steering is conversational (the agent is nudged to know its task context and select the matching task when exploration becomes implementation), never platform-enforced. The ceiling, verbatim: attribution telemetry and platform/gateway steering are detection-and-suggestion only and never gate the forwarding of an otherwise-valid metered request. The one permitted pause is Skill-local: the optional Skill may pause only its OWN guided workflow pending the task-or-exploration choice (REQ-028); disabling the Skill is immediate, penalty-free, and degrades attribution to unattributed.
- Aggregation boundary: the NGO sees burn per requirement and per NGO-facing category (Discovery, assistant), token-denominated, no celebration — the recorded granularity IS the displayed granularity (no finer detail exists to leak). Exploration, onboarding, and unattributed appear as their own honest buckets, so total token usage always reconciles to visible lines — usage is never hidden or folded into a requirement. The per-project unattributed-% / binding-failure signals stay coordinator-side. Wide per-requirement burn variation is expected data, not an anomaly.
- v1: capture plus the NGO burn-per-deliverable view (→ RM-39).

### P0 (promoted from P1): Required dependencies of REQ-024 / REQ-025 / REQ-026
REQ-013/014/015/016 (drafted P1) are P0-feature dependencies, reclassified P0 with minimal v1 cuts (→ RM-42, RM-3, RM-43, RM-45). Post-completion feature-request surfacing is out of v1 (→ RM-4); no P1 work in v1.

#### REQ-013: NGO Dashboard (minimal v1 + v1.5 enhancements)
One NGO-wide view supporting the stepwise-funding moments (Promise §6).
- v1: for each project, status, requirement-based percent complete, the project credit balance and the Lovable credit status, and the assigned volunteer, plus cadence signals (time since the last state change, requirements done of total, current requirement, and the oldest waiting item with whom it waits on) (→ RM-23); a cross-project credit summary; the general balance shown as redeployable credit (non-cash, no expiry, never removed); and a prominent surface of items needing NGO action (open blockers, open scope-addition discussions, background-review returns awaiting the NGO). No applicant queue (concierge).
- (→ RM-42)

#### REQ-014: Volunteer Dashboard + Completion Credit (v1 minimal)
A dashboard plus completion-credit-only public reputation: no public star or numerical ratings.
- v1 dashboard: current projects (status, the project credit balance and the Lovable credit status, in-progress tasks, unresolved blockers/clarifications) and the key reveal (RM-66) (→ RM-22).
- **Volunteer home (the dashboard's first screen):** an open invitation shows as a card with the project's public listing details, the match date and the answer-by date, and leads to the invitation page, where the volunteer accepts or declines (REQ-007). The assigned project shows its workspace step (PRD, then UI Design), the NGO question counts with the oldest waiting question, and the ways into the PRD workspace, UI Design (shown locked, with its reason, until the PRD is closed — REQ-036), the project page and the repository. With neither, the home explains that ai4good matches by hand and links to the profile. The volunteer's own profile (GitHub-imported stats, skills, causes, hours per week, bio) is shown and edited here and is marked private; profile edits are never discarded without asking. The project credit balance, the Lovable credit status, completion credit and the key reveal join the home when their requirements ship.
- **No public profile page or badge display in v1** (→ RM-3). Completion credit is captured from day one as durable, append-only per-project events (non-overwritable, non-deletable, tamper-evident: volunteer, project, completion timestamp, first-tool eligibility), with a private "credit earned" confirmation at completion. The framing is "credit recorded from day one" — every repo is public MIT, so the portfolio already exists on GitHub.
- No satisfaction modal at completion and no admin aggregate; the volunteer never sees their own satisfaction scores (→ RM-24).
- (→ RM-3)

#### REQ-036: Shared PRD Workspace, Completion & Materialization

**Description:** After match and funding, the assigned developer turns approved Discovery into a versioned project PRD with AI help. The developer drives the PRD. When the developer needs the NGO's knowledge or authority, the developer posts a question to the NGO, and the NGO crafts the answer with the AI. There are no turns: both humans work at the same time, and each sees the other's changes promptly. The Discovery document remains the need contract and coverage reference; the development plan derives from the completed PRD.

**Technical scope:** the PRD step, not Discovery, produces the technical scope from the confirmed Discovery document: user stories with nested acceptance criteria; a suggested stack; a complexity tier (small, medium, or large, never in dollars) with rationale and start-small advice; and risk flags. The technical scope section shows the stories with their nested acceptance criteria, the tier with its rationale and start-small advice, and the risk flags. No project or build cost estimate appears.

**Bootstrap and shared record:** kickoff seeds the PM scope requirements and the Author the project PRD bootstrap item (REQ-026). The developer pulls that item before authoring. Persist the transcript, actor, question dependencies, answer sources, topic states, topic chats, NGO questions with their side chats and answers, PRD revisions, and each human's draft. Authoring and scoring consume project USD and record requirement attribution (REQ-006/034, RM-66). From the moment the developer opens the PRD, its topics are markdown files under `prd/` in the project repository, one file per topic; the platform creates the repository then (REQ-008). The backend writes the files through the GitHub API as one commit per AI reply. The platform database keeps topic states and confirmations, questions, chats, money, drafts, and a read copy of each topic tied to its commit. The AI never pushes to the repository, and files in the repository never enforce a rule. The backend enforces membership and role authority: only the developer writes in the main chat and topic chats, posts NGO questions, confirms topics, and closes the PRD; the NGO writes only in the side chats of questions posted to it. The AI changes topics only through the platform's PRD tools: it stages every topic a reply affects and commits them together, and a commit is refused as a whole when any staged topic changed since the AI read it.

**Question flow:** apply Discovery's dependency-first questioning method. Reuse approved facts and obtain accessible technical facts without asking humans to repeat them. Ask ready independent questions together. Ask dependent questions after their prerequisites resolve. Show why a question matters now and provide suggested answers where useful. Keep unknown facts and unresolved choices open. After an answer changes, mark affected dependent decisions and topics Needs review. The AI progresses with the developer across topics. When a decision needs the NGO's knowledge or authority, the AI suggests a question for the NGO, and the developer posts it. Clarifications retain their requirement or project anchor and flow to the Q&A log (REQ-024/010).

**NGO questions:** only the developer posts NGO questions; the NGO never starts one. Each question is blocking or not blocking as the AI suggested it; posting offers no blocking choice. A posted question appears in a question list, and the developer keeps working while it waits. The NGO answers each question in a side chat with the AI, paid from the PRD funds. The AI asks follow-ups there and answers the NGO's questions about it. Mark answer complete is off before the NGO has written anything in the side chat, while the AI's follow-up is unanswered, while the AI is answering, and when the funds cannot pay for the answer. On Mark answer complete, the AI writes one answer from the whole side chat and sends it to the developer at once; the NGO sees what was sent and does not edit a draft during the chat. The developer can view the answer, edit it, and add a note. Use answer is off while the AI is answering and when the funds are short. Use answer posts a brief as the developer's own message in the main chat, with the rows Question, the NGO's answer, I changed it to (when the developer edited the answer), How the answer was reached, What it changes, To discuss (the open point), and My note. Brief and screen copy name each person and never assume a pronoun for them. The AI records the answer in its topic and raises any open point; a note settles the point and is written into the topic. The NGO is told when the developer changed the wording.

**Topic progress and topic chats:** the current PRD panel shows stable topic headings, required-topic progress, and Open, Draft, Ready to confirm, Confirmed, or Needs review states. Blockers and the needed human appear separately. The AI marks a topic Ready to confirm when current evidence resolves its required decisions and supports its text. The developer confirms each topic, and can reopen it, which sets Needs review. Confirm is off until the topic is Ready to confirm or Needs review, while a topic it depends on is not Ready to confirm or Confirmed, and while a completion-check gap on it is open. When confirming would start the completion check, Confirm is also off while the AI is answering and when the funds cannot pay for the check. A topic in Needs review after a change shows one line saying what changed since the developer confirmed it ("Changed since you confirmed: ..."). Each topic has its own lasting chat with the AI, which uses the current PRD and the approved Discovery document as context. Opening a topic shows it as a document at its current revision, with every assimilated decision, its sources, and for the technical scope its user stories; the topic's chat sits below it, and the developer completes the topic there. Sources show as plain names, with no links to source messages. The document does not list the conversation history. The main chat keeps the chronological history across topics and preserves drafts and cross-topic dependencies. Navigation never calls the model or consumes money. Topic completion changes the PRD overview, never development status or whole-PRD completion. Progress counts confirmed required topics, not turns, tokens, or credit. Record any change to the required topic set.

**Recommendations and actors:** use purple for AI, blue for Dev, and amber for NGO, with written actor names. Ordinary continuation shows questions with no static continuation button. Only a current AI recommendation to change state exposes an action inline in its reply. Every chat queues: in the main chat, each topic chat, and each NGO side chat, a message sent while the AI is answering in that chat waits in a queue and is sent in order, each as its own paid request. A queued plain message can be edited while the input box is empty, and removed until it is sent. A queued Use answer or Close PRD can only be removed. Bind recommendations to the PRD and conversation revisions; changed answers invalidate stale actions.

**Effort and spending:** the composer has no effort selector; each request uses a fixed service setting, which is not decided yet. Each PRD chat turn runs in an edge function, which calls the model with the PRD tools, runs each tool the model asks for, and streams the reply; the model and its provider are a setting. Hold the reservation for the whole turn. Price each model request's reported tokens with versioned rates for the model that served it and settle it once per model request. A turn stops calling the model once its settled spend reaches the reservation. Retain the ledger's platform fee separately and preserve fractional cents. Missing usage remains Pending with its reservation; it is not zero. A turn the provider rejects before any model request releases its reservation. The chat shows no per-reply receipt; provider cost, platform fee, and total stay in the ledger. The USD gauge writes this phase's available and pending funds as text. The bar shows settled spend, with pending spend as a hatched part of it. The color band uses settled spend only, unrounded: green below 80%, yellow from 80% through 95%, red above 95%. Color does not replace funding checks. There are no PRD free-turn credits. Automatic scoring and the planning package use explicit service effort settings.

**Completion:** the scorer compares the current PRD to the approved Discovery document for the need, agreed answers, open questions, data handling, and constraints, and checks the technical scope for stories with nested acceptance criteria. Each run records a score and named gaps. Use the configured threshold; its value and scorer configuration remain pilot decisions. The PRD panel shows the latest score and the threshold as a line, not only inside the AI's message. A passing score alone changes no board or authoring state. The PRD panel lists what is still open: topics ready to confirm, topics waiting on another section, topics still being written, blocking questions not posted or waiting for the NGO, answers to use, and completion-check gaps. Each line opens what it names. The developer can close the PRD at any time, from the PRD panel or from the AI's completion message, with two exceptions: Close PRD is off while the AI is answering in any chat (the screen shows "Wait for the AI to finish."), and when no completion check ran for the current revision and the funds cannot pay for one. Close PRD runs the completion check first, unless a check already ran for the current revision; a check that passed closes the PRD at once, and a check that found gaps shows its result again without a new run. Named gaps, unconfirmed required topics, and open blocking questions are a warning, not a block: the developer chooses Close anyway or Keep working. An open blocking question to the NGO counts as an open point, so it brings up Close anyway and Keep working even after a passing check. Closing anyway records the open points in the closed revision. Iteration remains bounded by credit, not attempt count.

**After close:** closing freezes the PRD revision as a tagged commit in the project repository and opens UI Design, which takes its screen inventory from the closed PRD. The workspace becomes read-only, and the read-only banner shows for the developer as well as the NGO. Nothing is written to the board at close. After the last screen sign-off in UI Design, one background job writes the planning package once: beside the PRD files in the project repository, the isolated requirements, stable acceptance specifications, coverage maps, decomposition manifests, dependency relations, and build workflow instructions; and the Linear PM requirements and development plan through the task-management writer. Its progress, a stop, and Retry show at the end of UI Design. Acceptance execution starts Not run. Reuse kickoff-seeded items, preserve requirement links, and derive work from this PRD rather than Discovery. Never mark implementation or tests complete because artifacts were generated.

Track each step of the job and its source revision. Resume partial failures without duplicate issues, files, events, or billed generations. A changed source requires a new revision. The bootstrap's verified completion requires the developer close and the completed package. Other PM requirements retain the merge and acceptance evidence rules. Record score, close, and package events. The gap-report and backlog-live notifications use the shared emitter (REQ-016); completion notifications wait for the completed package.

**Interface and access:** follow `design/prd-ui-contract.md`. This is a private participant workspace; the public page retains the PM-only projection. NGO users can read the PRD and its progress and answer the questions posted to them. They cannot close, override the scorer, or read development board content. UI code calls edge functions and never accesses the database or Linear directly. PRD and UI Design are workspace phases, not new project lifecycle states.

**Acceptance criteria:**
- [ ] Kickoff preserves the PM seed and empty development tree until the planning package is written after UI Design.
- [ ] The PRD carries the technical scope from the confirmed Discovery document: user stories with nested acceptance criteria, a suggested stack, a money-free complexity tier with rationale and start-small advice, and risk flags, all shown in the technical scope section.
- [ ] Both humans work at the same time with no turn ownership, and each sees the other's changes promptly. Shared history, topic chats, NGO side chats, and drafts survive reload. Sources show as plain names.
- [ ] Only the developer posts NGO questions, with no blocking choice at posting, and question dependencies keep them to decisions that need the NGO; unknown answers remain open.
- [ ] The NGO cannot mark an answer complete before writing in the side chat or while the AI's follow-up is unanswered. On completion the AI writes the answer and sends it; the developer can view, edit, note, and use it, which posts a brief with pronoun-free rows and records the answer in its topic.
- [ ] The PRD outline shows topic state and progress. The AI proposes Ready to confirm; only the developer confirms or reopens a topic, and Confirm is off in the named cases. Each topic opens as its current document with its own lasting chat.
- [ ] Changed answers reopen affected topics, show what changed since the developer confirmed, and invalidate stale recommendations without discarding unaffected confirmations.
- [ ] Each model request settles once, with fee and pending amounts explicit in the ledger; a turn rejected before any model request releases its reservation. The chat shows no per-reply receipt and the composer has no effort selector.
- [ ] When the developer opens the PRD, the project repository exists with one markdown file per topic under `prd/`, and the workspace shows each topic's text from the read copy tied to its commit.
- [ ] The AI changes topics only through the PRD tools. A reply's topic changes land together as one commit in the project repository, and a commit is refused as a whole when any staged topic changed since the AI read it. The AI never pushes to the repository. The PRD tools act only on the chat and project of the turn that runs them.
- [ ] The USD gauge writes available and pending funds as text. Its color band uses settled spend only and follows the exact 80% and 95% boundaries. Read and navigation actions consume no credit.
- [ ] In every chat, messages sent while the AI answers queue in order. A queued plain message stays editable while the input box is empty; a queued Use answer or Close PRD can only be removed.
- [ ] Dev-only Close PRD is available at any time, except while the AI is answering in any chat and when no check is current and the funds cannot pay for one. It runs the completion check first unless one already ran for the current revision; gaps, unconfirmed topics, and open blocking questions warn without blocking, and closing anyway records them as open.
- [ ] The PRD panel shows the latest completion-check score and the threshold as a line.
- [ ] Close freezes the revision as a tagged commit and opens UI Design, and the read-only banner shows for both humans. The planning package is written once after the last screen sign-off, beside the PRD files, records the frozen revision, and resumes failures without duplicate outputs or charges.
- [ ] Generated plans do not imply implemented requirements or executed acceptance tests.
- [ ] NGO and public projections never expose the development tree. Backend authorization rejects actions outside each role and stale actions.

**Design review after PRD close:** the platform derives the screen inventory from the closed PRD and opens the UI Design workspace. The developer and AI lead each screen review. The NGO joins when the developer asks a screen question. The accepted interface is recorded in `design/design-ui-contract.md`, with the reviewed fixture in `design/astra/design-review-preview.html`.

Only the small screen badges form a horizontal carousel. The selected preview stays in place. Each screen carries a status icon and text: white for Not started, yellow for In progress, orange for Waiting for NGO, and green for Signed off. These are review states, not project lifecycle states.

One human owns the conversation turn. The composer and primary controls use that actor's color, and Send is a round up-arrow icon. Ask NGO and Sign off screen sit below the composer. Ask NGO opens an editable question with the screen and revision attached. Send question & hand over records the question and transfers the turn. The NGO can discuss it with the AI and explicitly hands control back. An answer alone does not transfer control. An unresolved question keeps the screen waiting. The developer applies resolved guidance and reviews the new revision before sign-off.

Sign-off records the current revision and materializes its UI development item (REQ-026). The developer can start Build after one signed-off screen. Other screens can remain in Design. Reopening invalidates the current review approval. Re-signing updates the existing item with the new accepted revision. The NGO cannot sign off, and an older displayed revision cannot receive a new sign-off.

The ai4good backend enforces actor authority and routes agent work through an API. UI code calls edge functions. The project agent edits files and produces preview revisions in its workspace. Its provider and preview connection remain implementation decisions. General element selection and region annotation require a separate design follow-up. The reviewed mock demonstrates fixed anchors and scripted replies only.

**Design acceptance criteria:**
- [ ] The closed PRD supplies the screen inventory and requirement links. Only badges scroll horizontally; changing the selected screen replaces one stationary preview.
- [ ] Status labels and icons distinguish all four review states. Long conversations retain actor, screen, and revision context.
- [ ] Backend authorization enforces the active human turn, draft preservation, explicit NGO handoff and return, and developer-only sign-off.
- [ ] Ask NGO opens an editable draft. Cancel keeps developer control. Send transfers control and marks the screen Waiting for NGO.
- [ ] Unresolved NGO questions and stale displayed revisions prevent sign-off of that screen. They do not block unrelated signed-off work.
- [ ] Sign-off and reopening follow the task-management contract. One signed-off screen can produce workable Build UI while the others remain in Design.

The existing PRD-gate acceptance suite predates these Design criteria. Register the additional cases before closing the production implementation.

**Dependencies:** REQ-004, REQ-008, REQ-024, REQ-026, REQ-034.

#### REQ-015: Per-Project Comment Thread (full Slack-style channel deferred to v1.5)
A project-page comment thread replaces the v1 real-time channel (NGO admins, the assigned volunteer, and the platform admin only when escalated); the concierge pilot coordinates via blockers, comments, notifications, and email (→ RM-43). Only current thread participants may READ its history or post — the project's NGO account, the currently assigned volunteer, and the platform admin only while escalated; role changes update access automatically, and after completion or cancellation authorized readers retain history access while posting is disabled.
- v1: a chronological plain-text stream with auto-linked URLs (no markdown, code blocks, attachments, or @-mentions); it need not update in real time but shows current comments on view; posting notifies the other party; membership is implicit from project roles. System events never post to the thread — they surface in notifications and activity feeds. (Scope-addition discussions live here per REQ-025.) (→ RM-10) Post-completion it is read-only. No cross-project DMs.
- **Requirement-anchored NGO comments:** from the read-only status panel the NGO can attach a comment to a specific requirement item (queued or in progress); the platform surfaces it to the volunteer in context on that requirement's PM-tree item (REQ-026) and notifies them, and the volunteer's reply returns to the thread. Anchors are PM-tree requirement items only — dev-tree items are never NGO-facing anchors. Routine dev-internal task chatter never surfaces to the NGO, and the NGO never accesses the task system directly.
- (→ RM-43, RM-44)

#### REQ-016: Notifications (Email + In-App)
Event-driven email and in-app notifications with documented defaults in v1 (→ RM-45). One shared emitter on a single static event taxonomy is the sole writer — blockers, scope additions, and lifecycle events never send comms directly.
v1 taxonomy (event → recipients, delivery), condensed:
- Project decisions: published and live / returned-to-scoped by the background review (with reason) / terminally declined → NGO (email + in-app). A kept project sends no notice. Vetting outcome (vetted/unvetted) → NGO.
- Discovery fit decline (REQ-004, decline-then-review) — two rows from one decline, split by audience: decline delivered → NGO (email + in-app), carrying the cause, the reshaping suggestion, and the sentence that a person reviews every decline; decline review → platform admin (email + in-app) **+ exactly one ops item** carrying the project, the cause, and the full Discovery conversation. Disposition: upheld → no NGO notification (the decline already stands); overturned → NGO (email + in-app, Discovery reopened). The NGO never sees the review row, the ops item, or the admin's deliberation.
- Matching: candidacy marked → admin only (match log, never the NGO); match created → volunteer (email + in-app, consent CTA); consented → NGO (email + in-app, fund-to-kick-off); declined/expired → admin (match log); unmatched open-project aging → platform admin only (Goal 5).
- Abandonment (REQ-027): 14d reminder → volunteer + NGO; released → NGO + ex-volunteer; rematch available → NGO.
- Money: pre-deadline reminder → NGO; deadline expired → NGO + matched volunteer; payment succeeded → both; payment failed → NGO; credit 20% → NGO; 5% and depleted → both (sessions warned/cut; depleted adds admin escalation); leftover released to general balance → NGO (no donation event); chargeback opened → NGO + admin + ops item.
- Access: virtual key issued (instant at kickoff) / revoked (replacement on dashboard) → volunteer (email + in-app).
- Fail-closed interlock: gateway watchdog failed closed (RM-66) → platform admin (email + in-app).
- PRD gate (REQ-036): below-threshold gap report → volunteer (email + in-app); backlog live → NGO (email + in-app).
- Money corrections (REQ-030): large reconciliation drift → platform admin (email + in-app); undecidable drift surfaced → platform admin (email + in-app).
- Work signals (PM-TREE events only — dev-tree events never notify the NGO): PM-item status changed → NGO (in-app, low-tone); PM item completed → NGO (email + in-app); requirement-anchored comment → volunteer (in-app); thread comment → the other party (in-app default, with an anti-spam guard); blockers raised/resolved/48h/7d → NGO email + in-app, volunteer on resolution, admin at 7d; PM status auto-reverted → volunteer (in-app, low-tone, instructive not punitive).
- Scope additions (informal): ride thread-comment notifications; no dedicated CR events in v1 (→ RM-10).
- Completion: project marked complete → both. (→ RM-25)
- Provisioning failure (repo setup failed, task-system workspace unavailable at kickoff) → NGO + volunteer + admin + ops item. Lovable: setup reminder, credits low, credits blocked (escalation tier), setup-pending auto-raised at kickoff → NGO, setup complete → both.
- (→ RM-43, RM-5, RM-7, RM-11)
Delivery defaults: email for critical events (money, deadlines, blockers, completion, decisions); in-app only for low-tone. One notification per committed event (→ RM-45). **Critical-event reliability guard (money, access, completion):** the notification event is written atomically with its ledger/state transition; recipients resolve at event creation; and it is marked sent only on provider acceptance — an unconfirmed send retries and is never silently dropped. Escalation-tier events notify the NGO and platform admin.

## Non-Functional Requirements

### Performance

- p95: marketplace page < 500ms at 100 RPS (re-validate pre-launch); Discovery first token < 1.5s; payment webhook < 2s end-to-end; code-hosting webhook < 5s end-to-end.
- Year 1: 1000 concurrent marketplace viewers (within the budgeted hosting tiers); 50 concurrent Discovery conversations (provider quota).
- Infrastructure budget ~$50/mo in year 1; re-baseline once the deployment architecture is chosen.

### Security

- Authentication and sessions are managed, with automatic refresh, and access ends on expiry or revocation. Tenant isolation covers NGO records, projects, credit transactions, task comments, and project files; project-file access is time-bounded and granted only after a current-membership check. Rate limits apply to the auth, Discovery, and match-consent flows. Every inbound webhook is signature-verified.
- All provider keys (payment, LLM, code-hosting, work-tracking) are held as managed secrets and never logged. The real LLM key is never issued to volunteers; each volunteer holds an individual revocable credential.
- PII is minimum-necessary: verification documents are encrypted at rest and never public. GDPR: right-to-erasure (profile deleted, ledger anonymized) plus a standard DPA for EU NGOs. PCI is out of scope — all card data is handled by the processor.
- An append-only audit history (records cannot be altered or deleted) covers credit transactions, project status transitions, role changes, volunteer AI-credential issuance/revocation, and work-tracking webhook-ingest provenance.

### Scalability

- Pilot: 100 NGOs, 200 volunteers, 50 active projects; year 1: 500 NGOs, 1000 volunteers, 200 active projects — within the budgeted tiers.
- The frontend, backend, and database scale to sustain these targets within budget; heavy and periodic work (webhook fan-out, outbox drain, scheduled scans, AI streaming) runs without blocking interactive traffic. Each project is isolated in its own Anthropic Workspace (RM-66), so the provider's **100-workspaces-per-org cap** applies: workspaces are archived at completion/cancellation (archived ones don't count), so it binds only on concurrent in-flight projects; beyond that, projects spread across additional Anthropic orgs, with a cap lift negotiated once the platform has traction. Org-level provider rate/quota limits are also monitored.

### Reliability

- Uptime 99.5% (~3.6 hours/month). RTO 4 hours; RPO 24 hours.
- Application errors and logs are captured centrally with enough fidelity to investigate failures, and alerts fire on error-rate spikes. The monitoring framework — heartbeats, invariant pagers, operator paging — is out of v1 (→ RM-63).

### Accessibility

- WCAG 2.1 AA; full keyboard navigation; automated checks per change plus a manual screen-reader pass pre-launch; contrast ≥ 4.5:1.

### Compatibility

- The last 2 versions of Chrome, Firefox, Safari, and Edge. Responsive web (mobile, tablet, desktop); no native apps. English only at launch (→ RM-46).

---

## Technical Considerations

**Fixed platform partners (product decisions):** Stripe (credit payments), GitHub (repos and commit/PR ingest), Lovable (the build vehicle and durable home), Linear (the task system of record), and Anthropic/Claude Opus (the LLM). Volunteer builds reach Anthropic only through the LLM gateway on per-project virtual keys, and the gateway alone holds the real key (RM-66); every volunteer request is metered against project credit and cannot exceed available credit or caps. Platform AI (Discovery and the assistant (REQ-033), both Opus) calls Anthropic directly. A volunteer's LLM path and task path are disjoint, touching only at the task-ID binding (REQ-034). Each project has one platform-owned Linear workspace (two trees, REQ-026) that never transfers; the NGO sees a read-only mirror of the PM TREE only — PM status moves solely on the pull and verified completion, and out-of-band PM edits are auto-reverted with an explanatory comment, while dev-tree items flip on PR merge via the GitHub integration, revert-exempt and never NGO-facing. GitHub Issues are never written or managed by ai4good in v1 (REQ-008). The platform backend, Stripe, Anthropic, and GitHub are hard dependencies with defined, user-visible degraded states; a Linear outage only stales the panel while volunteers keep working, and the mirror converges once Linear recovers. Greenfield; no data migration.

**Implementation stack — architecture-session decision:** the frontend framework, backend runtime, ORM, the object store for reference files (REQ-032), observability, and CI/CD are chosen in the architecture session; only the platform partners above are fixed.

**Implementation roadmap — build-plan pointer:** the phased plan (Foundation → Core MVP → Dashboards, Comms & Operations → Hardening → Public Beta + Concierge Launch), the effort estimate (~420h core / ~530h buffered, ~14–17 weeks for two engineers, plus 4–6 weeks of pilot operations), and per-phase exit criteria are maintained in the build plan; task decomposition lives in Linear.

---

## Out of Scope

1. **ai4good AI Proxy** — the LLM gateway, moved out of v1 to the roadmap (RM-66): token validation, the project-binding tripwire, governance-prompt injection, instant rotation, and per-request audit metadata (→ RM-5); budget and velocity limits are provider-enforced (workspace spend + rate limits, RM-66); the real key is never exposed and bodies are never persisted. Default policy: allow message calls, token counting, file upload, and model listing; block persistent-resource endpoints and all DELETEs; batch submission is per-project opt-in (→ RM-47). It cannot verify prompt relevance, machine-lock a token, or stop a determined token holder — the provider limits and rotation bound the damage. Hosting open (OD-6).
2. **Crypto / on-chain tokens** — credit is Stripe-backed fiat credits only; no tradeable token, no on-chain ledger.
3. **Native mobile apps** — web-responsive only; iOS/Android not on the roadmap.
4. **i18n / multi-language UI** — English only at launch.
5. **Multi-volunteer teams per project** — one volunteer per project in v1 (→ RM-13).
6. **Embedded IDE / web-based code editor** — volunteers bring their own Claude Code / Lovable.
7. **NGO-to-NGO tool sharing marketplace** — repos are public; no curated fork experience.
8. **Anonymous / unvetted NGOs publishing** — vetting by the ai4good team is required in v1 (→ RM-6).
9. **Automated NGO verification** — manual admin review in v1.
10. **Hosted production environment for built tools** — the volunteer/NGO choose deployment.
11. **Public star ratings for volunteers** — reputation is completion credit plus badges; NGO satisfaction stays private, never displayed (→ RM-24).
12. **Platform skim on tips** — tips (post-MVP → RM-11) flow NGO→volunteer with a 0% cut.
13. **Paid-only Discovery in the pilot** — the enrolled project uses 10 free turns per UTC day first, or 30 when its NGO is vetted. The initial cohort admits at most 20 NGOs with one sponsored project each. After the daily cap, paid credit permits continuation. Daily reset restores free-first routing without rollover. Vetting raises the daily grant from 10 to 30; funding does not increase it (REQ-002/004/006).
13a. **Paid "Discovery wallet"** — out for v1 and v1.5; the post-allowance path is a regular project-credit purchase (single-pot).
14. **ai4good-funded Lovable infrastructure** — the NGO owns and pays for its Lovable workspace, never billed against project credit; the platform reads the workspace-level Lovable credit status through its monitoring account (REQ-021) and never meters or caps Lovable usage — the only spend bound is the NGO-set credit cap, native to Lovable.
15. **Multi-tool credit metering** — project credit covers Anthropic (Claude Code) only; other tools are NGO-direct or volunteer-personal unless they ship metering-compatible APIs.
16. **Lovable credit reselling through ai4good** — NGOs buy from Lovable directly; a deep-linked "top up" route only (→ RM-28).
17. **Service-level agreements / completion guarantees** — none: ghosting, credit burn without a deliverable, and infeasible scopes are all possible; the platform bounds financial risk (per-project credit caps) and surfaces stalls but never underwrites.
18. **Closed-source / proprietary builds** — MIT (or a compatible permissive license) by default; closed-source is not served.
19. **Credit-spend insurance / refund-on-no-deliverable** — consumed credit is non-refundable even if nothing ships; NGOs are warned at every top-up.
20. **Automated Anthropic workspace + key binding** — moved out of v1 with the gateway (RM-66): projects draw pre-created workspace+key pairs from a platform reserve (stocked in a batched console routine outside every money flow, since the provider mints no keys by API); binding at kickoff and archival at completion/cancellation run via the provider Admin API with no ops task.
21. **Per-request prompt/response content capture** — permanently out (privacy posture): metadata only (tokens, model, timestamps); bodies are never persisted; deliberate and on record.
22. **Anthropic-side budget enforcement** — moved out of v1 with the gateway (RM-66): the stop executes at the provider via project key status, decided by the platform monitor from provider usage truth; workspace rate limits bound burn velocity and a coarse provider spend fuse bounds catastrophe; the gateway adds governance and audit on top — it does not gate.
23. **OpenTelemetry prompt-content export from Claude Code** — ai4good never requests, processes, or aggregates volunteer prompt-content telemetry; independent OTel is allowed.
24. **v1 keeps, in place of the earlier deferrals:** per-IP/per-surface throttles (not full rate-limiting); an allow-list + don't-advertise + waitlist page (not gradual rollout); a handful of internal reports (not an analytics dashboard); secret-scanning + push-protection (REQ-031, not a takedown UI); automated tax calculation + hosted invoices + a tax-ID field (not multi-jurisdiction registration); and consent + a sub-processor list + a manual erasure runbook (not a self-serve GDPR erasure/export UI; no EU/public signup until self-serve) (→ RM-36, RM-48). The multi-org Anthropic router is retired.
25. **Automated PII / secret pre-scan on uploaded reference files (REQ-032)** — v1 is governance-by-disclosure: the NGO acknowledges the data-responsibility rule; no scan (→ RM-37).
26. **Automated spend-anomaly detection engine (RM-66)** — v1 uses deterministic loss caps (no cash-out, the $200 first-fund cap, the provider-enforced workspace spend + rate limits), the NGO's instant "revoke access now," and daily human money-dashboard review (→ RM-5).

---

## MVP Scope & Post-MVP Roadmap

Authoritative reference: Out of Scope = never built; this section = when features ship. (The decision history behind v1 lives in the project decision log, not here.) **REQ IDs are stable identifiers: an ID absent from this document is a deferred requirement tracked in roadmap.md (RM-N).**

### v1 MVP (public beta launch)

**Launch strategy — concierge-first:** volunteer supply is the #1 launch gate; there is no organic browse first. Pre-recruit a ~20–30-volunteer bench, hand-match the first ~10–15 curated projects end-to-end, then open organic browse. v1 hooks: the supply-funnel metric, the aging nudge, and concierge-match tooling (→RM-49).

**Foundation:**
- REQ-001 — Auth: email + GitHub + Google.
- REQ-002 minimal — NGO trust via the audited vet action, shown as "Vetted by ai4good" (→RM-6).
- REQ-003 — Project Need intake.
- REQ-007 — Volunteer profile + concierge matching (enforce-match, one-action consent, match log).
- REQ-011 minimal — Public read-only newest-first listings (→RM-8, RM-21).

**Discovery & Publishing:**
- REQ-004 — Discovery Agent: free within the daily allowance; complexity tier only, no dollar estimate.
- REQ-005 — Projects public from intake; publishing opens matching; the Discovery screen is the only editor.
- REQ-023 — Founder background review of each project when it first goes public, with a no-authority AI advisory pass; the autonomous screener is deferred (→ RM-64).

**Funding & Money:**
- REQ-006 — Stripe top-up + credit ledger + match-to-fund, non-cash and no-cash-out; leftover auto-applies at checkouts; no donation flow; chargeback handling + first-fund caps (→RM-19); no refunds (→RM-7).
- No tips UI at completion (→RM-11).

**Project Execution:**
- REQ-008 — GitHub repo per project in the platform org; dev-internal issues only.
- REQ-010 — Project page + cadence stats + the credit and Lovable meters.
- REQ-021 — Lovable as the deliverable vehicle; the volunteer's Claude Code drives Lovable via its MCP; credit status via the monitoring account, manual fallback (→RM-27).
- REQ-024 — Lifecycle-independent blockers + requirement-anchored clarifications.
- REQ-025 minimal — Informal scope-addition protocol (→RM-10).
- REQ-026 — Task management via Linear.
- REQ-028 — ai4good Claude Code Skill: install, bootstrap, task binding, commands, conventions; the volunteer drives Lovable via its MCP (REQ-021).
- REQ-034 — Task-level attribution (→RM-39).

**Comms & Dashboards (minimal v1):**
- REQ-013 minimal — NGO dashboard: projects + credit + task progress + items needing action (→RM-42).
- REQ-014 minimal — Volunteer dashboard: projects + credit + completion-credit events (→RM-3).
- REQ-015 — Project comment thread (→RM-43).
- REQ-016 minimal — Event notifications, documented defaults (→RM-45).

**Completion:**
- REQ-012 — Volunteer marks done when all P0 requirements complete; access termination + provider-workspace archive + tree snapshot; no formal ceremony (checklist/sign-off/attribution/health deferred →RM-62).

Additional post-MVP items with no other v1-doc mention: →RM-50, RM-51, RM-52, RM-53, RM-54, RM-55, RM-56, RM-57, RM-59 (roadmap.md).

### Permanently out of scope (will not build)

A firm "no," to prevent re-litigation:
- Crypto, on-chain tokens, tradeable credit — Stripe-backed fiat only.
- Native mobile apps — web-responsive only.
- Closed-source/proprietary builds — all projects MIT-licensed by default.
- Service-level agreements / completion guarantees — contradicts the Platform Promise.
- Credit-spend insurance / refund-on-no-deliverable — spent tokens cannot be un-spent.
- Platform skim on volunteer tips — 0%.
- Hosted production environment for NGO-built tools — completion means NGO ownership.
- NGO-to-NGO tool-sharing marketplace — out of mission.
- Multi-tool credit metering — only Anthropic spend routes through project credit.
- Collection of volunteer prompt content — privacy posture.

### Open issues to resolve before public launch

Decisions/policies needing external (legal, accounting, business) input — not features:
1. Credit legal/tax characterization — DECIDED: prepaid, fully-consumable, non-cash-refundable service credit; a one-line counsel confirmation is still wanted.
2. Refund/donation/chargeback mechanics — dissolved: no refunds, no donation flow, chargeback-after-consumption handled (→RM-19).
3. Abandonment/rematch state machine — RESOLVED as REQ-027.
4. Sensitive-data vs open-source conflict — RESOLVED: public MIT only (→RM-2); Tier-2 fixtures-only; an acceptable-use document is still owed (ops work, not a launch blocker).
5. Admin staffing model at scale — OPEN: manual gates hold at pilot volume, not the year-1 target.
6. Anthropic commercial readiness — pilot on self-serve billing + default limits (→RM-60).
7. Deployment ownership at completion — DECIDED: Lovable hosts, the NGO owns the workspace (~$25/mo, disclosed) throughout; no live-deployment precondition and no 30-day-alive tracking in v1 (deferred →RM-62).
8. Entity type — DECIDED: nonprofit (fiscal sponsorship now, own 501(c)(3) later).
9. Counsel deliverables — pilot on the plain-language draft ToS, risk accepted (→RM-1).
10. Blended P&L + grant runway — a daily money dashboard suffices at pilot (→RM-61).

## Open Questions & Risks

### Open Questions

**Resolved / superseded (trail only):** Q1+Q8: moot — volunteer AI access is platform-managed, attributed per volunteer, and instantly revocable, with no external-provisioning dependency (RM-66). Q2: resolved; no product impact. Q5: the v1 reward is completion credit plus the "Shipped first tool" badge only (REQ-014); NGO tips at completion → v1.5; honoraria revisited only if Goal 2 underperforms. Q6: the pilot uses 10 free turns per enrolled project per UTC day, or 30 when vetted, across at most 20 NGOs with one sponsored project each. Free turns precede paid USD credit, including on funded projects (REQ-002/004/006). Vetting raises the daily grant from 10 to 30.

**Still open:**

- **Q3, NGO verification:** v1 is a vetted flag, shown as "Vetted by ai4good" and set after a manual check of the organisation's registration details. The v1.5 bar: `verified` needs a registration document, a public reference link, and manual admin review; `kyc_verified` adds tax-exempt documentation and an NGO-admin identity check (provider selected). Open: which jurisdictions' tax-exempt documents v1 accepts (US 501(c)(3), UK Charity Commission, EU equivalents).
- **Q4, skim rate:** flat 15% vs NGO-size-tiered vs sub-$200 waivers. Owner: business; due pre-public-launch; affects the revenue model.
- **Q7, platform-level Lovable usage visibility — resolved in v1; one vendor ask open:** the platform reads each workspace's credit status through its own read-only monitoring account (REQ-021), so visibility no longer depends on the volunteer's session. Still open with Lovable: a durable service-account / API-key and a member-management API — today the platform's read depends on an interactive sign-in and all workspace invites/removals are manual dashboard actions.

#### Open decisions register — founder calls still owed (none block the PRD-dissection pass; each blocks only the build item named)

- OD-1: reviewer identity + merge authority per project (coordinator / peer / agent-assisted human click; governance, not plumbing) → REQ-026 merge flow + reviewer role
- OD-2: NGO Status-Panel scope + workspace onboarding → REQ-010/013 panel
- OD-4: misuse-detection enforcement sensitivity → RM-66
- OD-5: deferred second spend-verification layer scope → v1.5
- OD-6: usage-metering operational home (deferred) → RM-66
- OD-7: PRD completion-gate threshold + scorer configuration (pilot-tuned) → REQ-036
- OD-8: retired — v1 background review has no autonomous screener (every project is founder-read once when it goes public, REQ-023); the threshold/model questions move to RM-64's activation gate

### Risks & Mitigation

Rows: risk (severity): mitigation → contingency.

- Volunteers exceed credit without enforcement (High): low-balance alerts, a hard zero cut-off, a transparent ledger → NGO top-up; the platform absorbs week-1 pilot overruns.
- AI consumes credit with no viable deliverable (High): the first-match disclaimer, a per-project credit cap bounding exposure, user-test checkpoints during builds, the Goal 4 target, and burn-per-deliverable on the NGO panel (REQ-034) → transparency + post-mortem; no refund; the completion record notes the outcome (REQ-012).
- Malicious NGO posts a commercial need (High): the founder vetting gate + founder background review of every project when its intake goes public (assisted by advisory findings) → return, decline, or break-glass hide; deactivate; policy documented. Accepted exposure: every NGO's intake — vetted or not — is public before review; personal data typed into an intake is public until hidden (the form warns); later edits and the Discovery document are not re-reviewed.
- Volunteers ghost mid-project (High): a 14-day inactivity reminder → 21-day auto-release → re-opened; the NGO can request re-match; responsiveness shown on the project page.
- Payment succeeds but credit is not added (High): tight-cadence reconciliation detects and auto-corrects to Stripe truth → undecidable cases surface to the founder (money dashboard + notification).
- Anthropic outage stops Discovery (High): a "service degraded" banner, queued intakes, a manual scope option → alternate provider post-v1.
- NGOs sign up but never fund (Medium): the free Discovery funnel; the $50 minimum at match-acceptance, not publish; abandonment detection → loosen if funnel-killing; unfunded projects tagged clearly.
- NGO expects an SLA / completion guarantee (Medium): the mandatory no-SLA acknowledgment at signup and every match acceptance; the Promise link per top-up → admin outreach; next-match priority.
- AI-code license/quality issues (Medium): MIT by default (Platform Promise); the first-match disclaimer carries the volunteer IP attestation (REQ-007, no v1 CLA); the NGO may open GitHub Issues on its repo post-completion (REQ-012); a remediation playbook is published.
- Regulators deem verification documents sensitive PII (Medium): restricted access; a DPA available → explicit consent + a data-minimization review.
- Credit-cost inflation, Anthropic price rises (Medium): the percentage skim scales; changes communicated to NGOs in advance → a monthly rate-card adjustment.
- Lovable security incident hits the integration (Medium): exposure bounded — ai4good's only seat is a read-only monitoring account (editor role, no billing or admin; build Tier-2 is fixtures-only) and volunteers use their own accounts → rotate volunteer and monitoring-account credentials; pause Lovable recommendations until remediation is confirmed; in-flight projects continue on the fallback build path (REQ-021).

---
