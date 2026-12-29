# Round 10 persona review: Priya Raman (volunteer developer, Harbor Community Kitchen)

I drove all 15 pages in headless Chromium through Playwright, at 1280 x 900 for the desktop pages and 390 x 844 for the phone pages. I only clicked, typed, pressed keys, scrolled and took screenshots. I reloaded a page each time I wanted its sample state back.

## How the eight tasks went

1. **What the coordinator did while I was away, and what it wants tonight.** Project chat opens with "Welcome back, Priya". Below that are "What I did on your boards", a log with a time and a tag on each line (Checked, Blocked, Started, Filed, Moved), and "Tonight, in this order", five ranked items each with one button. I had the picture in under a minute.
2. **Answer the paused question.** I clicked "Warn, then let the volunteer choose" on the decision card, both in the chat and in the thread. The thread went to "Working · 3 of 4 steps". The thread said "Thanks. I will warn...", the board log got a "Resumed" line, and the Questions count went from 3 to 2.
3. **Review the pull request and decide on the merge.** In the review thread, "Approve and merge" asked "Confirm merge of #12" with a Cancel. Confirming marked the thread Done. D-8 moved to Done on the dev board, R-3 showed "Merged, checks running" on the PM board, and the chat log got a "Moved" line. Typing "Merge #12" in the chat also took me to the confirm step and did not merge on its own, which is what I want.
4. **Pause the push, then turn it back on.** The header button, the "Pause the push" button on the board card, the Memory radio buttons, and the chat words "Pause the push for tonight" / "Resume the push" all worked and stayed in sync. When paused, the page told me Hours export keeps running and using credits, and that I should stop it from its thread. That is exactly the warning I needed.
5. **How many credits are left and what used the most.** The Credits page shows a green bar, "plenty left", "about 3 more weeks", and a bar for each item. Asking the chat "What used the most credits?" gave a clear answer: the Discovery and PRD chats, then the who is coming page and the sign-up form.
6. **Check memory, correct a fact, add a rule.** I edited the paper-rota fact to "confirmed by Maya" and saved it; it showed as "Edited today". I added "Never start work after 23:00" with the Add button and also with Enter. Both worked. Adding a rule from the chat had a bug; see the list below.
7. **Turn a question into a question for Maya.** "Ask Maya (NGO) instead" opened a question I could edit, with the choices Maya will see. "Post to Maya" moved the thread to "Waiting on Maya". On the Questions page the question showed under "Waiting on Maya · 2" as "Asked just now · holds up the shift sign-up form". Nothing told me in words where her answer will show up. I had to guess: the thread or the Questions page.
8. **Find a thread by name and see which need me.** The search icon on Threads opens a search field. "remind", "sign", "#12", "Maya" and "hours" all filtered correctly, a search with no match said so, and Escape cleared it. The list is grouped by Ready for review, Waiting on you, Waiting on Maya, Working, and Done or stopped, so I could see at a glance which threads need me.

## 1. Works

- Desktop sidebar on every page: Project chat, Overview, Questions, PM board, Dev board and Memory each open the right view. Each of the 6 thread entries opens its own thread.
- Phone menu (☰): it opens, each item opens the right view, and it closes on Escape, on an outside tap, or after I pick an item.
- Header "Push on / Push paused" button on all 15 pages. On the Credits page the wording also changes to "Your push is paused, so nothing new starts".
- Header Credits button opens Project credits, and "← Back" returns to the chat.
- Project chat / Threads tabs on desktop and phone.
- "🧠 What I remember" opens Memory.
- "Show earlier messages (Dec 10 and 11)" and "Hide earlier messages".
- Thread name links inside the chat messages, the 💬 links in the board log, the ↰ thread updates, and the "Dev board" and "PM board" buttons on the board card.
- "Tonight, in this order": Decide, Review, Send reminder, Open, and Add to PM board. Each one either acts or opens the right place, and the list re-ranks after each action.
- Quick chips "Remind Maya" and "Open the review".
- Decision card: all three choices; "All questions"; the "Shift sign-up form" chip.
- "Ask Maya (NGO) instead": opens a question I can edit, Cancel returns to the choices, and "Post to Maya" sends it. The thread then waits on Maya and the question moves on the Questions page.
- Chat input with Enter: pause, resume, a rule in plain words ("Always ask before using a paid service" was saved as a rule), "What used the most credits?", and "Merge #12" (which goes to the confirm step, not a direct merge).
- Send buttons are disabled while the field is empty.
- Thread header buttons: Pause / Resume; Stop with Cancel and "Confirm stop"; "Invite Maya (NGO)", which adds Maya to the people in the thread and posts a note.
- Thread step chips (for example "? Handle overlapping shifts") scroll to the matching message.
- Thread reply box with Send or Enter. In the review thread, "Please add a print button" moved the thread back to Working and removed the merge button. That is right.
- Review thread: "Approve and merge" → "Confirm merge of #12" / Cancel. The two output links show a note that the mock has no links, which is fair.
- Threads page: search; collapsing and expanding each group; each row opens its thread.
- Overview page: each row opens its thread.
- Dev board: each "Thread: ..." link. After I stopped Hours export, "Start a thread now" appeared and restarted it.
- PM board: each "Dev items: ..." link opens the dev board. After "Add to PM board", S-1 appeared with Accept and Dismiss. Both work, and Questions shows the result under "Settled".
- Questions page: "Open thread: ..." buttons, Decide, Add to PM board, Send reminder (it adds "reminded"), and "Discuss with the coordinator". That last one opens the chat with a chip "About the Shift sign-up form question" and the cursor in the message field.
- Memory: the push radio buttons; Edit / Save / Cancel on rules and facts; Enter saves an edit; Save is disabled when the field is empty; Remove on rules and facts; Add rule with the button and with Enter; Add is disabled for an empty or blank rule.
- The phone pages (chat, threads, thread, questions, memory, credits) behave the same as the desktop pages for every control I tried.

## 2. Does not work

1. **A rule from the chat is saved as a garbled fact.** Page: Project chat (Main), then Memory. Steps: in the chat, type "Remember: never start work after 23:00" and press Enter. The coordinator answers "Got it, I will remember that... in your words." In Memory, it is not under "Rules you gave me". It shows under "Project facts, dated" as "Today · : never start work after 23:00", with a stray colon and no quote marks. The same message without "Remember:" ("Always ask before using a paid service") was saved correctly as a rule. This is exactly my worry: I think the AI has a rule, but it only has a fact.
2. **Stopping and restarting a thread erases the record of my stop.** Page: Main. Steps: Tonight item 4 "Open" (Hours export), then Stop, then "Confirm stop". The board log gets a "now · Stopped" line. Then Dev board → "Start a thread now". Back in the chat, the "Stopped" line is gone and there is no "Restarted" line. The log of what happened on my boards loses an action I took.
3. **Some AI messages have no time.** Pages: the Shift roles thread and the Google sign-in thread (from any sidebar). The message header reads "Thread (AI) · " with nothing after the dot, while the other threads show a date and time.
4. **The "Priya reviews and merges" step chip does nothing.** Page: DeskReview. Steps: click the 4th step chip at the top. Nothing scrolls or gets highlighted. On the other threads a step chip takes me to its message, so I expected this one to take me to the "Approve and merge" button.

## 3. Usability hints

- After "Post to Maya", the thread says "I will wait for Maya's answer" but not where her answer will appear. One line would help, for example "Her answer appears in this thread and on Questions; I will tell you in the project chat".
- "Invite Maya (NGO)" acts right away with no confirm. Memory says "messages to Maya" are a major decision. One confirm, or at least an undo, would make me feel safer.
- Remove on a rule (for example "Never message Maya after 20:00") deletes it at once, and the page says "a removed line never comes back". A short confirm or a few seconds of undo would protect against a wrong tap, especially on the phone.
- Escape does not cancel a Memory edit. I expected it to.
- On the phone, the Memory edit field is one line, so a long fact shows only its end ("(inferred from Maya file, not confirmed)"). A text box with several lines would let me read what I am changing.
- The Memory page accepted a rule that is already there ("Bring every thread question with your suggestion") a second time.
- Credits never gives a number, only "plenty left", a bar, and "3 more weeks". The "What used the credits" bars have no amounts or percentages, so I cannot answer "how much" for the kitchen board. Add a figure or a percentage to each bar.
- The legend line on Credits wraps oddly ("Yellow: getting low, the NGO is told early" breaks over three lines, and Red sits on its own row).
- The phone header says only "On" and shows a Credits bar with no words. On the desktop it says "Push on" and "plenty left". The word "Push" matters on the phone too.
- Overview puts "Ready for review" apart from "Waiting on you", but a review does wait on me. On the first load the Overview badge says 1 while two things need me.
- "D-9 started" in the chat chips looks like a grey button but does nothing. Make it look like a label.
- After a restart the thread says "Restarted from your pull." I did not understand "pull". "Restarted by you from the dev board" would be clearer.
- The review thread has no summary of what changed or of the four checks. I only have the AI's word "4 of 4 checks green". A short list of the checks and a screenshot inline would help me merge from my phone.
- The search on Threads is hidden behind an icon. A visible search field would be faster.
- On the phone home, the "Tonight, in this order" list is below the board log and a long scroll down. A short "3 things need you" line at the top with a jump link would save time.
- In the Shift roles thread I cannot see the exact question Maya was asked, and I cannot send her a reminder from the thread. I have to go to Questions or the chat for that.
- The reply "Thanks, wait for Maya" in a thread got "Understood. I will do that in the current step.", which did not quite answer what I said.

4 interactions do not work.
