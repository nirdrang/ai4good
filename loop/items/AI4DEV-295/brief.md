# Brief for AI4DEV-295 (admin-only match log)

Chain: AI4PM-31 (volunteer profile and matching) > AI4DEV-291 (matching dev root) > AI4DEV-295 (admin-only match log)
Branch: claude/project-thread-o0xltl (cloud branch; the item is linked in the pull request body with one `Closes AI4DEV-295` line)

PRD slice: `loop/out/pure-s4-req-007-012.md`, REQ-007, verbatim:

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

> Deliverable D4 leaf L1 of the volunteer matching manifest (`loop/decomp/req-007.md`): an admin-only log carries every match event type (invitation, consent, decline, expiry, release) with timestamp and reason; NGO and unauthenticated callers are denied.
>
> Pilot note: candidacy events do not exist in the pilot slice. Verify: AT-007.17, .18.

Manifest line (`loop/decomp/req-007.md` D4.L1): admin-only log carrying every event type with timestamp + reason; NGO/unauthenticated denied; a volunteer sees only their own candidacies · verify: AT-007.17,18 · blocked-by: D3.L1

Acceptance tests (`.taskmaster/docs/acceptance/at-req-007.md`), registered as pending in `tests/at/suites/req-007/z-pending.test.ts`; this item moves them into a real suite file:

- **AT-007.17 (P0)** — Given a project passing through candidacy, invitation, consent — and separately decline, expiry, and release — When an authenticated platform admin reads the match log through the supported UI/API, Then access succeeds and every one of these event types appears with its timestamp and reason. [cx r2: reader identified — a fixture/DB read proved nothing about admin access]
- **AT-007.18 (P0)** — Given an NGO account, a volunteer account, and an unauthenticated caller, When any of them requests the match log or matching queue (UI or API), Then access is denied with no event or candidacy data returned — the log is admin-only and not a public queue; the volunteer's own candidacies remain visible only on their own dashboard. [cx: logged-out probe added]

Facts on main (e6a8518) the lead needs:
- The founder binding match (merged, PR #139) created table `volunteer_matches` (migration `supabase/migrations/20261211120001_volunteer_matches.sql`): state check allows only `invited`, one invited per project, select for the platform admin and the matched volunteer only. The definer function `match_volunteer` runs behind the admin-only edge route `match-volunteer`. Its tests are in `tests/at/suites/req-007/a-admin-match.test.ts`.
- Of the five event types, only invitation is produced on main today. Consent and the first-project disclaimer are being built in another item (In Progress, not merged). Expiry at the seven-day answer-by date and decline reasons belong to the invitation screen wiring (Backlog). Release belongs to REQ-027. Candidacy does not exist in the pilot (item text).
- AT-007.17 asks that every event type appears in the log. How the log carries event types whose producers are not built yet, and how AT-007.17 proves it, is the lead's design call; a restatement of the test for the pilot goes in the acceptance file with a decision tag, as AT-007.10 did with d111.
- AT-007.41 (invitation expiry, owned by the invitation wiring) writes `expired` into this log: the log's event shape must let it.

Founder rulings that bind this item: d111 (pilot match gate is a confirmed Discovery brief); the lifecycle engine (REQ-005.5) stays parked; UI never touches the DB directly and never holds a secret (reads go through an edge function); code carries almost no comments.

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
   types the squash merge. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-295`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. In a cloud thread a new edge function also needs
  `bunx supabase functions serve --env-file supabase/functions/.env`.
- codex and agy need a sign-in once per fresh VM. The session banner says when.
- The `mechanical` agent takes tool-heavy work that needs no judgment. Spawn it with no `model`
  parameter.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-007 --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- A writer that dies after finishing its work is recovered by running the pin and committing
  the finished tree, not by rerunning the writer.
