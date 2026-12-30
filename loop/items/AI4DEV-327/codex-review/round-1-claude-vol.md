# Persona review, round 1: Priya Raman (volunteer developer, Harbor Community Kitchen)

I drove all 15 pages in headless Chromium with Playwright, at 1280 x 900 for the desktop pages and 390 x 844 for the phone pages. I acted only through clicks, typing and keys. My scripts and screenshots are in /tmp/coord/review/claude-vol/. There were no script errors on any page.

## 1. Works

Tonight's tasks:
- Task 1, what happened while I was away (home, desktop and phone): the welcome message, the "What I did on your boards" log (Checked, Blocked, Started, Filed, Moved, each with a time) and the numbered "Tonight, in this order" list told me what the coordinator did and what it wants from me. The thread chips in the welcome message and the log open the right thread.
- "Show earlier messages (Dec 10 and 11)" opens the older history, and "Hide earlier messages" closes it again.
- Task 2, answering the paused question: on home, in the Shift sign-up form thread, and on the phone thread, a click on Block, Warn or Allow answers it. The thread goes to "Working · 3 of 4 steps", the reply "Thanks. I will warn, then let the volunteer choose..." appears, the log gets "Resumed", the Tonight item goes away, and the sidebar and Questions counts go down.
- Task 3, review and merge: "Review" and "Open the review" on home, and the Who is coming page thread, open the review. "Approve and merge" turns into "Confirm merge of #12", so one click cannot merge by mistake. Confirm sets the thread to "Done · all 4 steps", moves D-8 to Done on the dev board, and adds a "Moved" line to the log.
- Task 4, pause and resume the push: the top "Push on" button, "Pause the push" in the log card, the phone "On" button, the Memory radio buttons, and typing "pause the push" in the chat all pause the push. The top button, the log card and the Memory radio buttons all show the same state. "Resume the push", the top button and the radio button turn it back on.
- Task 5, credits: the Credits chip at the top opens Project credits, with the bar, the green, yellow and red legend, and "What used the credits". The home page also says "lasts about 3 more weeks".
- Task 6, memory: "What I remember", the sidebar Memory link and the phone menu open Memory. Edit, then Save or Enter, changed the Dec 12 rota fact. Cancel throws an edit away. An empty edit cannot be saved. A new rule saves with Enter or Add, and the Add button stays off for a blank rule. Typing "never start new work after 23:00" in the chat also saved it as a rule and showed it on Memory.
- Task 7, ask Maya: "Ask Maya (NGO) instead", in the thread or on home, opens a question that I can edit, with the choices Maya will see. "Cancel" brings back my own question. "Post to Maya" posts my edited text, sets the thread to "Waiting on Maya", and the question appears on Questions under "Waiting on Maya · 2" as "Asked just now".
- Task 8, find a thread: the search button on Threads opens a field. "hours" finds Hours export, "maya" finds Shift roles, "zzz" says "No thread matches", and Escape clears the search. The groups (Ready for review, Waiting on you, Waiting on Maya, Working, Done or stopped) show which threads need me, and each group header folds open and closed.
- "Send reminder" and "Remind Maya" on home: the reminder goes at 19:10, before her 20:00 rule. On Questions, "Send reminder" marks the question "reminded".
- "Add to PM board" puts S-1, the WhatsApp suggestion, in To do on the PM board, and "Accept" and "Dismiss" there change it.
- The chat box: Send and Enter both post, Send is off when the box is empty, and "add ..." files a suggestion as S-1.
- Thread page: "Pause" changes to "Paused" with "Resume", and Resume goes back. "Stop" asks "Confirm stop" first, and the stopped thread then says "Pull the item again to restart it". "Invite Maya (NGO)" adds her to the people list and says so. "← Project chat" and "All questions" go where they say.
- The Overview page groups the threads by who they wait on, and each thread name opens that thread.
- Each "Thread: ..." button on the dev board opens the right thread.
- Every sidebar link and both tabs (Project chat, Threads · 6) go to the right page.
- Questions page: "Open thread", "Discuss with the coordinator", "Decide", "Add to PM board" and "Send reminder" all do what they say.
- The pull request and preview links clearly say that the mock has no links.
- Phone: the ☰ menu opens, closes on a second tap or a tap outside it, and closes after I pick an item. Every phone page fits 390 px with no sideways scrolling.

## 2. Does not work

1. Home or the review thread, after a merge: I clicked Approve and merge, then Confirm merge of #12, then opened the PM board. The chat log says "R-3 moved to Done on the PM board". The PM board still shows R-3 under "In progress · 4" as "Merged, checks running", and Done stays at 1. The two screens disagree about what the AI did on my board.
2. Home chat: I asked "What did you spend credits on today?" and "how much credit is left?". The coordinator said "The sign-up form and the who is coming page used the most so far". On the Credits page, "Discovery and PRD chats" has the longest bar by far. The answer does not match the screen.
3. Shift sign-up form thread, while it waits on my question: I typed "Warn them, but let them continue" in "Reply in this thread" and pressed Enter. The thread answered "Understood. I will do that in the current step." But it still says "Waiting on you · 2 of 4 steps", and the question card is still open. I cannot tell whether my answer counted.
4. Home chat: I typed "Please do not start any new threads after 23:00." This was not saved as a rule. The coordinator told me to start it with "always", "never" or "rule:". This is a clear rule in plain words, and the Memory page says "Rules come only from your own words".
5. Home ("Tonight" item 5) and Questions: "Add to PM board" for Maya's WhatsApp question makes the card vanish with no message: no chat line, no toast, and nothing in the log. I only found S-1 by opening the PM board myself. Nothing tells Maya either.
6. PM board, after "Add to PM board": I clicked "Accept" on S-1. It stays in "To do" with "Split it into dev items when ready". No build item appears on the dev board, and the chat says nothing. The coordinator's own log ("You accepted R-5 ... so I filed D-9") says that accepting gets build items filed. The card also says "Suggested by Priya in the project chat", but Maya asked the question, in Reminder emails.
7. Credits page while the push is paused: I paused on home, then opened Credits. It still says "The push can keep going."

## 3. Usability hints

- Credits (my biggest worry): there are no numbers anywhere. "Plenty left" and grey bars with no amounts or percentages do not tell me how much is left, or how much each thread cost tonight. The "about 3 more weeks" forecast is only in the home chat, not on the Credits page. I would like real values, today's spend, and the forecast on the Credits page.
- Pausing: the pause stops new threads only, and "Running threads keep going" (and keep spending). Pausing also hides the "I started Hours export while you were away" item from Tonight. I would like a "pause everything" choice, or at least a count of the threads still running, next to the pause.
- The review page shows only the steps and "4 of 4 checks green". I could not see what changed, a preview image, or which checks ran, before I approved a merge. On the phone, the "Priya reviews and mer..." step label is cut off.
- Answering a question takes one click, with no confirm or undo. That is fast, but a slip on a credit-using option cannot be taken back. A short "Undo" would help.
- On Memory, "Remove" deletes at once with no confirm and no undo, and the page says "a removed line never comes back". Please ask first, or offer Undo.
- An edited fact loses its original date: "Dec 12" becomes "Edited today". I would keep both dates.
- The memory edit field does not get focus when it opens, and Escape does not cancel the edit. On the phone, Escape does not close the menu.
- The "D-9 started" button on home is grey and cannot be clicked. It looks like a broken button. Show it as plain text, or make it open the thread.
- The "Questions 3" badge counts Maya's question too, so it looks like three things need me, but only two do.
- The blue dots on the Threads list are not explained. I guessed they mean unread.
- PM board cards and the dev board's D-7 cannot be clicked, so I cannot open a requirement or its acceptance checks. The dev board says "you can also start one yourself", but I found no start button anywhere.
- To ask Maya, it was not clear where her answer will show up. The thread only says "I will wait for Maya's answer". A line such as "Her answer appears here and in Questions" would help.
- On the phone, the Credits chip has no words, only a bar, and the chat box placeholder is cut off ("ask, tell").
- On the Credits page the legend breaks oddly: "getting low,  the NGO is told  early" has extra spaces and line breaks.

7 interactions do not work.
