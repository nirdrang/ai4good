# ai4good — UI/UX Instructions for the Screen-Design Pass (v2)

> **PRD workspace update, 2026-09-21, revised 2026-10-14 from the approved screen design:** Follow [the PRD contract](prd-ui-contract.md) for the developer-driven main chat, topic chats, NGO questions answered in AI side chats, topic progress, USD usage, and Close PRD. There are no turns or handovers. Close PRD freezes the PRD and opens UI Design; the planning package is written, once for each set of signed-off versions, after UI Design. The approved canvas is in `design/canvas/prd-workspace/project/`. These private authoring phases preserve the public PM projection and project lifecycle states.

> **UI Design update, 2026-09-21, revised 2026-12-31 from the finished screen design (d132):** Follow [the UI Design contract](design-ui-contract.md) for screens, versions, NGO requests and questions, "Looks right", and the sign-off that starts the build. There are no turns or handovers. The canvas is in `design/canvas/ui-design/project/`.
> This private participant workspace supplements the public project page. The NGO never receives development board access.

> **Source of truth:** `.taskmaster/docs/prd-mvp.md` (v1 build spec, pure requirements).
> **Updated 2026-10-06 (d96):** nothing is gated by review — every project is public from intake submission as an intake card, and the founder reviews it once in the background; publishing opens matching and swaps the intake need for the Discovery document; the Discovery screen is the only editor of the Discovery document and freezes, read-only, when the volunteer starts PRD work. Rows 5, 8, 9, 16 and 25 and the lifecycle below follow d96. to the d74–d81 decisions: founder-decided triage
> (no auto-publish), break-glass = audited visibility switch, assistant window = first kickoff →
> terminal, participants-only comment thread + the two-layer public-page rule, status
> provenance (self-assign → In Progress, verified merge → Done), candidacy window removed (d68).
> **Updated 2026-07-20** to d82 — the two-tree task model: the NGO-facing panel renders the
> **PM requirement tree** only (In Progress from a pull, the volunteer's own or the coordinator's under that volunteer's push, Done from verified
> completion); the volunteer's dev tree never surfaces; burn attribution is **per requirement**
> — and to the d69 credit-stop mechanics (the platform monitor stops spending via provider key
> status; stop causes are ranked, so a top-up clears only the out-of-credit stop).
> **Updated 2026-07-24** to d86 — all NGO-facing communication (status-panel comments,
> clarifying questions, accepted scope-addition items) anchors at the **requirement** level or
> project level, never the dev tree; dev-tree detail may ride as free text in a question body
> but is never a structural anchor.
> **Updated 2026-07-31** to d89 — the Discovery fit decline is now DECLINE-THEN-REVIEW: it
> still lands immediately and reads as final (no waiting state, no SLA anywhere in the NGO's
> view), but every decline opens exactly one platform-admin review item (uphold / overturn),
> the decline is a durable record on the project (never chat-only), and an admin overturn is
> the lifecycle's ONLY reverse transition — it reopens the same Discovery conversation.
> Supersedes `design/design-brief.md` and `design/screen-inventory.md`
> (both predate the v1 scope freeze and describe screens that no longer exist — handoff
> ceremony, CR forms, marketplace filters, donation flow, Track tags, verification-doc upload).
> **How to use this doc:** design Batch 0 (system + shell + reusable components) first and get
> sign-off before any screen; then sketch batches in order. Mid-fidelity, real content from the
> PRD — no lorem ipsum. Grayscale + one accent is fine; the point is layout, hierarchy,
> components, and states. Every REQ-N reference points into prd-mvp.md.

## 1. What the product is (one paragraph)

ai4good is a **nonprofit-operated, open-source marketplace** connecting NGOs that need small
custom internal tools (intake forms, CRUD trackers, directories, dashboards) with **volunteer
AI-augmented developers**. NGOs fund **"credit"** — prepaid, non-cash, project-scoped credit that
pays for AI compute during the build. The volunteer builds the first version through Claude
Code orchestrating **Lovable**; the deliverable is a **deployed, running app the non-technical
NGO owns and keeps evolving itself via chat**. ai4good is a *coordination layer*, not a vendor
— it makes no delivery guarantee, and the UI must never imply one.

## 2. Personas (who the screens are for)

- **NGO admin — non-technical.** Program/ops staff at a small nonprofit. Single account does
  everything (funding, acknowledgments, scope edits, offboarding — REQ-001 single-seat).
  Anxious about cost and lock-in. Needs plain language, visible cost/risk, clear next actions.
  *Most screens must be legible to this person.*
- **Volunteer — AI-augmented developer.** Comfortable with GitHub, Claude Code, a terminal.
  One volunteer per project (REQ-001). Their real workbench is Claude Code + the ai4good Skill;
  the platform UI is their coordination surface (candidacies, consent, key, blockers, done).
  Tolerates density.
- **Platform admin / founder-concierge.** Internal operator: vetting, background publication review, match
  concierge, money oversight. Density and control over polish.
- **Logged-out visitor.** Project pages and listings are public (REQ-010/011) — the public sees
  what ai4good is building. Design public surfaces to read well with zero context.

## 3. Voice, tone & emotional target

- **"Coordination layer, not a vendor."** Warm, human, honest, civic — not corporate SaaS.
- **Radically transparent about money and risk.** Never hide that credit can be fully spent
  without a viable deliverable; never imply an SLA. Honesty is the trust mechanism.
- **Calm and low-anxiety.** A non-technical NGO is spending money on something it doesn't fully
  understand. Reduce dread: clear next actions, no jargon, visible safety rails.
- **Instructive, never accusatory.** Rejection/failure copy (key 401s, credit exhaustion, setup
  failures) tells the user what happened and what to do next — first-week errors are
  onboarding UX, not abuse (RM-66).
- **Declines are plain and kind.** Discovery declines a bad-fit need (needs ongoing developer
  maintenance, or a confidential codebase) with plain messaging explaining the limitation —
  no euphemism, no dead-end shame (REQ-004).
- Tone words: trustworthy, hopeful, grounded, generous, plainspoken. Avoid: hype, growth-hacky
  urgency, dark patterns, fake scarcity, celebration around spend.

## 4. Visual direction

**Discovery update, 2026-09-20:** [Discovery interface contract](discovery-ui-contract.md) governs screen 6.
Preserve the agreed conversation layout and use the current app font and shared tokens from `src/styles.css`.
For Discovery, these current system tokens supersede the earlier standalone palette below.
Change order 008 carries the screen revision and funding states.
Change order 012 (revision 12, approved for desktop 2026-09-29) carries the need brief, the one usage bar with no line beside Send, the Questions card, the file chat, and the single Finish review page.


- Civic-tech / human, not fintech-slick. Generous whitespace, large readable type, soft cards,
  rounded corners, gentle shadows. Money UI sober and exact.
- **Palette:** warm neutral base (off-white/stone), one hopeful primary accent (friendly
  teal/green for "go / funded / healthy"), plus semantic colors — amber = "action needed /
  warning", red = "blocked / error", muted = "waiting / deferred".
- **GitHub-style activity surfaces.** Project cards and the in-progress showcase are modeled on
  a code-host's project view (REQ-010/011): stack/language chips, time-since-last-activity,
  assigned contributor, license, progress — familiar developer-grade information design, but
  translated to plain language on NGO surfaces. **Never** show stars/forks/watchers.
- Accessibility is a v1 requirement, not a polish item: WCAG 2.1 AA, contrast ≥ 4.5:1, full
  keyboard navigation, visible focus states, labeled inputs (NFR). Design it in from the sketch.
- Responsive web (mobile / tablet / desktop); no native apps. English only at launch.

## 5. Tech mapping (so screens are buildable as designed)

- Stack: **TanStack Start (SSR) + Tailwind CSS + shadcn/ui** frontend (built via Lovable);
  Supabase backend via edge functions; Stripe Checkout for payments (redirect, not embedded).
- **Design with shadcn/ui primitives:** Card, Table, Tabs, Dialog/Sheet, Badge, Progress,
  Avatar, Button, Input/Textarea, Select, Toast, Alert, Tooltip, Accordion, Breadcrumb,
  DropdownMenu, Skeleton.
- Streaming AI chat (Discovery first token < 1.5s target) — design typing/streaming states.
  Marketplace pages target p95 < 500ms — design skeleton loading, not spinners-forever.

### 5.1 Test handles (ratified convention, 2026-07-24)

Source: `loop/bringup/testid-convention-draft.md`. Acceptance tests later drive the real
screens, and Lovable regenerates markup on every message — so tests bind to a stable attribute
contract rather than to classes, structure, or button text.

> **Test handles:** Every interactive control, state-bearing display, list, list item, and
> empty/error state gets **`data-testid`** in kebab-case requirement vocabulary
> (`credit-balance`, `requirement-item`), with **`data-testkey="<domain id>"`** on repeated items.
> Preserve existing handles verbatim on every regeneration; never rename on restyle; add handles
> to new elements per the grammar. Layout/visual names (`left-panel`, `card-2`) are forbidden.

- **Grammar:** `<surface>-<thing>[-<qualifier>]`, kebab-case, drawn from **requirement**
  vocabulary — never visual or layout vocabulary. Good: `credit-balance`, `requirement-list`,
  `blocker-raise-button`, `notif-item`. Forbidden: `left-panel`, `card-3`, `blue-button`.
- **Vocabulary follows d82/d86 like all other screen language.** On NGO and public surfaces the
  unit is the **requirement** — `requirement-list` / `requirement-item`, never `task-*`. The
  `task-*` family is legitimate **only** on the volunteer's own dev-tree surfaces, where dev
  tasks genuinely exist. A handle is a long-lived contract (renaming is a breaking change), so
  the two-tree vocabulary rule applies to handles at least as strictly as to visible copy.
- **What carries a handle** — exactly what a test observes, not every element:
  1. every interactive control an acceptance test exercises (buttons, inputs, state-changing
     links);
  2. every state-bearing display a test asserts on (credit gauge, status chip, runway figure,
     counters);
  3. every list plus its repeated item (`requirement-list` / `requirement-item`);
  4. every distinct empty / error / alert state (`credit-depleted-banner`, `requirements-empty`).
- **Repeated items** share one `data-testid` and carry `data-testkey="<domain id>"` for row
  identity (e.g. `data-testid="requirement-item" data-testkey="AI4PM-20"`). The key is a
  **domain id, never an array index**.
- **Uniqueness:** a singleton handle appears at most once **per real screen (route)**. Two
  screens may reuse a name only for the same requirement-level thing (credit balance on the
  project page and on the dashboard are both `credit-balance`).
- **Component reference sheets are exempt from uniqueness.** `tokens-and-badges`,
  `money-components`, `coordination-components`, and `app-shell` are catalogs: they render one
  component many times (nine lifecycle badges, five shell variants, several gauge states), so
  the same handle necessarily repeats. On a catalog sheet a handle documents the contract the
  component carries in real use; the once-per-screen rule binds routes, not catalogs.
- **Renaming is a breaking change** to the test contract. Never rename on restyle — only when
  the requirement's meaning changes, and then deliberately.
- **`data-screen-label` is unrelated** to this convention and is untouched by it.
- **Applies from ratification forward.** Screens drawn before 2026-07-24 carry no handles by
  design; they are retrofitted **per requirement at its wiring leaf**, when a wired test first
  needs them — never as one sweeping pass.

## 6. Global app shell (consistent everywhere)

- **Top bar:** ai4good wordmark (home) · context breadcrumb · notifications bell (REQ-016) ·
  account menu (role-aware).
- **Role-aware primary nav** (starting hypothesis — refine in Batch 0):
  - NGO: Dashboard · My Projects · Post a need · Credit & funding · Help
  - Volunteer: Dashboard · Open projects · My projects · Profile · Help. The volunteer home design (2026-12-11) uses two items, Your work and Your profile, with the Account menu; open projects and help join when their screens exist.
  - Admin: Concierge (matching + vetting) · Review queue · Money · Ops
- **"Action needed" rail** — a recurring panel surfacing the user's next required action (fund
  a match, answer a clarification, resolve a blocker, top up credit, complete Lovable setup).
  A signature pattern: design it once, reuse on both dashboards and the project page.
- Global patterns to define once: empty states, error states, loading skeletons, toast,
  degraded-service banner (see §13).

**Process bar, clarified 2026-09-21:** the shared project workspace owns the compact view of the process Kanban.
It shows Intake, Discovery, Volunteer match, PRD, UI Design, Build plan, Build, and Handoff, with the current stage identified (revised 2026-10-14 by the PRD workspace screen design).
It can appear above a stage screen, including Discovery, without becoming part of that screen's scope.
The bar displays workflow state. Gate actions retain their existing authorization and approval rules.
Assess the bar separately. A Discovery screen does not need to contain the other stages or publishing screens.
These process labels do not add lifecycle states.
After Discovery confirmation, offer Find a volunteer, which publishes the project (vetted NGOs only). Highlight Volunteer match once the brief is published (revised 2026-12-31).
Volunteer consent and funding kickoff precede PRD work. The NGO can keep editing the Discovery document in the Discovery screen until the volunteer starts PRD work; then it freezes and the screen is read-only.

## 7. Reusable components (design once in Batch 0, reuse verbatim)

1. **Lifecycle status badge** — one chip per project state; exactly **9 states** (§9). There is
   no `paused` and no handoff state — never design pause/resume or handoff affordances.
2. **Credit gauge / balance chip** — project credit in real dollars-and-cents, burn rate, runway;
   the live gauge is the platform monitor's minute-cadence read of the provider's usage
   reporting (billed cost is the final record — REQ-006, RM-66). Threshold states: 20% = NGO
   top-up warning · 5% = volunteer warned · at the stop the platform has the provider reject
   further requests — composer/build blocked with the cause stated + top-up CTA; the depleted
   blocker is a status mirror of the provider-side stop, never its own enforcement (d67/d69).
   Top-up restores service automatically — no "reactivation" step to show. **Stop causes are
   ranked (d69):** a top-up clears only the out-of-credit stop — a chargeback/enforcement stop
   renders its own distinct blocked state that a top-up never clears.
3. **Lovable credit chip** — the second purse. Every funding surface shows **both meters
   distinctly** (project credit = Anthropic build compute vs Lovable credits = NGO-paid app layer,
   REQ-010/021); they are never conflated, never summed. States: setup-pending → connected →
   low → exhausted (with a direct route to Lovable top-up).
4. **Discovery usage gauge** — show only the current gate gauge, daily free turns left of the grant, paid USD, and the next reply mode.
   Free turns have no dollar conversion. The enrolled project has 10 daily turns, or 30 when vetted.
   Use green below 80% consumed, yellow from 80% through 95%, and red above 95%.
   Follow [the Discovery contract](discovery-ui-contract.md) for question flow, counters, states, carryover, and shared app styling.
   **PRD funds gauge (d99):** the PRD workspace has its own gauge for this phase's USD. It writes available and pending funds as text. The bar shows settled spend, with pending spend as a hatched part. The color band uses settled spend only, with the same 80% and 95% boundaries. There are no free turns in the PRD. See [the PRD contract](prd-ui-contract.md), section "Effort and USD usage".
5. **PM requirement tree panel** — the plain-language requirement view renders the **PM tree only**
   (d82, REQ-026): requirement-level items deduced from the scope doc, seeded at kickoff
   (including the "Author the project PRD" bootstrap item, REQ-036), with status per item,
   current work highlighted, and percent complete = done top-priority requirements / all
   top-priority requirements. The volunteer's fine-grained dev tree never appears to the NGO or public.
   The developer can view UI items created by Design sign-off in the private Build workspace.
   The PM panel remains read-only for the NGO; **status is
   never editable by anyone in the UI** (In Progress comes only from a pull: the volunteer's explicit
   pull, or the coordinator's under that volunteer's push; Done only from verified completion — the requirement's linked dev work merged and its
   acceptance evidenced). Includes the requirement-anchored NGO comment affordance (REQ-015, d86).
6. **Burn-per-requirement rows** — token consumption per PM requirement, the same items the
   NGO tracks (d82, REQ-034: the recorded granularity IS the displayed granularity — nothing
   finer exists). **Token-denominated** (attribution is tokens; money is a separate meter —
   never mix units in one figure). `exploration`, `onboarding`, `unattributed`, and the
   NGO-facing categories (Discovery, assistant) render as first-class honest rows, never as
   errors; totals always reconcile to visible lines.
7. **Blocker badge + card** — orthogonal to lifecycle status (REQ-024). Types: clarifying
   question, awaiting NGO review, external dependency, GitHub collaborator needed, Lovable
   setup pending, project credit top-up needed, Lovable credits. Severity + 48h reminder / 7d escalation
   aging; auto-raised types keep one instance that upgrades in place. Visible wherever the
   project is listed.
8. **Acknowledgment modal** — hard, checkbox-gated, warm-but-unmissable. Distinct variants
   (§8, never reused): NGO signup ToS+Promise · first per-project funding (names project +
   cap) · per-match acknowledgment (names the volunteer) · volunteer first-consent disclaimer ·
   Tier-2 fixtures-only acknowledgment. Captures the acting person's name, title, and
   authority attestation on NGO money/consent gates (REQ-001).
9. **Virtual-key reveal card** — shows the volunteer's per-project gateway key **once** (copy
   button + "I've stored it" confirm) with the env-var setup snippet; live key-state chip;
   instant-replacement flow on revocation (RM-66).
10. **Comment thread** — chronological plain-text stream, auto-linked URLs, **no markdown, no
    attachments, no @-mentions, no threading** (REQ-015). **Participants-only, read AND post
    (d80):** the project's NGO account, the currently assigned volunteer, and the platform
    admin only while escalated — the thread never renders for logged-out visitors or unrelated
    accounts; role changes update access automatically. Posting notifies the other party.
    After completion/cancellation: participants keep the history, posting is frozen. System
    events never appear here.
11. **Project card, two variants** (REQ-011): **open-project card** (title, summary, complexity
    tier, needed skills, cause tags, NGO name, posted date — static, no live stats, no dollar
    figure, **no candidate/interest count**) and **in-progress showcase card** (live,
    code-host style: requirement progress, cadence, stack, time since last activity, contributor).
12. **Q&A / clarifications log** — lifetime record of resolved clarifying questions (who asked,
    who answered, when); unresolved ones clearly flagged (REQ-010/024).
13. **Notification patterns** — in-app inbox item (low-tone vs escalation tier) + email
    template for critical events (money, deadlines, blockers, completion, decisions).

## 8. Money rules that shape UI (get these exactly right)

- **Credit is non-cash, project-scoped, fully consumable.** No cash-out, no withdrawal, no
  refunds — never design a money-out affordance. A wronged NGO is made whole in credit.
- **Gross display:** a $100 top-up shows $100 of credit. The platform share (15%) is recognized
  at consumption, never at top-up — no fee line on the checkout.
- **No donation flow.** Leftover credit at completion/cancellation releases to the NGO **general
  balance**: non-cash redeployable credit, no expiry, never silently removed; it **auto-applies
  at any funding checkout** and can satisfy the $50 minimum (remainder on card).
- **Two funding moments** (REQ-006): mid-Discovery ("keep going now" when free credits run
  out) and match funding (the default). Same checkout. Funding buys continuation, **not
  speed** — copy says "keep going now," never "go faster."
- **Match-to-fund:** consent ≠ kickoff. After volunteer consent the NGO has **7 calendar days**
  to fund ≥ $50; the acknowledgment gate (naming the volunteer, credit ≠ deliverable, no SLA,
  data tier, "your chosen amount is your maximum exposure") **precedes** the funding CTA.
- **The NGO picks its own amount** — no prefilled estimate, no suggested dollar figure; the
  complexity tier is context only, with start-small / top-up-stepwise guidance. **First-fund
  cap** (default $200/project) for NGOs with no completed history — shown plainly, not as a
  punishment.
- **Free Discovery turns:** one completed reply consumes one turn. Each enrolled project receives 10 daily turns, or 30 when vetted.
  The first cohort has 20 NGOs and one sponsored project per NGO. Vetting raises the daily grant from 10 to 30.
  Use free capacity first, including on funded projects. After the daily cap, use paid USD credit.
  Show **Buy credit** and the next UTC reset time when blocked.
  Paid receipts show API-priced usage and the existing 15% fee separately, with fractional cents where needed.
  Checkout still credits the full gross amount and uses the existing $50 minimum.
  Upload, reading, manual editing, and NGO review or approval consume no turns.
- **Honest cost line near every spend:** credit powers AI work, is not cash-refundable, and
  unused credit stays available for the NGO's projects. Later top-ups carry a passive Promise
  link only — no repeated hard modals.
- **Ledger view:** every project shows purchases, consumption, and balance in real time;
  EU/UK NGOs get VAT invoices; failed payments get clear feedback.
- **Chargeback freeze:** a disputed NGO is frozen (no funding, no matching) with the project's
  AI access cut — design the frozen-account and frozen-project states (admin-visible reason;
  NGO sees a plain "account under review" with support contact).

## 9. Lifecycle: exactly 9 states (drive every status chip and available action)

`draft → discovery_in_progress → scoped → open → matched_pending_fuel → in_progress
→ completed`, plus `cancelled` (terminal). (REQ-005.5)

- **No `paused` state** — never design pause/resume. Unpublish is `open → scoped`.
- **No handoff states** — `completed` replaces them. Completion = all top-priority PM
  requirements done (each through verified completion); the NGO already owns the live app and
  repo throughout, so there is **no delivery ceremony, no sign-off screen, no
  acceptance/rejection loop** (REQ-012).
- Abandonment/rematch is a transition (`in_progress → open`), not a state: ex-volunteer access
  revoked, credit **stays on the project**, project re-opens with rematch priority (REQ-027).
- **Fit decline is a transition to `cancelled`, not a state (d89):** the declined project
  stays visible in the NGO's complete project list, carrying its durable decline record
  (cause, date, reshaping suggestion). Its public project page says only "Not going ahead"
  and drops the later steps; the NGO's note there points to the reason (d129). The **only reverse transition in the table**: the
  platform admin, disposing the decline's review item as OVERTURNED, reopens Discovery —
  same conversation, NGO notified. Human-chosen cancellations (the NGO's own, the background-review
  decline) remain irreversibly terminal. Credit released to the general balance at decline
  does not return on reopen — the reopened Discovery runs on free daily credits.
- Each screen reflects state: a project in `open` shows "mark interest" (volunteer view); in
  `matched_pending_fuel` shows the funding gate + countdown; in `in_progress` shows the live
  build surfaces; in `completed` everything goes read-only with offboarding prompts.
- Match records have their own mini-lifecycle (invited / consented / declined / expired /
  released) — admin-facing in the match log.

## 10. Hard "never show" list (PRD-enforced negatives)

Never design any of the following into any screen:

- Pause/resume, handoff/delivery ceremony, acceptance sign-off, star or numeric ratings,
  NGO-satisfaction scores (volunteers never see them), tips (v1).
- Stars/forks/watchers or any popularity metric; applicant queues, apply buttons, NGO
  approve/decline on matches (matching is concierge enforce-match); candidate/interest counts
  on public cards (candidacies are admin-only, invisible to the NGO).
- Dollar estimates in Discovery output or the scope doc (complexity tier only); a $ sign on
  Discovery credits; a fee/skim line at checkout; withdraw/cash-out/donate affordances.
- GitHub issue lists, PR lists, raw commit logs, or git jargon on the project page or any NGO
  surface (the repo link is the only GitHub touchpoint); Linear branding or seats for NGOs —
  the requirement panel is their only window.
- Editable requirement status anywhere (In Progress only from a pull, the volunteer's own or the coordinator's under that volunteer's push, Done only
  from verified completion; violations auto-revert) — and **never any dev-tree content** on an
  NGO or public surface (d82).
- A "verified" public claim — the v1 flag may render only as **"Vetted by ai4good"** (REQ-002; d109, before it "founder-vetted").
- The word "fuel" or a fuel icon. The money a project spends on AI work is "project credit" (d120).

## 11. Screen inventory (design in batch order)

### Batch 0 — design system + shell (sign-off before any screen)
Style frame (tokens, type scale, spacing, radius, elevation, semantic colors, button/badge/
input variants, focus states) · app shell + role-aware nav · "Action needed" rail ·
empty/loading/error/toast patterns · all §7 components rendered once, including all 9
lifecycle badges.

### Batch 1 — Public & onboarding
| # | Screen | Purpose & key elements | States | REQ |
|---|--------|------------------------|--------|-----|
| 1 | Marketing landing + waitlist | Explain the model honestly (coordination layer, credit, open source); dual CTAs (NGO / volunteer); allow-list beta → waitlist form | open-beta / waitlist | Promise |
| 2 | Sign up / log in | Email+password, GitHub, Google. **Volunteer signup requires GitHub link** (imports stats). NGO signup fires the full ToS+Promise acknowledgment (gates project creation; captures name/title/authority). The approved canvas copy is `design/canvas/sign-in/project/` (screen design 2026-11-27: account type first, confirm the email before sign-in, one finish step per account type, Finish later). | error, loading, awaiting-email-confirm | REQ-001/007 |
| 3 | NGO org profile | Name, mission, country, website, logo. Vetting status display: unverified (10 credits/day, can't publish) vs **Vetted by ai4good** (30/day, can publish+fund). No self-serve doc upload — vetting happens in concierge onboarding. **Screen design 2026-11-28 (d108):** sign-up names the organisation; the first sign-in opens this page to finish the profile (mission and country required, website and logo optional, logo PNG/JPEG/WebP of any size since d109, initials without one); the page says the profile shows beside each posted project and the admin's own name and email stay private; later sign-ins open Your projects with the organisation card, its vetting state and the projects by stage. **Change 2026-12-04 (d109, change order 019):** the vetted label is "Vetted by ai4good"; vetting is a check of the organisation's registration details by the ai4good team, not a call (the not-vetted line says "ai4good checks your organisation's registration details"); the logo has no size limit: PNG/JPEG/WebP of any size, shrunk on the device to at most 512 px on its longest side and stored as PNG or WebP under 2 MB, and the hint reads "PNG, JPEG or WebP, any size" | unverified / vetted | REQ-002 |
| 4 | Volunteer profile | GitHub-imported stats (languages, repos, contributions), skills, causes, availability h/week, optional bio | import loading | REQ-007 |

### Batch 2 — NGO: need → Discovery → publish
| # | Screen | Purpose & key elements | States | REQ |
|---|--------|------------------------|--------|-----|
| 5 | Project intake | Title, problem description, urgency (no cause tags at intake); no file upload (d101); **drafts persist automatically** (no save button). **On submit the title and description are public (d96):** the form says so before submit and asks for no names, health, or other personal details of beneficiaries. **Screen design 2026-11-27 (d106):** Your projects lists the projects and the one draft (Continue, Discard with confirmation); the admin checks the exact public card before posting and ticks a confirmation; an email address, phone number or street address blocks posting, a name only warns; posting opens the Discovery chat; a member without the admin role sees who the admin is. Canvas copy in design/canvas/project-intake/ | empty / draft saving and saved / field errors / contact details blocked / name warning / posting / posted / member without admin role / signed out | REQ-003 |
| 6 | **Discovery chat** | NGO and AI question workspace with live brief. Reuse intake facts; order dependent questions; support suggested, custom, and uncertain answers. Show only the Discovery gauge, daily turns left of the grant, paid USD, and Free/Paid before Send. Inherit the app font and src/styles.css tokens. NGO confirms the current brief. Revision 5 usability rules: a compact progress strip keeps Finish Discovery on screen; one finish action; each AI reply lists the brief topics it added; labeled Edit buttons; the brief before the usage card; one plain cost sentence first in the usage card; credit left and low-credit warning beside Send in paid mode; Buy credit only after free replies are used, with its $50 minimum. Revisions 7 to 9: independent questions together by default; a suggested approach on each question; guidance on uncertain answers; "Send paid reply" in paid mode; "More credit needed to reply" when credit cannot cover the hold; expandable brief sections and a whole-brief view with Back to chat; no opening View brief shortcut. Revision 10: Finish Discovery is always active; review lists missing critical information; the NGO can acknowledge the gaps and finish anyway; accepted gaps stay in the brief and coverage stays accurate. See discovery-ui-contract.md (section "Usability rules from the NGO critique") and change orders 008, 009, 010, and 011 | free; paid; daily cap; no credit; pending usage; streaming; retry; edited answer needs review; brief ready; approved; existing decline and admin-overturn states | REQ-004/002/005.5/006 |
| 7 | Reference files | Upload mid-Discovery or from the project page (pre-completion); never at intake (d101). PDF and images (PNG, JPEG, GIF, WebP) only at this stage; another type gets an upload error that names them (d105). List with name/type/uploader/description; data-responsibility disclosure ("redacted/sample data only — ai4good and the volunteer will see these"); downloads restricted to NGO/volunteer/admin | default disclosure / **Tier-2 hard fixtures-only acknowledgment** / upload error | REQ-032 |
| 8 | Discovery document (no separate editor) | **Retired as a separate screen (d94, d96).** The NGO reviews and edits the Discovery document only in the Discovery screen (`design/discovery-ui-contract.md`); the technical scope is in the PRD workspace. Editable from `scoped` until the volunteer starts PRD work; then frozen as the PRD source and read-only | read-only after consent | REQ-004/005 |
| 9 | Publish → open | Publish CTA (vetted only; unvetted see "get vetted to publish"). **Publishing is never gated (d96):** the project, public since intake, becomes open for matching at once and its card shows the Discovery document — no "under review" state. The founder's background review may later return it to scoped with a reason note (edit in Discovery + republish, open again at once) or terminally decline it | unvetted-blocked / open / returned-to-scoped / terminally-declined | REQ-005/023 |

### Batch 3 — NGO: dashboard, fund, run, complete
| # | Screen | Purpose & key elements | States | REQ |
|---|--------|------------------------|--------|-----|
| 10 | **NGO dashboard** | Per project: status badge, % complete (done top-priority PM requirements / all — d82), credit chip, Lovable chip, volunteer, cadence signals (last work-item state change, requirements done/total, current requirement, oldest wait and on whom — d118). Cross-project credit summary; **general balance** as redeployable credit; action-needed rail (blockers by severity/age, scope-addition discussions, funding deadlines); a fit-declined project remains in the complete list with its decline record (cause, date, reshaping suggestion — d89) | empty (no projects) | REQ-013 |
| 11 | **Funding screen** | Ack gate naming the volunteer **before** the CTA → amount input (no prefill, $50 min, first-fund cap notice, tier as context, start-small copy) → Stripe redirect. General balance auto-applies. 7-day countdown; no-refund disclosure; Lovable setup reminder when recommended | first-fund ack / repeat top-up (passive Promise link) / deadline reminder / **expired** (project → open, restart CTA) / payment failed | REQ-006 |
| 11a | **NGO credit in Settings** (pilot, d122) | Settings shows credit first: donated credit not yet given to a project, bought credit (read-only), and each posted project with what it has left. Tap a project for its credit page: Add or Move back, amount with quick amounts, both amounts after the move, then one button. No second confirmation. Canvas copy: `design/canvas/ngo-credit/` | no donated credit left / no credit from ai4good yet / amounts changed meanwhile / credit held by an open reply / nothing to move back / move running / move failed / no posted project / deleted project with credit left: marked in the list, Move back only (d127) / draft named, cannot open | REQ-006 |
| 12 | Lovable setup checklist | Who-acts-next stepper. NGO: create workspace, fund it, set volunteer credit cap, invite volunteer (build-only) + ai4good monitoring account. Gate: both memberships validated. Volunteer: provision project, DB, GitHub sync, inject conventions. Platform: validate repo → flip public → notify both. Validated paste-back for transferred info | pending per step / validation failed (specific fix shown) / stalled → blocker | REQ-021 |
| 13 | **Project page** (the flagship screen — public; **two-layer rule, d80:** the public STATUS PROJECTION is identical for every viewer, while three role-gated elements render only for their roles — the participants-only thread, reference-file downloads, the NGO assistant) | Projection: identity (title, NGO, status, volunteer, repo link **with plain-language empty state**, tier, causes) · **PM requirement tree = primary content** (never dev-tree content — d82) + current work + progress · PRD-phase status (the bootstrap item on the PM tree + score state, REQ-036) · plain-language activity feed (task titles, never commit jargon) · credit gauge (provider truth) + Lovable chip side by side · burn-per-requirement (tokens) · blockers · Q&A log · reference-file METADATA · cadence + code-host-style signals (stack, last activity, contributor, license). Role-gated: comment thread (participants) · file downloads (NGO/volunteer/admin) · **NGO-only** assistant entry point · **Pilot design 2026-12-11 (d112):** the NGO admin and the assigned volunteer see a private "Your workspaces" panel (PRD workspace, then UI Design locked until the PRD closes; the NGO sees waiting questions with the oldest one's age and "Answer Maya's 2 questions"), "See what anyone sees" previews the public page, stage steps for every viewer, requirement list after PRD close, uploader named as the organisation; canvas copy `design/canvas/project-page/` | per lifecycle state; blocked; credit-low; PRD-phase vs build-phase; **fit-declined** (cancelled, showing the durable decline record: cause, date, reshaping suggestion — d89); hidden (break-glass — page publicly unreachable) | REQ-010 |
| 14 | NGO project assistant | Chat reframed at **first kickoff** (d78 — NOT at funding: a funded project pre-kickoff still shows Discovery): read-only project Q&A (status, blockers explained, progress, runway). Available first kickoff → terminal — stays through abandonment/rematch windows; the bot interface ends at completed/cancelled while the static page surfaces remain. Per-turn credit cost + credit visible. **Only the project's NGO account ever sees it** (not the volunteer, not admins, not visitors). Scope asks → explains the informal protocol + pre-fills a draft comment the NGO posts | pre-kickoff (Discovery only) / active / **credit-zero** (composer disabled, top-up CTA) / terminal (bot gone) | REQ-033 |
| 15 | Completion & offboarding (NGO) | `completed` notice: leftover credit → general balance (shown). Offboarding prompts with confirm: remove volunteer + ai4good monitoring account from Lovable workspace; choose whether dev keeps read-only repo access. Everything else goes read-only | prompts pending / done | REQ-012 |

### Batch 4 — Volunteer: browse → candidacy → build → done
| # | Screen | Purpose & key elements | States | REQ |
|---|--------|------------------------|--------|-----|
| 16 | **Public listings** | Newest-first, read-only (no filters/sort in v1). Intake cards from submission, vetted or not (title, need, urgency, NGO, state "Intake", posted date; no files, no edit signal) (d96) + open-project cards (static) + in-progress showcase cards (live, code-host style). One action: **"mark interest"** (candidate for this project) — feeds the admin match log only | empty; logged-out (no action button) | REQ-011 |
| 17 | Match consent | Canvas: `design/canvas/volunteer-invitation/` (d113). Invitation (from concierge match) shows the confirmed brief without Tier-2 data and an answer-by date (7 days, then it expires) → one-action consent. First consent fires the combined account-held disclaimer (coordination layer, open-source MIT, per-project key, Tier-2 fixtures-only + confidentiality, deactivation risk) as a tick-box dialog **before any project access, reference files, coordinator name or messages**; a material text change shows what changed and asks again. Decline takes one of four reasons and an optional note (needed for "something else"), seen only by the admin. Consent ≠ kickoff — "waiting for NGO funding" (the pilot, paid by the platform, starts the project at once: "Accepted · writing the requirements (PRD)") | disclaimer unsigned / already-signed / changed / consented-awaiting-funding / consented (pilot) / declined / expired | REQ-007 |
| 28 | **PRD workspace** (private: the assigned developer and the NGO; d97, d99) | The developer drives the PRD with the AI after kickoff; there are no turns. Main chat, a chat per PRD section, and the PRD panel with section states, progress, the "Still open" list, the completion-check score line, Close PRD, and the PRD funds gauge. Only the developer posts questions to the NGO; the NGO answers each in a side chat with the AI. Every chat queues messages sent while the AI answers. Close PRD freezes the revision and opens UI Design. Approved canvas: `design/canvas/prd-workspace/`. Contract: `design/prd-ui-contract.md` | Dev and NGO views; AI answering (queue); funds short; check gaps (Close anyway / Keep working); closed (read-only banner for both); phone with three tabs | REQ-036 |
| 30 | **UI Design** (private: the assigned volunteer and the NGO, on phone and desktop; d132) | Canvas: `design/canvas/ui-design/`. The app's screens from the closed PRD, each in a preview that a person can try. The volunteer changes a screen with the AI, confirms drafts, and decides NGO requests; the NGO tries it, asks for changes, answers questions, and says "Looks right"; sign-off locks the version, updates the board item, and starts the build. Contract: `design/design-ui-contract.md` | First drafts being drawn, one failed; draft with Before; old version; question open; request waiting; ready for sign-off; board not answering; no credit; reopened; all signed off with the planning package | REQ-036 |
| 29 | **Project coordinator** (private: the assigned volunteer on desktop and phone, the NGO on a phone; d119, d124) | Canvas: `design/canvas/coordinator/`. The project chat with the coordinator is home, with a catch-up and "What I did on your boards", a Tonight list, and a Push on or paused pill. A Project chat or Threads switch; Threads grouped by state with search; a thread page with step badges, confirm-before-stop and confirm-before-merge. Questions, Memory (facts, rules in the volunteer's words, how much to do without asking) and Credits (one project-wide bar, no amounts). The NGO gets questions and updates, the chat, invited discussions, and "Your app so far" against a fixed 100%. | Push on, paused; thread working, waiting on you, waiting on the NGO, ready for review, paused, stopped, done; credits green, yellow, red | 026 |
| 30 | **NGO trial** (private: the NGO on a phone; d128, d130) | Canvas: `design/canvas/ngo-trial/`. Part of the NGO's coordinator home while the build stage is NGO trial: "Try your app", the parts built and not yet built, "This doesn't work" (a report naming one part or something else, what happened, and whether the team can keep trying; "can't keep trying" sends the app back to building with the report as its note) and "This works for us" (recorded with its time, lists the reports still open, moves no stage). The NGO's reports with their state; a fixed report offers "Try your app", "It works now" (with Undo) and "Still not working". "Your app so far" (row 29) keeps its measures and adds the four build stages and each part's trial state. | Building; NGO trial; sent back; said it works; report sent, being fixed, fixed, still not working, works now, not changed | 026, 005.5 |
| 18 | **Volunteer dashboard** | Current projects (status, credit, Lovable status, in-progress tasks, unresolved blockers/clarifications), open candidacies, GitHub handle, **virtual-key reveal card** (show-once at kickoff; replacement flow), completion-credit events + "Shipped first tool" badge (private — no public profile in v1). The canvas copy of the first screen, the volunteer home (ready for founder review), is `design/canvas/volunteer-home/project/` (screen design 2026-12-11: open invitation card with answer-by date leading to the invitation page; the assigned project's step, PRD then UI Design, with UI Design locked until the PRD is closed; NGO question counts with the oldest waiting question; the private profile shown and edited here, edits never discarded without asking; project credit, Lovable credit, completion credit and the key reveal join later) | empty / invited / PRD / UI Design / profile edit | REQ-014, REQ-007, RM-66 |
| 19 | Volunteer actions on the project page | Same public page (no separate dev view) + role-gated actions: raise blocker (type, severity, title, body + **never-paste-real-data warning**), raise a requirement-anchored or project-level clarifying question, reply to thread, view reference files | — | REQ-010/024 |
| 20 | Mark done / completion readiness | Readiness check (all top-priority PM requirements Done through verified completion — dev work merged + acceptance evidenced, repo URL recorded, README/runbook, work pushed) → mark done → private "credit earned" confirmation. Disabled with named gaps while incomplete | blocked-incomplete / done | REQ-012/028 |

### Batch 5 — Comms & in-project flows
| # | Screen | Purpose & key elements | States | REQ |
|---|--------|------------------------|--------|-----|
| 21 | Comment thread (full view) | Plain-text chronological stream (§7.10 — **participants-only read+post, d80**; never rendered to visitors/unrelated accounts). Requirement-anchored NGO comments on queued/in-progress requirements only (from the requirement panel → relayed onto that requirement's PM-tree item; reply returns to thread). Scope-addition discussions live here: guidance copy (additions consume existing credit, may extend timeline, volunteer-optional; **one active discussion at a time**) | empty / one-discussion-active / read-only post-terminal (participants keep history) | REQ-015/025 |
| 22 | Notifications center | In-app inbox; read/unread; low-tone vs escalation tier; email mirrors critical events (money, deadlines, blockers, completion, decisions). Taxonomy in REQ-016; d89 adds three rows: **fit declined → NGO** (email + in-app; cause, reshaping suggestion, oversight sentence) · **fit-decline review → platform admin** (email + in-app; opens the ops item) · **decline overturned → NGO** (email + in-app; Discovery reopened). An UPHELD disposition sends the NGO nothing — the decline already stands | empty | REQ-016 |
| 23 | Blocker detail | Card + Q&A + project-thread link; severity; 48h reminder / 7d admin-escalation aging shown; resolution requires a note; auto-raised types upgrade in place | escalated (7d) / resolved | REQ-024 |

### Batch 6 — Platform admin / founder (density over polish)
| # | Screen | Purpose & key elements | States | REQ |
|---|--------|------------------------|--------|-----|
| 24 | Concierge console | Candidate pools per project (**no candidacy window / no countdown — d68 removed it**; the concierge matches from the pool at their own judgment); create enforce-match (binding, no NGO approval); **match log** (candidacy/invite/consent/decline/expiry/release, timestamps, reasons); unmatched-aging queue (7d); audited **vet/unvet action** (legal name, public reference link, contact name+title+attestation, evidence type, note) | — | REQ-007/002 |
| 25 | Founder review queue (background, d96) | **Every project lands here once, when its intake card first goes public** — the queue never holds a project; Discovery, publishing, edits and republishes add no item. Per item: the no-authority ADVISORY panel on the public intake (versioned per-check evidence across five dimensions, including personal data in the public text; deliberately NO recommendation; advisory outage never blocks deciding). Three decision actions: keep (no change, no notice) / return-to-scoped (only an `open` project before volunteer consent; reason note to NGO) / terminal decline (any pre-completion state) — each recorded with per-check dispositions, policy + advisory versions, and an override-rationale field (the RM-64 calibration dataset). Item age exposed; during founder absence items wait and projects stay listed (accepted). **Break-glass** = the d75/d79 visibility switch: one audited, reversible, founder-only action hiding listing + showcase + page + repo — never a lifecycle change; un-hide is the same action in reverse; it covers problems found after consent | aging item / advisory-unavailable / hidden-project | REQ-023/031 |
| 26 | Money dashboard (the one v1 dashboard) | Funding, consumption, platform share, reconciliation status, chargebacks; auto-corrections visible (never approved — visibility only); **undecidable drift** surfaced for human attention; founder-read daily | drift-flagged | REQ-030 |
| 27 | Ops items | Work items vs service targets (vetting batch, provisioning failures, chargeback reviews, incidents); **fit-decline review items are a NEW KIND (d89) — a machine decision awaiting a human, not an incident; read differently from incidents. Each shows the project, the decline cause, and the full Discovery conversation, with exactly two dispositions: uphold (item closes quietly; project stays cancelled; no NGO notification) / overturn (the ONLY door back from cancelled — reopens Discovery + notifies the NGO; give the action that weight). Dispositions are recorded — the decline evaluator's calibration dataset**; admin actions: per-NGO Discovery kill switch, account deactivation (AUP), contact-transfer/recovery. (Break-glass hide/un-hide lives on screen 25 — one audited visibility switch, not a repo-only action) | — | REQ-006/030/031 |

## 12. Designer's working notes

- Draw the **default** for every screen; add listed states for the high-traffic ones
  (Discovery chat, both dashboards, project page, funding, listings).
- Reuse Batch-0 components verbatim — never reinvent the credit gauge, status badge, or blocker
  card per screen.
- Annotate each screen with: the **lifecycle state(s)** it represents, the **primary action**,
  and its **empty/error** condition.
- Keep NGO screens (Batches 2–3) noticeably calmer and more guided than volunteer (Batch 4)
  and admin (Batch 6) screens.
- **Units discipline:** project credit and ledgers in dollars-and-cents; free Discovery credits unitless
  (never $); burn-per-requirement in tokens. Never mix units in one figure.
- Acknowledgment modals are legally load-bearing: full text visible (not behind a link),
  checkbox-gated, distinct per variant, and never pre-checked.

## 13. Degraded & edge states (design them, don't improvise later)

- **Anthropic outage:** "service degraded" banner; Discovery intakes queue; assistant offline.
- **Lovable outage/MCP break:** build degrades to in-browser Lovable — messaging, never a
  dead build; setup blockers age instead of erroring.
- **Linear outage:** the requirement panel goes stale (staleness indicator), volunteers keep working;
  it converges on recovery — never an error wall.
- **Provisioning failure at kickoff:** the project stays `in_progress`; gaps surface as
  blockers/ops items ("your repo setup is pending"), never a special lifecycle state.
- **Frozen (chargeback) / deactivated (AUP) accounts:** plain, non-accusatory lockout states.
- **Status auto-revert (PM tree only):** low-tone, instructive notification to the volunteer
  ("requirement status moves only through the pull and verified completion — we've reverted
  the manual change"). The dev tree is exempt — its vendor-native automations never revert.

## 14. The one-sentence design goal

Make a non-technical NGO feel **safe, informed, and in control** while spending money on AI it
doesn't fully understand — and give a volunteer a **clear, low-friction** place to do good
work — without ever pretending ai4good guarantees an outcome.
