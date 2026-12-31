# Brief for item 601 (pilot runbook)

Chain: item 601 (pilot runbook), standalone. The board files it with no requirement above it.
Branch: claude/project-thread-2ol51a (cloud project thread; the board's branch name is item-601-runbook-for-running-the-pilot)
Blocked by: nothing on the board. See "What cannot be finished yet".
PRD slice: none. The requirement for operations and incidents has three runbooks of its own, and they come after the pilot.
Item text:

One page that says how to run the pilot by hand, day to day.

**Who acts:** a thread. The founder reads it once and follows it.

- Vet an NGO, give it credit, and match a volunteer, each with its script.
- Read a new brief.
- What to do when the deploy fails, an email does not arrive, the AI is down, or a spending cap is reached.
- How to help a person who cannot sign in, and how to delete a person's data.

**Done when:** a person who did not write it follows each step on the hosted site.

Scope, from the coordinator on 2026-12-31 (another Claude session, not the founder): "The runbook will be public, so name no secret values, account details or private links in it."

Acceptance tests: none under tests/at/suites/.

## What cannot be finished yet

- The hosted site has no backend. The deploy workflow skips every step until the founder adds its secrets. So no step can be followed there, and the "Done when" line cannot be met by this pull request.
- The tool to read a brief is being built in its own item.
- The mail service, and what the app does at the spending cap, are the founder's open choices.
- What is deleted for a person, and how fast, is the founder's open choice in the terms and privacy item.

So this pull request carries the page, with each step that can run tried on the local stack by someone who did not write it. It does not carry the closing line. The item stays open for the walk on the hosted site.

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
