## 1. Works

**Finding my way**
- The list shows all four screens, who acts next on each, the version and the progress. The rows, "All", the screen strip, the arrows on the laptop, and the tabs "Screen", "Questions" and "Chat about this screen" all open what they say.
- The coverage check names the one plan line without a screen. "Draft a screen for it", "It needs no screen" and "Undo" work.
- "Add a screen" works: name, requirement, "Draft it" and "Cancel". It says "Type a name first."
- "PRD criteria and versions", "Hide details" and "View" work. "Remove this screen" asks first, then shows what I lose. "Keep it" and "Put the screen back" work.
- In Questions, the "Open ..." buttons, "Review the request", "Settle it" and "Back to questions" work.

**The sketch**
- Week list, date list, "Open", "My shifts", "Back to shifts", the friend checkbox, "Claim this shift", "See my shifts", "Cancel" a shift, and the email and code steps of Sign in all work. A friend takes a second place, and cancelling gives both places back.

**Changing a screen with the AI**
- Typing and sending works, with the button and with Enter. "Point at a part", its "Cancel", and the × on the picked part work.
- I compared "Before" with "Draft", then used "Go back to the draft", "Confirm as v2", "Discard the draft" and "Show the draft". The change is marked on the sketch.
- The three ready-made changes under the AI's reply work. "Ask Maya this" puts my question in the box.
- Half-typed text waits for me when I change screens. The "Not sent" link brings it back.
- "Large view", "Close the large view" and Escape work on the laptop.

**Test personas**
- "See 3 persona suggestions", "Preview the fix", "Decline" with a reason, its "Cancel", and "Write a question to Maya" work. The count goes down, and each card says "Applied in v2" or "Declined" with my reason.
- Opening a second fix keeps the first one. "Open the draft" brings it back.

**Maya's request**
- I had to say if it is new for the plan before I could accept it. "New: must have" and "New: nice to have" show the exact line the plan gets. "Already in the plan" asks which line.
- Accept, "Decline" with a reason, "Ask Maya", "Close the draft for now" and "See the AI draft for it" work.
- "Edit the draft with the AI" works on the phone, and on the laptop while the chat is open.

**Asking Maya**
- Asking about one part, "Remind Maya", "Take the question back", "Draft it on the screen" and "No change needed" work. "Remind Maya to look" changes to "Reminder sent" and stays that way.
- When Maya was not sure, I wrote my decision, settled the question, and put it on the screen in my words.

**Approving**
- Sign-off is off until Maya says yes, and the reasons are listed. It asks a second time, says the build uses the project's credit, and repeats the open warnings. "Not yet" goes back.
- "Fix it first on My shifts" opens that screen with the request already typed. After the fix the warning is gone.
- Right after sign-off I saw the version locked, the board updated and the build started. "Open the build" and its "OK" work. The "Open" link beside the open note opens My shifts.

**Changing an approved screen**
- The AI refuses to touch a locked screen, and keeps my words when I tap "Start a v3 draft" under its reply. "Stop, keep v2", "Confirm v3 and reopen" and signing off v3 work. It says that v2 keeps being built until then.
- Maya's problem report: "Start a v3 draft from this" and "Close it with a reason" work.

**When things go wrong**
- Failed draft: "Retry" works from the list and from the screen. With no credit it waits in line. After credit is added, the drawing goes on.
- Board does not answer: it says my sign-off is saved and that it tries again. Then the build starts.
- No credit: the build waits, and starts after the kitchen adds credit.
- Every screen signed off: "Retry" finishes the build plan and "Open the build plan" works. A new screen added later correctly marks the plan as needing an update.

## 2. Does not work

1. **"Edit the draft with the AI" does nothing when the Questions tab is open.** Page: DeskRequest. Steps: click "Questions" on the right, then click "Edit the draft with the AI" under Maya's request. Nothing changes and no text box appears. I tried it four times. "Ask Maya" and "Decline" beside it do switch to the chat. I expected the same here.
2. **"Ask Maya to add credit" forgets that I asked.** Pages: VolNoCredit and VolDrafting. Steps on VolNoCredit: tap it, and it says "Maya is asked". Open My shifts, then go back to Shift details. Steps on VolDrafting: tap it, open Find a shift, then tap "All". The button says "Ask Maya to add credit" again, as if I never asked. I could bother Maya twice.
3. **After "Discard the draft" or "Confirm", the page still says that the draft is kept.** Page: Main. Steps: "Preview the fix" for Ruth, "Preview the fix" for Dana, confirm or discard Dana's, "Open the draft", then discard or confirm Ruth's. The note "Your other draft on this screen is kept: Make the Open buttons bigger. Open or discard it later." is still there. That is not true any more. It goes away only with "OK" or when I open another screen.

## 3. Usability hints

1. **Tell me how much money.** Sign-off and Maya's request only say that the build "uses the project's credit". I found no price, no estimate and no balance on any page. This is my biggest worry. Show "about X of the Y credit left" beside the sign-off button and beside "New: must have".
2. **Show on the list and on "All" when something waits for me.** On VolProblem, Questions says "1 needs you", but "All" shows no number, and the list only says "Signed off, being built". Nothing there says that Maya reported a problem. The same happens when Maya has answered: the screen says "Waiting for Maya's OK", but her answer waits for me. After one answer on VolRequest, "All" said "1 for you" and Questions said "2 needs you". Use one count everywhere.
3. **"Start a v3 draft" on the laptop leaves me without a text box if Questions is open.** It says "Tell the AI what to change", but I must find the chat tab myself. Open the chat for me.
4. **Warn me more strongly when Maya's answer is not on the screen.** I can still sign off, with only a small "!" line. The button beside it is "Fix it first on My shifts", which is about another warning. Give each warning its own button.
5. **Show the result of accepting at the top.** The message that the plan got a new line is far down in the chat on my phone. I saw only v2 and "Before you can sign off". The plan lines under "PRD criteria and versions" also do not say "must have" or "nice to have".
6. **Say what happens to money already spent when v3 replaces v2.** I read that v3 "takes the place of v2" in the build. I do not know if the kitchen pays twice.
7. **After I reopen a screen as v3, keep a link to the running v2 build.** "Open the build" is gone until I sign off again.
8. **The "Open" link in the open note gives me less help than "Fix it first".** It opens My shifts, but the box is empty and nothing repeats the problem.
9. **On the phone I scroll a lot.** The suggestions and the AI's answers are below the sketch, the sign-off box and three buttons. The screen strip shows only one or two screens at a time.
10. **"Cancel" on a half-written question to Maya throws the text away.** Text for the AI is kept, so I expected the same.
11. **"Retry" on a failed draft changes to "Waiting for credit" without a reason.** Say before I tap that it cannot run until there is credit.
12. **Small words.** "2 needs you" should be "2 need you". "PRD" is not explained, and other places call it "the kitchen's plan". Use one name.

3 interactions do not work.
