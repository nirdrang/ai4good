# Brief for AI4DEV-306 (volunteer invitation screen wiring)

Chain: AI4PM-31 (volunteer profile and matching) > AI4DEV-291 (matching dev root) > AI4DEV-306 (volunteer invitation screen wiring)
Branch: claude/project-thread-tk2mau (cloud branch, restarted from main at 4685401; the item is linked in the pull request body with one `Closes AI4DEV-306` line)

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

Manifest leaf (`loop/decomp/req-007.md`, D6.L3): Screen wiring: connect the invitation, accept, and decline to edge functions, and expire an unanswered invitation at its answer-by date (seven days after the invitation is sent) · verify: AT-007.33,34,35,36,37,38,39,40,41,42,43 [d113, d115] · blocked-by: L2, D3.L3, D4.L1

Board blockers (all Done): consent and first-project disclaimer (D3.L2), founder binding match (D3.L1), screen build (D6.L2). The manifest's D3.L3 (consent, then funding, then kickoff) is superseded for this screen by d115 (2026-12-18): an accepted volunteer starts at once; its text change is a separate filed item that waits on the founder.

Item text: The screen wiring stage of the Volunteer invitation and consent screen, for REQ-007. poteto-mode runs this item, with its feature playbook and these steps.

1. Write the edge functions and the migrations the screen needs, on the local database.
2. Replace the sample-data transport with the real one. Do not change the screen components or the screen tests.
3. Run `bun run at:verify req-007 --tier integration --expect`. The screen's acceptance tests are in this leaf's `verify:` field in the manifest, so they must pass here.
4. Teach the verify-ai4good skill the new screen: one file in .claude/skills/verify-ai4good/features/ for the screen and one for each new edge function, as features/README.md says, with a row for each in its table. If the screen needs prepared data, add a script in .claude/skills/verify-ai4good/scripts/.
5. Use the verify-ai4good skill to drive the real screen through the new feature file, and capture the evidence.
6. Remove or move each test that the screen design stage marked to retire.

Done when: the screen's acceptance tests pass at the integration tier, the verify-ai4good feature map lists the screen, and its evidence is in the pull request.

Acceptance tests: tests/at/suites/req-007/h-invitation-screen.test.ts (AT-007.33 to .43, integration tier); expected file tests/at/expected/req-007.json.

Inputs from the earlier stages: canvas copy design/canvas/volunteer-invitation/project/, build brief and architecture loop/items/AI4DEV-303/, port src/components/volunteer-invitation/port.ts, fixture transport design/astra/src/volunteer-invitation-fixture-port.ts.

Coordinator note (2026-12-18): log_volunteer_match_event needs an 'expired' branch, or the expiry update fails on the not-null reason; expiry is what turns AT-007.17 green after the open match-log test pull request.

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
Before the pull request, run deslop, the comment audit (no-comments) and interrogate on the diff, and post a one-line thread message for each skill invoked.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types the squash merge. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-306`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. In the cloud, serve functions with
  `bunx supabase functions serve --env-file supabase/functions/.env` (see project memory on the
  CA bundle lines).
- codex and agy need a sign-in once per fresh VM. The session banner says when.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-007 --tier loop --expect` (this stage is the loop tier) as background shell commands that
  write to a file. Read back only the exit code and the green and red counts.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
