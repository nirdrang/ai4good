# Change order 023: Cadence comes from work states, not commits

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

The founder renamed fuel to credits everywhere. The waiting party in this change is "credit": an item paused because the project credit is empty reads "waiting on credit".

## Amendment 2026-12-28: a progress bar on each step (d121)

On 2026-12-26 the founder wrote in the project thread: "Well the sequence for each step is clear so user knows where he is at I want a progress bar per step which is aligned with the step work and progression". Earlier that day: "I want to have an easy to understand progress bar that it’s 100% means project completed and ready to Handoff".

A persona vote settled six details. Seven of eight seats voted; the Gemini seat was still queued. These are the personas' results, not founder picks.

| Question | Result | Votes |
|---|---|---|
| What the Building bar counts | Must-haves, not development items | 7-0 |
| Work nobody has started | Two groups: ready to start, and queued | 7-0 |
| Weight of a screen's three steps | The same | 7-0 |
| A change request | The screen returns to step 1, the percent drops, the goal stays, one line says why | 6-1 |
| Pace line or time left | None | 7-0 |
| An open question on a screen | Stops "Looks right" until it is settled | 7-0 |

Three objections came up under the winning options and are answered in the text:

- A person who does not know the answer was stuck. "Not sure" hands the question back to the volunteer.
- "Because you asked for a change" could stop people from asking. The line names the screen and the new version, not the person.
- With five must-haves the Building bar can stay at 20% for weeks. The date of the last move stays visible.

What changes: a new clause in REQ-010, the two idle groups in its cadence clause, AT-010.35 (pending) and its manifest leaf. AT-010.33 and AT-010.34 are reserved for the work-state recording tests.

Not changed here: REQ-036 still describes the older turn-based screen review. Its rewrite belongs to the UI Design plan, which must carry the "Looks right" and "Not sure" rules.

Open: what the last step, ready to hand off, counts. REQ-012 completes a project when its must-haves are done and has no handoff ceremony in v1, so the checks need the handoff target first.
