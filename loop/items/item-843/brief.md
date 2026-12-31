# Brief for item 843 (pstack check on reuse)

Chain: item 843 (pstack check on reuse), standalone. It is project machinery and serves no product requirement.
Branch: claude/project-thread-vahskw (cloud project thread; the board's branch name is item-843-check-the-running-pstack-version-when)
Blocked by: nothing.
PRD slice: none. No PRD section covers how project threads are reset.
Item text:

When an old project thread is reused, the founder wants its pstack version checked against the latest one. `scripts/thread-reset.sh` reads the loaded version from the `.in_use` folders of the plugin cache, and that sign can mislead.

What was seen on 31 December 2026:

- After an update from 1.22.0 to 1.23.0, one Claude process was listed under both versions, in two threads. In one of them, a pstack skill loaded at that moment still came from 1.22.0.
- In the other, the script stopped as it should, but its message named 1.22.0 as the loaded version and then printed a second line, "1.23.0".

The version in the "Base directory" line, printed when a pstack skill loads, is the reliable sign.

Done when:

- The script never reports a version as loaded when the process is listed under more than one. It names the listed versions, says that the loaded one is unknown, and asks for a restart.
- The `reuse-thread` skill has the thread load a small pstack skill, compare the version in its "Base directory" line with the latest one, and stop for a restart if they differ.
- The first status line of a reused thread names both versions.
- A selftest covers a process that is listed under two versions.

Scope, from the coordinator on 2026-12-31 (another Claude session, not the founder): "the script must not report a version as loaded when a process is listed under two, and the reuse-thread skill should have the thread load a small pstack skill, compare that version with the latest one, stop for a restart if they differ, and name both versions in its first status line. The standing merge rule applies. Codex can review it; Gemini has no allowance until 2 January at 21:55 Israel time, so record a dropout."

The founder's words it quotes, 2026-12-31: "Also when you reuse a thread and reset you should verify it's pstack version comparing to latest".

Acceptance tests: none under tests/at/suites/. The script's selftest is tests/at/harness/thread-reset.selftest.ts; it gains a case for a process that is listed under two versions.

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
When the item meets a UX choice where two options both fit, a persona's usability hint, or a
UI question for the founder, follow `/ux-decision` before you hand the work to a writer.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words. Put the line `Closes #<number>` for this branch's own item in
the body, alone on its line. The merge closes the item through that line; the branch name alone
does not. Put no closing word next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: `gh pr merge <n> --squash`. The merge closes the item on the board through the
   `Closes` line in the pull request body. Never touch the board yourself. Delete no branch and
   no worktree: the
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
