# Item 554 architecture: screens, revisions and first drafts

## Goal

When a PRD closes, one job proposes the screens and draws revision 1 of each. A finished screen is never drawn or charged again. The result opens as one clickable flow in a locked preview.

## The two shapes compared

|                           | A. One draw for the whole flow | B. One plan, then one draw for each screen (chosen)                                    |
| ------------------------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| Paid work                 | one piece                      | one for the plan, one for each screen                                                  |
| Retry                     | draws every screen again       | draws the failed screen only                                                           |
| A screen added by hand    | needs a second path            | the same draw                                                                          |
| Screens that fit together | free                           | the plan writes the shared sample data and names every screen, so each draw reads both |

A cannot meet "without redrawing or charging again for finished screens", so B.

Preview: a stored page for each revision was the other choice. It goes stale when the next screen of the flow is drawn, and it freezes an old protection. The source of each revision is stored and never changes. The page is assembled when it is opened (0.015 seconds in the trial): the asked revision of one screen, and the latest revision of the others.

## Records

All tables: row security on, no grants. Every write locks `prd_records` first, then `screen_flows`, as the credit layer does.

- `screen_flows`, one row for a project with a closed PRD. Holds the plan as one unit of work, and what the plan gives: `requirements` (name and stories), `data_source` (the sample data), `start_key`, `uncovered` (a suggested screen name for a criterion that got no screen). Also `no_screens_at` and `no_screens_by`, and the commit lease.
- `screens`: key (file name, unique in the project for ever), title (unique among screens that are not removed, case ignored), requirement, brief, criteria ids, origin, one unit of work, `removed_at`.
- `screen_revisions`: number, source, the keys of the screens that it links to, maker, work id. Only `written_sha` and `commit_sha` may change, each from null or for a commit that did not land.
- `screen_criteria_skips`: a criterion that the volunteer said needs no screen.

A criterion has no table. Its id is its place in the closed technical scope (`S2.1` is story 2, criterion 1), and a closed scope does not change.

A unit of work (the plan, or a screen's first draw) is a state machine:

```
drafting --claim, no credit--> credit --claim, credit--> drafting
drafting --save--> ready
drafting --fail, or 3 interrupted tries--> failed --Retry--> drafting
```

`attempt` rises with each claim. It fences a late worker and makes the credit request id, so a repeat of one attempt is one charge. `lease_until` says that a worker has it. Saving the result and ending the paid work are one transaction.

## The job

- A trigger on `prd_records` makes the `screen_flows` row in the transaction that closes the PRD, so no close is missed.
- `screen_kick(project)` posts to the edge function `screen-draft`. The close, each action of the volunteer, and a sweep every minute call it. The sweep takes interrupted work, work that waited for credit when credit is there, and commits that did not land.
- `screen-draft` claims units until none is left. A project has at most three units at work, in all runs together. The model request itself is in no transaction.
- The plan names the screens that each screen opens. The job refuses a plan with a screen that no tap reaches, and a drawing that leaves out a planned link.
- Before each model request, `screen_unit_call` says go, stop (another worker has the unit, the screen is removed, or the project is deleted), credit (the project has none left, so the unit waits) or spent (the unit used its own hold, so it fails).
- A commit holds the checked JavaScript of the drawing: `screens/<key>.jsx`, `data.js`, `kit.tsx` and `flow.json`. The TypeScript source stays in the record.
- A commit is a separate step after the drawing is saved. GitHub being down never causes a new drawing. The sha is recorded before the branch moves, so a repeat finds out if it landed.

## What a caller sees

- `screens-read`: the list, states, coverage and plan state, and for each removed screen the listed screens that still link to it. The coverage is null until every screen is drawn. The NGO gets no criteria, coverage or requirement.
- `screen-preview`: the page as text in JSON. It is never served as a web page.
- `screens-action`: add, cover, remove, restore, retry, skip, unskip, confirm-none. Only the assigned volunteer. After a failed plan, confirm-none works too, and Retry of the plan takes it back.
- Changes raise `snapshot_sequence`, so the live channel of the PRD tells both people without new channel code.

## The preview

`supabase/functions/_shared/screens/`: the kit and its frame code are built once into `runtime.gen.ts`. A screen is read as a syntax tree and refused when it imports something else, uses an element outside the kit, leaves out a handle, or links to a screen that is not in the plan. The page and the locked frame `ScreenPreview` hold the protections that the trial listed. Model code never runs in an edge function. The check is a security boundary and not only a help for the model: it lists the names that a screen may use, and the page builder applies it again to the code that it puts in the page. The page has its own protections below that, so one gap does not open the frame.

## Throughput checkpoint

- Blocking first steps: this contract.
- Independent workstreams: the preview (`_shared/screens` kit, check, page, and the frame component) and the records (migration). They share no file.
- Shared mutable state: the local database, used by the records lane only. The preview lane has its own worktree.
- Smallest safe decomposition: after both land, one owner writes the job and the routes, because they join the two.

## Decided here

- The held-credit text says "AI work" in place of "a reply". It is true for a chat reply and for a drawing, and it is the only change to those lines, so no vote was needed.
- The journey of a screen and its requirement are one field, as the UI Design screens show only the requirement. The planning package makes the board items later.
