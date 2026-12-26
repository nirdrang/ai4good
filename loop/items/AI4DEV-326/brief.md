# Brief for AI4DEV-326 (coordinator wake loop)

Chain: AI4PM-49 (proactive dev coordinator) > AI4DEV-325 (proactive dev coordinator dev root) > AI4DEV-326 (coordinator wake loop)
Branch: claude/project-thread-ai031i (cloud project thread; the PR body carries `Closes AI4DEV-326`)
PRD slice (loop/out/pure-s5-req-021-026.md, REQ-026, verbatim):

#### REQ-026: Platform Task Management (Linear as system of record)

Linear is the task system of record: real-time signals per event and per actor; an enforceable read/write split; no merge conflicts under parallel worktrees; a hosted backlog that exists before any code is cloned; and per-volunteer attribution.

**Model (two trees):** task state lives in Linear — one free workspace per project carrying TWO trees. The **PM tree** holds requirement-level items deduced from the Discovery scope doc (seeded at kickoff alongside the PRD bootstrap item); it is the ONLY tree the NGO-facing panel and assistant read (via the platform's read-only mirror), and the only tree carrying NGO-facing authority. The **dev tree** holds the volunteer's generated decomposition (REQ-036) and working items; it is the volunteer's working space — its state is working data, never NGO-facing authority. Volunteers and their agents (under the volunteer's identity) read, self-assign, and comment. **PM-tree status authorities, no others:** a pull authorizes In Progress on a requirement item (the volunteer's explicit pull via the Skill, or the coordinator's pull under that volunteer's push), and only verified completion — the requirement's linked dev work merged and its acceptance evidenced, recorded against the pull — authorizes Done; every other PM-tree status change is reverted. Dev-tree items use Linear's vendor-native mechanics as shipped, including the GitHub integration's merge-to-Done. The NGO never touches Linear; its Linear-visibility surfaces are exactly two PM-projection consumers — the status panel and the read-only project assistant (REQ-033) — and the panel is the only structured-tree surface. GitHub Issues (dev-internal code work: bugs, refactors, technical debt — never deliverable or scope authority; anything required for P0 acceptance must be represented in Linear) and Linear comments stay dev-internal; NGO conversation stays on the comment thread, except a requirement-anchored NGO comment is relayed onto that requirement's PM-tree item for the volunteer (REQ-015).

**Ownership asymmetry (deliberate):** delivery infrastructure is NGO-owned (the Lovable workspace, the repo); coordination infrastructure is platform-owned (Linear, the gateway) and never transfers. After completion the workspace sits dormant at $0 and the final tree is preserved with the repo. Any paid tier is paid by the platform.

**UI work from Design sign-off:** The closed PRD supplies the screens for UI Design review (REQ-036). A developer's sign-off creates or updates one UI development item for that screen. The item links to its PM requirement and the exact accepted screen revision, with the review decisions and sign-off actor and time. Retries and later sign-off update the same item. Reopening a screen retains the item's last accepted revision until the next sign-off. Updating the revision preserves existing work state and history. A signed-off screen becomes available in Build subject to its own dependencies, without waiting for other screens. There is no overall Ready to build gate. Screen sign-off does not complete development work or change PM requirement status. The NGO sees Design discussions and review status, never the generated development board.

**Provisioning:** each project is assigned its Linear workspace at kickoff with no manual step on the kickoff critical path — the volunteer is invited and the PRD bootstrap item is seeded (REQ-036). Provisioning that cannot complete surfaces as an external-dependency blocker rather than stalling silently or inventing a sub-state. The pilot runs on Linear's free tier, risk accepted (→ RM-30).

**Decomposition (from the closed PRD):** kickoff seeds the PM scope requirements and bootstrap, with an empty development tree. After the developer closes the PRD and the last screen in UI Design is signed off, one background job writes the plan from the frozen PRD (REQ-036). Update PM requirements in place using stable requirement identifiers. Create or update one development parent per story and one sub-issue per acceptance criterion, with PM requirement links, priorities, and blocking relations. Retain session-sized briefs and coverage manifests. Reuse stable project, revision, requirement, and work identifiers on retry. UI work that needs a screen keeps its Design dependency; sign-off updates that planned item instead of duplicating it. The coordinator retains the pilot spot-check. Package completion supplies bootstrap evidence but does not complete product requirements.

**Pull and push workflow:** the pull operates on the PM TREE — pulling a requirement item is the commitment signal (marking it in progress) and binds attribution to it; volunteers pull the next unblocked requirement. **Push:** the project coordinator is the project's AI agent (not the platform's human coordinator role). A volunteer may ask it once to push the project. While that push is on, the coordinator acts like a project manager that keeps both boards moving: when the push is asked for or resumed, and each time an item is done or becomes unblocked, it starts all unblocked work without a further request — on the PM tree as a pull made for the volunteer who asked (the standing push request is that pull's authority, and the pull binds attribution to that volunteer), on the dev tree by starting the next unblocked dev item under a pulled requirement. Each requirement the coordinator pulls runs in its own coordinator thread, which counts as that requirement's worktree for the binding and the one-in-progress norm. It stops and asks only at a major decision: a merge, a deploy, spending beyond the project's fuel, a delete, an unanswered product question, a conflict with an earlier ruling, or a message outside the project. The volunteer can pause or resume the push at any time; paused, the coordinator starts nothing. The push ends when its volunteer is released or removed from the project. It reports each board action it takes to the volunteer. Without a push request the coordinator never starts work. PM items carry their OWN blocking relations (seeded from the scope doc's dependencies); a PM requirement is pullable when its PM-level blockers are done — dev-tree relations never determine PM pullability. Within a pulled requirement, the volunteer works its dev-tree items with vendor-native tooling at their own discretion. Norms: one PM requirement in progress (one per worktree if parallel), pull before starting, comment when blocked, never move PM-tree status by hand. Onboarding: match → invite → browse the PM tree (before cloning anything) → the first work session connects task access → the first pull activates attribution. An in-progress issue with no branch activity for N days raises a coordinator flag proposing return to the backlog. Agentic loops are permitted (handling is loop-agnostic); the template ships a reviewer agent; a loop degrades on auth failure and its PRs never auto-merge. **[DECISION: OD-1 — reviewer identity + merge authority, per project.]**

**Write authority (real-signals enforcement, PM tree):** volunteers and agents read, comment, and pull — never change PM-tree status directly. In Progress flows from a pull — the volunteer's own, or one the coordinator makes under that volunteer's push; Done flows from verified completion; the platform creates PM items (kickoff seeding; v1 scope-addition items are volunteer-created, REQ-025), invites, reverts, and cancels. The NGO holds no Linear seat. Vendor permissions cannot allow pull-and-comment while blocking status changes, so PM-tree enforcement is detect-and-revert: any PM-tree status change not backed by its authority is reverted with an explanatory comment and a low-tone notification to the volunteer. The dev tree is exempt — its vendor-native automations run as shipped and are never reverted. Agent actions attribute to the volunteer, who owns them.

**Lifecycle hooks:** accepted scope additions are volunteer-created linked tasks (REQ-025) (→ RM-10). At completion, lower-priority not-started issues cancel while top-priority never auto-cancels (completion requires all done, REQ-012); volunteer membership is removed, the final tree is preserved with the repo, and the mirror goes read-only. On abandonment, the ex-volunteer's in-progress issues return to the backlog.

**Acceptance criteria:**
- [ ] NGO-visible task state derives solely from observed PM-TREE Linear events and platform lifecycle actions, and is public; dev-tree state never reaches an NGO surface.
- [ ] A Linear workspace is assigned at kickoff with no manual step on the critical path; if none can be assigned, an external-dependency blocker is raised.
- [ ] Kickoff seeds the PM tree (scope requirements + bootstrap); post-gate decomposition pushes the dev tree's session-sized briefs with blocking relations (pilot spot-check), each related to its PM requirement.
- [ ] Screen sign-off creates or updates one UI development item with its requirement, accepted revision, review decisions, actor, and time. Repeated requests do not create duplicates.
- [ ] Build can use one signed-off screen while other screens remain in review or wait for NGO input. Reopening and re-signing preserve the item's identity, work state, and history.
- [ ] PM-tree In Progress flows only from a pull: the volunteer's explicit pull, or a pull the coordinator makes while that volunteer's push is on; PM-tree Done flows only from verified completion; detect-and-revert enforces both and notifies. Dev-tree items use vendor-native mechanics (incl. merge-to-Done), exempt from revert.
- [ ] The status panel conveys current work, the PM-tree hierarchy, and recent activity. Panel scope beyond that and NGO-introduction mechanics: **[DECISION: OD-2.]**
- [ ] While a volunteer's push is on, the coordinator starts every unblocked PM requirement and dev item without a further request, including work already unblocked when the push is asked for or resumed, stops only at a major decision, and reports each board action; paused, ended, or never requested, it starts nothing.

---

Manifest leaf (loop/decomp/req-026.md, D4.L4): push: once a volunteer asks for a push, the coordinator starts every unblocked PM requirement (as a pull bound to that volunteer, which detect-and-revert accepts) and every unblocked dev item, reports each board action, stops at major decisions, and starts nothing while paused [d119] · verify: AT-026.29,30 · blocked-by: L1
(AT-026.12 sits on D4.L1, pull mechanics; this item builds its push half: no push or paused push starts nothing.)

Change order: design/change-orders/022-coordinator-pushes-on-request.md (d119).
Proposal and research: .taskmaster/docs/proposals/proactive-dev-coordinator/ (README, research/).

Item text:
Goal: prove the proactive coordinator on one project without spending anything on worker sandboxes. This is step 1 of the proposal's first step.

Scope:

* An events inbox in Supabase, plus one coordinator turn per project at a time. The turn runs as a tool loop in an edge function, on the OpenAI API (founder 2026-11-27: "Open AI for the api level"), with pg_cron to sweep and remind.
* Wakes: a volunteer message, a board change (Linear webhook plus an hourly board read to catch dropped events), an answered ask, and a timer.
* The volunteer's push state: off, on or paused, ending when the volunteer leaves the project (REQ-026, d119).
* Under a push, it reads both boards and starts unblocked PM requirements as pulls bound to the volunteer. The push request is the pull's authority, so detect-and-revert leaves the pull in place. It reports each board action.
* Open asks: merge, sign-in, product decision. Each records since when and what it blocks. They go to the volunteer as cards with a recommendation, and a reminder fires on a clock.
* It stops at the major decisions REQ-026 lists.
* There are no worker threads. "Start" moves the board and posts the brief. The volunteer or a later item runs the work.

Tests: AT-026.12, AT-026.29 and AT-026.30, apart from the dev-thread part of AT-026.29, which waits for worker threads.

Depends on PR 172 (REQ-026 change) merging.

Acceptance tests: .taskmaster/docs/acceptance/at-req-026.md (AT-026.12, .29, .30). No tests/at/suites/req-026/ exists yet; create it and register the three ids through `atTest`, with an expected manifest under tests/at/expected/req-026.json. The dev-thread part of AT-026.29 stays pending.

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
In the pull request title and body, name no item id except this branch's own.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Merge rule (Nir, 2026-12-26, replaces "the founder says merge"): "From now on, merge every PR that is green, reviewed and has no open question, without asking me." Merge when CI is green on the exact head, the reviews (deslop, comment audit, interrogate) are finished with their findings settled, and no question to Nir and no usability hint is open.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: squash merge through `gh api -X PUT repos/nirdrang/ai4good/pulls/<n>/merge -f merge_method=squash`.
   Delete no branch and no worktree (founder 2026-09-06).
3. Invoke `/controller done AI4DEV-326`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. In the cloud, a new edge function needs
  `bunx supabase functions serve --env-file supabase/functions/.env` (run in the background).
- codex and agy are not signed in on this VM. Send any sign-in code to the coordinator in one
  message (never in the thread), per the project rule.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-026 --tier integration --expect` as a background shell command that
  writes to a file. Read back only the exit code and the green and red counts.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- Discovery's OpenAI key in the cloud env is DISCOVERY_API_KEY (DISCOVERY_PROVIDER=openai-responses);
  the coordinator turn calls OpenAI from an edge function only (UI holds no secret).
