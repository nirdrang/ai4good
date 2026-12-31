# Brief for item 572 (planning chat shown finished too early)

Chain: item 228 (project page requirement) > item 572 (planning chat shown finished too early)
Branch: claude/project-thread-wn8efg (project thread branch; the pull request closes the item with one `Closes #572` line)
PRD slice: loop/out/pure-s4-req-007-012.md, REQ-010, the two clauses about the steps, verbatim:

> - **Your workspaces (pilot):** the project's NGO admin and its assigned volunteer, and no one else, see a private panel on this page; the panel, the NGO's reminder to answer and the file Open buttons sit outside the identical public projection with two entries in order: the PRD workspace, then UI Design. Each entry states its stage in words and what happens next. While the PRD is open, the NGO sees how many of the developer's questions wait for its answer and how old the oldest is, with one control that leads straight to answering them, and the same for a screen question in UI Design; UI Design stays visible but locked, naming who opens it by closing the PRD. After the PRD is closed, UI Design comes first and the closed PRD stays readable. Before a volunteer is matched, the panel offers no workspace and says a volunteer starts it. A participant can preview the page exactly as anyone else sees it, without signing out. Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief; the requirement list, read from the closed PRD, appears once the PRD is closed; reference files name the organisation, never a person, as the uploader. Activity, the Q&A log, credit and Lovable status, cadence and repo-derived signals join the page after the pilot; their clauses below stand.
>
> - **Progress on each step:** every step in the project's list of steps carries its own bar, and no bar sums the whole project. A finished step reads 100%. A step that is not finished counts its own work against a goal that is written under it: topics agreed in the requirements, screen steps in UI Design, and must-haves built and checked in Building (must-haves, never development items). Looking for a volunteer has nothing to count and shows no percent. In UI Design each screen has three steps that count the same: drafted, the NGO says "Looks right", and the volunteer signs off; the goal is the number of screens times three. A change request returns its screen to Drafted, so the percent goes down while the goal stays, and one line names the screen and says that a new version is being made, in words that do not blame the person who asked. A volunteer's open question stops "Looks right" on that screen until it is settled; the NGO can always reply "Not sure", which hands the question back to the volunteer (the review rules are REQ-036's). A step whose goal is not known yet shows no percent and says when the goal is set. Every counted step that is not finished, Building included, shows the date of its last move: in UI Design the newest event on any screen, in Building the last time that work on the project's board was started or finished. Before the first such event the step says that no move is recorded yet; work that was already started or finished when the platform first saw it has no recorded date. Nothing on the bars shows a pace or guesses the time left. The list ends with one more step, ready to hand off; what it counts waits on the handoff target, and until that is decided it shows no percent and says that the checks will be listed later.

and loop/out/pure-s3-req-001-006.md, REQ-004, verbatim (option A changes it):

> - **After Discovery:** the shared project step becomes Volunteer match. Find a volunteer first shows what volunteers will see, and Publish brief then publishes the project (REQ-005; founder 2026-11-18): vetted NGOs only, listed at once, with the founder's background review following (REQ-023). ai4good coordinates the match, and the volunteer must consent. PRD work starts after consent and funding kickoff (REQ-005.5, REQ-036). Matching does not add a lifecycle state or extend the Discovery chat.

Item text, verbatim:

> On the project page, "Where the project is" shows the planning chat as done, with a full bar, while the NGO still has the chat open. The current step is already "Looking for a volunteer".
>
> **Cause (read on main at cc6a523):** `supabase/functions/_shared/project-page.ts` gives the `planning_chat` state the stage `looking`, the same as a project whose brief is published. `stageSteps` in `src/components/project-page/model.ts` then marks every step before "Looking for a volunteer" as done.
>
> **Done when:** the planning chat is the current step until the brief is published, and its bar does not read 100% before that.

Acceptance tests: AT-010.27, AT-010.28, AT-010.29 and AT-010.35 in tests/at/suites/req-010/h-project-page-screen.test.ts.

## The ruling
A persona vote (8 of 8) chose option A, and a second vote settled the words. The coordinator applied it on the
founder's words of 2026-12-31: "When you find ux related decisions you should run a qurum of personas and only if there
is no clear decision this comes to me". The founder has not written about this item itself.

| Moment | Label at the top | Line under "Planning chat" | Note for the NGO admin |
|---|---|---|---|
| Chat runs | Planning chat in progress | <NGO> and the AI are writing the brief. | Next: finish the planning chat. Continue it from Your projects. Volunteers can read the brief after you publish it. |
| Brief confirmed, not published | Brief written, not published | The brief is written. <NGO> has not published it. | Next: publish your brief. In Your projects, press Read the brief, then Find a volunteer. Volunteers can read the brief after you publish it. |
| The same, NGO not vetted | the same | the same | Nothing to do now. ai4good checks your organisation's registration details first. We will email you when you are vetted. Then you can publish the brief. |
| Published | as today | as today | as today |
| Volunteer accepted before publishing | as today | ticked, 100%, "The brief is written. <NGO> has not published it." | none, as today |

- Until the brief is published or a volunteer accepts, "Planning chat" is the current step, and its bar shows no percent
  and "This bar fills when the brief is published."
- The blue box at the top names the new notes "the note about your next step".
- Confirmed means that the newest revision of the brief is confirmed, as on Your projects and in matching.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
Change the requirement wording that option A needs: REQ-004 "After Discovery", REQ-010, their acceptance tests, and the
two architecture notes that make Volunteer match current after confirmation.
Check that a test covers the vetting email being created and sent, because the note promises it.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex lane runs in the review thread,
through the host. Gemini is almost out of allowance: at most one run, on the final version.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Take in main first. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 572`.

## The evidence bar
- The changed checks fail before the fix and pass after it, for each row of the table.
- `bun run at:verify req-010 --tier loop --expect` and `--tier integration --expect` pass on the final head.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
