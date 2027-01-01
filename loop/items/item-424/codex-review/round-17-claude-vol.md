# Persona review: Priya Raman, volunteer developer

## 1. Works

**Finding my way (VolList, Main, all Desk pages)**
- The list shows every screen, its version, who acts next, and the progress. The coverage check names the one plan line that has no screen.
- "Draft a screen for it" drew "Cancel a shift", and the coverage check then said that every line has a screen. "It needs no screen" and its Undo work.
- "Add a screen" asks for a name and a requirement, refuses a name that is already in the list, and can be cancelled.
- The screen strip, "All", the Questions tab, every "Open ..." button and "Back to questions" work. On the laptop, the arrows, "Large view", its close link and Escape work.
- "Remove this screen" asks first. After it, the list shows which plan lines and links lost their screen. "Keep it", "Put the screen back", "It needs no screen" and Undo work.

**Changing a screen with the AI (Main, Desk)**
- Typing a change, the send button, and Enter on the laptop make a draft. "Before" and "Draft" compare the two, and labels such as "Bigger" and "New" mark the change.
- Confirm, Discard, Undo after a discard, the ready-made ideas in the chat, "Show the draft", and "View" for an old version work.
- "Point at a part", its Cancel, and the × that clears the part work. My half-typed text to the AI stayed when I changed screens or opened another box.
- The sketch works: week menu, Open, Back to shifts, Claim with and without a friend, See my shifts, Cancel, and sign in with an email and a code. After I removed Find a shift, its link said that it goes nowhere.

**Test persona suggestions (Main, Desk)**
- "Preview the fix", "Decline" with a reason, and "Write a question to Maya" work. Each card then says "Applied in v2" or "Declined", or that my question is with Maya.
- When I previewed a second fix, the first draft was kept. I could open it again later on top of v2.

**Maya's request (VolRequest, DeskRequest)**
- I saw her words, the draft and the version before. "New: must have" and "New: nice to have" show the line that goes into the plan. "Already in the plan" asks which line covers it.
- Accept, Edit the draft, Ask Maya, Decline with a reason, Close the draft, and See the draft again work. Accept is off until I answer the plan question.

**Questions to Maya (Main, VolSettle, VolReady)**
- I asked about a whole screen and about one part. Remind Maya and Take the question back work.
- After her answer, "Draft it on the screen" and "No change needed" work. If I use neither, the sign-off warns me that the answer is not on the screen.
- When Maya was not sure, I wrote how I settle it, and the page then asked me to use that decision.

**Sign-off (Main, VolReady, VolSigned, DeskReady, DeskSigned)**
- Sign-off is off until Maya says it looks right. Then it lists open problems, says that the build uses the credit, and asks once more. "Not yet" goes back.
- Right after sign-off I saw the screen locked, the board item updated and the build started, step by step. "Open the build" says that the preview ends there.
- "Fix it first on My shifts" opened that screen with the request already typed. After I confirmed the fix, the warning was gone.
- The "Open" link beside the open note after sign-off explained the problem on My shifts.

**Changing an approved screen (VolSigned, VolProblem, DeskSigned)**
- The AI refuses to change a locked screen and offers a v3 draft. "Stop, keep v2" works.
- The page says that v2 keeps being built until I sign off v3, and the last question says that v3 takes its place.
- From Maya's problem, I could start v3 with her words or close it with a reason.

**Recovery (VolDrafting, VolBoardWait, VolNoCredit, VolDone)**
- Retry on the failed draft works. Without credit it says that the draft waits for credit. The drafts continued after the kitchen added credit.
- With no board answer, my sign-off was saved, and the build started when the board answered.
- With no credit, my text to the AI stayed in the box, a persona fix said why it cannot be drawn, and sign-off said that the build waits. "Ask Maya to add credit" works.
- Retry on the build plan finished it. "Open the build plan" says that the preview ends there. A new screen then put the plan on hold until that screen is signed off.

## 2. Does not work

1. **The AI says that the approved version already has a change that it does not have (VolSigned; also VolReady).**
   - Steps on VolSigned: "Start a v3 draft", type "Take away the friend option", send. The AI answered "v2 already has that, so I changed nothing." That is untrue: v2 shows the friend option.
   - "Allow two friends" got the same answer on VolSigned and on VolReady, but v2 allows one friend.
   - No draft was made. The reply is scripted, but it says something false about the version that is being built, so I count it here. Other requests, such as "Rename the claim button to Join", did make a draft.

## 3. Usability hints

1. **Show the money.** Every warning says that the build "uses the project's credit", but no page shows how much is left or what this build may use. An estimate and the balance beside "Yes, sign off" would help me most.
2. **The Questions tab hides my own open drafts.** With an unconfirmed draft on Find a shift, it said "Nothing needs you now." On the phone, the screen strip still said "Waiting for Maya's OK". Only the full list says "Has a draft that is not confirmed". List drafts under "Needs you" too.
3. **I could not turn Maya's answer into a rule.** After "Draft it on the screen", the AI says "Change it into the rule you want". When I pointed at the note and typed the rule, I got a second note under the first one. Replace the note, or let me edit it.
4. **The plan line did not follow my edit.** On VolRequest I changed the draft to "up to two friends", but the line for the plan still said "the friend takes one more place". Let me edit that line, or warn me that it does not match.
5. **Some choices have no Undo.** I found none after "No change needed" on Maya's answer or after declining a suggestion. A wrong tap on the train is easy.
6. **Cancel drops a typed question.** I typed a question to Maya, tapped Cancel and opened the box again: it was empty. Keep the text, as the AI box does. A question that I take back could also return to the box.
7. **The credit problem is hard to see from the list.** On VolNoCredit, the full list shows only "waits for credit" on one screen. A line at the top, as on VolDrafting, would tell me before I type a change on another screen.
8. **"Fix it first" does not always say what to fix.** When I already had text in the box on My shifts, my text stayed, which is good, but nothing on that screen told me about the missing way back. Show the same note as after sign-off.
9. **Two "Start a v3 draft" buttons on VolProblem.** One uses Maya's words and the other starts empty. While her problem is open, one is enough.
10. **Small things.** Two notes together read "Yes, please.. Note:" with a double full stop. After "Stop, keep v2", the chat still says "v3 draft started". On the laptop, Escape closes the large view but not the question box or the sign-off question.

1 interaction does not work.
