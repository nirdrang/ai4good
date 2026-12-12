# Brief for AI4DEV-303 (volunteer invitation screen build)

Chain: AI4PM-31 (volunteer profile and matching) > AI4DEV-291 (matching dev root) > AI4DEV-303 (volunteer invitation screen build)
Branch: claude/project-thread-tk2mau (cloud branch; the item is linked in the pull request body with one `Closes AI4DEV-303` line)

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

> The screen build stage of the Volunteer invitation and consent screen, for REQ-007. poteto-mode runs this item, with its feature playbook and these steps.
>
> 1. Read the canvas copy in design/canvas/volunteer-invitation/project/ and the review record design/canvas/volunteer-invitation/review.md. Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
> 2. Build the real components in src/components/volunteer-invitation/, with the app's own UI stack: TanStack Start routes, shadcn/ui components, Tailwind with the tokens in src/styles.css, and the Vercel AI SDK for any chat. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board. Rebuild each part in the app's stack; copy only the data-testid handles.
> 3. Put only the sample-data transport and the sample data in design/astra/. No screen logic lives there.
> 4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
> 5. Bind the screen tests to the data-testid handles on the canvas copy.
> 6. Run `bun run at:verify req-007 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
> 7. Run the Codex review on the running sample-data shell, as .claude/skills/ui-design/codex-review.md says, until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
> 8. Run the comment audit over the diff and over each file under src/ that the screen imports.
>
> Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.

Acceptance tests: AT-007.33 to AT-007.44 (manifest `loop/decomp/req-007.md` D6, decision d113), written in `.taskmaster/docs/acceptance/at-req-007.md` section H and registered as pending in `tests/at/suites/req-007/z-pending.test.ts`. This item turns them green at the loop tier against the sample-data shell. The design stage's inputs: canvas copy `design/canvas/volunteer-invitation/project/` (canvas version 13, https://claude.ai/artifact/WfBYBWYPcoc1P6YVmv4zLB), review record `design/canvas/volunteer-invitation/review.md` (its "hints for screen build" and browser Back with real routes carry into this stage). Canvas boards render about 100 ms after the load event, so persona scripts wait for the screen before they click.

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
3. Invoke `/controller done AI4DEV-303`. That skill does the board steering.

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
