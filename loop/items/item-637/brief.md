# Brief for item-637 (NGO trial screen build)

Chain: item 241 (proactive dev coordinator) > item 637 (NGO trial screen build)
Branch: claude/project-thread-mquesu (a reused project thread: the item branch `item-637-screen-build-ngo-trial` is not used)

PRD slice:

From `loop/out/pure-s3-req-001-006.md`, REQ-005.5 (project lifecycle state-transition table), line 106, verbatim:

- **Build stages.** From the PRD's close until completion, an `in_progress` project also has a build stage that says where the NGO's app is: `building`, `ngo_trial`, `online`, `complete`. A build stage is not a lifecycle state, and `complete` is reached in the same step as `completed`. One closed table lists the moves and who may make each: the system starts `building` when the PRD closes; the assigned volunteer or a platform admin moves `building` → `ngo_trial`; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `building` with a note about the problem; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `online`; only the completion check moves `online` → `complete`. Every other move is refused, for people and for workers alike, and each move leaves an append-only record of actor, time, from and to. Whether the NGO must agree before `online`, and who merges a change, are not decided; the stages do not depend on either.

From `loop/out/pure-s5-req-021-026.md`, REQ-026 (platform task management), lines 90 and 92, verbatim:

**Model (two trees):** task state lives in Linear — one free workspace per project carrying TWO trees. The **PM tree** holds requirement-level items deduced from the Discovery scope doc (seeded at kickoff alongside the PRD bootstrap item); it is the ONLY tree the NGO-facing panel and assistant read (via the platform's read-only mirror), and the only tree carrying NGO-facing authority. The **dev tree** holds the volunteer's generated decomposition (REQ-036) and working items; it is the volunteer's working space — its state is working data, never NGO-facing authority. Volunteers and their agents (under the volunteer's identity) read, self-assign, and comment. **PM-tree status authorities, no others:** a pull authorizes In Progress on a requirement item (the volunteer's explicit pull via the Skill, or the coordinator's pull under that volunteer's push), and only verified completion — the requirement's linked dev work merged and its acceptance evidenced, recorded against the pull — authorizes Done; every other PM-tree status change is reverted. Dev-tree items use Linear's vendor-native mechanics as shipped, including the GitHub integration's merge-to-Done. The NGO never touches Linear; its Linear-visibility surfaces are exactly two PM-projection consumers — the status panel and the read-only project assistant (REQ-033) — and the panel is the only structured-tree surface. The NGO's coordinator pages add no third consumer: "Your app so far" shows the panel's data, and the NGO's chat answers as the assistant does, from the same mirror. Three things from the build reach the NGO through the coordinator screens: the number of parts and steps done for each requirement, which the coordinator records on the PM-tree item when a step ends, so the PM tree stays the source; a thread the volunteer invites the NGO into, told in plain words; and, during the NGO trial, the NGO's own trial reports with the state and reason the volunteer gives each one (d130). Dev item ids, relations, comments, and agent logs never reach the NGO. GitHub Issues (dev-internal code work: bugs, refactors, technical debt — never deliverable or scope authority; anything required for P0 acceptance must be represented in Linear) and Linear comments stay dev-internal; NGO conversation stays on the comment thread, except a requirement-anchored NGO comment is relayed onto that requirement's PM-tree item for the volunteer (REQ-015).

**NGO trial (d130):** while a project's build stage is `ngo_trial` (REQ-005.5), the NGO's coordinator home shows the app to try: "Try your app" opens it, the parts built and the parts not yet built are listed, and the NGO has two answers. "This doesn't work" sends the assigned volunteer a report that names one built part, or "something else", and says what happened; the NGO also says whether its team can keep trying. A report that stops the team's use is the NGO admin's `ngo_trial` → `building` move, with the report as its note; any other report leaves the stage as it is. The NGO sees each of its reports with its state: sent, being fixed, fixed and waiting for the NGO's check, or not changed, with the volunteer's reason. On a fixed report the NGO says that it works now, or that it still does not, which sends a new report about that fix. "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage; a later send-back keeps the statement on record; whether that statement is needed before `online` is not decided. A trial report names a part in plain words only: it is not a comment anchor under REQ-015, and no dev-tree item or id reaches the NGO through it. The volunteer sets the states being fixed, fixed and not changed. How a report becomes a fix is the volunteer's step and is not part of this screen.

Item text:

Build the real components of the NGO trial from the approved canvas, on sample data. Follow `.claude/skills/controller/screen-stages.md`.

**Done when:** the acceptance tests of the screen are green at the loop tier.

**Needs first:** item 636 (screen design: NGO trial).

The stage text from `.claude/skills/controller/screen-stages.md`, section "Screen build", with `<screen>` = `ngo-trial` and `<req>` = `req-026`, applies as written.

What the design stage left in the repository:
- Canvas copy: `design/canvas/ngo-trial/project/` (Main.dc.html with prop `start`, and the wrappers TrialBuilding, TrialReports, TrialSentBack, TrialWorked; canvas.json).
- Review record: `design/canvas/ngo-trial/review.md` (persona, tasks, decisions with reasons, hints).
- Persona prompt used in design: `loop/items/item-636/codex-review/prompt-ngo.md`.
- Manifest: `loop/decomp/req-026.md`, D8 (NGO trial); its screen wiring leaf lists `verify: AT-026.43,44,45,46,47`.

Acceptance tests: `tests/at/suites/req-026/s-screens.test.ts` (AT-026.43, AT-026.44, AT-026.45, AT-026.46, AT-026.47, pending today), with the expected manifest `tests/at/expected/req-026.json`. Ids defined in `.taskmaster/docs/acceptance/at-req-026.md`.

Kept out of this item (open founder decisions, coordinator note of 2026-12-31): whether the NGO must say OK before the app goes online, and where the finished app is hosted. The screen says only that neither answer puts the app online.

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
When the item meets a UX choice where two options both fit, a persona's usability hint, or a
UI question for the founder, follow `/ux-decision` before you hand the work to a writer.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words. Put the line `Closes #637` in the body, alone on its line.
The merge closes the item through that line; the branch name alone does not. Put no closing
word next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking.
2. Merge with `gh pr merge <n> --squash` (or the REST merge route). The merge closes the item
   through the `Closes` line. Delete no branch and no worktree.
3. Invoke `/controller done 637`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`.
  This stage runs at the loop tier and needs no database.
- Codex and Gemini are signed in in this thread. Gemini has no allowance until 2 January 21:55
  Israel time; record a dropout for any Gemini lane it cannot run.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-026 --tier loop --expect` as a background shell command that writes
  to a file. Read back only the exit code and the green and red counts.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
- A writer that dies after finishing its work is recovered by running the pin and committing
  the finished tree, not by rerunning the writer.
