## 1. Works

**Finding out where things stand**
- The list of all screens (VolList, "All" on the phone, left column on the laptop) shows each screen, its version and who acts next. "1 for you" and "1 needs you" agree with the Questions tab.
- The coverage check told me that one line of the plan has no screen. "Draft a screen for it", "It needs no screen" and "Undo" all worked. The new Cancel a shift screen opened.
- "Add a screen": name, requirement, "Draft it" and "Cancel" worked. "Draft it" stays off until I type a name.
- The screen chips, Screen and Questions tabs, "Open ..." buttons, "Back to questions", and the laptop's previous and next arrows took me to the right place.
- "PRD criteria and versions", "View", "Hide details", "Remove this screen", "Keep it", "Remove" and "Put the screen back" worked. After a removal I was told which other screens still link to it.

**Changing a screen with the AI**
- Typing a change gave me a draft with the changed part marked. Send and the Enter key both worked.
- "Before", "Draft", "Latest", "Go back to the draft", "Go to the latest to review", "Show the draft", "Confirm as v2" and "Discard the draft" worked.
- "Point at a part", picking a part, the × and "Cancel" worked. My message then said which part it was about.
- Text I had not sent, and the part I had picked, were still there after I went to another screen and back.
- A second draft did not destroy the first one. The page told me and gave me "Open the draft".
- On the laptop, "Large view", "Close the large view" and Escape worked. Picking a part in the large view brought me back to the chat.

**Suggestions of the test personas**
- "See 3 persona suggestions", "Preview the fix", "Decline" with a reason, and "Write a question to Maya" worked. The count went down, and each card says "Applied in v2" or "Declined" with my reason.
- After Maya's yes to Omar's idea, I had to say if it is new for the plan before I could confirm. The new line then showed in the plan criteria.

**Maya's request (VolRequest, DeskRequest)**
- "Accept" stays off until I say if it is new. "New: must have" and "New: nice to have" show the exact line the plan gets. "Already in the plan" asks me which line covers it.
- Accept, "Ask Maya", "Decline" with a reason, "Close the draft for now", "See the AI draft for it" and "Review the request" worked. Questions shows the result under Settled.

**Asking and settling**
- "Ask Maya about this screen", "Send to Maya", "Remind Maya", "Remind Maya to look", "Take the question back", "Cancel", "Draft it on the screen" and "No change needed" worked. On My shifts, Maya's 24-hour answer went onto the screen in her own words.
- VolSettle: "Write how you settle it", "Settle it" and "Settle the question" worked. When my decision was not on the screen yet, the page warned me before sign-off.

**Approving, and changing after approval**
- "Sign off" asks a second time and repeats the open warnings. "Not yet" took me back, and "Yes, sign off" showed the lock, the board and the build one after the other. "Open the build" says that the preview ends there.
- "Fix it first on My shifts" opened that screen with the request already typed. After I confirmed the fix, the warning was gone.
- "Start a v3 draft", "Stop, keep v2", "Confirm v3 and reopen" and the second sign-off worked. The page kept saying that v2 is still being built, and then that v3 takes its place.
- If I typed a change on a locked screen, nothing changed and I got a "Start a v3 draft" button. My words stayed in the box.
- VolProblem: "Start a v3 draft from this" and "Close it with a reason" worked.

**When something goes wrong**
- VolDrafting: the drafting, failed and waiting screens each explain themselves. "Retry", "Retry My shifts" and "Ask Maya to add credit" worked, and drawing continued after credit was added.
- VolNoCredit: my words stayed in the box and I could send them again after credit came. Fixes, answers and new screens also say that they wait for credit.
- VolBoardWait: the page says that my sign-off is saved. When the board answered, the build started.
- VolDone: "Retry" finished the build plan, and "Open the build plan" answered. Adding a screen afterwards says that the plan needs an update.

**Inside the sketches**
- The week menu, "Open", "Back to shifts", "My shifts", "I am bringing a friend", "Claim this shift", "See my shifts", "Cancel", and the email and code sign-in worked. The number of places left was right.

## 2. Does not work

1. **VolBoardWait: a second sign-off acts as if the board were answering.**
   - Steps: open the page and do not tap "The project's board answers". Open Find a shift, tap "Maya taps Looks right", then "Sign off Find a shift v1 and start build", then "Yes, sign off v1".
   - What happened: the question before sign-off said nothing about the board. About three seconds later I read that the board item "now has v1" and "The build started". The list still said that Shift details "waits for the board". Both cannot be true, and this is about starting a build that costs money.
   - I expected the same "The project's board does not answer" message, before and after I sign off.
2. **VolNoCredit: right after sign-off, the page says that the build is starting.**
   - Steps: open Find a shift, tap "Maya taps Looks right", then "Sign off Find a shift v1", then "Yes, sign off v1".
   - What happened: the question correctly said that the build waits for credit. Then the chip said "Signed off, build is starting" and the card said "The build starts when the board has the new version". Within about three seconds it changed to "waits for credit".
   - I expected "waits for credit" from the first moment.

## 3. Usability hints

1. **Tell me how much money.** Accepting and signing off say that they use "the project's credit", but I never see what the build may cost or how much is left. That is my biggest worry. Put an estimate and the balance beside "Yes, sign off".
2. **Warn me when a grey note is still on the screen.** I signed off a version where my change was only "Note: move the button up". The page listed other warnings but not this one. I do not know what the build would make of it.
3. **Show what the AI did with my edit to Maya's draft.** On VolRequest and DeskRequest I tapped "Edit the draft with the AI" and wrote "make the friend take two places". It answered "Here is the draft", but the drawing still said "one more place" and my words were not marked on it. I could have accepted the wrong thing. Other changes get at least a grey note, so do that here too.
4. **Put the decision nearer to the drawing on the phone.** For Maya's request, the plan choice and "Accept" are more than a full phone screen down, and the message box covers part of the view. A short "Decide on this request" link at the top would help.
5. **Keep a link to the running build while I work on v3.** After "Confirm v3 and reopen" the page says that v2 is still being built, but "Open the build" is gone.
6. **Say what I decided in Settled.** After "No change needed", Questions shows only Maya's "Yes, please." It does not say that I chose to change nothing, so later I could think it was done.
7. **Let me take back a "Decline".** I can undo "It needs no screen", but I found no undo for a declined suggestion.
8. **Explain why a problem on another screen matters here.** When I sign off Shift details, the warning is that My shifts has no way back to Find a shift. I was not sure if that stops me. Add "You can still sign off this screen".
9. **Make the "Open" link in the open note do the same as "Fix it first".** Before sign-off, the button types the request for me. After sign-off, "Open" only tells me to ask the AI myself.
10. **Use fewer special words.** "PRD criterion" and "the kitchen's plan" seem to be the same thing. Use "plan" everywhere.

2 interactions do not work.
