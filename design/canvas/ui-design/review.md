# UI Design: review record

Requirements: REQ-036 (UI Design step), REQ-010 (AI work and credit), REQ-026 (board and build). Screen: step 5 of a project, for the volunteer developer and for the NGO, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/4fbTwAxEotJDofJJk9EHAf

Sample: Harbor Community Kitchen, volunteer shifts. Priya is the volunteer developer, and Maya runs the kitchen's volunteers. The app has four screens: Find a shift, Shift details, My shifts and Sign in.

The rulings the design started from (D1 to D9, the persona changes, and the progress rules) are in `.taskmaster/docs/proposals/ui-design/README.md`. The table below has only what this run decided. PRD marks a decision that changes the contract.

## Decisions

| Decision | Why | Evidence | Result |
| --- | --- | --- | --- |
| Maya taps "Looks right", then Priya signs off | Founder recap, answered "Looks good" (2026-12-30); the coordinator confirmed the roles on 2026-12-31 | Brief | Built |
| A sign-off locks the screen, updates its board item and starts the build. PRD | Founder, 2026-12-31: "B: Locks and builds" | Brief | Built, with what each side sees right after |
| When credit runs out, or the board does not answer, the sign-off stands and the build waits, with the reason and the next step. PRD | A sign-off is a person's decision; a failed system step must not undo it | Boards VolBoardWait, VolNoCredit, NgoNoCredit | Built |
| A change after sign-off starts as a draft. Confirming it reopens the screen and clears Maya's OK; the signed version stays signed off until then, and its build goes on. PRD | Priya can try a change without stopping the build | Board VolProblem | Built |
| One preview shows the latest version, a draft or a request, and compares it with the version before | A picture in each chat message made people compare the wrong two | Personas of the proposal | Built |
| Maya sees no version numbers, PRD terms or build words | She is not technical | `NgoFirst` to `NgoDone`, checked by a script | Built |
| Priya decides if a request is new for the plan, and nothing is chosen for her. PRD | In the trial the AI called the same request new in 10 of 20 runs | `loop/items/item-552/README.md` | Built |
| The AI test users' ideas are "ideas to check, not a usability test" | In the trial they found a dead button in 10 of 10 walks, a missing detail in 1 of 15, and an unclear label in 0 of 10 | Same | Built |
| A first drawing says "about half a minute" | A first draft of two screens took 34 seconds | Same | Built |
| Sign-off asks once more, and says that it uses the project's credit | Volunteer reports of rounds 2, 3 and 4, from two models, asked for it. The step locks the screen and spends credit | Reports | Built |
| Without credit the AI draws nothing and builds nothing, and Maya's requests still reach Priya in words. PRD | Drawing costs credit; sending words does not | Board VolNoCredit | Built |
| Asking for a change takes back "Looks right" | An old yes must not count while Maya asks for a change | Round 4 | Built |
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

### Round 3, Codex lane

Volunteer: 8 interactions did not work. NGO: 4. All 12 are fixed. Most of them came from two states at once, such as no credit and a new sign-off.

| Finding | Fix |
| --- | --- |
| A newer version was built, and a new screen was drawn, while the project had no credit | Credit is one fact of the project: without it nothing is drawn or built, and the words Priya typed stay in the box |
| The build plan said "Every screen is signed off" after a screen was reopened | It says which screen is open, and it is written again after the last sign-off |
| Signing off dropped an unconfirmed draft without a word | The sign-off card says that it deletes the draft |
| Removing a screen left its PRD criteria uncovered, and the coverage check did not say so | The check lists them, with "Put the screen back" |
| Maya's problem was called fixed before she checked it | "Changed in v3. She has not checked it yet", then "fixed in v3" after her OK |
| A suggestion kept "Your question is with Maya" after her answer, or after the question was taken back | The suggestion follows its question |
| A second question hid the decision that Priya owes Maya | What Priya must settle comes first in the list |
| "Show my request" opened a sent request as a draft | The button goes away when the request is sent |
| A picked part moved to another shift | The part names its shift and stays with it |
| The tour of My shifts pointed at a Cancel button that was not there | With no shifts, it says so |
| "Can try again" and "is retrying" for the same failed drawing | "Priya needs to try again" everywhere |
| Maya's answer to a new question was the answer to another one (found by the flow script) | Fixed |

| Hint | Decision |
| --- | --- |
| Say how many screens Maya has checked | Applied: "0 of 4 checked", and the bar counts only that |
| Keep the version that is still being built in view inside the new one | Applied: a line in the sign-off card |
| "Tell Priya this screen is right" in place of "Looks right" | Declined: the founder settled the words |
| One place to check the whole plan | Declined: that is the build plan's own screen |
| Sign-in instructions above the email box | Declined: a change to the sample app |
| Cost before a commitment; Large view on the phone | Declined, as in round 2 |

### Round 4, Claude lane

Volunteer: 5 interactions did not work. NGO: 4. All 9 are fixed.

| Finding | Fix |
| --- | --- |
| Questions said "Nothing needs you now" while a screen waited for Priya's sign-off | It is listed there and counted on the tab |
| A suggested change under the AI's reply removed Priya's own change from the draft | Both stay |
| "Draft it" looked ready without a name and did nothing | It looks off, and a line says why. A name already in the list is refused too |
| Enter did nothing in "Add a screen" | Enter drafts it |
| Escape did not close the large view | It closes the large view and stops pointing |
| Priya could approve a screen while Maya was asking for a change on it | Asking takes back "Looks right", and the page says so |
| "Take it back" lost the comparison with the version before | It comes back |
| A correction sent after approval showed nothing | A message says that Priya has it and that the screen stays approved |
| A second request replaced the first one that was not sent | Both are kept, and Questions lists them under "Not sent yet" |

| Hint | Decision |
| --- | --- |
| Name what is still open in the sign-off card; say what happens to the version being built | Applied |
| Show Maya's answer on the screen, with a button to use it | Applied |
| Name every change that a draft holds | Applied |
| Put refused words back in the box when a new draft starts | Applied |
| "Must have" must not be chosen in advance | Applied, with the choice of new or already in the plan |
| "Ask Maya to add credit" on the signed screen; "Add credit" on the waiting screen | Applied |
| Keep the coverage check when every screen is signed off | Applied |
| "Priya made your change", "Priya said no" and "Request not sent yet" in Maya's list | Applied |
| Undo after "Do not send" | Applied |
| Fewer ways to do the same thing | Applied: "Explore on my own" is gone |
| A word on the button for the list of screens | Applied: "All" |
| Say when the picture does not show Maya's new words | Applied |
| A bar with the next step above the chat box on the phone | Declined: it takes height from the picture, and the first button already shows |
| See the example again after sending; larger small print; amounts of credit | Declined: the words and the part stay in Questions; the phone's text size decides; no estimate exists |

### Round 5, Codex lane

NGO: 3 interactions did not work. All 3 are fixed. The volunteer's session ended without a report, so round 6 repeats both.

| Finding | Fix |
| --- | --- |
| A suggested answer replaced the words that Maya typed, and Cancel lost them | Her words stay as a choice of their own, "Your words: ..." |
| A practice booking on Before was gone on Latest, with no reason | A line says that another version starts practice again |
| In the large view, a picked part put her words in a box that she could not see | Picking a part closes the large view |

| Hint | Decision |
| --- | --- |
| "2 screens need you" beside All | Applied: the All button shows "2 for you" |
| Ask before giving up a practice shift; bigger places and dates | Declined: a change to the sample app |
| Large view on the phone; the amount of credit; "Tell Priya this screen is ready" | Declined, as in rounds 2 to 4 |
| Keep the request and its buttons without scrolling | Declined: the example must stay in view first, and the box and the first button already show |

### Round 6, Codex lane

Volunteer: 8 interactions did not work. NGO: 1. All 9 are fixed. Most had one cause: a reply that was not sent stayed ready after its request, report or suggestion was settled.

| Finding | Fix |
| --- | --- |
| Priya could accept a request and then decline it | A reply box closes when its subject is settled |
| A reply to a problem could be sent after the problem was fixed | The same |
| A suggestion could be declined while its fix was in the draft | Previewing the fix closes the decline |
| Opening a second reply hid the first one | "Not sent: ..." stays above the box and opens it again |
| A suggestion's question took a part that Priya picked for something else | It takes no part |
| A question asked from an old version landed on the latest one | An old version has no "Ask Maya" |
| "Waits for the board" while the build was starting | "Build is starting" |
| Maya could send the old words while she edited them | Send is off until she saves or cancels |

| Hint | Decision |
| --- | --- |
| Mark a screen with an unfinished draft in the list | Applied |
| Put the question with Maya's "Yes, please" in the draft | Applied |
| The cost before sign-off; the meaning of credit | Declined here: no estimate exists. It is a known gap in the contract |
| Bigger print and Large view on the phone; the whole request in one view; other words for "Looks right" | Declined, as in earlier rounds |
| Coverage beside the progress count | Declined: the coverage check stands under the list |

### Round 7, Codex lane

Volunteer: 6 interactions did not work. NGO: 7. 12 are fixed. One could not be repeated: the bigger buttons stayed in every version, and a check now guards it.

| Finding | Fix |
| --- | --- |
| "Undo" after "Do not send" brought a request back under "Looks right" | Undo ends when Maya says "Looks right" |
| Priya settled a question while Maya wrote the answer, and her words were gone | The words stay as a change she can send, and a message says so |
| The tour told Maya to claim a shift that she had | It says that the shift is hers |
| Comparing two versions cleared the practice shifts | Each version keeps its own |
| A screen approved without credit said "being built" | It waits for credit |
| Enter did nothing in the email and code boxes | It works |
| An old "Yes, sign off" deleted a newer draft | The confirmation ends when Priya leaves the screen or changes it, and it repeats the warnings |
| Links to a removed screen went nowhere, with no warning | The coverage check and the sign-off card name the link. A new screen with the same name takes it over |
| A question about a signed screen said that sign-off waits for it | "The signed version stays as it is", with Remind and Take back on the screen |
| A reason that was not sent went away when Priya decided another way (2 findings) | A message shows the words that were not sent |

| Hint | Decision |
| --- | --- |
| Repeat the open warnings on the last confirmation | Applied |
| Undo after cancelling a practice shift; mark a shift that is already hers | Declined: a change to the sample app |
| Cost; bigger print on the phone; other words for "Looks right"; the whole request in one view | Declined, as in earlier rounds |
| Separate counts for covered requirements, drafts and broken links | Declined: the coverage check names each one |

### Round 8, Claude lane

Volunteer: 5 interactions did not work. NGO: 1. All 6 are fixed.

| Finding | Fix |
| --- | --- |
| The page jumped to the end of the chat when the AI test users posted | It stays where it is |
| With no credit, "Looks right" and sign-off promised a build | Both say before the tap that the build waits (one finding for each role) |
| Discarding a draft of Maya's answer lost the answer | The answer comes back |
| Maya's answer about a signed screen did not show there | It shows, and starts a draft of the next version |
| Pointing at a part led nowhere from the Questions tab | It opens the chat |

| Hint | Decision |
| --- | --- |
| Warn at sign-off about an answer that is not used; list such answers under "Needs you" | Applied |
| "Draft it on the screen" for a question that Priya settled herself | Applied |
| Ask "Is this new for the kitchen's plan?" above the choices | Applied |
| Back to v2 after discarding the only v3 draft; say what changed in the version list; name the persona in a decline | Applied |
| "Ask Maya to add credit" on the waiting screen; say when the coverage check runs | Applied |
| A mark on Questions for Priya's replies; take back a request that is sent | Applied |
| "Sending costs nothing"; a clearer reply to a problem; no "first sketch" on a changed screen | Applied |
| On an approved screen, "Comment on a part" opens the problem report | Applied |
| An idea that Maya agreed to does not enter the plan by itself | Applied after round 11: its draft asks if it is new for the plan |
| Cost and balance; pause a build that a new version replaces | Known gap: no estimate exists |
| A question from Maya must not block her "Looks right" | Declined: an open question holds the screen, for both |
| Next action always in view; Large view and bigger print on the phone; changes to the sample app | Declined, as in earlier rounds |

### Round 9, Codex lane

NGO: 1 interaction did not work, and it is fixed. A note on Monday's shift moved to another shift when Maya changed the week; now it names its shift. Her hints repeat earlier ones. The volunteer's session ended without a report, so round 10 repeats both.

### Round 10, Codex lane

Volunteer: 3 interactions did not work. NGO: 2. All 5 are fixed.

| Finding | Fix |
| --- | --- |
| Previewing a second fix left the first draft waiting without a word | A message says that it is kept. Declining an idea deletes its draft (checked) |
| "Already in the plan" was accepted with no line of the plan | Priya picks the line that covers it |
| The coverage check dropped a broken link after "It needs no screen" | A link check stays in the list until the link works |
| "I am not sure" left Maya's picked answer in the box | The box is empty |
| Cancelling a shift for two said that one place is open | "Both places are open again" |

All hints repeat earlier ones, and the decisions stay.

### Round 11, Codex lane; Gemini stopped

Volunteer: 2 interactions did not work. NGO: 2. Three are fixed. One could not be repeated in 30 tries.

Both Gemini sessions stopped before a report: the weekly quota is used up until 2 January 2027, 21:55 Israel time. The Gemini review of the final version is still open.

| Finding | Result |
| --- | --- |
| A reply to Maya became an order to the AI | Not repeated in 30 tries. The box now always saves to the reply that it shows |
| An idea that Maya agreed to never entered the plan | Its draft asks "Is this new for the kitchen's plan?", and Confirm records the line |
| "Open Shift details" on a request opened another shift, without the change | It opens the shift that the request is about |
| "Show my request" jumped to the picture and hid the Send button | It shows the request with its buttons |

All hints repeat earlier ones, and the decisions stay.

### Round 12, Codex pre-check without Gemini

This run checks the newest boards while the Gemini quota is empty. It does not replace the full round with all three lanes.

Volunteer: 3 interactions did not work. NGO: 1. All four are fixed.

| Finding | Result |
| --- | --- |
| On an approved screen, the NGO's comment went to Priya before she could read it again | It becomes a message "not sent yet", with Send to Priya, Edit the words, and Do not send with Undo |
| "Ask Maya this" could send the same question many times | The button goes away while that question exists. The question card has the reminder |
| "Ask Maya this" lost the selected part | The question keeps the part |
| The note about the missing link stayed after sign-off, although the link was added | The note shows only while the link is missing |

| Hint | Decision |
| --- | --- |
| Show what a choice adds to the plan | Applied: "The plan gets this line" is above the accept button |
| Cost, bigger print, "Messages with Priya", decision in sight, both versions side by side, shift hours | Repeats of earlier hints. The decisions stay |

### Round 12, Claude pre-check without Gemini

Volunteer: 3 interactions did not work. NGO: 4. All seven are fixed.

The two practice-shift findings had one cause. The practice state belonged to a view (Before, Latest, or a draft) and not to the version that the view shows. Earlier fixes kept that rule, so the problem came back. Now each version has one practice state, and the views of that version share it.

| Finding | Result |
| --- | --- |
| "Edit the draft with the AI" did nothing on the Questions tab | Every button that needs the text box opens it |
| "Ask Maya to add credit" forgot that it was used | It stays "Maya is asked" until there is credit |
| The note about a kept draft stayed after that draft was gone | It goes away with the draft |
| The page said that a practice shift was in the other version, but it was not | The views of one version share the practice shifts |
| A practice shift was gone after a visit to another screen | Same cause, same fix |
| The number on Questions stayed after the reply was read | A reply that arrives while Questions is open counts as read |
| "Before" was gone after "Looks right" and a request that was not sent | Taking back "Looks right" brings the comparison back, in each case |

| Hint | Decision |
| --- | --- |
| The Send button is far down; "Sent" is out of view | Applied: "Not sent yet" and "Sent" are at the top |
| All and Questions show different numbers for the volunteer | Applied: one count. The list also shows "Maya reports a problem" and "Maya answered you" |
| "Open" in the note about a missing link helps less than "Fix it first" | Applied: both fill the text box |
| Retry fails without a reason when there is no credit | Applied: the reason is on the card |
| What can the NGO do after an approval? | Applied: "After that, you can still tell her about a problem" |
| The NGO's words looked like part of the app | Applied: "Your words, for Priya to draw" |
| A correction starts with an empty box | Applied: it starts with the last answer |
| A second request that is not sent is hidden in the list | Applied: "Waiting for Priya, 1 not sent" |
| A sent problem has no way back | Applied: it says "Waiting for Priya", with Open and Take it back |
| "Draft, not confirmed" and "Request not sent yet" for one thing | Applied: the NGO reads "Request not sent yet" |
| Reply to Priya after a no; a link to the running build after a reopen; Undo after leaving the screen | Not applied. "Ask for a change" and the version line in the list cover the need |
| Must have and nice to have beside each plan line; PRD or "plan" | Not applied. The PRD screen owns the plan and its words |
| Cost, bigger print, "Questions and requests", sample shifts | Repeats of earlier hints. The decisions stay |

### Round 13, Codex pre-check without Gemini

Volunteer: 2 interactions did not work. NGO: 3. All five are fixed.

| Finding | Result |
| --- | --- |
| A message about one shift opened beside another shift | Messages, requests and questions name the shift and open it |
| "Comment on a part" did nothing during the tour | It ends the tour and starts the comment |
| Hours and "with a friend" were gone in the large view | Not repeated in the large view. They were gone while a person picks a part, so they now stay there |
| The warning about a dead link stayed after the screen was put back | It goes away with the cause |
| "Open" beside a note wrote an order for the AI | It opens the screen and says what is missing. Only "Fix it first" fills the text box. This replaces the round 12 decision |

| Hint | Decision |
| --- | --- |
| Start the two-step sign-off again after a look at a draft | Applied |
| Spending limit and cost, larger print on the phone, controls nearer to the change, one last check of the whole plan | Repeats of earlier hints. The decisions stay |

### Round 14, Codex, Claude and Grok

Grok sits in Gemini's place for this round. Founder, 2026-12-31, in the ai4good-pm chat, relayed by the coordinator: "We still have 2 days in grok plan use it instead of Gemini". All three lanes use the same pages, canvas version `1798745580-7e6b`.

Claude as the NGO: ALL WORKS. The other lanes report 16 problems: Codex 5, Claude 2, Grok 9. 14 are fixed, one could not be repeated, and one works as intended.

| Finding | Result |
| --- | --- |
| Codex: with a silent board, the text for v2 and v3 did not agree about which build starts | One rule in one sentence: v2 still starts when the board answers, and v3 takes its place at its own sign-off |
| Codex: "ready to sign off" stood above an answer that is not used | The answer comes first, and the status says that it is not used |
| Codex: "Open my request" showed another shift | The picture shows the shift of the request |
| Codex: Undo after "Do not send" lost words that were not saved | "Do not send" is off while the words are being edited |
| Codex: a tick in the practice app was gone after a comparison | Each version keeps it |
| Claude: a second sign-off said "The build started" while the board was silent | Every sign-off waits while the board is silent, and the question before it says so |
| Claude: without credit, the page said for a moment that the build starts | It says "waits for credit" at once |
| Grok: "Add a screen" had a requirement that nobody chose | The volunteer must choose one |
| Grok: "This is my first draft" stayed after v2 | The message says "I drew the first version" |
| Grok: old "Sent" notes stayed after Priya's reply, in three places | News from Priya takes the old note away |
| Grok: the practice sign-in did not say that it worked | It says "You are signed in. Practice only." |
| Grok: "maya" got the message for an empty address | It gets its own message |
| Grok: the friend tick did not lower "3 places left" before the claim | Works as intended: a place is taken when the shift is claimed |
| Grok: the friend box did not come back after a claim | Not repeated: it comes back after the shift is cancelled, and a check now guards it |

| Hint | Decision |
| --- | --- |
| Replies from Priya are hard to find | Applied: "New from Priya" is first under Questions, and the list of screens says "Priya replied to you" |
| "Answer" opened the screen, but the box made a new request | Applied: the box answers Priya |
| The AI said that it drew a change, but it only marked the place | Applied: it says that Priya draws it |
| "I do not understand" became a request | Applied: the AI offers to show the NGO around |
| The welcome card stays too long; the practice claim looks real | Applied |
| A grey note at sign-off has no warning | Applied |
| An edit of Maya's draft that the AI did not draw | Applied: the words are marked as a note |
| Undo for a decline; Maya's answer inside her own request; the sent picture stays in view | Not applied. The words stay in Questions, and a declined idea can be typed again |
| Cost and balance, larger print and Large view on the phone, the row of screens, decisions nearer to the picture | Repeats of earlier hints. The decisions stay |

### Round 15, Codex, Claude and Grok

Canvas version `1798754533-6338`. 15 interactions reported: Codex 6, Claude 5, Grok 4. Some lanes found the same thing, so there are 12 different problems. All are fixed.

| Finding | Result |
| --- | --- |
| Under Questions, "You have not sent anything yet" stood below a reply to a sent message (all three lanes) | Came with the round 14 list "New from Priya". The line now points to the news |
| A shift that is already claimed looked free in the list (Codex, Grok) | The list says "yours" |
| On a claimed shift, the new friend box was gone, so Maya could approve a change that she did not see | The box stays, and she can use it after the claim |
| A correction ran into the old answer | Came with the round 12 change. The old answer now stands above an empty box |
| The tour lost its outline in another week | It follows the week |
| Questions said "Nothing needs you now" while a draft had failed | A failed draft is under "Needs you" and in the count |
| A question with "No change needed" took away Maya's OK | Her OK counts again when the version did not change. The box says before sending that sign-off waits |
| "Stop, keep v2" deleted a draft | It is there only when there is no draft. "Discard the draft" has Undo |
| The list hid an open problem after a new version | It says "Maya reports a problem" |
| "Older version" for the newest confirmed version | It says "Newest confirmed version" |
| "View" on the only version did nothing | It says "On the screen now" |
| Approved screens still said "first sketch" and asked what is missing | The message says that Priya approved the sketch |

Two of the 12 came from hints that earlier rounds applied. So from here a hint changes the boards only when it shows a wrong statement or a dead end. Small hints of this kind that were applied: the list says that a problem was sent, the chat shows the new words of a request, and "Do not send" says what happens to "Looks right". The other hints repeat earlier ones, and the decisions stay.

### Round 16, Codex, Claude and Grok

Canvas version `1798757503-57fb`. Grok as the volunteer: ALL WORKS. The other lanes report 10 problems: Codex 6, Claude 2, Grok 2. 8 are fixed, one could not be repeated, and one works as intended.

| Finding | Result |
| --- | --- |
| Of two messages that are not sent, "Open my message" showed the first one, and the status counted one | It opens the chosen message, and the status counts all |
| A practice shift that was cancelled in one version was still there in the other | Each version has its own practice shifts. My shifts now says which version it shows |
| After a cancellation the page said that a shift was claimed in the other version | One sentence that is true in both cases |
| "Your sign-off is saved" stood there before the sign-off | "If you sign off now, it is saved" |
| "Take the question back" brought back the last confirmation | The two-step sign-off starts again |
| "Priya made your change" after Priya refused a second request | The newest decision counts |
| "It needs no screen" for a removed screen had no record and no Undo | Both are there |
| The friend tick did not change "3 places left" | Works as intended. The text now says "when you claim" |
| The Screen tab did nothing after "Answer" | Not repeated: a check covers it |

Hints that showed a wrong statement are applied: the chat says that a request was not sent, a decision that is not used no longer stands beside "Nothing is settled yet", and sign-off warns about a screen with no content. The other hints repeat earlier ones, and the decisions stay.

### Round 17, Codex, Claude and Grok

Canvas version `1798759949-9e23`. The six lanes report 19 problems: Codex 7, Claude 6, Grok 6. They are 14 different ones. 12 are fixed, one could not be repeated, and one works as intended.

| Finding | Result |
| --- | --- |
| After a claim, the friend tick changed the booking, and the text still said "when you claim" (two reports) | The text now says what the tick does after a claim |
| "Serving is cancelled" when only her own place was given up | "You gave up your place on Serving" |
| In the large view the tour had no text and no Next (two reports) | The tour closes the large view |
| "Check and send" did nothing in the large view | It closes the large view and shows the request |
| "Priya made your change" above words that were still "for Priya to draw" (two reports) | The made version says "Changed from your words". The preview draws only a few changes |
| After the last approval, Maya's list did not say that she can stop | It says so. Without credit it says that building waits for her credit |
| "Undo" on a newer message brought back an older request | A new message always clears the old Undo |
| The chat still said "You did not send this request" after Undo | Undo takes that line away |
| The chat still said "Your question is with Priya" after she took it back | The chat says that she took it back, and Undo is there |
| The AI said "v2 already has that" to "Take away the friend option" and "Allow two friends" | It names what v2 has, and it always drafts the words |
| The arrows on the laptop went from the last screen to the first (three reports) | They stop at both ends |
| "Fix it first on My shifts" opened the screen with no word about what to fix | A note there says what is missing |
| Choosing a week opened a shift | Not repeated. The headless test browser does not draw the native list, so the tap landed on the page under it |
| "About half a minute" and the drawing never ended | Works as intended: the strip "Preview only" plays the next step |

The hints repeat earlier ones, and the decisions stay, except for the message box.

From round 18 on, the prompt tells the test user to choose from a menu with the keyboard, because the test browser does not draw the native list.

### Persona vote: the message box on the phone

One hint came back in many rounds: on the phone the message box hides the buttons at the bottom. Two options fitted: today's framed box, 81 pixels high, or a flat bar from edge to edge, 50 pixels high. The rule was written before the vote: 6 of 8, a majority of each side, and no true blocker.

Result: 8 of 8 chose the flat bar, with no blocker (Claude 4, Codex 3, Grok 1). It is built for the phone, in canvas version `1798763524-ca18`. The laptop keeps the framed box. The reason they give is that "Looks right" and "Ask for a change" show without scrolling. Seven of them name the same weak point: the flat bar looks less like a place to type. Screen build keeps the coloured line, the grey prompt text and the round send button, so that it still reads as a message box.

### Round 18, Codex, Claude and Grok

Canvas version `1798763524-ca18`. Grok as the NGO: ALL WORKS. The other lanes report 14 problems: Codex 6, Claude 5, Grok 3. 11 are fixed, and 3 work as intended.

| Finding | Result |
| --- | --- |
| Questions said "Nothing needs you now" while a draft waited for the volunteer | The draft is under "Needs you", and it counts |
| "You do not need to do anything now" while a message to Priya was not sent | The list says that a message is not sent, and opens it |
| The Return key sent half an answer to the other person | Return makes a new line in a message that goes straight to a person. It still sends to the AI |
| A changed persona question still offered the persona's old line for the plan | Only the unchanged question brings that line |
| "No credit" stayed after the credit came back | It goes away |
| "My shifts has no way back" stayed under the draft that adds the way back | It goes away with the draft |
| "See 3 persona suggestions" showed nothing on the laptop | The suggestions get a short highlight |
| "Edit the draft with the AI" seemed to do nothing | The message box shows that it is active |
| Two quick taps cancelled two shifts, skipped the "Looks right" confirmation, and left the claimed shift (three reports) | The second tap of a double tap does not press a button that just appeared there |
| My shifts has no way back | Works as intended: the sample has this gap, and the check before sign-off finds it |
| "Maya's problem, fixed in v3" before the sign-off | Works as intended: Maya has said that v3 looks right. The same page says that v2 is still being built |
| "You asked: How late can a volunteer cancel a shift?" | Works as intended: on this board the volunteer asked, and Maya was not sure |

One hint is applied because it is about money: the last sign-off question always starts on "Not yet", so two presses of Enter do not start a build. The other hints repeat earlier ones, and the decisions stay.

Where the 14 came from: 3 were in text that an earlier round added, 4 exist only in the sample app or the scripted replies, and none stops a person in a main task. Two could make a person believe something wrong: the message that was not sent, and the half answer.

Rules for screen build: ignore the second tap of a double tap on a button that just appeared, and remove a notice when its cause is gone.

### Round 19, Codex, Claude and Grok

Canvas version `1798766665-c3ca`. Claude as the volunteer and Grok as the NGO: ALL WORKS. The other lanes report 8 problems: Codex 6, Claude 1, Grok 1. None blocks a main task.

| Finding | Kind | Result |
| --- | --- | --- |
| "Save the words" with no change wrote "Your request, new words" in the chat | Untrue | Fixed: nothing is written |
| After "Take it back", Questions said "You have not sent anything yet" | Untrue | Fixed: "Nothing is with Priya now" |
| "Point at a part" does not show which part has the keyboard focus | Smaller | A rule for screen build |
| "Do not send" does not bring back the "Looks right" that the request took back | Smaller | A rule for screen build |
| The tour closes the large view | Smaller. It comes from a round 17 fix | A rule for screen build |
| On an approved screen, "Cancel" has to be pressed twice after "Comment on a part" | Smaller | A rule for screen build |
| "Close the draft for now" leaves an open "Decline" box | Smaller | A rule for screen build |
| My shifts has no way back | Works as intended | The sample has this gap, as in round 18 |

The two fixes are in canvas version `1798768918-b172`. The scripted walk checks them. No persona has run on that version. The hints repeat earlier ones, and the decisions stay.

### Adversarial review, Codex

12 findings, each shown by a run. 11 are fixed on the boards or in the text. One is a rule for screen build.

| Finding | Result |
| --- | --- |
| Accept and decline the same request | Fixed with round 6 |
| An old answer in the chat made a request on an approved screen | It says that the screen is locked and offers a problem report |
| Retry in the list drew a screen without credit | It waits for credit |
| Maya got a picture without credit | Her words are sent; the picture waits for credit |
| Two ways to get two screens with one name | Both check the name |
| The AI test users skipped a version that came from Maya's request | They run on every version |
| Dropping unsent words also dropped words that were not shown | The card shows all of them |
| A reload loses unsent words | A rule for screen build: the boards keep nothing across a reload |
| No state for an app that needs no screens | Built, with the confirmation |
| The plan always recorded that a friend takes a place | It records what Maya chose |
| The planning package was "written once" and also written again | "Once for each set of signed-off versions" |
| No case for the progress count | Added to AT-036.19 |

### Adversarial review, Claude

14 findings, each shown by a run. All are fixed on the boards or in the text.

| Finding | Result |
| --- | --- |
| A reopened screen lost its open problem report | It stays, with both buttons, and sign-off names it |
| Removing the last unsigned screen never started the planning package | It starts |
| An answer was drawn with no credit | It waits for credit |
| "Looks right" ignored a correction that was not sent | It checks every reply box |
| A plan that stopped kept parts of old versions after a new sign-off | The plan is written again from the start |
| The AI guessed Maya's answer about a friend, and could turn it around | It reads yes and no, and asks again when it is not sure |
| "Looks right" was taken back without a word | It says so |
| With no credit, praise and plain questions became requests | They get the normal reply |
| The AI test users said that a dead link worked | They name it |
| Targets under 44 pixels | 44 pixels |
| The NGO's bar counts checked screens, not three steps | Written into the requirement and the case |
| Two handles for one control, and one handle for two | One each |
| Four behaviors with no case | Written into the cases. A screen with a signed version cannot be removed, and screens can be added at any time |
| "Written once" in five places; the NGO did not read "nice to have" | Corrected; the NGO reads it on the changed screen. REQ-025 still asks for the NGO's acknowledgement before completion |

### Adversarial review, Grok

Grok has Gemini's place, as in round 14. 4 findings, each shown by a run. All are fixed.

| Finding | Result |
| --- | --- |
| On NgoChanged, Maya did not read that the change is in the plan | She reads it on the screen and under Questions |
| After a screen was removed, the link check stayed hidden until "It needs no screen" | It shows at once |
| After a finished build plan, a reopened screen gave "needs an update", not that the plan waits | The card says that the plan waits. The job stops while a screen is open |
| The NGO's card could say that every screen is approved while one was open | The card goes away |

## Rules for screen build

- The NGO's card on Your projects says "Nothing to do now" while the volunteer designs the screens. When a screen waits for the NGO, the card needs its own line and a dark button that opens the screens, as it has for questions ("Next: answer Maya. 2 questions wait for your answer"). The words need a persona vote. The other lines are settled by the card's own item.

- Text that was not sent survives a reload. The boards cannot show this.
- A change takes 7 to 10 seconds to draw. The chat says "Drawing your change", and the person can go on using the page. The preview draws at once.
- The large view is a dialog: the keyboard stays inside it.
- The tour runs inside the large view, at the size that the person chose.
- "Point at a part" shows a clear outline on the part that has the keyboard focus.
- When the NGO drops a request that was not sent, the "Looks right" that it took back returns.
- One "Cancel" ends "Comment on a part" and its message box, if nothing is written.
- Closing a draft also closes the box that belongs to it, such as "Decline". Words in it are kept.
- Every text size follows the phone's own setting.
- After each change by the AI, the server compares the handles of the parts, so a comment stays on its part.
- The preview runs in a locked frame. Its rules are in `loop/items/item-552/README.md`, and it needs its own security review.
