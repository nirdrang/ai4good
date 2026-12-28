# Brief for AI4DEV-314 (founder match refuses no-credit project)

Chain: AI4PM-31 (volunteer profile and concierge matching) > AI4DEV-291 (matching dev root) > AI4DEV-314 (founder match refuses no-credit project)
Branch: claude/project-thread-xv8jhg (cloud thread branch; the board name nirdrang/ai4dev-314-founder-match-refuses-a-project-with-no is not used here, so the PR body links the item with the line `Closes AI4DEV-314`)

PRD slice (loop/out/pure-s4-req-007-012.md, REQ-007, verbatim):

#### REQ-007: Volunteer Profile & Concierge Matching

Volunteers sign up with a mandatory GitHub link and build a profile. **v1 matching is concierge-only**; the first cohort is hand-matched (Goal 5 → RM-8). Project pages are public (Platform Promise §2); **volunteers mark interest in-product ("candidate for this project"), and the concierge matches from the interested pool at its own judgment — there is no candidacy window or matching deadline in v1; a project with no candidates stays open under Goal-5 aging.** The organic marketplace apply-flow is deferred (→ RM-8).

- Sign-up via GitHub, Google, or email; **a GitHub link is mandatory at signup — no unlinked volunteer accounts**; a linked account's public GitHub stats (top languages, repository count, contribution summary) populate the profile.
- Profile: skills, causes (optional, chosen from the system's existing emergent set — never typed or invented), availability (hours/week), optional bio.
- **Admin enforce-match (from the candidate pool):** binding; no NGO approve/decline. Two consent gates: (a) the volunteer reads the invitation, which shows the project's confirmed brief without Tier-2 data, and explicitly confirms, which fires the first-project disclaimer if unsigned — no repo/key/Linear access, reference files, coordinator identity, project messages or Tier-2 introduction before that disclaimer; the invitation has an answer-by date seven days after it is sent, after which it expires and the expiry is logged; a decline records one of a fixed set of reasons and an optional note of at most 300 characters (required when the reason is "something else"), seen only by the admin and never by the NGO; (b) the NGO acknowledges the match (fuel ≠ deliverable, no SLA, names the volunteer) and the project holds at least the minimum fuel before the invitation is sent (fund-before-invite). The volunteer's consent fires kickoff with no further step, and fuel spending starts then; no consented match waits for funding.
- **Pilot match gate [d111, founder 2026-12-11]:** while the lifecycle engine (REQ-005.5) stays parked, the pilot has no `open` state and no funding step: the NGO pays nothing, and the platform instead grants the NGO a fuel credit, usable only inside ai4good, which the project holds before its invitation is sent [d117, founder 2026-12-18]. After the pilot, fuel is money the NGO loads (REQ-006). The founder may match a volunteer to a project once its Discovery brief is confirmed and the project holds that credit; the volunteer's consent assigns the project, fuel spending starts then, and the PRD workspace (REQ-036) opens to that volunteer. The candidate pool, the NGO's funding acknowledgment and kickoff apply when the lifecycle engine returns.
- **Concierge match log (admin-only):** records every match event (candidacy, invitation, consent, decline/expiry/release) with timestamps and reason — Goal-5 evidence for opening organic browse; not a public queue; candidacies never surface to the NGO.
- **At first match consent** the volunteer is added to the platform GitHub org with repo-creation rights (REQ-008/021); org membership is never granted at signup. Recorded + audited.
- **Org removal by cause:** (a) voluntary deactivation — membership removed; per-project access on active projects persists; (b) **AUP enforcement:** the admin deactivates the account (lifecycle state gates every platform write), immediately revoking account writes and the project's virtual keys; residual repo/Linear/org access is then promptly removed and audited, and the NGO removes Lovable workspace access on the platform's prompt (Lovable has no removal API); reversal is manual re-enable + key re-issue (→ RM-14); (c) 24-month inactivity — soft removal, as (a).
- The volunteer's dashboard shows their linked GitHub handle and open candidacies.
- **Public listing (read-only v1):** every project is listed newest-first from intake submission (REQ-011); volunteers may mark interest from the intake card onward, and the concierge matches only once the project is `open`. Each open project exposes its title, summary, complexity tier, needed skills, cause tags, NGO name, and posted date; browse/sort/filter and any public verification badge are deferred (→ RM-8, RM-6).
- (→ RM-8, RM-21)

Dependencies: REQ-001, REQ-005, REQ-008.

---

Item text:

Under Nir's rule of 2026-12-18 (d115), the NGO loads fuel before an invitation goes out. The founder's binding match call (the `match-volunteer` edge function, which creates the invitation) does not check fuel today, because no fuel ledger exists yet.

Add the check: the founder match call refuses, with a plain reason, when the project has no fuel loaded. Fuel spending starts when the volunteer accepts.

Blocked by the PRD change for d115 and by the pilot fuel credit (AI4DEV-317), which gives the project fuel to check.

> [!NOTE]
> Pilot item since d117 (Nir, 2026-12-18): "in the pilot the system will credit NGO with money it can use as fuel only in the system later this will be true money from ngo". In the pilot the fuel is a platform credit, so the check applies in the pilot too. Moved from the post-pilot fuel tree to the concierge matching root.

Board comment (2026-12-19, from the PRD change merge 5766ed8): AT-007.09 still has the founder's pick create an invited match with no fuel precondition, and its integration test seeds no fuel or credit. This item should add the fuel (pilot credit) to the seed and a refusal case for a project without it.

Acceptance tests: tests/at/suites/req-007/a-admin-match.test.ts (AT-007.09, at both tiers; add the credit to the seed and a refusal case for a project without credit). Spec line in .taskmaster/docs/acceptance/at-req-007.md:

- **AT-007.09 (P0)** — Given a project with a non-empty candidate pool, When the admin creates a match with one of the candidates, Then a match record in state `invited` exists, and no NGO approve/decline surface exists for it — the match is binding on the NGO. [d111: in the pilot there is no candidate pool; the given is a project whose Discovery brief is confirmed and a GitHub-linked volunteer the founder picks, and the match leaves the project unassigned until consent]

Context: the project credit is `project_fuel_available_micros` from the pilot fuel credit ledger (fuel_ledger_entries, merged fe72fc8). The match code lives in supabase/functions/match-volunteer, supabase/functions/_shared/volunteer-match.ts and the definer function match_volunteer (migrations 20261211120001, 20261218120000). The planning chat reply price item runs in parallel and may land first; the fuel-to-credit rename thread may touch the same files. Rebase on whichever lands.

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
3. Invoke `/controller done AI4DEV-314`. That skill does the board steering.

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
