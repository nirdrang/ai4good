# Brief for item 567 (coordinator screens build)

Chain: item 241 (proactive dev coordinator, the requirement) > item 567 (coordinator screens build)
Branch: claude/project-thread-cgzo6p (reused cloud project thread; the board's branch name is item-567-screen-build-coordinator-screens-d7-l2)
Blocked by: item 432 (coordinator screens design), done, merged in pull request 198. Blocks: item 568 (coordinator screens wiring).
Pilot scope: the coordinator moved this item into the pilot on 2026-12-31 (plan in /mnt/project-files/pilot-to-full-app/items.md): the volunteer directs the NGO's whole build from these screens. The plan leaves the Memory page out of the pilot's wiring. This build keeps the Memory page, because AT-026.37 and the rules that govern replies (AT-026.36, design decisions 8, 32, 36, 38) are part of this item's tests and boards; leaving it out would leave a pending test and change the reviewed design.
PRD slice: loop/out/pure-s5-req-021-026.md, REQ-026 (platform task management), the push paragraph, verbatim:

**Pull and push workflow:** the pull operates on the PM TREE — pulling a requirement item is the commitment signal (marking it in progress) and binds attribution to it; volunteers pull the next unblocked requirement. **Push:** the project coordinator is the project's AI agent (not the platform's human coordinator role). A volunteer may ask it once to push the project. While that push is on, the coordinator acts like a project manager that keeps both boards moving: when the push is asked for or resumed, and each time an item is done or becomes unblocked, it starts all unblocked work without a further request — on the PM tree as a pull made for the volunteer who asked (the standing push request is that pull's authority, and the pull binds attribution to that volunteer), on the dev tree by starting the next unblocked dev item under a pulled requirement. Each dev item the coordinator starts runs in its own coordinator thread with its own branch; the threads of one requirement share that requirement's binding and count together as its one worktree for the one-in-progress norm. It stops and asks only at a major decision: a merge, a deploy, spending beyond the project's credit, a delete, an unanswered product question, a conflict with an earlier ruling, or a message outside the project. The volunteer can pause or resume the push at any time; paused, the coordinator starts nothing. Pausing the push does not pause threads that are already running; the coordinator says so, and the volunteer can pause or stop running threads too. A thread the volunteer stopped is never restarted by the push; only the volunteer starts it again. A new piece of work the NGO asks for becomes a suggestion on the PM tree and turns into work only when the volunteer accepts it under the scope-addition rules (REQ-025): accepting records the volunteer's acceptance in the project discussion and creates the linked requirement item in the volunteer's name, both before any work starts. The push ends when its volunteer is released or removed from the project. It reports each board action it takes to the volunteer. Without a push request the coordinator never starts work. PM items carry their OWN blocking relations (seeded from the scope doc's dependencies); a PM requirement is pullable when its PM-level blockers are done — dev-tree relations never determine PM pullability. Within a pulled requirement, the volunteer works its dev-tree items with vendor-native tooling at their own discretion. Norms: one PM requirement in progress (one per worktree if parallel), pull before starting, comment when blocked, never move PM-tree status by hand. Onboarding: match → invite → browse the PM tree (before cloning anything) → the first work session connects task access → the first pull activates attribution. An in-progress issue with no branch activity for N days raises a coordinator flag proposing return to the backlog. Agentic loops are permitted (handling is loop-agnostic); the template ships a reviewer agent; a loop degrades on auth failure and its PRs never auto-merge. **[DECISION: OD-1 — reviewer identity + merge authority, per project.]**

Item text:

The screen build stage of the coordinator screens, for REQ-026 (deliverable D7). poteto-mode runs this item, with its feature playbook and these steps.

1. Read the canvas copy in design/canvas/coordinator/project/ and the review record design/canvas/coordinator/review.md. Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
2. Build the real components in src/components/coordinator/, with the app's own UI stack: the code that ships, not a mock. That means TanStack Start routes, shadcn/ui components, Tailwind with the tokens in src/styles.css, and the Vercel AI SDK (`useChat` from `@ai-sdk/react`) for chat. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board, and build any viewport that the review record moves to this stage. The canvas copy is a specification of what the screen shows and does, not source to paste: rebuild each part in the app's stack, and carry over no canvas comment, class name, inline style, or fixture shortcut. Copy only the data-testid handles.
3. Put only the sample-data transport and the sample data in design/astra/. The shell there imports the real components. No screen logic lives in design/astra/.
4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
5. Bind the screen tests to the data-testid handles on the canvas copy, so that the same test file runs on the sample-data shell and on the real route.
6. Run `bun run at:verify req-026 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
7. Run the Codex review on the running sample-data shell, with the prompt, the model, and the command in .claude/skills/ui-design/codex-review.md and the persona and tasks in the review record. Start Codex directly, not through provider dispatch. Fix each interaction that does not work, and run both checks again until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
8. Run the comment audit over the diff and also over each file under src/ that the screen imports and this diff does not change. A comment that an earlier stage left in such a file is in scope.

Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.

**Blocked by:** D7.L1 (item 432, Coordinator screens: screen design (project chat, threads, thread page), done)
**Manifest:** `loop/decomp/req-026.md`, deliverable D7 leaf L2, revision `cc6a523f`

Review record: design/canvas/coordinator/review.md binds this item, including "Hints and findings declined" (polish it assigns to screen build) and "Known gaps".

Acceptance tests: AT-026.31 to AT-026.42, pending today in tests/at/suites/req-026/s-screens.test.ts. They must turn green at the loop tier here, and at the integration tier in screen wiring. Their full text is .taskmaster/docs/acceptance/at-req-026.md lines 63 to 74; it binds this item. AT-026.42 checks chat answers from a real model; at the loop tier the build proves the confirm strip and the state answers on the sample transport, and the model part stays for screen wiring.

Run facts: Codex and Gemini are signed in to this thread. Gemini runs once at most, on the final version (allowance resets 2 January 21:55 Israel time); if it is unavailable, record that and go on. UI choices go to the persona vote in the thread "Judge open UX decisions with personas", not to the founder. Usability hints from the Codex review go to that vote too (founder rule 2026-12-31 06:13Z); the founder gets a phone-size video per persona when the build is ready.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
Send a question whose answer is a fact or a short list to a subagent, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the pull request title and body, name no item id except this branch's own, and name other
work in words. Put the line `Closes #567` in the body, alone on its line. Put no closing word
next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking:
   `gh pr merge <n> --squash`. Delete no branch and no worktree.
2. Invoke `/controller done 567`.

## The evidence bar
- `bun run at:verify req-026 --tier loop --expect` passes on the final head, run as a
  background shell command. Name each check, its exit code, its counts and its timestamp in
  the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`.
  This stage needs no database: the shell runs on sample data.
- No IPv6: start Vite with `--host 127.0.0.1`.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
