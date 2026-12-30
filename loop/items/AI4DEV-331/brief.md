# Brief for AI4DEV-331 (Your files button)

Chain: AI4PM-23 (project need attachments) > AI4DEV-258 (attachments dev root) > AI4DEV-262 (planning chat and build use files) > AI4DEV-331 (Your files button)
Branch: claude/project-thread-nrigli (cloud thread branch; the board branch name nirdrang/ai4dev-331-your-files-button-stays-in-view-in-the is not pushable from this session, so the pull request body links the item with one line `Closes AI4DEV-331`)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-004, verbatim:

- **Reference files:** while the project has fewer than three Discovery files, the first AI reply asks for files that show how the NGO works today and names the kinds that would help this need. Adding a file starts the read at once; no question comes first. One read processes the whole file in one request and stores a digest: the facts that matter for the need and the questions the file raises. The read consumes no turn and no credit, and the NGO keeps using the chat during it; the file list shows reading progress and then the number of facts found. When the read ends, the chat shows a message at once: what the AI took from the file, and an invitation to add or correct, which says that a reply uses one free reply or credit and never shows a price. The message calls no model and is not a turn. The NGO may ignore it and answer the next question. A reply about the file is one Discovery turn, free or paid. It updates that file's digest, the brief follows in the same revision, and the AI reply lists what changed. It leaves the open questions and the NGO's own brief edits as they are. A digest never agrees a topic. The NGO can correct a file until Discovery is finished, also when every topic is agreed. Later turns receive the digests, not the files, and the AI may cite files. Every uploaded file is read; there is no visibility choice. While the project is not funded, the NGO can add at most three files in Discovery; intake files do not count (REQ-032).

loop/out/pure-s6-req-027-036.md, REQ-032, verbatim:

- PII is governed by disclosure: the NGO is told to provide redacted/sample data only, not real beneficiary records, and that ai4good and the volunteer will see the files. Tier-2 adds a hard acknowledgment restating fixtures-only — the NGO connects real data itself, in its own environment, after completion. There is no upload scanning in v1; the NGO owns the risk per the data-responsibility acknowledgment (→ RM-37).

Item text:

The planning chat's first message says "Add a file in Your files", but on a phone nothing with that name stays on the screen. The invitation to reply about each file is built and shipped separately. This item is the part that was left open: the way to add a file stays visible for the whole chat.

**The choice.** The persona vote split 5 / 3 / 0, so a judge ruled on 2026-12-29: put a "Your files" button in the top row. Options with phone screens: https://claude.ai/artifact/F7Q8XHSZkSfVQBDKYcJAjz

**What to build**

1. A "Your files" button in the planning chat's top row on a phone, between "Your brief" and "Review". It opens a new full-screen "Your files" page: the count, the files already added, the sample-data warning, and "Add a file". Today the file list sits only at the end of the chat, and there is no such page.
2. The top row stays in view while the chat scrolls.
3. The row's buttons stay as tall as they are now. With large text the row wraps, and no words are cut.
4. On the Your files page, the warning about sample or redacted data sits above "Add a file", in normal dark text.
5. The first message also says: "Use sample or redacted data, not real records. Your volunteer will see it."

**Also in this item**

* The decision row and the change order for the file replies still say this choice is open. Update both.

**Not in this item**

* The line above the typing box that says "Add a file". The judge would choose it only if a short phone test with charities shows that most cannot find how to add a file after the first message has scrolled away.
* The paper clip beside the message box stays as it is.

Acceptance tests: AT-004.83 is new and registers through atTest in tests/at/suites/req-004/j-need-brief.test.ts. AT-004.65 gains the sentence in the first message. AT-004.76, AT-004.79 and AT-004.82 must stay green.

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
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking.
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
