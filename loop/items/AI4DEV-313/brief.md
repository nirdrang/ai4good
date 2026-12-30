# Brief for AI4DEV-313 (PRD follows fuel before invitation)

Chain: AI4PM-31 (volunteer profile and matching) > AI4DEV-291 (matching dev root) > AI4DEV-313 (PRD follows fuel before invitation)
Branch: claude/project-thread-nu691i (cloud branch; the item is linked in the pull request body with one `Closes AI4DEV-313` line)

PRD slice: `loop/out/pure-s3-req-001-006.md` (REQ-005 and REQ-006) and `loop/out/pure-s4-req-007-012.md` (REQ-007), verbatim:

#### REQ-005: Project Publishing

The NGO publishes the confirmed Discovery document (REQ-004), which makes the project `open` for matching. The project has been visible since intake as an intake card (REQ-005.5); publishing replaces the intake need on it with the Discovery document. There is no separate scope editor: the NGO reviews and edits the document in the Discovery screen until the matched volunteer starts PRD work. Publishing needs no pre-funded fuel (fuel is required only at volunteer acceptance — match-first) and waits on no review.

- **All projects are public MIT (Platform Promise §2):** no visibility choice. Confidential-codebase needs are declined at Discovery (→ RM-2); sensitive *data* is served as Tier-2 fixtures-only (REQ-004).
- A project may stay `scoped` indefinitely; the NGO picks its fuel amount at match acceptance.
- Publishing requires vetted status and no fuel deposit; it moves the project directly to `open`. Publishing waits on nothing; the founder's background review began when the intake card went public (REQ-023).
- The project page of a published project shows the latest confirmed revision of the Discovery document; an unconfirmed edit never reaches it. The card shows the project's state, never that edits happened.
- Unpublish to `scoped` any time before consent. A return to `scoped` by the founder's background review carries the reason note; the NGO edits in the Discovery screen and republishes.

Dependencies: REQ-004, REQ-023.

---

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


Item text:

Nir's rule of 2026-12-18 (d115): there is no "accepted, waiting to start" state. The NGO loads fuel before an invitation goes out, and fuel spending starts when the volunteer accepts. The rule was built only on the volunteer invitation screen build (AT-007.44 retired there). The PRD and its tests still describe the old match-first flow, where the volunteer consents first and kickoff waits for funding.

Change the text and the tests so they say the new rule:

* REQ-007 (`req-007.md`, line "Kickoff fires only on funding (match-to-fund); a consented match is kickoff-ready"), and AT-007.14 and AT-007.15, which test kickoff on funding after consent.
* REQ-006: AT-006.45 (consent moves the project to `matched_pending_fuel`) and AT-006.20 (7 days to fund a `matched_pending_fuel` project, else back to `open`).
* REQ-005: AT-005.08 says fuel is needed only at volunteer acceptance. Under d115 fuel is needed before the invitation is sent.
* The lifecycle requirement REQ-005.5 has the same `matched_pending_fuel` state. It is parked, so it gets a note on its PM item, not a change here.

Run `/doc-sync` for the change (decision, edit, AT, manifest).

> Conflict settled by d117 (Nir, 2026-12-18): "in the pilot the system will credit NGO with money it can use as fuel only in the system later this will be true money from ngo". The pilot follows d115, with a platform credit as the fuel. Also change the d111 sentence in REQ-007 ("the pilot has no `open` state and no funding step") to say the project holds a platform credit before the invitation. Decision record: design/change-orders/020-pilot-fuel-is-a-platform-credit.md. Ready to start.

Coordinator additions for this run (2026-12-18): the merged invitation screen says "You pay nothing: the AI costs are paid before the project starts." (`src/components/volunteer-invitation/InvitationView.tsx`). Propose "covered" instead of "paid" if it is a one-line text change. State each changed requirement line in the pull request summary, because these lines implement Nir's own rulings. Decision d117 is recorded on an unmerged branch (`claude/project-thread-dxmvud`, pull request 160); read it there.

Acceptance tests:
- `tests/at/suites/req-007/z-pending.test.ts` (AT-007.14, AT-007.15) and `tests/at/expected/req-007.json`
- `tests/at/suites/req-006/` (AT-006.45, AT-006.20), if present, and `tests/at/expected/req-006.json`
- `tests/at/suites/req-005/` (AT-005.08), if present, and `tests/at/expected/req-005.json`
- Acceptance text: `.taskmaster/docs/acceptance/at-req-005.md`, `at-req-006.md`, `at-req-007.md`; manifests `loop/decomp/req-006.md`, `loop/decomp/req-007.md`

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
If the brief has Units, design once for the whole subtree, then build the units in order, one
commit group per unit.
At every unit boundary, after the unit's commit is on the branch and the resume note is
rewritten, stop at a gate opened with the `AskUserQuestion` tool, never as prose. Ask one
question with three options, labelled exactly `Continue`, `Run /compact` and `Fast compact`,
and put in its text what the unit landed, its commit, and the remaining context budget. In a
project thread, where `AskUserQuestion` does not reach the founder, open the same gate as a
`request_decision` card with the same three labels; the plugin reads the card's answer. Always
state in the question text and in the `Fast compact` option's description whether the
`self-compact-gate` plugin is loaded in this session: loaded when an earlier gate answer in this
session began with the plugin's "Context now:" prefix, not loaded when a check showed it absent,
otherwise not known yet. Ask a second question for any decision the next unit needs from the
founder. If the answer is `Continue`, start the next unit. If the answer is either compact
option, make sure the resume note holds the second answer, then end the turn and start nothing.
For `Fast compact`, the answer itself proves the plugin's state: it begins with "Context now:"
only when the plugin is loaded. Say in one line which holds: "The fast compact plugin is loaded:
it compacts now and starts the next unit." or "The fast compact plugin is not loaded in this
session, so nothing will compact: type /compact." For `Run /compact`, say "Type /compact."
On a card gate the proof is different, and nobody types: the plugin is loaded when the card's
answer arrives with the plugin's note "The fast compact gate compacts this session when this
turn ends", and it then compacts for both compact options. Without that note, say in the
thread that the plugin is not loaded and nothing will compact, and continue with the next unit.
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
   types: `gh pr merge <n> --squash`. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree: the
   founder keeps merged branches for reflection, and deletes by name when they choose
   (founder 2026-09-06).
3. Leave the worktree with `ExitWorktree(action: "keep")`.
4. Invoke `/controller done <item>`. That skill does the board steering. Do not do it
   yourself.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes, local and cloud alike. Start it
  with `bun run db:start`; every integration run resets it.
- codex needs `codex login --device-auth` once per fresh VM. The session banner says when.
- The `mechanical` agent takes tool-heavy work that needs no judgment: the rebase into
  ordered commits, the verify-ai4good drive, and the merge commands. Give it exact
  instructions and check its result once. Spawn it with no `model` parameter; its definition
  owns the model. Do not use a fork for this, because a fork runs on your own model.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier. A lane costs about eighty thousand tokens whatever it runs; ten verification
  lanes once cost 746k tokens for thirty minutes of commands.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`. It
  is the one helper you spawn with a model parameter, because its definition pins none and
  would otherwise run on your model.
- A writer that dies after finishing its work is recovered by running the pin and committing
  the finished tree, not by rerunning the writer.
