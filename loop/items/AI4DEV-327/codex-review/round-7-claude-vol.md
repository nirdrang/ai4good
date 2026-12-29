# Round 7 review: Priya Raman, volunteer developer (Harbor Community Kitchen)

I drove all 15 pages in headless Chromium with Playwright, at the sizes the brief gives (1280 x 900 desktop, 390 x 844 phone). On every page I clicked each button, link, field, radio, menu and tab in turn, and I reloaded the page before each click. My scripts are in /tmp/coord/review/claude7-vol/.

## 1. Works

- Project chat, "Welcome back" message: in one glance it tells me what happened while I was away: the who is coming page opened a pull request, reminder emails finished step 2, the sign-up form paused on a question for me, and Hours export was started during my push. Each thread name in the message opens that thread.
- Project chat, "What I did on your boards" log: it shows what the coordinator checked, blocked, started, filed and moved, with times. The "Dev board" and "PM board" buttons under it open those boards. The 💬 chips open the right thread.
- Project chat, "Tonight, in this order": Decide opens the sign-up form thread. Review opens the who is coming page thread. Open opens Hours export. "Send reminder" sends the reminder to Maya and posts a confirmation with the time. "Add to PM board" adds Maya's WhatsApp idea as suggestion S-1 and says it becomes work only when I accept it.
- Project chat, the ↰ thread update cards, "Remind Maya" and "Open the review" all go where I expected. "D-9 started" is a greyed record, not a button, which is fine.
- Project chat, "Show earlier messages" opens Dec 10 and 11, and "Hide earlier messages" closes them again. "🧠 What I remember" opens Memory.
- Project chat, the decision card: each of the three answers resumes the sign-up form thread. The sidebar changes to "Working · 3 of 4 steps", and the log adds "Resumed". "Ask Maya (NGO) instead" opens a question to Maya that I can edit, with Post to Maya and Cancel.
- Project chat, the message box: Enter and Send both work. "Pause the push" and "Turn the push back on" switch the push. "Stop Hours export" opens that thread with Confirm stop ready. "Remember: never ..." saves a rule. "What needs me?" and "how much credit is left" get useful answers. "tell Maya" after adding S-1 tells her. An empty message cannot be sent.
- Pausing the push (task 4): the top "Push on" button, "Pause the push" in the log, and the Memory radio buttons all pause it. Each one updates the other two. Paused, the page says plainly that running threads keep using credits, which answers my main worry. "Resume the push" and the top button turn it back on, and the next-check time comes back.
- Threads list: the group headers (Ready for review, Waiting on you, Waiting on Maya, Working, Done or stopped) fold and unfold. Each row opens its thread. Search finds threads by name, by "#12", by "Maya" and by "overlap", and says "No thread matches" for nonsense. Clearing the search brings the full list back. The same works on the phone.
- Sidebar thread list on desktop: each thread opens. The "!" marks and the status lines show which threads need me (task 8).
- A thread waiting on me (task 2): the step chip "Handle overlapping shifts" scrolls to the question. Invite Maya adds her and posts a note. Pause changes the thread to Paused, and Resume restores "Waiting on you". Stop asks Cancel or Confirm stop. "← Project chat" and "All questions" go where they say. A reply in the thread gets an answer.
- Turning the question into a question for Maya (task 7): the AI drafts the question, I can edit it, and Post to Maya posts my edited text. The thread then shows "Waiting on Maya" in the sidebar, the chat and Questions. Questions lists it under "Waiting on Maya · 2" with "Asked just now". The thread says nothing is spent while it waits.
- Review page (task 3): Approve and merge asks "Confirm merge of #12" or Cancel. Cancel puts the button back. Confirm marks the thread Done, all 4 steps, "merged and closed". The dev board moves D-8 to Done, the PM board shows R-3 at 100%, Memory changes the fact to "merged by you", and the review leaves Tonight's list. Asking in the thread lists the 4 checks. The pull request and preview links say that the mock has no links.
- Dev board: each "Thread: ..." button opens the right thread. After I stop Hours export, D-9 goes back to Backlog with "Start a thread now", and that button restarts it.
- PM board: after "Add to PM board", S-1 shows with Accept and Dismiss. Accept marks it accepted and posts a note in chat. Dismiss removes it.
- Questions: "Open thread", Decide, "Add to PM board" (moves the question to Settled with a clear answer line) and "Send reminder" (adds "reminded") all work. "Discuss with the coordinator" opens the chat with an "About the Shift roles question ×" tag, and the cursor is in the box.
- Memory (task 6): Edit on a fact opens it with Save and Cancel. Save shows "Edited today · ..." with my text. Cancel keeps the old text. A new rule added with Enter shows up dated "today". The Add button is disabled while the box is empty. Remove takes the line away. When I removed the 20:00 rule, the chat stopped mentioning 20:00, so memory really drives the coordinator.
- Credits (task 5): the top Credits button opens the page. "Plenty left, about 3 more weeks" and the bar per item show what used the most (Discovery and PRD chats, then the who is coming page and the sign-up form). Back returns to the page I came from. When the push is paused, the text says nothing new starts.
- Overview: groups threads by who they wait on, and each row opens its thread.
- Phone: ☰ opens the menu, and each item in it (Overview, Questions, PM board, Dev board, Memory, Project chat, every thread) opens and closes the menu. Escape and ☰ close it too. The top "On" button, Credits, the Project chat and Threads tabs, every chat action, the decision answers, Ask Maya, thread Pause, Stop and Invite, Questions actions, Memory edit, add and remove, and Credits Back all behave as on desktop. On the phone, every step chip scrolls to its part of the thread. Nothing runs off the side of the screen.

## 2. Does not work

1. All pages, browser Back button: I went Project chat → Memory → Credits and pressed the browser's Back button. It left ai4good for a blank page instead of returning to Memory. The address never changes when I move between views, so I also cannot bookmark or share a link to one thread.
2. Desktop · A thread ready for review: the step chips at the top ("Shift list by day", "Names per shift", "Open a pull request", "Priya reviews and merges") do nothing when clicked. The "Opened pull request #12" message is half hidden under the reply box, and clicking "Open a pull request" does not scroll to it. On the phone the same chips do scroll.
3. Desktop · Project chat: I typed "Ask Maya how many volunteers per shift" and pressed Send. The coordinator did not understand. It said "Noted. If this is new work, start it with 'add' ... If it is a rule, start it with 'always', 'never' or 'rule:'." It did not offer to write a question to Maya.
4. Desktop · Project chat: I typed "merge #12". I got the same "Noted. If this is new work..." reply, with no pointer to the review or to the merge button.
5. Desktop · Project chat, after stopping Hours export from its thread (Stop, then Confirm stop) and going back to the chat: the "What I did on your boards" log does not record my stop. It still says "nothing unblocked is idle", but D-9 now sits unblocked in Backlog. The "I started Hours export" line just disappears from Tonight, with no note that I stopped it.

## 3. Usability hints

- My biggest worry is the AI doing what I did not approve. After I stop Hours export, nothing tells me whether the push will start it again at the next board check, because D-9 is unblocked and the push "starts every item whose blockers are done". Please say "Stopped by you, the push will not restart it" on the card and in the log.
- Credits shows no numbers at all: no amount left, no percent, nothing spent tonight. "Plenty left" and a bar are not enough for me to answer the kitchen. Please show credits left, this week's spend, and a figure next to each row under "What used the credits". Those rows are not clickable either. Opening the thread from its row would help.
- The Credits colour key wraps badly: "Yellow: getting low, the NGO is told early" breaks into odd pieces with double spaces, and "Red" lands on its own line.
- Accepting Maya's WhatsApp idea (S-1) on the PM board gives no warning that it "may need a paid service". Because the push is on, it could be filed and started by itself. Please repeat the paid-service warning next to Accept, and say whether the push will start it.
- The review card has no summary of what changed and no list of the 4 checks, unless I ask in the thread. Approve and merge sits right next to the title. Please show the checks and a short "what changed" above the merge button.
- The push button shows a ▶ play icon both when the push is on and when it is paused. A pause icon while it is on would make clear what clicking does. On the phone it only says "On", which I did not read as the push at first.
- Remove on a memory rule or fact happens at once, with no confirm and no undo, and the page says "a removed line never comes back". One slip and a rule is gone for good. Please add an Undo or a confirm.
- "Invite Maya (NGO)" brings her into a thread with one click and no confirm. The memory page itself says messages to Maya are a major decision.
- After I post a question to Maya, the thread says only "I will wait for Maya's answer". It should say where her answer will appear: in this thread, in Questions under Settled, and as a note in the project chat.
- The "What needs me?" answer leaves out the Maya reminder and the WhatsApp question, which are both on Tonight's list.
- Badges: "Overview 1" counts only the decision, though the review also waits on me. "Project chat 1" stays after I read the chat. "Questions 3" mixes my questions with Maya's. It is hard to tell what each number counts.
- Escape does not close or clear the thread search.
- On the desktop thread pages, clicking a finished step chip does nothing visible because its message is already on screen. A short highlight of the message would show that the click worked.
- Dev board cards (for example D-7 Shift swap) and "Under R-1" are not clickable. I expected them to open the item or the PM requirement. The page says "you can also start one yourself", but "Start a thread now" appears only on an item that I stopped.
- On the phone, the thread name chips in chat messages are small, 15 to 21 pixels tall, and hard to tap. The reply box placeholder is cut off ("for example: ke...").
- "Pull the item again to restart it" on a stopped thread: "pull" is board jargon. "Start it again from the dev board" is clearer.
- When I restart a thread, its brief still shows the old time (today 06:12).

5 interactions do not work.
