# Brief for AI4DEV-317 (pilot fuel credit)

Chain: AI4PM-31 (volunteer profile and concierge matching) > AI4DEV-291 (matching dev root) > AI4DEV-317 (pilot fuel credit)
Branch: claude/project-thread-6jo0ne (cloud thread branch; the board name nirdrang/ai4dev-317-pilot-fuel-credit-the-platform-grants-an is not used here, so the PR body links the item with the line `Closes AI4DEV-317`)

PRD slice (loop/out/pure-s3-req-001-006.md, REQ-006, verbatim):

#### REQ-006: Stripe Fuel Top-Up & Ledger

NGOs buy fuel via Stripe Checkout (one-time, no subscription). The full gross amount credits the specified project or, at the NGO's choice, its general balance. The platform share (15%, configurable, locked per consumption — never retroactive) is recognized at consumption, not top-up: a $100 top-up shows $100 of fuel, and a never-consuming project leaves the NGO its full balance and the platform nothing (Promise §3/§7). Fuel is fundable from `draft` onward; the consumers — the NGO (Discovery, and post-funding the project assistant, REQ-033) and the volunteer (build) — pay the same share, and the ledger labels each consumption kind separately.

**Two funding moments** (either first): (1) Discovery funding — the expedite when free credits run out (it buys continuation, not speed); (2) match funding — the default, at acceptance.

**Match-to-fund flow:**

1. A volunteer-consented concierge match moves the project to `matched_pending_fuel`.
2. **An acknowledgment gate precedes the funding CTA,** naming the volunteer: coordination layer only, no obligation to deliver a finished tool; fuel funds AI compute and may be consumed without a viable deliverable; fuel is non-cash credit, not cash-refundable, and unused fuel remains credit for the NGO's projects; the data tier and NGO data responsibility (Tier-2 = fixtures-only); and the chosen amount is the hard maximum exposure. It is recorded per match with timestamp and IP, and it also carries the Lovable setup reminder where Lovable is recommended.
3. **The NGO picks its own amount** — no prefilled estimate; the complexity tier is context only, with start-small, top-up-stepwise guidance. Minimum $50. **First-fund cap:** with no completed-project history, funding is capped per project (default $200) and per day, with caps rising as history accrues — bounding any fraud/chargeback incident to roughly one cap of compute.
4. There are 7 calendar days to fund the minimum. Payment moves the project to `in_progress` and fires kickoff; no payment returns it to `open`, frees the volunteer, and sends the funding-expired notice with a restart CTA (REQ-016). The no-refund rule is disclosed upfront on the funding screen.

**Acknowledgment cadence:** the full disclaimer at signup (gates project creation); a hard per-project acknowledgment at first funding; a per-match acknowledgment naming the volunteer at first acceptance (never reused across the two); later top-ups carry a passive Promise link only.

**Ledger:** every money movement lands in one auditable ledger and all balances derive from it. Paid project usage remains isolated by provider workspace. Free Discovery uses a separate platform-funded budget and never reduces NGO fuel. Platform-owned paid Discovery and PRD have explicit request-settlement paths. Build gateway accounting remains unchanged.
- **Paid Discovery exception:** response usage and versioned rates create provisional consumption with a separately recorded platform fee. Reserve before dispatch, settle each request once, and retain unresolved reservations while usage is pending. Nightly provider reconciliation adjusts those entries to billed cost without duplicating consumption. Free calls never enter the NGO money ledger. Transfers between approved gate allocations move available authority only; pending consumption stays reserved. Project fuel returns to the general balance only under the existing completion and cancellation rules.
- **PRD chats:** the backend reserves project USD before each turn and settles each model request's usage once, priced with versioned rates for the model that served it. Keep the existing platform fee separate and lock its rate at consumption. Preserve fractional cents. Missing usage retains a pending reservation; replaying a usage record cannot debit again. Record PRD authoring, scoring, and materialization as PRD consumption with their operation identified. No free Discovery allowance applies. Deduct from one shared project ledger so concurrent surfaces cannot spend the same available funds. This settlement is separate from the attribution token log (REQ-036).
- **Provider-truth (build and assistant), two speeds:** the provider's reporting **per workspace** is the single source of truth for each project's AI spend and fuel state — the platform monitor prices the provider's per-workspace usage report at the provider's official rate card each minute for the live gauge and the 20/5/0% thresholds (provisional), and the books conform nightly to the provider's billed cost (final; Stripe is the same truth for money-in). A payment's gross amount funds a provider budget of gross ÷ (1 + share rate); the share is recognized only at consumption. Corrections are audited and visible; only undecidable drift needs a human — it never touches the books and is surfaced to the platform admin (REQ-030).
- **The zero-fuel stop executes at the provider:** when the project's provider budget is consumed, the platform sets the project's provider key inactive and the provider rejects further requests (RM-66); the gateway does not gate — it proxies the provider's rejection. Any per-request usage the gateway captures is attribution telemetry (REQ-034), never the money ledger.
- **Checkout requires reserved provider inventory:** a funding checkout opens only when a pre-created provider workspace+key pair and a workspace slot are reserved for the project (RM-66); with none available, checkout is blocked BEFORE payment — money is never taken against missing capacity.

Control totals are reconciled and auto-repaired by the same provider-truth rules (→ RM-18). Match expiry (7 days) is automatic.

**Unused fuel — non-cash credit (Promise §7):**

- **Nothing is ever pre-committed to Anthropic:** the platform pays Anthropic only for actual usage (pay-as-you-go), and each project's usage is isolated in and reported per its own provider workspace. Neither cancellation nor volunteer release strands money at Anthropic — the unconsumed balance never left the platform. On cancellation (as at completion) the workspace is archived, freeing its slot; on a volunteer release the workspace persists so the successor inherits it with the project's fuel and spend history intact (RM-66).
- **There is no cash-out or withdrawal in v1** — no money-out path; only chargeback risk survives.
- Leftover fuel **stays on the project** across a volunteer change.
- Only at completion or cancellation does leftover credit release to the **general balance**, and only after the provider's final cost settlement for the workspace has landed (so late billing can never over-credit): non-cash, with no decay clock, no silent auto-renew, and never silently removed; it auto-applies at any of the NGO's funding checkouts, satisfying the $50 minimum with any remainder on card. The release is a ledger operation under control totals, never a manual balance tweak, and it respects chargeback clawback. No donation flow, manual conversions, or tax receipts.
- No cash refunds of any kind, not even admin-initiated. A genuinely-wronged NGO is made whole in general-balance credit; the only money-out surface is Stripe's dispute process.
- The NGO dashboard shows the general balance as redeployable credit with no expiry.

**v1 top-up is manual** — the 20% warning and 0% blocker drive top-up from the project page (→ RM-7).

**Chargebacks:** on a dispute the platform immediately freezes the NGO (no new funding or matching), cuts the project's AI access, claws back the unconsumed balance, books the consumed portion as loss, and opens an admin review; the audit-logged acknowledgment (timestamp + IP) is submitted as the Stripe dispute evidence. Loss is bounded by no-cash-out, the first-fund cap, and rapid cutoff (→ RM-19); pilot losses are absorbed from operating funds. Collusion / shared payment-fingerprint detection is out of v1 — concierge hand-vetting of every pairing, no-cash-out, and caps are the control (→ RM-20).

Concierge/admin work items (vetting, task-system provisioning, chargeback reviews, incidents) are tracked and prioritized against their service targets.

Dependencies: REQ-001, REQ-002, REQ-004, REQ-008.

Item text:

Nir's ruling of 2026-12-18 (d117): "in the pilot the system will credit NGO with money it can use as fuel only in the system later this will be true money from ngo". With d115 (fuel before the invitation), the pilot needs fuel that exists. Today there is none: `project_fuel_available_micros` always returns 0 and there is no ledger table.

Build the smallest ledger that makes the pilot work:

1. A fuel ledger: one row per money movement, with an entry kind. The pilot needs two kinds: `platform_credit` (the platform grants fuel; not cash, usable only inside ai4good) and a spend kind for a settled reply. The balance is derived from the rows, never stored.
2. An admin grant: the pilot admin script (the one that already creates the platform admin and vets an NGO) gets a command that grants a credit to a named NGO, with an amount and a reason, audited. No screen.
3. `project_fuel_available_micros` reads the ledger, so the planning chat and the match check see the credit.
4. Screen text: no NGO screen in the pilot says who pays today. If a screen shows a fuel balance in the pilot, it calls it "credit from ai4good", not money the NGO paid.

Done when: a granted credit shows as available fuel for the NGO's project, a spend entry lowers it, and a test at integration tier proves both. Settling a paid reply at its real cost is the item "paid reply settles at $0", which this item unblocks.

Lead call, reversible by Nir: the credit sits on the NGO (its general balance) and any of its projects draws on it. REQ-006's per-project allocation comes with Stripe after the pilot.

Agent notes: Filed 2026-12-18 by the thread "Close pilot requirements and file fuel follow-ups" on the coordinator's request after d117. Decision record: design/change-orders/020-pilot-fuel-is-a-platform-credit.md (in a PR waiting on Nir's merge). REQ-006 "Ledger" says every money movement lands in one auditable ledger and balances derive from it; this is the pilot subset. The real Stripe top-up stays in the post-pilot fuel tree.

Acceptance tests: no existing id covers the pilot credit. Register one new REQ-006 id through `atTest` (next free number after AT-006.52) in a new suite folder `tests/at/suites/req-006/`, integration tier: a credit granted to the NGO shows as available fuel for its project, and a spend entry lowers it. Add the id to `.taskmaster/docs/acceptance/at-req-006.md` and its `--expect` manifest under `tests/at/expected/`. Existing suites that read fuel (req-004 planning chat, req-007 match) must stay as they are on main.

Related, not in scope unless it fits naturally: the item "paid planning-chat reply settles at $0" (blocked on this one). The coordinator asks whether it fits in this PR; answer that in the thread.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message. Each message is one
step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is,
which files use something, what a value is. Write it as facts to locate, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the design arena, give every runner a distinct structural direction.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: the squash merge through `gh api`. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-317`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. In the cloud, edge functions need
  `bunx supabase functions serve --env-file supabase/functions/.env` in the background, with the
  CA bundle lines described in project memory.
- codex and agy need sign-in once per VM; codes go to the coordinator, never the thread.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
