# Brief for AI4DEV-327 (coordinator screen design)

Chain: AI4DEV-49 (design work) > AI4DEV-327 (coordinator screen design). Related dev root: AI4DEV-325 (proactive coordinator root), under AI4PM-49 (proactive dev coordinator).
Branch: claude/project-thread-54q2f3 (cloud project thread; the Linear branch name is nirdrang/ai4dev-327-coordinator-screens-screen-design, and the pull request links the item with one line `Closes AI4DEV-327`)
PRD slice: loop/out/pure-s5-req-021-026.md, REQ-026 "Platform Task Management", line 100 (pull and push workflow) and line 114 (push acceptance criterion), verbatim:

**Pull and push workflow:** the pull operates on the PM TREE — pulling a requirement item is the commitment signal (marking it in progress) and binds attribution to it; volunteers pull the next unblocked requirement. **Push:** the project coordinator is the project's AI agent (not the platform's human coordinator role). A volunteer may ask it once to push the project. While that push is on, the coordinator acts like a project manager that keeps both boards moving: when the push is asked for or resumed, and each time an item is done or becomes unblocked, it starts all unblocked work without a further request — on the PM tree as a pull made for the volunteer who asked (the standing push request is that pull's authority, and the pull binds attribution to that volunteer), on the dev tree by starting the next unblocked dev item under a pulled requirement. Each requirement the coordinator pulls runs in its own coordinator thread, which counts as that requirement's worktree for the binding and the one-in-progress norm. It stops and asks only at a major decision: a merge, a deploy, spending beyond the project's credit, a delete, an unanswered product question, a conflict with an earlier ruling, or a message outside the project. The volunteer can pause or resume the push at any time; paused, the coordinator starts nothing. The push ends when its volunteer is released or removed from the project. It reports each board action it takes to the volunteer. Without a push request the coordinator never starts work. PM items carry their OWN blocking relations (seeded from the scope doc's dependencies); a PM requirement is pullable when its PM-level blockers are done — dev-tree relations never determine PM pullability. Within a pulled requirement, the volunteer works its dev-tree items with vendor-native tooling at their own discretion. Norms: one PM requirement in progress (one per worktree if parallel), pull before starting, comment when blocked, never move PM-tree status by hand. Onboarding: match → invite → browse the PM tree (before cloning anything) → the first work session connects task access → the first pull activates attribution. An in-progress issue with no branch activity for N days raises a coordinator flag proposing return to the backlog. Agentic loops are permitted (handling is loop-agnostic); the template ships a reviewer agent; a loop degrades on auth failure and its PRs never auto-merge. **[DECISION: OD-1 — reviewer identity + merge authority, per project.]**

- [ ] While a volunteer's push is on, the coordinator starts every unblocked PM requirement and dev item without a further request, including work already unblocked when the push is asked for or resumed, stops only at a major decision, and reports each board action; paused, ended, or never requested, it starts nothing.

---

Also read: design/change-orders/022-coordinator-pushes-on-request.md (decision d119, the push), .taskmaster/docs/proposals/proactive-dev-coordinator/README.md (behavior list and founder rulings), design/change-orders/021-fuel-is-called-credit.md, the cadence work-state names (AI4PM-50 branch and memory note), design/ui-ux-instructions.md (volunteer and NGO navigation), and design/canvas/project-page/ and design/canvas/volunteer-home/ (screens this one must feel consistent with). The private mock to start from: https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN. The wake-loop backend is being built in parallel (PR 184).

Item text:

Screen design stage (ui-design skill) for the coordinator's screens. Start from the private mock: [https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN](<https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN>)

The screens are the volunteer's desktop and phone views, plus the NGO's phone view.

Founder rulings to carry over:

* The layout is a full clone of Claude Projects. The project chat with the coordinator is home. A Project chat | Threads switch sits at the top. The Threads pane groups threads by state, and each group collapses. Each thread shows a ring, its last update, a PR chip, an outputs chip, an unread dot, and search. The thread page pins step badges at the top.
* A Push on/paused pill and a "What I did on your boards" card.
* Credits replace fuel, with no icon. Credits show as a bar only, green, yellow or red, with no dollar amounts. Credits are project-wide, not per thread. The "What used the credits" breakdown stays.
* Memory works with a brain mark only, plus an editable Memory page. A Questions panel gives links.
* The NGO gets the "Your app so far" progress card: a fixed 100%, parts done, being built, waiting and not started, answers owed, and steps per week. It reuses the work-state names from the cadence item.
* Walkthrough videos show a touch circle, with one video for the NGO and one for the volunteer.
* Usability hints are decided by a persona panel. Only critical hints go to the founder.

Screen build and screen wiring leaves follow under the coordinator dev root.

The manifest loop/decomp/req-026.md has no deliverable for this screen yet. This stage adds `### D7 — Coordinator screens [ui-screen: coordinator]` with its three leaves.

Done when: the lead has decided the screen is complete, the canvas copy is in design/canvas/coordinator/project/, and the new acceptance tests are pending stubs.

Acceptance tests: .taskmaster/docs/acceptance/at-req-026.md (no suite under tests/at/suites/ yet); none turn green in this stage. New ids register as pending stubs in tests/at/suites/req-026/.

## The ask
Follow the ui-design skill. It opens the pull request and closes the item.
In the pull request title and body, name no item id except this branch's own.
Merge rule (founder 2026-12-26): merge when CI is green, reviews are finished with every finding settled, and no question to the founder is open, including unanswered usability hints.

## Environment facts
- One database, the stack `supabase/config.toml` describes. This item commits no app code and needs no database.
- codex needs `codex login --device-auth` once per fresh VM; agy needs a pasted Google code. Codex codes go to the coordinator; Gemini links are posted in this thread.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- The `mechanical` agent takes the merge commands; spawn it with no `model` parameter.
