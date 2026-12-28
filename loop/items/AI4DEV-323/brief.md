# Brief for AI4DEV-323 (NGO credit section in Settings)

Chain: AI4DEV-49 (design work) > AI4DEV-323 (NGO credit section in Settings)
Branch: claude/project-thread-ydtvuc (cloud project thread; the Linear branch name is nirdrang/ai4dev-323-screen-design-ngo-billing-page-donation, and the pull request links the item with one line `Closes AI4DEV-323`)

PRD slice: loop/out/pure-s3-req-001-006.md, "REQ-006: Stripe Credit Top-Up & Ledger", as amended by decision d117 (pilot credit is a donation credit from ai4good; the NGO moves money from it into each project). Verbatim:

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

**v1 top-up is manual** — the 20% warning and 0% blocker drive top-up from the project page (→ RM-7).

**Chargebacks:** on a dispute the platform immediately freezes the NGO (no new funding or matching), cuts the project's AI access, claws back the unconsumed balance, books the consumed portion as loss, and opens an admin review; the audit-logged acknowledgment (timestamp + IP) is submitted as the Stripe dispute evidence. Loss is bounded by no-cash-out, the first-fund cap, and rapid cutoff (→ RM-19); pilot losses are absorbed from operating funds. Collusion / shared payment-fingerprint detection is out of v1 — concierge hand-vetting of every pairing, no-cash-out, and caps are the control (→ RM-20).

Concierge/admin work items (vetting, task-system provisioning, chargeback reviews, incidents) are tracked and prioritized against their service targets.

Dependencies: REQ-001, REQ-002, REQ-004, REQ-008.

---

Item text:

Design one billing page in the NGO account. Every project's credit is topped up from this page.

Nir, 2026-12-19: "All project top up is from a single page of the ngo account. There users can buy credit or use the platform donated credits ."

What the page holds:

* The platform donation credit that ai4good tops up (pilot money, usable only inside ai4good).
* Buying credit with real money (later, when Stripe fuel lands).
* Each project's credit, with moving money from the donation credit into a project and back.

Backend already built in the pilot fuel credit item: `allocate_project_credit` (into a posted project only; money an open reply holds cannot move back), `org_donation_credit_micros`, `project_fuel_available_micros`, `grant_platform_credit`.

Lead readings for Nir to confirm at design review:

* In the pilot the page shows the donation credit and project credit; "Buy credit" is designed now and shipped with Stripe fuel.
* Settled by Nir 2026-12-19: no Add fuel button in the chat; the NGO tops up from account settings, as in chat apps ("We don’t need add fuel buttons it’s clear that user uses their account settings to top up this is how chat apps operate"). The button was removed in the pilot fuel credit PR.
* Only the NGO's admins open the page; the entry is in the Account menu.

Options page that led here (home, chat, project page; all replaced by this ruling): https://claude.ai/artifact/8xegDFn5MbFTYSGFTPaGfm

Item comment, 2026-12-19 (scope change): NGO credit now lives in the Settings page, not on a separate billing page reached by links. Settings already shows, read-only and on sample data, the organisation credit (donated by ai4good, and credit you bought) and the project credit for each project. This item becomes the design for that Settings credit section, plus moving credit into projects and Buy credit, with Settings as the entry point.

Request that started this run, 2026-12-28 (approved by Nir): "Start AI4DEV-323 (NGO credit section in Settings: moving donated credit into a project): it looks unblocked and has no thread. Begin with phone screens, and leave Buy credit for later." This replaces the reading that Buy credit is designed now.

Acceptance tests: none turn green in this stage. The server rule is already covered by AT-007.45 in .taskmaster/docs/acceptance/at-req-007.md, section I. New screen ids register as pending stubs in tests/at/suites/req-007/. The manifest loop/decomp/req-007.md has no deliverable for this screen; this stage adds one marked `[ui-screen: ngo-credit]` with its three leaves.

- **AT-007.45 (P0)** — Given a platform admin tops up an NGO's donation credit, Then the donation credit rises by the amount and every project of the NGO still holds no credit; When the NGO admin moves money from the donation credit into project A, Then the donation credit falls and project A's credit rises by the amount while project B stays at zero, and the planning chat of project A shows project A's credit; a reply spend on project A lowers only project A; moving money from project A back raises the donation credit; moving more than the donation credit holds, moving back money that an open reply holds, moving money into a draft the NGO may still discard, a zero amount, an account outside the NGO and a member of another NGO are refused; a non-admin top-up, a zero or negative top-up and a blank reason (spaces, tab, newline or no-break space) are refused; a ledger row cannot be updated, deleted or truncated; and a spend must name its reply and cannot charge another NGO or another project for it.

## Starting facts
- The Settings page this section sits in is not on main. It is on origin/claude/project-thread-abmamq (the open pull request "Account opens a full-screen Settings page"): src/components/account/NgoSettings.tsx, CreditGroups.tsx, SettingsPage.tsx. The canvas matches that branch.
- Founder rulings that bind: the word is "credit", with no fuel icon (d120); Settings holds only profile, account settings and NGO credit; no button that adds credit in the chat, on the home or on the project page.

## The ask
Follow the ui-design skill. It opens the pull request and closes the item.
Begin with the phone boards. Before the persona review, show the founder phone screens of today's section beside the options (project rule on UI decisions).
In the pull request title and body, name no item id except this branch's own.

## Environment facts
- This item commits no app code and needs no database.
- codex needs `codex login --device-auth` once per fresh VM; agy needs a pasted Google code. The session banner says when.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- The `mechanical` agent takes the merge commands; spawn it with no `model` parameter.
