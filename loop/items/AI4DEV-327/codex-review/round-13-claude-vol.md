# Round 13: Priya Raman, volunteer developer (Claude reviewer)

I used all 15 pages in headless Chromium, at 1280 x 900 for the desktop pages and 390 x 844 for the phone pages. I saw no page errors.

## The eight things I came to do

| Task | Result |
| --- | --- |
| 1. What the coordinator did, and what it wants tonight | Done. "What I did on your boards" and "Tonight, in this order" on the project chat tell me both. |
| 2. Answer the paused thread | Done with one click, from the project chat or from the thread. |
| 3. Review the pull request and decide | Done. I can merge (two clicks) or ask for a change. |
| 4. Pause the push and turn it back on | Done from the top bar, the chat card, Memory, and by typing. |
| 5. Credits left, and what used the most | Done. Plenty left, about 3 more weeks. The Discovery and PRD chats used the most; Who is coming page is the biggest thread. |
| 6. Check memory, correct a fact, add a rule | Done. |
| 7. Ask Maya, and see where her answer shows | Done, but I had to open Questions myself to learn where the answer will show. |
| 8. Find a thread by name, and see which need me | Done. Search works, and the list is grouped by who it waits on. |

## 1. Works

**Top bar and menus, desktop and phone**
- Push button: pauses and resumes. The chat card, the Memory choice and the Credits text all follow it.
- Credits button opens Credits. Back returns me to the page I came from.
- Project chat, Overview, Questions, PM board, Dev board, Memory and all six threads in the side list open the right page.
- Phone menu opens, closes with the button or Escape, and closes after I pick something.
- The Project chat and Threads tabs switch both ways.

**Project chat**
- Show and Hide earlier messages.
- Every thread link in the welcome message, the board log and the thread reports opens the right thread.
- Dev board, PM board, Pause the push, Resume the push, What I remember, All questions.
- Decide jumps to the question. Review, Open and Open the review open the right thread.
- Send reminder and Remind Maya send one reminder, say when it went, and then stop offering it.
- Add to PM board makes a suggestion that waits for my Accept or Dismiss. It says Maya was not told.
- All three answers on the decision card resume the thread. The boards, Questions, Overview and badges update.
- Ask Maya instead opens the question for me to edit.
- Typed messages that did the right thing: "pause the push", "resume the push", "stop everything", "stop hours export" (asks me to confirm), "Merge #12" (asks me to confirm), "warn them", "remind Maya", "tell Maya", "ask Maya about ...", "add ...", "remember that ...", "never ...", "always ...", "rule: ...", and questions about credits.
- Send stays off for an empty or blank message. Enter and the Send button both work.

**Threads list**
- Each group folds. Each row opens its thread.
- Search filters as I type, ignores capitals, says when nothing matches, and clears with Escape or the search button.

**Inside a thread**
- The step buttons at the top jump to and highlight the step or the open question.
- Pause and Resume. If I answer while it is paused, it keeps my answer and says it stays paused.
- Stop asks me to confirm, and Cancel backs out. After a stop, Start a thread now on the dev board restarts it and keeps the work.
- Invite Maya, the Project chat button, replies, and a typed answer to an open question.
- Ask Maya: edit, Cancel and Post to Maya. An empty question cannot be posted. My edited words appear in Questions under Waiting on Maya.
- Approve and merge needs a second click, and Cancel works. After the merge the thread closes and the boards, memory and chat all agree.
- Typing "merge" in the thread that is ready for review does not merge. It points me to the button.
- Asking for a change sends the thread back to Working and removes the merge button.
- The pull request and preview links show the expected notice.

**Boards, Questions, Overview**
- Every thread button on the dev board and every Dev items button on the PM board goes to the right place.
- Accept and Dismiss on a suggestion.
- Open thread on the sample questions, Decide, Add to PM board, Open PM board, Send reminder.
- Discuss with the coordinator puts the question's name above the message box, and the x removes it.
- Overview rows open their threads.

**Memory**
- Both choices under "How much to do without asking".
- Edit, Save and Cancel on rules and on facts. An empty edit cannot be saved.
- Remove on rules and on facts. When I removed the 20:00 rule, the reminder text stopped mentioning it.
- Add a rule with the button or with Enter.

## 2. Does not work

1. **PM board says stopped work is still being built.**
   - Steps: Project chat, type "stop hours export", Confirm stop, open PM board.
   - I see: R-5 Export hours is In progress with "1 dev item, being built". The side list on the same page says "Stopped", and the dev board has it back in Backlog. Pausing the thread gives the same wrong line.
   - Why it matters: Maya reads this board, so she is told work is happening that I stopped.

2. **The thread says it will follow my new answer, but the recorded answer does not change.**
   - Steps: A thread waiting on you, choose "Warn, then let the volunteer choose", then reply "change it to block the second sign-up". Open Questions.
   - I see: the thread says "Understood. I will do that in the current step." Questions, under Settled, still says "Answer: Warn, then let the volunteer choose".
   - The same happens after Post to Maya: I reply "warn them", it says "Understood. I will do that", but the thread still waits on Maya and the question stays open.
   - Why it matters: I cannot tell which rule is being built.

3. **The thread agrees to merge when it should not.**
   - Steps: A thread ready for review, reply "please make names bigger", then reply "merge it".
   - I see: "Understood. I will do that in the current step." Nothing merges, and there is no merge button at that point.
   - Expected: "I cannot merge from here. I will ask you to review again first." This reads like a merge without my confirmation, which is my biggest worry.

4. **The Overview badge does not match the Overview page.**
   - Steps: A thread waiting on you, press Pause, open Overview.
   - I see: the menu badge says 1, but the page says "Waiting on you · 0, Nothing here". The question is still open and Questions still lists it.

5. **A question I ask Maya from the chat links to the wrong thread.**
   - Steps: Project chat, type "ask Maya about parking", open Questions. On "Parking?" press "Open thread: Shift roles".
   - I see: the Shift roles thread, which says nothing about parking. The card itself says it "holds up nothing yet".
   - Expected: a link to the project chat, or no thread link.

## 3. Usability hints

**Trust and control**
- "ask Maya about parking" sent "Parking?" to Maya at once. Memory says messages to Maya always wait for my yes. Show me the wording first, as the thread does.
- I asked "why did you start Hours export?" and got a list of blocked items. I know replies are scripted here, but this is the question I will ask most. The reason is already in the board log, so use it.
- "start shift swap", "forget the rule about Maya" and "change it to block" all get "Noted. If this is new work ...". "Noted" sounds as if it was done. Say "I did not do anything with that".
- After "stop everything", "push the project" turns the push on, but the paused threads stay paused and the reply does not say so. Name them and offer to resume them.
- Pausing the push does not stop threads that already run. The home card says this only in the Hours export row. Say it next to the Pause button too, with a way to stop everything.
- I can add the rule "Always tell me before you start a thread" while "Keep pushing ... tell me after" stays selected. Point out the conflict.
- An answer takes effect on one click, with no undo and no Change answer. A Change link beside the settled answer would help.
- Remove in Memory has no confirmation and no undo, and the page says a removed line never comes back. Give me a short Undo.

**Hard to find or unclear**
- After Post to Maya, the thread says only that it will wait. Add "Her answer will show here and in Questions", with a link.
- Questions says a waiting thread "keeps working on its other steps". The thread says "I will wait" and "Nothing is spent while I wait". Only one can be true, and it matters for credits.
- The badges count different things: Project chat 1, Overview 1, Questions 3. The 3 includes a question that waits on Maya. The pull request that needs my review is in no badge except its row. One "needs you" number would be clearer.
- What used the credits is not sorted. I had to compare bars to see that Who is coming page used more than the sign-up form. Put the largest first.
- Hours export started without me, but Credits does not mark it. A "started by the coordinator" note there would answer my worry.
- On the ready-for-review page, the pull request and preview links are off to the side, or far below the conversation on the phone. Put them beside Approve and merge.
- Invite Maya adds its confirmation below the visible part of the page. Only the small name label changes in view.

**Phone**
- Some links in the project chat are only 15 to 21 pixels tall (All questions, the thread names). They are hard to tap.
- When the push is paused, the title in the top bar wraps to three lines and its top is cut off.
- The memory edit box is one line, so a long fact shows only its end. Let it grow.
- The example text in the message boxes is cut off ("Reply in this thread, for example: ke").

**Small**
- Escape does not cancel an edit in Memory, although it closes search and the phone menu.
- On desktop the Stop button drops to its own row under the thread title, away from Pause.

5 interactions do not work.
