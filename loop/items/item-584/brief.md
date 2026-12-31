# Brief for item 584 (brief called public too early)

Chain: item 228 (project page requirement) > item 392 (project page root) > item 584 (brief called public too early)
Branch: claude/project-thread-wn8efg (project thread branch; the board's own branch name is item-584-project-page-calls-the-brief-public, and the pull request closes the item with one `Closes #584` line)
PRD slice: loop/out/pure-s4-req-007-012.md, REQ-010, verbatim:

> Every viewer sees the project's stage as a list of steps (request posted, planning chat, volunteer matched, requirements, UI Design, building) and the public brief

and the publishing section, REQ-005, verbatim:

> The project has been visible since intake as an intake card (REQ-005.5); publishing replaces the intake need on it with the Discovery document.

Item text, verbatim:

> The project page describes the brief as finished and public before the NGO publishes it.
>
> In "What <NGO name> needs", the page always says "<NGO name> wrote a fuller brief with ai4good's planning chat. The brief is public." and shows the button "Read the full brief". A project page exists from the moment the request is posted, so this text also shows while the planning chat still runs, and after the NGO confirms the brief but before it publishes.
>
> The request form tells the NGO something different: "The brief from the chat becomes public only if you choose to publish it at the end."
>
> This item is about the wording on the page only.
>
> **Where:** `NeedSection` in `src/components/project-page/Sections.tsx`.
>
> **Needs first:** a choice of what this part says, and whether the button shows, before the brief is published. The project page requirement does not give that wording.
>
> **Done when:** before the brief is published, the page does not say that the brief is written or public. After it is published, the page reads as it does today.

Acceptance tests: AT-010.29 and AT-010.31 in tests/at/suites/req-010/h-project-page-screen.test.ts.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
Item 572 (planning chat shown finished too early) is on hold for the founder. Do not change the steps, the status
label or the NGO's note.
The choice of words and of the button follows the project's rule for screen decisions: a persona vote, then a fresh
judge if the vote is split.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini lanes run in the
review thread, through the host, with at most one Gemini run on the final version.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 584`.

## The evidence bar
- The new checks fail before the fix and pass after it, for a running chat, a confirmed brief and a published brief.
- `bun run at:verify req-010 --tier loop --expect` and `--tier integration --expect` pass on the final head.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
