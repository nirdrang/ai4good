# Brief for AI4DEV-315 (paid chat reply at $0)

Chain: AI4DEV-315 (paid chat reply at $0), standalone (no parent on the board; related items: the d115 PRD-and-tests item, the free-then-paid settlement item, the pilot fuel credit item)
Branch: claude/project-thread-olatqn (cloud thread branch; the board's branch name nirdrang/ai4dev-315-paid-planning-chat-reply-settles-at-0-so is not used. The pull request body carries the line `Closes AI4DEV-315` alone on its line to link the item.)

PRD slice: loop/out/pure-s3-req-001-006.md, lines 150-156, verbatim:


**Acknowledgment cadence:** the full disclaimer at signup (gates project creation); a hard per-project acknowledgment at first funding; a per-match acknowledgment naming the volunteer before each match's invitation is sent (never reused across the two); later top-ups carry a passive Promise link only.

**Ledger:** every money movement lands in one auditable ledger and all balances derive from it. Paid project usage remains isolated by provider workspace. Free Discovery uses a separate platform-funded budget and never reduces NGO fuel. Platform-owned paid Discovery and PRD have explicit request-settlement paths. Build gateway accounting remains unchanged.
- **Paid Discovery exception:** response usage and versioned rates create provisional consumption with a separately recorded platform fee. Reserve before dispatch, settle each request once, and retain unresolved reservations while usage is pending. Nightly provider reconciliation adjusts those entries to billed cost without duplicating consumption. Free calls never enter the NGO money ledger. Transfers between approved gate allocations move available authority only; pending consumption stays reserved. Project fuel returns to the general balance only under the existing completion and cancellation rules.
- **PRD chats:** the backend reserves project USD before each turn and settles each model request's usage once, priced with versioned rates for the model that served it. Keep the existing platform fee separate and lock its rate at consumption. Preserve fractional cents. Missing usage retains a pending reservation; replaying a usage record cannot debit again. Record PRD authoring, scoring, and materialization as PRD consumption with their operation identified. No free Discovery allowance applies. Deduct from one shared project ledger so concurrent surfaces cannot spend the same available funds. This settlement is separate from the attribution token log (REQ-036).
- **Provider-truth (build and assistant), two speeds:** the provider's reporting **per workspace** is the single source of truth for each project's AI spend and fuel state — the platform monitor prices the provider's per-workspace usage report at the provider's official rate card each minute for the live gauge and the 20/5/0% thresholds (provisional), and the books conform nightly to the provider's billed cost (final; Stripe is the same truth for money-in). A payment's gross amount funds a provider budget of gross ÷ (1 + share rate); the share is recognized only at consumption. Corrections are audited and visible; only undecidable drift needs a human — it never touches the books and is surfaced to the platform admin (REQ-030).

Item text:

When a paid planning-chat (Discovery) reply settles, the recorded cost is $0. Fuel is never drawn down for paid replies.

Why it matters now: under the fuel-before-invitation rule (d115), NGO fuel may pay for planning-chat replies in the pilot. With a $0 settlement the ledger and the NGO's fuel balance would be wrong.

Found by the planning-chat hints thread under the pilot filter (2026-12-18). Nir decided on 2026-12-18 to file it as a bug.

Done when: a paid reply settles at its actual usage cost, and the fuel balance goes down by that amount (with a test at integration tier).

Acceptance tests:
- tests/at/suites/req-004/b-funded-routing.test.ts (AT-004.04: a paid reply uses reported usage and versioned rates plus the separate locked platform fee; missing usage stays pending; duplicates cannot double-charge)
- tests/at/suites/req-007/d-pilot-credit.test.ts (AT-007.45: a reply spend lowers only that project's credit)

Context note (project memory, not verified): the pilot fuel credit run noted that this item "needs a price per model". Discovery currently runs on OpenAI (DISCOVERY_PROVIDER=openai-responses, gpt-6-luna) in the cloud environment.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message. Each message is one
step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is,
which files use something, what a value is. Write it as facts to locate, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: merge the pull request with a squash. The merge closes the item on the board
   through the pull request link. Never touch the board yourself. Delete no branch and no
   worktree.
3. Invoke `/controller done AI4DEV-315`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. In the cloud, serve functions with
  `bunx supabase functions serve --env-file supabase/functions/.env` (see project memory
  "cloud-build-environment" for the CA bundle lines).
- codex needs `codex login --device-auth` once per fresh VM; sign-in codes go to the
  coordinator, never into the thread.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
