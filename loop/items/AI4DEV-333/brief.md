# Brief for AI4DEV-333 (send queued emails)

Chain: AI4PM-20 (notifications requirement) > AI4DEV-88 (notifications dev root) > AI4DEV-90 (delivery rules) > AI4DEV-333 (send queued emails)
Branch: claude/project-thread-wn8efg (project thread branch; the board's own branch name is nirdrang/ai4dev-333-the-running-app-sends-the-emails-it, and the pull request links the item with one `Closes AI4DEV-333` line)
PRD slice: loop/out/pure-s6-req-027-036.md, verbatim:

> #### REQ-016: Notifications (Email + In-App)
> Event-driven email and in-app notifications with documented defaults in v1 (→ RM-45). One shared emitter on a single static event taxonomy is the sole writer — blockers, scope additions, and lifecycle events never send comms directly.
> v1 taxonomy (event → recipients, delivery), condensed:
> - Project decisions: published and live / returned-to-scoped by the background review (with reason) / terminally declined → NGO (email + in-app). A kept project sends no notice. Vetting outcome (vetted/unvetted) → NGO.
> - Discovery fit decline (REQ-004, decline-then-review) — two rows from one decline, split by audience: decline delivered → NGO (email + in-app), carrying the cause, the reshaping suggestion, and the sentence that a person reviews every decline; decline review → platform admin (email + in-app) **+ exactly one ops item** carrying the project, the cause, and the full Discovery conversation. Disposition: upheld → no NGO notification (the decline already stands); overturned → NGO (email + in-app, Discovery reopened). The NGO never sees the review row, the ops item, or the admin's deliberation.
> - Matching: candidacy marked → admin only (match log, never the NGO); match created → volunteer (email + in-app, consent CTA); consented → NGO (email + in-app, fund-to-kick-off); declined/expired → admin (match log); unmatched open-project aging → platform admin only (Goal 5).
> - Abandonment (REQ-027): 14d reminder → volunteer + NGO; released → NGO + ex-volunteer; rematch available → NGO.
> - Money: pre-deadline reminder → NGO; deadline expired → NGO + matched volunteer; payment succeeded → both; payment failed → NGO; credit 20% → NGO; 5% and depleted → both (sessions warned/cut; depleted adds admin escalation); leftover released to general balance → NGO (no donation event); chargeback opened → NGO + admin + ops item.
> - Access: virtual key issued (instant at kickoff) / revoked (replacement on dashboard) → volunteer (email + in-app).
> - Fail-closed interlock: gateway watchdog failed closed (RM-66) → platform admin (email + in-app).
> - PRD gate (REQ-036): below-threshold gap report → volunteer (email + in-app); backlog live → NGO (email + in-app).
> - Money corrections (REQ-030): large reconciliation drift → platform admin (email + in-app); undecidable drift surfaced → platform admin (email + in-app).
> - Work signals (PM-TREE events only — dev-tree events never notify the NGO): PM-item status changed → NGO (in-app, low-tone); PM item completed → NGO (email + in-app); requirement-anchored comment → volunteer (in-app); thread comment → the other party (in-app default, with an anti-spam guard); blockers raised/resolved/48h/7d → NGO email + in-app, volunteer on resolution, admin at 7d; PM status auto-reverted → volunteer (in-app, low-tone, instructive not punitive).
> - Scope additions (informal): ride thread-comment notifications; no dedicated CR events in v1 (→ RM-10).
> - Completion: project marked complete → both. (→ RM-25)
> - Provisioning failure (repo setup failed, task-system workspace unavailable at kickoff) → NGO + volunteer + admin + ops item. Lovable: setup reminder, credits low, credits blocked (escalation tier), setup-pending auto-raised at kickoff → NGO, setup complete → both.
> - (→ RM-43, RM-5, RM-7, RM-11)
> Delivery defaults: email for critical events (money, deadlines, blockers, completion, decisions); in-app only for low-tone. One notification per committed event (→ RM-45). **Critical-event reliability guard (money, access, completion):** the notification event is written atomically with its ledger/state transition; recipients resolve at event creation; and it is marked sent only on provider acceptance — an unconfirmed send retries and is never silently dropped. Escalation-tier events notify the NGO and platform admin.

Item text, verbatim:

> The app queues notification emails, but nothing in the running app sends them. Read on main at 7c612bc (2026-12-30): `createSmtpProvider` in `supabase/functions/_shared/notification-provider.ts` is used only by the acceptance tests (`tests/at/suites/req-016/_live.ts`). No edge function and no scheduled job makes a delivery pass. The notification leaves are Done because the tests bring their own sender.
>
> **What it does:** the deployed backend makes the delivery pass over the queued emails, through the existing emitter and provider code, with the retry and no-duplicate rules that already exist. For the pilot, the volunteer gets an email on a match and the NGO gets an email on a PRD question.
>
> **Not in this item:** new notification events, the in-app notification surface (its own item), and choosing or paying for a mail service on the hosted site.
>
> **Verify:** AT-016.03, .05, .07, .11 and .12 stay green at the integration tier. No acceptance test covers the running app's own delivery pass, so this item adds that proof: an email queued by a real edge function reaches the local mail catcher with no test code sending it.
>
> **Source:** `loop/decomp/req-016.md`, deliverables D2 and D3. No leaf names this step; it was found when the open requirements were compared with the dev board on 2026-12-30.
> **Pilot scope:** the notifications row of the plan "Path to the NGO pilot" (update of 2026-12-11).

Acceptance tests: tests/at/suites/req-016/. These must stay green at the integration tier:

> - **AT-016.03 (P0)** — Given the full v1 taxonomy table (every row, parameterized), When each event fires from a fixture, Then EXACTLY the named recipients receive it on the expected channels — where a row names channels, those; where it does not, the channels from the approved per-event default matrix (AT-016.06's documented defaults are the runtime-binding oracle, not just documentation) — no extra recipient, no missing recipient, no extra channel; the depleted-credit fixture additionally asserts the ADMIN ESCALATION alongside the NGO+volunteer deliveries; and the chargeback-opened and provisioning-failure fixtures each additionally assert exactly ONE linked ops item is created. [cx r2: channel-unspecified rows bound to the documented defaults; depleted-escalation + ops-item outcomes were unobserved] Representative rows called out: published and live → NGO (email + in-app) [d96: replaces triage approved; a kept project sends nothing]; candidacy marked → admin ONLY (never the NGO); credit 20% → NGO while 5%/depleted → both; task status changed → NGO in-app low-tone; PM status auto-reverted → volunteer (in-app, low-tone); watchdog failed closed → platform admin (email + in-app) [d78]. PAYLOAD semantics asserted where the row names them: returned-to-scoped carries the reason; match created carries the consent CTA; consented carries the fund-to-kick-off framing; key revoked carries the replacement-on-dashboard affordance; PM auto-revert content is instructive (states what to do instead) with no penalty language. [cx: recipients/channels alone left the named payloads uncovered]
> - **AT-016.05 (P0)** — Given one critical event of each class (money, deadline, blocker, completion, decision — five fixtures), When each delivers, Then each goes out by EMAIL (plus any named in-app); and Given a low-tone event (task status changed), Then it is in-app ONLY — no email.
> - **AT-016.07 (P0)** — Given one committed event, When delivery runs (including after a process restart mid-flight — fixture), Then exactly ONE logical notification event exists for it, and each required recipient-channel PAIR receives exactly one delivery (an email + in-app row legitimately yields two deliveries — one per channel — never two on the same pair). [cx: "one notification" disambiguated — logical event vs per-channel delivery]
> - **AT-016.11 (P0)** — Given the provider rejects or fails to accept a critical send (sentinel failure), When delivery runs, Then the event is NOT marked sent, a retry occurs, and the notification is never silently dropped (the unconfirmed send is observable as pending/retrying); on provider acceptance, it is marked sent; and Given the ambiguous outcome — the provider ACCEPTED but its acknowledgment is lost before the durable sent mark commits (injected fault), Then the retry path preserves exactly ONE logical notification with no duplicate recipient-channel delivery — the retry/no-duplicate collision is resolved, not ignored. [cx: the lost-acknowledgment case is where retries mint duplicates]
> - **AT-016.12 (P0)** — Given an escalation-tier event (Lovable credits blocked — fixture), When it delivers, Then BOTH the NGO and the platform admin are notified.

No test id names the running app's own delivery pass. The proof has no acceptance id, so it lives
under tests/at/harness/ or in the integration drive, and no id is invented for it.

## Read on main at 7c612bc, before the build
- `match.created` is registered and has copy, but `public.match_volunteer` never queues it.
- The closed event list has no PRD question event, so an NGO email for one needs a PRD change.
- Both are "new notification events" for this item's exclusion. The coordinator was told on
  2026-12-30 before the build. This item sends what is queued; it adds no producer.
- Events that product code queues today: `vetting.outcome`, `discovery.fit_declined`,
  `discovery.fit_decline_review`, `discovery.decline_overturned`, `discovery.regeneration_exhausted`.
- The mail client speaks plain SMTP with no login and no TLS.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini
lanes run in the review thread, through the host.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and
   no unanswered usability hint to the founder. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-333`.

## The evidence bar
- `bun run at:verify req-016 --tier integration --expect` passes on the final head, and so do the
  suites whose rows or mail the new pass touches. Name each check, its exit code, its counts and
  its timestamp.
- An email queued by a real edge function reaches the local mail catcher with no test code sending it.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Every integration run resets it. In the
  cloud, serve functions with `bunx supabase functions serve --env-file supabase/functions/.env`.
- Never commit supabase/functions/.env or supabase/functions/.ca-bundle.crt.
- Send no email to a real address. The local mail catcher is the only mail server.
