# Brief for AI4DEV-324 (volunteer home follow-ups)

Chain: AI4PM-39 (volunteer dashboard) > AI4DEV-292 (volunteer dashboard dev root) > AI4DEV-324 (volunteer home follow-ups)
Branch: claude/project-thread-bctt9t (cloud project thread; the PR body carries `Closes AI4DEV-324`)
PRD slice: the same REQ-014 slice as loop/items/AI4DEV-307/brief.md (loop/out/pure-s6-req-027-036.md, REQ-014, volunteer home), plus the REQ-007 answer-by rule: the invitation expires at 23:59 on its answer-by date in the volunteer's own time zone.

Item text:
Three small follow-ups left by the volunteer home wiring (merge b08b521). Nir asked to file them as one item and have them executed (2026-12-19).

1. **Answer-by date before the time zone is known.** A volunteer's time zone is stored from the browser at sign-up completion and on each home load. A volunteer matched before either happened gets an answer-by date worked out in UTC. That date never changes afterwards, so it can be a day off from the volunteer's own calendar. Close the gap, for example by capturing the zone wherever a volunteer first signs in, or by deciding the date at the first read instead of at match time.
2. **Unread count after a quick Back.** The PRD workspace's answer review marks an answer read in the background. If the volunteer presses Back at once, the home can still show the old unread count until the next load. The home should show the fresh count when the volunteer comes back.
3. **Hours limit.** The profile editor accepts 1 to 40 hours a week, the profile backend accepts 1 to 168. Make them agree. The signed-off screen design says 1 to 40, so the likely fix is tightening the backend, the same way the bio limit was aligned to 500.

Acceptance: req-014 and req-007 suites match their manifests at loop and integration tiers, with a test per point.

Context: loop/items/AI4DEV-307/architecture.md (data shape, migrations 20261219120000_volunteer_home.sql and 20261219130000_match_log_local_answer_by.sql, edge functions volunteer-home and prd-answers-read).

Acceptance tests: tests/at/suites/req-014/ (h-volunteer-home-screen.test.ts and the profile tests) and tests/at/suites/req-007/, loop and integration tiers, with one new test per point.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
If the brief has Units, design once for the whole subtree, then build the units in order, one
commit group per unit.
At every unit boundary, after the unit's commit is on the branch and the resume note is
rewritten, stop at a gate opened with the `AskUserQuestion` tool, never as prose. Ask one
question with three options, labelled exactly `Continue`, `Run /compact` and `Fast compact`,
and put in its text what the unit landed, its commit, and the remaining context budget. In a
project thread, where `AskUserQuestion` does not reach the founder, open the same gate as a
`request_decision` card with the same three labels; the plugin reads the card's answer. Always
state in the question text and in the `Fast compact` option's description whether the
`self-compact-gate` plugin is loaded in this session: loaded when an earlier gate answer in this
session began with the plugin's "Context now:" prefix, not loaded when a check showed it absent,
otherwise not known yet. Ask a second question for any decision the next unit needs from the
founder. If the answer is `Continue`, start the next unit. If the answer is either compact
option, make sure the resume note holds the second answer, then end the turn and start nothing.
For `Fast compact`, the answer itself proves the plugin's state: it begins with "Context now:"
only when the plugin is loaded. Say in one line which holds: "The fast compact plugin is loaded:
it compacts now and starts the next unit." or "The fast compact plugin is not loaded in this
session, so nothing will compact: type /compact." For `Run /compact`, say "Type /compact."
On a card gate the proof is different, and nobody types: the plugin is loaded when the card's
answer arrives with the plugin's note "The fast compact gate compacts this session when this
turn ends", and it then compacts for both compact options. Without that note, say in the
thread that the plugin is not loaded and nothing will compact, and continue with the next unit.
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
   types: `gh pr merge <n> --squash`. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree: the
   founder keeps merged branches for reflection, and deletes by name when they choose
   (founder 2026-09-06).
3. Leave the worktree with `ExitWorktree(action: "keep")`.
4. Invoke `/controller done <item>`. That skill does the board steering. Do not do it
   yourself.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes, local and cloud alike. Start it
  with `bun run db:start`; every integration run resets it.
- codex needs `codex login --device-auth` once per fresh VM. The session banner says when.
- The `mechanical` agent takes tool-heavy work that needs no judgment: the rebase into
  ordered commits, the verify-ai4good drive, and the merge commands. Give it exact
  instructions and check its result once. Spawn it with no `model` parameter; its definition
  owns the model. Do not use a fork for this, because a fork runs on your own model.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier. A lane costs about eighty thousand tokens whatever it runs; ten verification
  lanes once cost 746k tokens for thirty minutes of commands.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`. It
  is the one helper you spawn with a model parameter, because its definition pins none and
  would otherwise run on your model.
- A writer that dies after finishing its work is recovered by running the pin and committing
  the finished tree, not by rerunning the writer.
