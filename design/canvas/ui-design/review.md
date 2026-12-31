# UI Design: review record

Requirements: REQ-036 (UI Design step), REQ-010 (AI work and credit), REQ-026 (board and build). Screen: step 5 of a project, for the volunteer developer and for the NGO, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/4fbTwAxEotJDofJJk9EHAf

Sample: Harbor Community Kitchen, volunteer shifts. Priya is the volunteer developer, and Maya runs the kitchen's volunteers. The app has four screens: Find a shift, Shift details, My shifts and Sign in.

The rulings the design started from (D1 to D9, the persona changes, and the progress rules) are in `.taskmaster/docs/proposals/ui-design/README.md`. The table below has only what this run decided. PRD marks a decision that changes the contract; those edits wait for the test of AI-drawn screens (item 552).

## Decisions

| Decision | Why | Evidence | Result |
| --- | --- | --- | --- |
| Maya taps "Looks right", then Priya signs off | Founder recap, answered "Looks good" (2026-12-30); the coordinator confirmed the roles on 2026-12-31 | Brief | Built |
| A sign-off locks the screen, updates its board item and starts the build. PRD | Founder, 2026-12-31: "B: Locks and builds" | Brief | Built, with what each side sees right after |
| When credit runs out, or the board does not answer, the sign-off stands and the build waits, with the reason and the next step. PRD | A sign-off is a person's decision; a failed system step must not undo it | Boards VolBoardWait, VolNoCredit, NgoNoCredit | Built |
| A change after sign-off starts as a draft. Confirming it reopens the screen and clears Maya's OK; the signed version stays signed off until then, and its build goes on. PRD | Priya can try a change without stopping the build | Board VolProblem | Built |
| One preview shows the latest version, a draft or a request, and compares it with the version before | A picture in each chat message made people compare the wrong two | Personas of the proposal | Built |
| Maya sees no version numbers, PRD terms or build words | She is not technical | `NgoFirst` to `NgoDone`, checked by a script | Built |
| The canvas covers the whole step | The founder has not said which newer UI Design items are in the pilot | Brief | Assumption |

## Persona reviews

Personas: Priya Raman, a volunteer developer on a phone and a laptop, and Maya Okafor, 54, not technical, on a phone. Reports: `loop/items/item-424/codex-review/`.

### Round 1, Codex lane

Volunteer: 7 interactions did not work. NGO: 8. All 15 are fixed.

| Finding | Fix |
| --- | --- |
| A removed screen came back through a link in the practice app | The link says that the screen was removed |
| Retry said that every screen is signed off after one was reopened | The build plan waits, and names the open screens |
| A reopened version "is being built" while its build waits for credit or the board | The text follows the real state of the build |
| A draft from a persona suggestion could not be opened again | Every unconfirmed draft has an Open button |
| "Show the draft" stayed after the draft was discarded | The button goes away with the draft |
| The part a request is about changed its name after practising | The name is fixed for each part |
| A fixed problem disappeared from Questions | Fixed and closed problems are listed under Settled |
| "Looks right" worked while a change was typed or not sent | The page asks to keep writing or to drop it; an unsent request comes first |
| "Before" showed "with a friend" from a later version | Each version shows only its own parts |
| The first letters were lost after a part was picked | The box takes the keyboard at once |
| The picked part was lost when Maya left the screen | The part stays with the unsent text |
| Three chat buttons showed on screens that are not drawn yet | The chat shows only when the screen exists |
| "Large view" did not make the screen larger | It enlarges the screen |

| Hint | Decision |
| --- | --- |
| Put "Show me around" first | Applied: a welcome card above the first screen |
| Show Priya's question beside the part it is about | Applied: the question stands above the screen, and the part is marked |
| Say who can add credit | Applied: Maya adds it, Priya cannot |
| Say first how many screens need Maya | Applied |
| Show the missing link between screens before the sign-off tap | Applied: it stands in the sign-off card |
| Keep both versions in the list after a change | Applied: "v1 is still being built" |
| Say "Tell Priya this screen is ready" in place of "Looks right" | Declined: the founder settled the words "Looks right" |
| A choice of larger print | Declined here: screen build follows the phone's own text size |
| Show the balance and a cost estimate beside the sign-off | Declined: no estimate exists before a build |

### Round 2, Codex lane

Volunteer: 4 interactions did not work. NGO: 4. Seven are fixed, and one could not be reproduced.

| Finding | Fix |
| --- | --- |
| Confirming one suggestion marked another as applied | Not reproduced in three orders of previewing and confirming. The mark now comes from what the version contains, so it cannot differ from the screen |
| The status beside an older version or a draft was the status of the latest version | It says "Older version" or "Draft, not confirmed" |
| Questions said "You are not waiting for Maya" while her OK was missing | Each screen that waits for her OK is listed there |
| An accepted request was missing from the screen's PRD criteria | It is listed with them |
| "Before" kept a place claimed in the newer version | Each version starts its own practice |
| A problem sent after approval lost the part it was about | The part stays in the message box and in Questions |
| The list said "Nothing needs you now" while drawing waited for Maya's credit | It counts the screens that wait for credit |
| Sign-in in the practice app accepted an empty email | It asks for the address |

| Hint | Decision |
| --- | --- |
| Say what "Looks right" and sign-off cause above the button | Applied: one line above, the rest below |
| Show in the list what holds up a build | Applied: "Signed off, waits for credit" or "waits for the board" |
| Say that a reported problem was sent | Applied |
| Show balance, cost and what remains before the kitchen's money is committed | Declined for this design: no estimate exists before a build. Both personas asked for it, so it is listed as a known gap |
| Large view on the phone | Declined: the phone's own zoom and text size do this, and the screen already uses its full width |
| A time in the shift list, names on the Open buttons, undo after a cancellation | Declined: these are changes to the sample app, which the kitchen would ask for in this very step |
