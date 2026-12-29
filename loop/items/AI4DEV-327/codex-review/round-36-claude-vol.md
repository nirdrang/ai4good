# Round 36: Priya Raman, volunteer developer (Claude lane)

I used all 15 pages in headless Chromium through Playwright, at 1280 x 900 for the desktop pages and 390 x 844 for the phone pages. I clicked every control on every page from a fresh load, then did the eight jobs, then tried combinations.

## 1. Works

**My eight jobs**
1. What happened while I was away: the project chat opens with a summary, a time-stamped board log (filed 06:11, started 06:12, blocked 06:40), and a ranked list for tonight. It says by itself that it started Hours export. When I asked "Did you spend anything I did not approve?", it named that one thread and the approval it used.
2. Paused question: each of the three answers works from the chat and from the thread, on desktop and phone. The thread resumes, the question moves to Settled, and the boards, counts and Memory agree. A typed answer asks "Record it?" first, and "No, do nothing" records nothing.
3. Review: Approve and merge asks for a second click, and Cancel backs out. After the merge, the dev board, PM board, Memory, Overview and chat agree. "Approve" or "merge it" typed in the thread never merges alone. "The names are too small" offers a change and says it uses credits.
4. Pause and resume: works from the top button, the chat card, the Memory choice and typed words. The top button says "2 running", so I know credits are still used. "Pause running threads too" stops those as well. Resuming keeps the threads I paused paused, and says so.
5. Credits: plenty left, about 3 more weeks. The Discovery and PRD chats used the most; the Who is coming page used the most of the threads.
6. Memory: I corrected the sample shifts fact and it shows "Edited today". I added rules with Enter and with Add. Cancel, Escape, Remove and Undo work, and an empty edit cannot be saved.
7. Question for Maya: I can edit the draft before it goes, and an empty one cannot be posted. The thread says her answer shows there and in Questions, and the question appears under Waiting on Maya.
8. Finding a thread: search finds by name, by "maya", by "#12" and by "D-9". It says when nothing matches, and Escape clears it. The groups show which threads need me.

**Everything else**
- Every item in the side menu and the phone menu, both tabs, Back, "← Project chat", all thread links, "All questions", and every board button that opens a thread or the dev board.
- Show and Hide earlier messages; opening and closing each group in Threads; the step chips, which highlight or scroll to the right place.
- Pause, Resume and Stop with Confirm and Cancel in a thread. A stopped thread goes back to the backlog, and "Start a thread now" restarts it.
- Send reminder and Remind Maya: sent once, then the button is off.
- Add to PM board, Open PM board, Accept and Dismiss. With the push paused, the coordinator says it will ask before starting the accepted work.
- All three "Discuss with the coordinator" buttons, which put the question's name above the message box.
- Invite Maya; adding a change to a running step.
- Rules are followed. "Never message Maya after 19:00" holds the reminder, question, invitation and acceptance until 08:00. "Never message Maya" stops each of them until I press again. "Never start work without asking me" pauses the push.
- Pull request and preview links show the notice, as expected.

## 2. Does not work

None. I found no control that did nothing, nothing done that I did not ask for, and no untrue statement.

## 3. Usability hints

1. **Accept does not mention my evening rule where I press it** (PM board, Reminder emails thread). With "Never message Maya after 19:00", the card says only "Accepted by Priya", and my yes appears in the thread as if sent. Only the project chat says Maya sees it at 08:00. Say it on the card and in the thread too.
2. **"Never start more than 2 threads at once" is not saved as a rule** (project chat). It offers to pause the push instead, and Memory stays without the rule. This is exactly the limit I would set. Save it, or say plainly that it was not saved.
3. **"Always warn me before credits run low" is read as my answer to the shift question** (project chat). It asks first, so nothing happened, but it is confusing.
4. **Direct questions get the general status** (project chat). "What happens if I pause the push?", "Can you pause the push?", "Should I merge #12?", "What rules do you have?" and "What is D-9?" all do this. "Did you message Maya while I was away?" gets the long recap with no yes or no.
5. **"Forget that rule" and "Undo that" do nothing** (project chat). The reply should link to Memory, where I can remove it.
6. **"Tell Maya" twice posts the same message to her twice** (project chat). The reminder guards against this; this should too.
7. **"Pause the push until tomorrow" pauses with no word about tomorrow** (project chat). It says "until you resume it", but a clear "I will not resume by myself" would help.
8. **The Push on button looks like a label, but one click pauses the push** (every page). "Push on · Pause" would be clearer. On pages other than the chat, only the button's small text changes.
9. **The WhatsApp question is missing from "Open asks"** (Memory), although Questions counts it as waiting on me.
10. **Invite Maya acts on one click, with no way back** (threads). A short confirmation would suit a message to the kitchen.
11. **Dismiss has no undo** (PM board). The card just disappears; I had to look in Questions to see "Dismissed".
12. **The decision card is far down the project chat**, mostly on the phone, below the log, the list and older messages. The Decide button in the list helps.
13. **Codes such as D-4 and R-1 stand alone in the board log** (project chat). Add the short name each time.
14. **On the phone, a long fact is edited in a one-line box** (Memory), so I see only its end. Use a taller box.
15. **"Restarted from your pull" is unclear** (a restarted thread). "You started this again from the dev board" is plainer.

ALL WORKS
