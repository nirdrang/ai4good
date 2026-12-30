# Brief for AI4PM-50 (cadence from work states)

Chain: AI4PM-50 (cadence from work states), standalone requirement change. Related: the project page requirement (AI4PM-36) and the proactive dev coordinator topic (AI4PM-49).
Branch: claude/project-thread-mx86ws (cloud thread branch; Linear's own name is nirdrang/ai4pm-50-cadence-from-coordinator-work-states-not, unused because the cloud session may push only to its thread branch)

PRD slice (verbatim, the lines this change rewrites):

- `loop/out/pure-s1-framing.md` Promise §6: "NGOs are steered toward small, frequent funding steps; each fuel run-out is a review of visible work — the PM task view (REQ-026), commit cadence (REQ-010), and the volunteer's next steps — before top-up. Low-fuel blockers (REQ-024) make stepwise funding the path of least resistance."
- `loop/out/pure-s4-req-007-012.md` REQ-008: "- Code events feed cadence stats and task linkage from repo creation; on the DEV tree, a leaf flips done on its PR merge via the GitHub integration (vendor-native); NO GitHub event moves a PM item — PM In Progress comes only from the pull, PM Done only from verified completion, and every other PM transition only from authorized platform actions, never manual edits (REQ-026)."
- `loop/out/pure-s4-req-007-012.md` REQ-010: "- **Cadence stats (v1 minimal):** liveness is measured from **both PM-requirement progression and commit activity** (not commits alone) — recent movement versus the prior period, and time since the last of either — with a stale-activity indication during build (→ RM-23). Promise §6's two progress signals (the requirement view and commit cadence) stay intact."
- `loop/out/pure-s4-req-007-012.md` REQ-011: "- **In-progress showcase** (public): a project under build surfaces a live card modeled on a code-host's project view — requirement-tree progress, cadence (requirement progression + commit activity), the language/stack, time since last activity, ..."
- `loop/out/pure-s5-req-021-026.md` REQ-024: "... cadence stats note when work is blocked on NGO action or fuel. ..."
- `loop/out/pure-s6-req-027-036.md` REQ-013: "- v1: for each project, ... plus cadence signals (last commit, requirements done of total, current requirement) (→ RM-23); ..."

Item text (Linear AI4PM-50, verbatim):

> Nir, 2026-12-19 (project thread): "I want a new item filed and worked on that changes the way we deal
> With cadence and progress. I like the way you are tracking in the cordinator open items idle and done in our proactive cordinator we should have something like this and this will be our cadence signal
> Not requiring sophisticated GitHub integration for that all local
> To our backend"
>
> What changes: today the PRD measures cadence from requirement progression and commit activity read from GitHub. The new rule: cadence comes from the work states of the project's coordinator items, the way the Claude Projects coordinator tracks threads: open and working, waiting on someone (idle), and done. The states live in our own database. Cadence needs no GitHub event feed.
>
> Reading taken (to confirm): commits stop being a cadence input (GitHub stays for code, pull requests and the dev-tree leaf flip on merge). Cadence = items per state, movement between states versus the prior period, time since the last state change, and the oldest waiting item's age and on whom (NGO, volunteer, fuel). The work items are the proactive coordinator's items; until it runs, the platform's own actions write the states.
>
> Scope: (1) PRD change through the doc-sync ritual: REQ-010 cadence clause, Promise §6, cadence lines in REQ-008, 011, 013, 024; acceptance tests that assert commit cadence are restated. (2) Backend: one work-state table and one cadence read, local to Supabase. Screen presentation is out of scope (screen design).

Acceptance tests: the cadence tests in `.taskmaster/docs/acceptance/at-req-010.md` (AT-010.16, .17, .18), `at-req-011.md` (AT-011.08 cadence part), `at-req-013.md` (AT-013.02), `at-req-024.md` (AT-024.22), `at-req-008.md` (AT-008.12 cross note); bodies under `tests/at/suites/req-010/z-pending.test.ts` stay pending (screens not built); `bun run at:check` must stay green.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
The PRD change goes through the `doc-sync` fold (requirement-text class, founder ruling as decision d118).
In the pull request title and body, name no item id except this item's own.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. `gh api` squash merge. Delete no branch and no worktree.
3. Invoke `/controller done AI4PM-50`.

## The evidence bar
- `bun run at:check` and the PRD assembly gate (`loop/assemble-pure.ps1`, `loop/decomp/check-tree.ps1`) pass on the final head.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
