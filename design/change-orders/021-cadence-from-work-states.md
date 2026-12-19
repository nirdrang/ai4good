# Change order 021: Cadence comes from work states, not commits

Date: 2026-12-19. Decision d118.

## Founder ruling, in the founder's words

On 2026-12-19 the founder wrote in the project thread: "I want a new item filed and worked on that changes the way we deal
With cadence and progress. I like the way you are tracking in the cordinator open items idle and done in our proactive cordinator we should have something like this and this will be our cadence signal
Not requiring sophisticated GitHub integration for that all local
To our backend"

## What this means

- A project's cadence is read from its work items: PM requirements, development items, and questions waiting for a person's answer. Each item is in one state: working, waiting (on the NGO, the volunteer, or credit), idle, or done.
- Every state change is one row in the platform database. No GitHub event feed, and commits are not a cadence input.
- Cadence shows the count per state, the state changes this period against the last, the time since the last state change, and the oldest waiting item with whom it waits on.

## What changes, and where

- Platform Promise §6: "commit cadence" becomes "the work-state cadence".
- REQ-010 cadence clause rewritten. REQ-008: code events feed task linkage only. REQ-011 showcase, REQ-013 dashboard and REQ-024 blocked notes read the work-state cadence.
- Acceptance tests restated: AT-010.16, .17, .18, AT-011.08 (cadence part), AT-013.02, AT-024.22.
- Screen contract: the NGO dashboard row in `design/ui-ux-instructions.md`.
- RM-23: the 12-week sparkline counts state changes, not commits.

No designed screen draws cadence today (the pilot project page leaves it out), so no canvas changes. How the states look is a screen design question for the project page, the showcase card, and the dashboard.

## Amendment 2026-12-19: credit, not fuel

The founder renamed fuel to credits everywhere. The waiting party in this change is "credit": an item paused because the project credit is empty reads "waiting on credit". Older PRD text that still says fuel belongs to other requirements and changes with the platform-wide rename, not here.
