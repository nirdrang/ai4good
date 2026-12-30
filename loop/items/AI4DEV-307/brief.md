# Brief for AI4DEV-307 (volunteer home wiring)

Chain: AI4PM-39 (volunteer dashboard) > AI4DEV-292 (volunteer dashboard dev root) > AI4DEV-307 (volunteer home wiring)
Branch: claude/project-thread-w733z3 (cloud project thread; the PR body carries `Closes AI4DEV-307`)
PRD slice (loop/out/pure-s6-req-027-036.md, REQ-014):

#### REQ-014: Volunteer Dashboard + Completion Credit (v1 minimal)
A dashboard plus completion-credit-only public reputation: no public star or numerical ratings.
- v1 dashboard: current projects (status, the fuel balance and the Lovable credit status, in-progress tasks, unresolved blockers/clarifications) and the key reveal (RM-66) (→ RM-22).
- **Volunteer home (the dashboard's first screen):** an open invitation shows as a card with the project's public listing details, the match date and the answer-by date, and leads to the invitation page, where the volunteer accepts or declines (REQ-007). The assigned project shows its workspace step (PRD, then UI Design), the NGO question counts with the oldest waiting question, and the ways into the PRD workspace, UI Design (shown locked, with its reason, until the PRD is closed — REQ-036), the project page and the repository. With neither, the home explains that ai4good matches by hand and links to the profile. The volunteer's own profile (GitHub-imported stats, skills, causes, hours per week, bio) is shown and edited here and is marked private; profile edits are never discarded without asking. The fuel balance, the Lovable credit status, completion credit and the key reveal join the home when their requirements ship.
- **No public profile page or badge display in v1** (→ RM-3). Completion credit is captured from day one as durable, append-only per-project events (non-overwritable, non-deletable, tamper-evident: volunteer, project, completion timestamp, first-tool eligibility), with a private "credit earned" confirmation at completion. The framing is "credit recorded from day one" — every repo is public MIT, so the portfolio already exists on GitHub.
- No satisfaction modal at completion and no admin aggregate; the volunteer never sees their own satisfaction scores (→ RM-24).
- (→ RM-3)

Manifest leaf (loop/decomp/req-014.md, D4.L3): connect the home to edge functions that return the volunteer's own open invitations, assigned project with its workspace step and NGO question counts, and profile, and save profile edits · verify: AT-014.08,09,10,11,12,13,14,15,16 [d114] · blocked-by: L2, cross-manifest: REQ-007 (invitation and consent, profile fields), REQ-036 (NGO answers readable and marked read in the PRD workspace, also after close)

Item text:
The screen wiring stage of the Volunteer home screen, for REQ-014. poteto-mode runs this item, with its feature playbook and these steps.

1. Write the edge functions and the migrations the screen needs, on the local database.
2. Replace the sample-data transport with the real one. Do not change the screen components or the screen tests.
3. Run `bun run at:verify req-014 --tier integration --expect`. The screen's acceptance tests are in this leaf's `verify:` field in the manifest, so they must pass here.
4. Teach the verify-ai4good skill the new screen: one file in .claude/skills/verify-ai4good/features/ for the screen and one for each new edge function, as features/README.md says, with a row for each in its table. If the screen needs prepared data, add a script in .claude/skills/verify-ai4good/scripts/.
5. Use the verify-ai4good skill to drive the real screen through the new feature file, and capture the evidence.
6. Remove or move each test that the screen design stage marked to retire.

Done when: the screen's acceptance tests pass at the integration tier, the verify-ai4good feature map lists the screen, and its evidence is in the pull request.

Carried from the screen build (merge 8e00cf3, 2026-12-19): Nir picked the answer-by wording "Answer by 23:59 your time on <date>". REQ-007 now says the invitation expires at 23:59 on its answer-by date in the volunteer's own time zone. The backend (supabase/migrations/20261218120000_volunteer_invitation.sql) sets answer_by to created_at + 7 days and stores no volunteer time zone. The wiring must make the stored expiry match the rule.

Earlier stage records: loop/items/AI4DEV-304/ (brief, architecture.md with the port and data shape, hint-panel/decisions.md), screen code src/components/volunteer-home/, fixture port design/astra/src/volunteer-home-fixture-port.ts. Sibling wiring patterns: the invitation screen wiring (merge 4fa945e) and the project page wiring (merge 673affc).

Acceptance tests: tests/at/suites/req-014/h-volunteer-home-screen.test.ts (AT-014.08 to .16, integration tier).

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
