# Brief for item 850 (lists show declined requests as new)

Chain: item 229 (public project listings requirement) > item 850 (lists show declined requests as new)
Branch: claude/project-thread-wn8efg (project thread branch; the pull request closes the item with one `Closes #850` line)
PRD slice: loop/out/pure-s4-req-007-012.md, REQ-011, verbatim:

> #### REQ-011: Public Project Listings (v1 read-only; browse/sort/filter machinery v1.5)
>
> v1 is a public, read-only listing of projects (newest-first), from intake submission onward, with exactly one volunteer action: marking interest ("candidate for this project"), which feeds the admin match log only. Matching is concierge (REQ-007); there is no NGO-facing apply queue, no filters/sort/scoring, and no NGO accept/decline (enforce-match). No algorithmic ranking or NGO-satisfaction weighting in v1.
> - **Intake card** (from intake submission until the NGO publishes): title, problem description, urgency, NGO name, state "Intake", and posted date — the intake need as submitted, never the Discovery conversation, files, or edit activity. title, summary, complexity tier, needed skills, cause tags (zero to three, whatever Discovery generated; display only — no cause-based filter or sort exists in v1), NGO name, and posted date — static attributes only, with no live stats, no dollar figure, and no candidate/interest count (candidacies are admin-only).
> - **In-progress showcase** (public): a project under build surfaces a live card modeled on a code-host's project view — requirement-tree progress, cadence (work-state counts and recent state changes, REQ-010), the language/stack, time since last activity, the assigned contributor, and the blocker chip (noninteractive; count + `info / warning / blocking` severity only — REQ-024) — so the public sees what ai4good is building. The open-project card stays identity-only (no blocker signal, no liveness beyond the posted date). Browse/sort/filter machinery stays v1.5; **popularity metrics (stars/forks/watchers) are never shown**.
> - (→ RM-8, RM-21, RM-24)
>
> Dependencies: REQ-007.

Item text, verbatim:

> Two project lists do not know that the planning chat declined a request.
>
> - **The public list:** the card keeps the label "New request". The text above the list says that a new request means that the brief is being shaped. No brief can come from a declined request.
> - **The list beside the request form, for the NGO:** the card says "Planning chat in progress" and offers "Continue the planning chat". The chat is closed to the NGO.
>
> On Your projects, the card of the same request says "Not a fit". Since 2026-12-31 its project page says "Not going ahead", in words that a persona vote chose, and visitors do not read there that ai4good declined it.
>
> This can happen in the pilot: the planning chat declines a need that a developer would have to maintain, or whose code would have to be secret.
>
> **Where (read on main at ac0c2c0e):** `src/components/project-intake/PublicList.tsx` and `ProjectsHome.tsx`, and the public card function in `supabase/migrations/20261208130000_intake_lifecycle_and_public_cards.sql`, which gives only the states `intake` and `open`.
>
> **Choose first, with a persona vote:** what the public card says, or whether a declined request leaves the public list. The project page and its link stay. The public list must not say that the request was declined, or why, unless the founder rules otherwise.
>
> **Look at in the same change:** the page of a declined project still shows the urgency and the size of the tool. Two voters found that not fully cleaned up.
>
> **Done when:** no public card presents a declined request as new, the NGO's list does not offer to continue its chat, and both agree with the project page.

Acceptance tests: the intake screen, AT-003.25 and AT-003.28 in tests/at/suites/req-003/h-intake-screen.test.ts, and the
project page, AT-010.27 and AT-010.28 in tests/at/suites/req-010/h-project-page-screen.test.ts. REQ-011 has no suite yet.

## What the code does today
- `public_project_cards()` returns every posted project. The state is `intake` for each project that has an intake, whatever
  happened later. It never reads `discovery_declines`.
- `intake_home()` returns the NGO's posted projects with no stage at all, so the list beside the request form gives every
  one the label "Planning chat in progress".
- `my_organizations()` already returns the decline, its reason and what could fit, for the Your projects page at /home.
- The project page says "Not going ahead" only while no volunteer is matched. After a match the page goes on.
- The NGO deletes a project, and edits its public text, only from this list (Edit the public card). The same text is on the
  project page, which stays public after a decline.
- A decline can be reversed by ai4good according to the requirement. No code does that today.

## The ask
Run this item in poteto-mode, Bug fix playbook, and open one pull request from this branch.
First settle the choices with `/ux-decision`: the public list after a decline, the NGO's card beside the request form, and
the urgency and size on the project page. The public list must not say that the request was declined, or why.
Leave src/components/coordinator/, its sample data in design/astra/ and the req-026 tests alone.
Change the requirement and its acceptance tests where the new behavior needs it.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex lane runs in the review thread,
through the host. Gemini has no allowance until 2 January, so plan without it.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Take in main first. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 850`.

## The evidence bar
- The changed checks fail before the fix and pass after it.
- `bun run at:verify <req> --tier loop --expect` and `--tier integration --expect` pass on the final head for each changed
  requirement.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
