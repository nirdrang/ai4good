# Brief for item-636 (NGO trial screen design)

Chain: item 241 (proactive dev coordinator) > item 636 (NGO trial screen design)
Branch: claude/project-thread-mquesu (a reused project thread: the item branch `item-636-screen-design-ngo-trial` is not used)

PRD slice:

From `loop/out/pure-s3-req-001-006.md`, REQ-005.5 (project lifecycle state-transition table), line 106, verbatim:

- **Build stages.** From the PRD's close until completion, an `in_progress` project also has a build stage that says where the NGO's app is: `building`, `ngo_trial`, `online`, `complete`. A build stage is not a lifecycle state, and `complete` is reached in the same step as `completed`. One closed table lists the moves and who may make each: the system starts `building` when the PRD closes; the assigned volunteer or a platform admin moves `building` → `ngo_trial`; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `building` with a note about the problem; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `online`; only the completion check moves `online` → `complete`. Every other move is refused, for people and for workers alike, and each move leaves an append-only record of actor, time, from and to. Whether the NGO must agree before `online`, and who merges a change, are not decided; the stages do not depend on either.

From `loop/out/pure-s5-req-021-026.md`, REQ-026 (platform task management), line 90, verbatim:

**Model (two trees):** task state lives in Linear — one free workspace per project carrying TWO trees. The **PM tree** holds requirement-level items deduced from the Discovery scope doc (seeded at kickoff alongside the PRD bootstrap item); it is the ONLY tree the NGO-facing panel and assistant read (via the platform's read-only mirror), and the only tree carrying NGO-facing authority. The **dev tree** holds the volunteer's generated decomposition (REQ-036) and working items; it is the volunteer's working space — its state is working data, never NGO-facing authority. Volunteers and their agents (under the volunteer's identity) read, self-assign, and comment. **PM-tree status authorities, no others:** a pull authorizes In Progress on a requirement item (the volunteer's explicit pull via the Skill, or the coordinator's pull under that volunteer's push), and only verified completion — the requirement's linked dev work merged and its acceptance evidenced, recorded against the pull — authorizes Done; every other PM-tree status change is reverted. Dev-tree items use Linear's vendor-native mechanics as shipped, including the GitHub integration's merge-to-Done. The NGO never touches Linear; its Linear-visibility surfaces are exactly two PM-projection consumers — the status panel and the read-only project assistant (REQ-033) — and the panel is the only structured-tree surface. The NGO's coordinator pages add no third consumer: "Your app so far" shows the panel's data, and the NGO's chat answers as the assistant does, from the same mirror. Two things from the build reach the NGO through the coordinator screens: the number of parts and steps done for each requirement, which the coordinator records on the PM-tree item when a step ends, so the PM tree stays the source; and a thread the volunteer invites the NGO into, told in plain words. Dev item ids, relations, comments, and agent logs never reach the NGO. GitHub Issues (dev-internal code work: bugs, refactors, technical debt — never deliverable or scope authority; anything required for P0 acceptance must be represented in Linear) and Linear comments stay dev-internal; NGO conversation stays on the comment thread, except a requirement-anchored NGO comment is relayed onto that requirement's PM-tree item for the volunteer (REQ-015).

Item text:

The NGO tries its app and says what it finds: "Try your app", "This doesn't work" and "This works for us". These parts join the coordinator screens of the NGO.

The `ui-design` skill runs this item. The founder approves the canvas.

**Done when:** the canvas is approved, and its acceptance tests exist as pending tests.

Acceptance tests: new pending ids go in `tests/at/suites/req-026/` (the coordinator screens, beside AT-026.39 to .41 of the coordinator canvas). `tests/at/suites/req-005.5/` holds the build-stage tests whose stages this screen shows.

Item facts the design must respect:
- The canvas no longer waits for the founder's approval (founder 2026-12-31: "No, don't wait for me"). Personas check the finished design; the founder gets one short phone-size video per persona.
- The screen joins the NGO's phone wrappers of the coordinator canvas in `design/canvas/coordinator/` (`NgoHome`, `NgoChat`, `NgoProgress`; review record `design/canvas/coordinator/review.md`).
- Two founder decisions are open, and the design must not build in an answer to either: whether the NGO must say OK before its app goes online, and where the finished app is hosted. "This works for us" is the NGO's report; whether it is required before `online` is not decided. "Try your app" opens the app's address, wherever it is.
- A report in plain words becomes a fix item only after the volunteer accepts it. That flow is a later item, "NGO reports become fixes"; this design shows the NGO side and what the NGO sees of the answer.
- The screen build (item 637) starts when this merges and does not wait for the founder.

## The ask
Follow the ui-design skill. It opens the pull request and closes the item.
In the pull request title and body, name no item id except this branch's own. Put the line `Closes #636` in the body, alone on its line. Put no closing word next to an issue number in a commit message.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking.
2. `gh pr merge <n> --squash`. The merge closes the item through the `Closes` line. Never
   touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done 636`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, with the new ids pending as declared. Run it as background shell commands. Name each check, its exit code, its counts and its timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`; every integration run resets it.
- Codex and Gemini lanes run through `pstack-runner`. Gemini has no allowance until 2 January 21:55 Israel time: record a Gemini dropout for each Gemini lane.
- Run the acceptance suite yourself, never in a lane: `bun run at:verify <req> --tier loop --expect` as background shell commands that write to a file.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
