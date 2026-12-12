#### REQ-007: Volunteer Profile & Concierge Matching

Volunteers sign up with a mandatory GitHub link and build a profile. **v1 matching is concierge-only**; the first cohort is hand-matched (Goal 5 → RM-8). Project pages are public (Platform Promise §2); **volunteers mark interest in-product ("candidate for this project"), and the concierge matches from the interested pool at its own judgment — there is no candidacy window or matching deadline in v1; a project with no candidates stays open under Goal-5 aging.** The organic marketplace apply-flow is deferred (→ RM-8).

- Sign-up via GitHub, Google, or email; **a GitHub link is mandatory at signup — no unlinked volunteer accounts**; a linked account's public GitHub stats (top languages, repository count, contribution summary) populate the profile.
- Profile: skills, causes (optional, chosen from the system's existing emergent set — never typed or invented), availability (hours/week), optional bio.
- **Admin enforce-match (from the candidate pool):** binding; no NGO approve/decline. Two consent gates: (a) the volunteer reads the invitation, which shows the project's confirmed brief without Tier-2 data, and explicitly confirms, which fires the first-project disclaimer if unsigned — no repo/key/Linear access, reference files, coordinator identity, project messages or Tier-2 introduction before that disclaimer; the invitation has an answer-by date seven days after it is sent, after which it expires and the expiry is logged; a decline records one of a fixed set of reasons and an optional note of at most 300 characters (required when the reason is "something else"), seen only by the admin and never by the NGO; (b) the NGO acknowledges the match (fuel ≠ deliverable, no SLA, names the volunteer) at funding. Kickoff fires only on funding (match-to-fund); a consented match is kickoff-ready.
- **Pilot match gate [d111, founder 2026-12-11]:** while the lifecycle engine (REQ-005.5) stays parked, the pilot has no `open` state and no funding step. The founder may match a volunteer to a project once its Discovery brief is confirmed; the volunteer's consent assigns the project, and the PRD workspace (REQ-036) opens to that volunteer. The candidate pool, the NGO's funding acknowledgment and kickoff apply when the lifecycle engine returns.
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
- Code events feed cadence stats and task linkage from repo creation; on the DEV tree, a leaf flips done on its PR merge via the GitHub integration (vendor-native); NO GitHub event moves a PM item — PM In Progress comes only from the pull, PM Done only from verified completion, and every other PM transition only from authorized platform actions, never manual edits (REQ-026).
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

- The public projection comprises the expressly public surfaces of this page: project identity, the full requirement tree (Platform Promise §2), activity, the blocker signal, the Q&A log, reference-file metadata, fuel/Lovable status, cadence, and repo-derived signals — identical for every viewer. Role-gated communication content and action controls sit OUTSIDE this equality rule and follow their owning requirements: the comment thread (REQ-015, participants only), reference-file downloads (REQ-032), and the NGO project assistant (REQ-033) — an interactive bot interface surfaced **only to the project's NGO account**, never to the volunteer, platform visitors, or the public.
- The page identifies the project (title, NGO, status, assigned volunteer, repo URL with a plain-language empty state while setup pends, complexity tier, cause tags).
- **Private PRD workspace:** the assigned developer and NGO share the PRD, its topic progress, the main chat, a chat per topic, and the side chats of the questions posted to the NGO (REQ-036). There are no turns: the developer drives, and the NGO answers the questions posted to it. Only the developer closes the PRD, at any time; closing freezes it and opens UI Design. The NGO sees PRD progress without development board access. Follow `design/prd-ui-contract.md`.
- **Private Design workspace:** after PRD close, the assigned developer and NGO can review screen mockups through ai4good (REQ-036). This workspace includes actor-specific conversation controls and explicit NGO handoff. Only the developer can sign off a screen or open its generated UI development item in Build (REQ-026). Screen review status is authoring data, not development task status. Public and NGO task projections continue to exclude development board content. Follow `design/design-ui-contract.md` for the accepted interface.
- **Your workspaces (pilot):** the project's NGO admin and its assigned volunteer, and no one else, see a private panel on this page; the panel, the NGO's reminder to answer and the file Open buttons sit outside the identical public projection with two entries in order: the PRD workspace, then UI Design. Each entry states its stage in words and what happens next. While the PRD is open, the NGO sees how many of the developer's questions wait for its answer and how old the oldest is, with one control that leads straight to answering them, and the same for a screen question in UI Design; UI Design stays visible but locked, naming who opens it by closing the PRD. After the PRD is closed, UI Design comes first and the closed PRD stays readable. Before a volunteer is matched, the panel offers no workspace and says a volunteer starts it. A participant can preview the page exactly as anyone else sees it, without signing out. Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief; the requirement list, read from the closed PRD, appears once the PRD is closed; reference files name the organisation, never a person, as the uploader. Activity, the Q&A log, fuel and Lovable status, cadence and repo-derived signals join the page after the pilot; their clauses below stand.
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

#### REQ-011: Public Project Listings (v1 read-only; browse/sort/filter machinery v1.5)

v1 is a public, read-only listing of projects (newest-first), from intake submission onward, with exactly one volunteer action: marking interest ("candidate for this project"), which feeds the admin match log only. Matching is concierge (REQ-007); there is no NGO-facing apply queue, no filters/sort/scoring, and no NGO accept/decline (enforce-match). No algorithmic ranking or NGO-satisfaction weighting in v1.
- **Intake card** (from intake submission until the NGO publishes): title, problem description, urgency, NGO name, state "Intake", and posted date — the intake need as submitted, never the Discovery conversation, files, or edit activity. title, summary, complexity tier, needed skills, cause tags (zero to three, whatever Discovery generated; display only — no cause-based filter or sort exists in v1), NGO name, and posted date — static attributes only, with no live stats, no dollar figure, and no candidate/interest count (candidacies are admin-only).
- **In-progress showcase** (public): a project under build surfaces a live card modeled on a code-host's project view — requirement-tree progress, cadence (requirement progression + commit activity), the language/stack, time since last activity, the assigned contributor, and the blocker chip (noninteractive; count + `info / warning / blocking` severity only — REQ-024) — so the public sees what ai4good is building. The open-project card stays identity-only (no blocker signal, no liveness beyond the posted date). Browse/sort/filter machinery stays v1.5; **popularity metrics (stars/forks/watchers) are never shown**.
- (→ RM-8, RM-21, RM-24)

Dependencies: REQ-007.

---

#### REQ-012: Project Completion

A project completes when all top-priority PM requirements are done (REQ-026). Because Lovable is enforced and git-bound, the NGO already owns the live app and repo throughout — there is no delivery or transfer, and **no formal handoff ceremony in v1**: the completion checklist gate, sign-off/acceptance flow, guided-maintenance walkthrough, rejection loop, live-URL gate, and post-completion attribution + health are all deferred (→ RM-62).

- The volunteer marks the project done once all top-priority PM requirements are complete; open GitHub Issues never block it. A PM requirement reaches done only through verified completion — its linked dev work merged and its acceptance evidenced (REQ-026) — so every done requirement carries shipped code.
- On completion the project enters `completed`: leftover fuel is released to the NGO's general balance as non-cash credit (REQ-006); the volunteer's completion-credit event is recorded with a private confirmation (→ RM-3); all project virtual keys terminate and the project's provider workspace is archived (RM-66); Linear membership is removed and the final task history is preserved (REQ-026).
- **Offboarding is self-serve:** the NGO removes or downgrades the volunteer's repo and Lovable access whenever it chooses — the repo stays in the platform org with NGO admin, and MIT + two-way sync already make the code the NGO's to fork or export. In the Lovable workspace the NGO removes both the volunteer and ai4good's read-only monitoring account (REQ-021).
- The deliverable is a deployed, running tool the NGO owns and evolves via chat (Promise §10); the live URL is captured as project metadata (auto from Lovable), not gated.
- No tip flow in v1 (→ RM-11).

Dependencies: REQ-006, REQ-021, REQ-026.
