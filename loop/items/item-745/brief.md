# Brief for item 745 (project page wrong after a decline)

Chain: item 228 (project page requirement) > item 745 (project page wrong after a decline)
Branch: claude/project-thread-wn8efg (project thread branch; the pull request closes the item with one `Closes #745` line)
PRD slice: loop/out/pure-s4-req-007-012.md, REQ-010, verbatim:

> #### REQ-010: Project Page (single view) & Cadence Stats
>
> One **public page** per project, whose public project-status PROJECTION is identical for every viewer — NGO admins, the assigned volunteer, platform admins, and logged-out visitors. The private Design workspace described below sits outside that public projection.
>
> - The public projection comprises the expressly public surfaces of this page: project identity, the full requirement tree (Platform Promise §2), activity, the blocker signal, the Q&A log, reference-file metadata, credit/Lovable status, cadence, and repo-derived signals — identical for every viewer. Role-gated communication content and action controls sit OUTSIDE this equality rule and follow their owning requirements: the comment thread (REQ-015, participants only), reference-file downloads (REQ-032), and the NGO project assistant (REQ-033) — an interactive bot interface surfaced **only to the project's NGO account**, never to the volunteer, platform visitors, or the public.
> - The page identifies the project (title, NGO, status, assigned volunteer, repo URL with a plain-language empty state while setup pends, complexity tier, cause tags).
> - **Private PRD workspace:** the assigned developer and NGO share the PRD, its topic progress, the main chat, a chat per topic, and the side chats of the questions posted to the NGO (REQ-036). There are no turns: the developer drives, and the NGO answers the questions posted to it. Only the developer closes the PRD, at any time; closing freezes it and opens UI Design. The NGO sees PRD progress without development board access. Follow `design/prd-ui-contract.md`.
> - **Private Design workspace:** after PRD close, the assigned developer and NGO can review screen mockups through ai4good (REQ-036). This workspace includes actor-specific conversation controls and explicit NGO handoff. Only the developer can sign off a screen or open its generated UI development item in Build (REQ-026). Screen review status is authoring data, not development task status. Public and NGO task projections continue to exclude development board content. Follow `design/design-ui-contract.md` for the accepted interface.
> - **Your workspaces (pilot):** the project's NGO admin and its assigned volunteer, and no one else, see a private panel on this page; the panel, the NGO's reminder to answer, its note about the next step and the file Open buttons sit outside the identical public projection with two entries in order: the PRD workspace, then UI Design. Each entry states its stage in words and what happens next. While the PRD is open, the NGO sees how many of the developer's questions wait for its answer and how old the oldest is, with one control that leads straight to answering them, and the same for a screen question in UI Design; UI Design stays visible but locked, naming who opens it by closing the PRD. After the PRD is closed, UI Design comes first and the closed PRD stays readable. Before a volunteer is matched, the panel offers no workspace and says a volunteer starts it. A participant can preview the page exactly as anyone else sees it, without signing out. Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief. Planning chat is the current step until the NGO publishes the brief, or until a volunteer accepts before that. While it is current, the page says to every viewer that the brief is being written, or that it is written and the NGO has not published it, and it tells the NGO admin what to do next: finish the chat, publish the brief, or, when ai4good has not vetted the organisation yet, wait for the email that says it is vetted. The requirement list, read from the closed PRD, appears once the PRD is closed; reference files name the organisation, never a person, as the uploader. Activity, the Q&A log, credit and Lovable status, cadence and repo-derived signals join the page after the pilot; their clauses below stand.
> - **The requirement tree is the primary content:** the page must convey the requirement hierarchy, each requirement's status, the work currently underway, and overall progress, where progress reflects completed P0 requirements against all P0 requirements (from the PM tree, never GitHub issues).
> - **Activity is shown in plain language** tied to requirement titles, never raw PR/commit jargon.
> - Reference files (REQ-032) are listed with descriptions; downloads are restricted to the assigned volunteer, NGO admins, and platform admin despite the public repo; the NGO can add/remove them before completion.
> - Resolved clarifications (REQ-024) persist as a lifetime Q&A log recording who asked, who answered, and when; an unresolved clarification is clearly flagged.
> - The project credit balance shown reflects real-time provider truth and stays reconciled with Anthropic's authoritative usage reporting.
> - **No GitHub Issues, PR lists, or raw commit logs appear on the page** — the repo link is the only GitHub touchpoint.
> - **Progress on each step:** every step in the project's list of steps carries its own bar, and no bar sums the whole project. A finished step reads 100%. A step that is not finished counts its own work against a goal that is written under it: topics agreed in the requirements, screen steps in UI Design, and must-haves built and checked in Building (must-haves, never development items). The planning chat and looking for a volunteer have nothing to count and show no percent until they are finished. In UI Design each screen has three steps that count the same: drafted, the NGO says "Looks right", and the volunteer signs off; the goal is the number of screens times three. A change request returns its screen to Drafted, so the percent goes down while the goal stays, and one line names the screen and says that a new version is being made, in words that do not blame the person who asked. A volunteer's open question stops "Looks right" on that screen until it is settled; the NGO can always reply "Not sure", which hands the question back to the volunteer (the review rules are REQ-036's). A step whose goal is not known yet shows no percent and says when the goal is set. Every counted step that is not finished, Building included, shows the date of its last move: in UI Design the newest event on any screen, in Building the last time that work on the project's board was started or finished. Before the first such event the step says that no move is recorded yet; work that was already started or finished when the platform first saw it has no recorded date. Nothing on the bars shows a pace or guesses the time left. The list ends with one more step, ready to hand off; what it counts waits on the handoff target, and until that is decided it shows no percent and says that the checks will be listed later.
> - **Cadence stats (v1 minimal):** cadence is read from the project's **work states**, recorded in the platform's own database; it needs no GitHub event feed, and **commits are not a cadence input**. Every work item of the project (each PM requirement, each development item, and each question waiting for a person's answer) is in exactly one state: **working**, **waiting** (naming whom it waits on: the NGO, the volunteer, or credit), **idle** (open, with nobody working it and nobody named; shown in two groups, ready to start, and queued with the title of the work it comes after), or **done**; a cancelled item leaves the counts. An item shows one state in every place that lists it, and each count equals the number of items shown in that state. Each state change is recorded with its time by the platform action or project coordinator that made it. Cadence shows the count of items in each state, the state changes in the current period versus the prior period, the time since the last state change, and the oldest waiting item with its age and whom it waits on, with a stale-activity indication during build when no item changed state past the threshold (→ RM-23). Promise §6's two progress signals are the requirement view and the work-state cadence.
> - **Repo-derived activity signals (in-progress onward):** where a project has a live repo, the page conveys informational build signals — the language/stack in use, time since last activity, the assigned contributor, the license, and completion-readiness — modeled on a code-host's project view. **Popularity metrics (stars, forks, watchers) are never shown** — reputation is completion credit, not popularity (Promise §5).
> - **Both funding states are shown distinctly (REQ-021):** the Claude Code credit balance and the separate Lovable-credit status — Lovable setup before connection, then Lovable status, workspace access, and top-up after — so the two purses are never conflated; the Lovable-credit status is read from Lovable via ai4good's monitoring account, not hand-entered (REQ-021) (→ RM-58).
>
> Dependencies: REQ-008.

Item text, verbatim:

> When the planning chat declines a request, the project page has no words for it. A running chat, a declined chat and a chat that waits for the NGO all look the same: the label says "Planning chat in progress", and the NGO's private note says "Next: finish the planning chat." The NGO cannot finish it, because the chat is closed to it.
>
> On Your projects, the card of the same project already says "Not a fit", with the reason and what to try next.
>
> This can happen in the pilot: the planning chat declines a need that a developer would have to maintain, or that has a confidential codebase.
>
> **Cause (read on main at c757fe8e):** `project_page()` does not return the decline, so `stageOf` in `supabase/functions/_shared/project-page.ts` gives the project the stage `chat`. The decline is in `discovery_declines`.
>
> **Choose first:** what a visitor reads. Only the NGO and ai4good can read a decline today, so the public page must not show the reason. Whether it says that the request was declined is a screen choice for the persona vote.
>
> **Done when:** the project page of a declined project does not say that the chat is in progress, its NGO is not told to finish the chat and is pointed to the reason on Your projects, and visitors learn nothing more than the vote allows.

Acceptance tests: AT-010.27, AT-010.28, AT-010.29 and AT-010.35 in tests/at/suites/req-010/h-project-page-screen.test.ts,
where the words or the steps change.

## What the code does today
- `discovery_declines` holds one row per declined project. `my_organizations()` reads it before the brief state, so the
  card on Your projects says "Not a fit". `project_page()` does not return it.
- A declined brief cannot be confirmed. A decline can still follow a confirmed or published brief, because the NGO can
  go on in the chat until the PRD starts.
- Every viewer gets the same stage in the page answer. A stage name or a field that says "declined" is readable by anyone.
- For a declined project the page also promises steps that will not come: "ai4good matches a volunteer by hand", and to the
  NGO "ai4good matches a volunteer by hand and emails you."

## The ask
Run this item in poteto-mode, Bug fix playbook, and open one pull request from this branch.
First settle the words with `/ux-decision`: what a visitor reads, what the step list shows and what the NGO reads.
The decline is private to the NGO and ai4good today. If the vote picks an option that tells visitors about the decline,
that changes privacy, so it goes to the founder before it is built. The public answer never carries the reason.
Leave src/components/coordinator/, its sample data in design/astra/ and the req-026 tests alone.
Change REQ-010 and its acceptance tests where the new behavior needs it.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex lane runs in the review thread,
through the host. Gemini is almost out of allowance: at most one run, on the final version.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Take in main first. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 745`.

## The evidence bar
- The changed checks fail before the fix and pass after it, for the NGO and for a visitor.
- `bun run at:verify req-010 --tier loop --expect` and `--tier integration --expect` pass on the final head.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
