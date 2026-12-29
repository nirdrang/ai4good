# Brief for AI4DEV-274 (invite a reply about each file)

Chain: AI4PM-23 (project need attachments) > AI4DEV-258 (attachments dev root) > AI4DEV-262 (planning chat and build use files) > AI4DEV-274 (invite a reply about each file)
Branch: claude/project-thread-nrigli (cloud thread branch; the board branch name nirdrang/ai4dev-274-discovery-invites-a-reply-about-each is not pushable from this session, so the pull request body links the item with one line `Closes AI4DEV-274`)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-004, the "Reference files" clause, verbatim:

- **Reference files:** while the project has fewer than three Discovery files, the first AI reply asks for files that show how the NGO works today and names the kinds that would help this need. Adding a file opens a short file chat with one question: what should we know about this file, with suggested answers and free text. The answer starts the read. One read processes the whole file in one request, with the NGO's answers as its instruction, and stores a digest: the facts that matter for the need and the questions the file raises. If the AI needs more to finish the read, it pauses and asks in the file chat until the read is complete. Each NGO answer in the file chat is one Discovery turn, free or paid. The read itself consumes no turn and no credit. The NGO can close the file chat and keep using the main chat during the read; the file list shows reading progress, a waiting question, and then the number of facts found. Later turns receive the digests, not the files. The next AI reply says what the file showed, and the AI may cite files. Every uploaded file is read; there is no visibility choice. While the project is not funded, the NGO can add at most three files in Discovery; intake files do not count (REQ-032).

loop/out/pure-s6-req-027-036.md, REQ-032, verbatim:

#### REQ-032: Project Need Attachments (NGO reference files for Discovery + build)
The NGO uploads reference files (screenshots, sample forms/data, mockups, requirements PDFs); Discovery reads them multimodally and the volunteer uses them at build.
- Files can be uploaded during Discovery (the agent may ask) or from the project page pre-completion; intake takes no files. At this stage the supported types are PDF and images (PNG, JPEG, GIF, WebP), and each file is read whole; other formats are deferred, and a file of another type is refused with a message that names the supported types. Files are under per-file and per-project size caps. While the project is not funded, the NGO can add at most three files during Discovery.
- Access is limited to the project's NGO account, the assigned volunteer, and the platform admin (the repo is public but the files are restricted); access is via short-lived authorized links and the UI never holds storage credentials.
- PII is governed by disclosure: the NGO is told to provide redacted/sample data only, not real beneficiary records, and that ai4good and the volunteer will see the files. Tier-2 adds a hard acknowledgment restating fixtures-only — the NGO connects real data itself, in its own environment, after completion. There is no upload scanning in v1; the NGO owns the risk per the data-responsibility acknowledgment (→ RM-37).
- Discovery reads every uploaded file through a file chat and a stored digest (REQ-004); there is no visibility choice. The digests and the NGO's file-chat answers ride its context, and Discovery may cite files in its questions and the Discovery document. A file read never consumes free credits or project credit and never interrupts; file-chat answers are Discovery turns.
- The volunteer downloads files from the project page (→ RM-31); downloaded files are kept out of the repo's normal contents (an accidental-commit residual is accepted at pilot scale, mitigated by secret scanning and the fixtures-only rule).
- The project page lists reference files with their metadata (name, type, uploader, description); deleted files remain recoverable and deletion history remains auditable; uploads and deletes are audited.

Item text:

Founder direction, 2026-10-25, in the attachments thread: the NGO should be clearly prompted to add files, and on an upload "user can chat with the AI or just say ingest". Agreed shape (the one-chat version), pending design:

* Ingest stays automatic, as the 2026-10-01 decision says. No second chat window.
* When the digest is ready, the file report in the Discovery chat ends with an invitation, for example "Here is what I took from it. Anything to add or correct?" The NGO may answer about the file in the same chat or ignore it.
* A reply about a file corrects or adds to that file's digest, and the digest stays the file's record in Discovery's context.
* The prompt to add files is visible at Discovery's opening and stays visible while Discovery runs, not only in the first message.

**Rules this changes (each needs the founder's ruling before code):**

* The Discovery prompt line "Do not ask the NGO to interpret, approve or answer questions about a file."
* AT-032.09 says the read is not a turn. Founder ruled 2026-10-25 (decision card): a reply about a file is a normal Discovery turn, metered like any other. AT-032.09 stays as written.
* Open: "even before the discovery start" may mean intake, which the 2026-10-24 intake ruling (d101) took files out of.

**Stages:** screen design first (the ui-design skill), then build and wiring.

Acceptance tests: none is written for the invitation. AT-004.68 (tests/at/suites/req-004/) says the reply after a read "asks nothing about it", so this item changes it. AT-004.65, AT-004.66, AT-004.67 and AT-032.09 must stay green. New ids register through atTest.

## Order of work
1. Phone screenshots of today's planning chat beside the options, published as one page. The founder picks. The project rule: no UI decision is asked in text alone.
2. After the picks: the PRD, contract and acceptance test changes, then the build and the wiring, on this branch.
No code under src/ or supabase/ before the picks, because the item text asks for the founder's ruling before code.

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
