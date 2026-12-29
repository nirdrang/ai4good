# Round 15, persona review: Priya Raman, volunteer developer

I went through all 15 pages in headless Chromium at the given sizes. I clicked every button and link on every page from a fresh load, then did the eight tasks and typed my own messages in the chats.

In short: all eight tasks can be done, and every button, link and field that I clicked did its job. What fails is free typing. The replies are scripted, so I separate two kinds below: replies that take or claim an action I did not ask for (1 to 3), and replies that miss the request (4 to 8).

## 1. Works

**My eight tasks**
1. What happened while I was away: the home chat says it in the first message. "What I did on your boards" lists each action with a time and a thread link. "Tonight, in this order" lists five things. "Why did you start hours export?" gets a clear answer.
2. Answer the paused thread: "Decide" takes me straight to the question. All three choices work, on the thread and on the home card. The thread goes to Working, the badges drop, the board log gets a "Resumed" line, and Questions shows my answer under Settled. If I type "warn them", it asks "Record this answer" or "No, do nothing" first. Both buttons work.
3. Review and merge: "Approve and merge" asks me to confirm. Cancel works. After I confirm, the thread, dev board, PM board, Overview, Memory and Credits all agree. Typing "merge" never merges without the confirm button. Typing a change request sends the thread back to Working and removes the merge button. "Do not merge" is respected.
4. Pause and resume the push: this works from the top button, the home card, the Memory choice and by typing "pause the push" and "push". While paused, it says which threads still run and use credits. "Stop everything" also pauses the running threads.
5. Credits: the bar, "plenty left", about 3 more weeks, and a ranked list. Discovery and PRD chats used the most; of the threads, the who is coming page did.
6. Memory: edit with Save, Enter or Cancel; remove a line; add a rule with Add or Enter. An empty edit cannot be saved. When I changed my rule to "Never message Maya after 18:00", the reminder really waited until 08:00 the next day.
7. Ask Maya: "Ask Maya (NGO) instead" opens a draft that I can edit or cancel. After posting, the thread tells me the answer shows there and in Questions. The question is listed under "Waiting on Maya", and the board and Overview agree.
8. Find a thread: search filters by name while I type and says when nothing matches. The groups "Ready for review", "Waiting on you" and "Waiting on Maya" tell me which threads need me.

**Everything else I tried**
- Side menu: all pages and all six threads open. On the phone, the menu opens, closes after a choice, and closes with Escape or a tap outside.
- The Project chat and Threads tabs, "What I remember", "Show earlier messages" and "Hide earlier messages", and every thread, question and memory link in the messages.
- Home card buttons: Decide, Review, Send reminder, Open, Add to PM board, Remind Maya, Open the review, Dev board, PM board, Pause the push.
- Thread page: step chips jump to the step and highlight it. Invite Maya, Pause, Resume, Stop with Cancel and Confirm stop, "← Project chat", "All questions" and the reply box work. The pull request and preview links show the preview notice, as expected.
- Thread groups fold and unfold. Overview rows open their thread.
- Dev board: thread buttons open the thread. A stopped thread returns to Backlog, and "Start a thread now" restarts it.
- PM board: "Dev items" buttons go to the right items. Accept and Dismiss work on Maya's WhatsApp idea.
- Questions: Open thread, Decide, Send reminder, Add to PM board and Open PM board work. "Discuss with the coordinator" opens the chat, and my follow-up "what do you suggest?" was about the right question all three times.
- Credits opens from the top bar, and Back returns me to the page I came from.
- Typed in the home chat: "remind Maya", "merge #12", "pause hours export", "add ...", "never ...", "rule: ...", "start shift swap" (it refuses and says why) all work.

## 2. Does not work

**It acts, or says it will, against what I typed**

1. **Main and Phone, home chat: "remind me tomorrow" sends a message to Maya.** Steps: type "remind me tomorrow", press Enter. It answers "Done. I sent Maya a reminder from you at 19:10". I asked for a reminder for me. "Remind me tomorrow about the review" does the same. It also shows "Yes, remind Maya." as my message, which I never typed. This is my exact worry, and Memory says messages to Maya always wait for my yes.
2. **Main, home chat: telling it not to start anything new does not pause the push.** Steps: type "do not start anything new tonight". It gives a status report that says D-7 "is the next item I start". With "don't start anything new tonight" it saves a rule. Both times the push stays on at the top. "Stop starting new threads", "hold off tonight" and "start nothing without me" get "I did nothing with that", which is honest but does not offer the pause.
3. **Main, then the Hours export thread: "yes" to a stop does not stop it.** Steps: type "stop hours export" in the home chat. The thread opens with "Confirm stop". Type "yes". It answers "Understood. I will do that in the current step", but the thread is still Working and still uses credits. Only the button stops it. A working thread gives the same "Understood" to "hello" and "asdf".

**It misses the request**

4. **Main, home chat: "did you start anything I did not approve?" is not answered.** I get the list of blocked items. "Who approved hours export?" and "is the push on?" get a general status that does not answer either.
5. **Main, home chat: "ask Maya: should the form ask for a phone number?" is not sent.** It answers that Maya has not replied to the shift roles question. My question goes nowhere, and it does not say so.
6. **Main, home chat: "ask Maya how many shifts a volunteer can take" garbles my question.** It offers "Many shifts a volunteer can take?". If I press Post to Maya, that is what she gets. "Ask Maya about the overlapping shifts" becomes "The overlapping shifts?". I cannot edit the text here, although I can in the thread.
7. **DeskThread, reply box: "ask Maya" does not open the question for Maya.** It answers "Noted. I still wait for your decision". The button "Ask Maya (NGO) instead" is right above and works.
8. **DeskReview, reply box: a question about the page gets an answer about the checks.** Steps: type "who can see the names?" or "Does it show volunteer phone numbers?". Both get the same text about the four checks. I need that answer before I merge a page with people's names on it.

## 3. Usability hints

- **The list for tonight starts too low.** On the laptop I see only its heading; on the phone it is well over a screen down. Put it above "What I did on your boards", or shorten that log.
- **The question is hidden when I open a thread from the side menu.** "Decide" scrolls to it, but the side menu opens the thread at the top and the question is below the edge. Always scroll to it, or add a "Go to the question" button by "Waiting on you".
- **The header badges are hard to add up.** Project chat 1, Overview 2, Questions 2, and five things for tonight. A few words on what each counts would help.
- **"Pause the push" does not pause running work.** The page says this after I pause, which is good. A "Pause running threads too" button there would save me from knowing the words "stop everything".
- **The review page is thin on evidence.** "4 of 4 checks green" does not name the checks unless I ask. List them, and a short summary of what changed, next to "Approve and merge".
- **A decision has no undo.** One click on a choice restarts the thread and spends credits. A short "Change my answer" would help on a phone.
- **Removing a memory line is instant and permanent.** The page says it never comes back, so give me an Undo for a few seconds.
- **The Shift roles thread does not show the question I sent Maya.** It says only that I posted one. Show the text there.
- **Thread search covers less than I expect.** "D-9" and "waiting" find nothing, though both are shown elsewhere. Escape does not close the search box or a memory edit.
- **The board log says "1 item is blocked".** The dev board shows D-4 waiting on me and D-7 blocked by D-4. Name the items instead of counting them.
- **On the phone, the Credits button has only a bar.** The words "plenty left" are missing until I open the page. The top push button says only "On" or "Paused", which means little without the word "push".
- **On the laptop, "Stop" drops to a line of its own**, away from "Pause". It looks misplaced.

8 interactions do not work.
