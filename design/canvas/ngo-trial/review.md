# NGO trial: review record

Requirement: REQ-026 (the NGO's coordinator pages) with the build stages of REQ-005.5 (d128). Screen: the NGO trial, as the NGO sees it on a phone while the build stage is `ngo_trial`.
Canvas: https://claude.ai/artifact/JpQcu6FQEJHnBFGPLScPyq, version 1798722234-018e.
Copy for screen build: `design/canvas/ngo-trial/project/` (all boards and `canvas.json`). The canvas player (`support.js`) is not committed.

## How this design was made

The coordinator started this item on 2026-12-31. Under the founder's rule of that day ("No, don't wait for me"), the lead made every call, and nothing waited for the founder. Persona lanes played the NGO on the boards. The two open founder decisions are not answered by this design: whether the NGO must say OK before its app goes online, and where the finished app is hosted.

## Boards

- `Main.dc.html` (390 by 844) holds the whole screen. Prop `start`: `trial`, `reports`, `building`, `sentBack` or `worked`.
- Wrappers: `Main` (the day the app arrives), `TrialReports` (reports in each state), `TrialWorked` (after "This works for us"), `TrialSentBack` (after the NGO sent the app back), `TrialBuilding` (before the first trial).

Sample: Harbor Community Kitchen's volunteer shift scheduling app. Priya Raman is the volunteer developer. Maya Okafor answers for the kitchen. Six parts: four built (shift sign-up form, reminder emails, who is coming, Google sign-in) and two still being built (shift roles, hours export).

## What the screen does

1. During `ngo_trial`, the NGO's home shows a trial card: "With you to try · not online yet", "Try your app", the built parts and the parts not yet built, "This doesn't work" and "This works for us".
2. "This doesn't work" asks for one built part or "Something else", what happened, and whether the team can keep trying. Send stays disabled and says what is missing. "No, we can't use it until this is fixed" says beforehand that the app goes back to Priya, and the button then reads "Send the app back to Priya". That send is the NGO admin's `ngo_trial` to `building` move, with the report as its note.
3. "This works for us" opens a question that says who sees the answer, that it does not put the app online, and which reports are still open. Confirm records it with its time. Undo stays during the trial.
4. "Your reports" lists each report with its state: sent, being fixed, fixed and waiting for the NGO's check, works now, still not working, or not changed with Priya's reason. A fixed report offers "Try your app", "It works now" (Undo during the trial) and "Still not working", which opens a report about that fix with its part kept. A link near the top jumps to the first fix waiting for a check.
5. "Your app so far" shows the four build stages, the parts built against six, and each part's state from its reports. After a send-back it says which part went back, or repeats the note when no part was named.
6. An unsent report survives leaving the page. Cancel discards it. Escape and a tap outside close the menu. The confirmation message sits under the header.

## Design decisions

Each row: the decision, why, the evidence, the result. PRD marks a decision that changes the requirement (decision d130).

| # | Decision | Why | Evidence | Result |
| --- | --- | --- | --- | --- |
| 1 | Phone only, as part of the NGO's coordinator pages; no desktop boards. | The coordinator design ruled that the NGO uses a phone and has no desktop view (its decision 3). Step 5's completion call: the screen is complete on phone. | design/canvas/coordinator/review.md, decision 3. | Boards. |
| 2 | One component with a `start` prop and a wrapper board for each starting state. | One logic for every board, as in the coordinator design. | Coordinator decision 2. | Boards. |
| 3 | "Try your app" opens the app's address in a new tab; the canvas shows only a message. | Where the finished app is hosted is an open founder decision, so the boards name no address. | Brief. | Boards, AT-026.43. |
| 4 | A report names one built part or "Something else" and says what happened; both are needed to send. | The volunteer needs the place and the symptom to act. | Round 1 (Codex). | Boards, AT-026.44. |
| 5 | "No, we can't use it until this is fixed" is the NGO admin's `ngo_trial` to `building` move, with the report as its note. Any other report leaves the stage. | The stage table lets the NGO admin make this move with a note about the problem; the report is that note. | REQ-005.5, d128. | Boards, AT-026.44. PRD. |
| 6 | "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage. | Whether the NGO's OK is needed before online is an open founder decision; the button must not answer it. | Brief; rounds 2 and 5 (Codex). | Boards, AT-026.45. PRD. |
| 7 | The NGO sees each report with its state, and on a fixed report says it works now or still does not; "still not working" keeps the part and marks the old report. | The NGO needs to know what happened to what it said. How a report becomes a fix is the volunteer's step, a later item. | Rounds 1 and 2 (Codex). | Boards, AT-026.46. PRD. |
| 8 | "Your app so far" adds the four build stages and each part's state from its open report to the coordinator's progress page, which keeps its percentage, counts, answers owed and weekly steps (AT-026.41). The boards show only the added part. | Round 2 found the progress page contradicting the reports; interrogate (Codex) found the boards dropping the existing measures. | round-2-codex-ngo defect 2; interrogate codex finding 5. | Boards, AT-026.47. |
| 9 | Both Undo buttons last for the trial, not until the NGO leaves the page. | Gemini found that a visit to the progress page took Undo away; Codex asked how long Undo lasts. | round-5-agy-ngo defects 3 and 4; round-5-codex-ngo. | Boards, AT-026.45, AT-026.46. |
| 10 | An unsent report survives leaving the page; a half-written "still not working" report does not lock a new report to its part. | Rounds 1 (Codex) and 5 (Gemini). | round-1-codex-ngo defect 3; round-5-agy-ngo defect 1. | Boards, AT-026.44. |
| 11 | The stage line "With you to try · not online yet" and a link to "Your app so far" sit in the trial card. | Codex looked for the stage in the menu in rounds 1 and 2. | round-1, round-2 codex hints. | Boards, AT-026.43. |
| 12 | The send button reads "Send the app back to Priya" when the app goes back, and the option says so before sending. | Rounds 1 (Codex) and 5 (Gemini). | round-5-agy-ngo hint. | Boards, AT-026.44. |
| 13 | The fixed report has its own "Try your app" and shows the opened message beside it; a link near the top jumps to the first fix to check. | Round 3 (Codex) defect; round 5 (Gemini) hint. | round-3-codex-ngo. | Boards, AT-026.46. |
| 14 | The confirmation message is pinned under the header; the menu marks the current page; Escape and a tap outside close it. | Round 1 (Codex), round 5 (Gemini). | round-5-agy-ngo defect 5. | Boards. |
| 16 | A new report and an unsent check of a fix are kept apart; the home page shows each unsent one with Continue and Discard. | Round 6 (Codex) lost a draft after Gemini's round 5 fix; one place for drafts served neither. | round-6-codex-ngo defect 1. | Boards, AT-026.44. |
| 17 | "Neither answer puts your app online" sits under the two buttons; fixes waiting for a check come first; the part question says "Pick one". | Round 6 (Codex) hints. | round-6-codex-ngo. | Boards, AT-026.43, AT-026.46. |
| 18 | No report can be sent or continued while the app is back in building; a draft that only says the team cannot continue still shows its Continue and Discard strip; Escape closes the menu from its backdrop too; the progress page says when a fix can be checked. | Interrogate (Codex) proved each with a run. | loop/items/item-636/interrogate/codex.md findings 1 to 4. | Boards, AT-026.44, AT-026.47. |
| 19 | Cancel on the report form reads Discard; a report just marked "works now" stays first while its Undo applies; the sent-back card says nothing is lost. | Round 7 (Codex) hints. | round-7-codex-ngo. | Boards, AT-026.44, AT-026.46. |
| 20 | Decision id d130, not d129: main took d129 while this branch was open. | Interrogate (Claude) finding 1. | loop/items/item-636/interrogate/claude.md. | PRD. |
| 21 | A send-back keeps an earlier "This works for us" on record; marking a fix as working drops an unsent check of that fix; the part count is the project's own, not six. | Interrogate (Claude) findings 2, 3 and 5. | loop/items/item-636/interrogate/claude.md. | Boards, AT-026.44, AT-026.47. PRD. |
| 22 | REQ-026's closed list of what reaches the NGO from the build gains a third thing: the NGO's own trial reports with the state and reason the volunteer gives them. A report names a part in words only and is not a REQ-015 comment anchor. | Interrogate (Claude) finding 4: the new paragraph contradicted the closed list. | loop/items/item-636/interrogate/claude.md. | PRD. |
| 23 | Undo of either answer says what happened; Discard asks once when something is typed; the "app opened" note shows only beside the button tapped; choice markers are round; the stage rows have no border. | Round 8 (Claude) hints 5 to 9; Discard also round 7 (Codex). | round-8-claude-ngo. | Boards, AT-026.44. |
| 24 | Undo of "works now" brings back the unsent check it dropped; the button names the part ("Shift sign-up form works now"); the works question waits for the page before it scrolls into view. | Round 9 (Codex). | round-9-codex-ngo. | Boards, AT-026.46. |
| 15 | During `building`, a fixed report says it can be checked when the app comes back; before the first trial, the progress page says that Priya checks the built parts first. | Rounds 5 (Codex and Gemini). | round-5 hints. | Boards, AT-026.46, AT-026.47. |

### Hints declined

| Hint | Lanes | Reason |
| --- | --- | --- |
| Say who puts the app online and whether the NGO is asked first. | Codex rounds 1 to 5, Gemini round 5 | Two open founder decisions (the NGO's OK before online, where the app goes). The screen says only what is true today: saying it works does not put the app online. |
| Rename "This works for us" to "The parts we tried work for us". | Codex round 3 | The item names the label. The question under it now lists the open reports, which was the worry. |
| Ask "is this the same problem?" when a second report names a part with a fix waiting. | Codex round 5 | A second report is harmless; the fixed report still asks for its own check. |
| Make the header title go back to Questions and updates. | Gemini round 5 | The menu and the back button already do; the coordinator boards keep the title still. |
| Rename "This doesn't work" to "Report a problem". | Codex round 7 | The item names the label. The form's second question already offers keep trying or send the app back. |
| Ask for a confirm press before sending the app back. | Codex round 6 | The option says beforehand that the app goes back, and the button reads "Send the app back to Priya"; the volunteer sends it again after the fix. |
| Say what happens after "This works for us", and how a later report relates to it. | Claude round 8 | Who puts the app online is an open founder decision; both records stay with their times for the volunteer. |
| Let the NGO add to its note or take back a send-back. | Claude round 8 | How a report becomes a fix, and the volunteer's answer to it, is the later item "NGO reports become fixes"; listed under Not done here. |
| Remind the NGO of open reports in the works question. | Claude round 8 | Already there (`trial-works-open-reports`), checked in a browser. |
| Put the reports in date order. | Claude round 8 | They are newest first after the fixes that wait for a check. |
| The top bar covers Continue and Discard after a return. | Codex round 9 | The top bar sits outside the scrolling area, so it cannot cover them; not seen in a browser check. |
| A screenshot with a report. | none (lead) | An upload brings the sensitive-data agreement into this screen; it is not needed for the pilot. Listed under Not done here. |

## Persona reviews

The prompt is in `loop/items/item-636/codex-review/prompt-ngo.md`; reports are beside it.

| Round | Lanes | Result | Changed |
| --- | --- | --- | --- |
| 1 | Codex (gpt-6.2-sol, xhigh) | 4 do not work | decisions 4, 10, 11, 14; follow-up reports, menu |
| 2 | Codex | 2 do not work | decisions 7, 8 |
| 3 | Codex | 1 does not work | decision 13 |
| 4 | Codex | 1 does not work | the works question scrolls into view; decisions 9 (first form), 15 |
| 5 | Codex, Gemini (gemini-4-neon, high) | Codex ALL WORKS; Gemini 5 do not work | decisions 9, 10, 12 to 15 |
| 6 | Codex; Gemini dropout (no allowance) | 1 does not work | decisions 16, 17 |
| 7 | Codex; Gemini dropout | ALL WORKS | decision 19 |
| 8 | Claude (opus, medium); Gemini dropout | ALL WORKS | decision 23 |
| 9 | Codex; Gemini dropout | 1 does not work | decision 24 |
| 10 | Codex; Gemini dropout | ALL WORKS | nothing; its four hints repeat declined ones (who puts it online, a same-problem shortcut, the open-report count, a confirm before send-back) |

Gemini's weekly allowance was 2% at the start and ran out with round 5 (0% until 2 January 21:55 Israel time). From round 6 the Gemini lane is a recorded dropout, as the coordinator asked on 2026-12-31. The persona review file asks for every round to wait for Gemini (founder ruling, 2026-12-17); the pull request names this conflict for the founder.

## Interrogate

Adversaries on the branch diff: Codex (gpt-6.2-sol, xhigh) at 975ee4ff, 5 findings; Claude (opus, medium) at dfced592, 5 findings. Gemini is a named dropout: no allowance left. Every finding was proved by a run and is fixed (decisions 8, 18, 20 to 22). Reports: `loop/items/item-636/interrogate/`. The comment audit (comment-sicko) found no comments added.
