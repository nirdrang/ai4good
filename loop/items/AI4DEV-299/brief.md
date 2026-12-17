# Brief for AI4DEV-299 (project identity fields)

Chain: AI4PM-36 (project page) > AI4DEV-293 (project page dev root) > AI4DEV-299 (project identity fields)
Branch: claude/project-thread-2wn2ve (cloud branch; the item is linked in the pull request body with one `Closes AI4DEV-299` line)

PRD slice: `loop/out/pure-s4-req-007-012.md`, REQ-010, verbatim:

#### REQ-010: Project Page (single view) & Cadence Stats

One **public page** per project, whose public project-status PROJECTION is identical for every viewer — NGO admins, the assigned volunteer, platform admins, and logged-out visitors. The private Design workspace described below sits outside that public projection.

- The public projection comprises the expressly public surfaces of this page: project identity, the full requirement tree (Platform Promise §2), activity, the blocker signal, the Q&A log, reference-file metadata, fuel/Lovable status, cadence, and repo-derived signals — identical for every viewer. Role-gated communication content and action controls sit OUTSIDE this equality rule and follow their owning requirements: the comment thread (REQ-015, participants only), reference-file downloads (REQ-032), and the NGO project assistant (REQ-033) — an interactive bot interface surfaced **only to the project's NGO account**, never to the volunteer, platform visitors, or the public.
- The page identifies the project (title, NGO, status, assigned volunteer, repo URL with a plain-language empty state while setup pends, complexity tier, cause tags).
- **Private PRD workspace:** the assigned developer and NGO share the PRD, its topic progress, the main chat, a chat per topic, and the side chats of the questions posted to the NGO (REQ-036). There are no turns: the developer drives, and the NGO answers the questions posted to it. Only the developer closes the PRD, at any time; closing freezes it and opens UI Design. The NGO sees PRD progress without development board access. Follow `design/prd-ui-contract.md`.
- **Private Design workspace:** after PRD close, the assigned developer and NGO can review screen mockups through ai4good (REQ-036). This workspace includes actor-specific conversation controls and explicit NGO handoff. Only the developer can sign off a screen or open its generated UI development item in Build (REQ-026). Screen review status is authoring data, not development task status. Public and NGO task projections continue to exclude development board content. Follow `design/design-ui-contract.md` for the accepted interface.
- **Your workspaces (pilot):** the project's NGO admin and its assigned volunteer, and no one else, see a private panel on this page; the panel, the NGO's reminder to answer and the file Open buttons sit outside the identical public projection with two entries in order: the PRD workspace, then UI Design. Each entry states its stage in words and what happens next. While the PRD is open, the NGO sees how many of the developer's questions wait for its answer and how old the oldest is, with one control that leads straight to answering them, and the same for a screen question in UI Design; UI Design stays visible but locked, naming who opens it by closing the PRD. After the PRD is closed, UI Design comes first and the closed PRD stays readable. Before a volunteer is matched, the panel offers no workspace and says a volunteer starts it. A participant can preview the page exactly as anyone else sees it, without signing out. Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief; the requirement list, read from the closed PRD, appears once the PRD is closed; reference files name the organisation, never a person, as the uploader. Activity, the Q&A log, fuel and Lovable status, cadence and repo-derived signals join the page after the pilot; their clauses below stand.
- **The requirement tree is the primary content:** the page must convey the requirement hierarchy, each requirement's status, the work currently underway, and overall progress, where progress reflects completed P0 requirements against all P0 requirements (from the PM tree, never GitHub issues).
- **Activity is shown in plain language** tied to requirement titles, never raw PR/commit jargon.
- Reference files (REQ-032) are listed with descriptions; downloads are restricted to the assigned volunteer, NGO admins, and platform admin despite the public repo; the NGO can add/remove them before completion.
- Resolved clarifications (REQ-024) persist as a lifetime Q&A log recording who asked, who answered, and when; an unresolved clarification is clearly flagged.
- The fuel balance shown reflects real-time provider truth and stays reconciled with Anthropic's authoritative usage reporting.
- **No GitHub Issues, PR lists, or raw commit logs appear on the page** — the repo link is the only GitHub touchpoint.
- **Cadence stats (v1 minimal):** liveness is measured from **both PM-requirement progression and commit activity** (not commits alone) — recent movement versus the prior period, and time since the last of either — with a stale-activity indication during build (→ RM-23). Promise §6's two progress signals (the requirement view and commit cadence) stay intact.
- **Repo-derived activity signals (in-progress onward):** where a project has a live repo, the page conveys informational build signals — the language/stack in use, time since last activity, the assigned contributor, the license, and completion-readiness — modeled on a code-host's project view. **Popularity metrics (stars, forks, watchers) are never shown** — reputation is completion credit, not popularity (Promise §5).
- **Both funding states are shown distinctly (REQ-021):** the Claude Code fuel balance and the separate Lovable-credit status — Lovable setup before connection, then Lovable status, workspace access, and top-up after — so the two purses are never conflated; the Lovable-credit status is read from Lovable via ai4good's monitoring account, not hand-entered (REQ-021) (→ RM-58).

Dependencies: REQ-008.

---

Item text:

> Deliverable D1 leaf L1 of the project page manifest (`loop/decomp/req-010.md`): the page identifies the project (title, NGO, status, assigned volunteer, repository link, complexity tier, cause tags), with a plain-language empty state while the repository is not set up.
>
> Verify: AT-010.04, .05.

Acceptance tests: AT-010.04 and AT-010.05 in `.taskmaster/docs/acceptance/at-req-010.md`, registered as pending in `tests/at/suites/req-010/z-pending.test.ts`; this item turns them green. Manifest: `loop/decomp/req-010.md` D1.L1.

Parallel work: the project page screen build (the sibling item under the same dev root) runs in another cloud thread at the same time and will show these fields. Keep any new migration version unique (a timestamp from this run), and keep the data shape easy for that screen to consume.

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
