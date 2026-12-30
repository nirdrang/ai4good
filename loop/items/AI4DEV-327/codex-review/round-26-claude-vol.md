# Round 26 review, Priya Raman (volunteer developer)

I drove all 15 pages in headless Chromium, 1280 x 900 for the desktop pages and 390 x 844 for the phone pages.
Phone: I tried the main actions and links on each page. I did the longer runs of typed messages on desktop only.

## My eight jobs

1. What happened while I was away, and what is wanted tonight: done. The welcome message, "What I did on your boards" and "Tonight, in this order" tell me.
2. Answer the paused thread: done, from the chat, the thread, Questions, and by typing.
3. Review the pull request: done. Four checks are green, and merging takes a second confirm. I could not look at the preview or the code (known limit), so for real I would hold the merge until I had.
4. Pause the push and turn it back on: done. It told me two threads were still running and using credits.
5. Credits: done. Plenty left, about 3 more weeks. The Discovery and PRD chats used the most; among threads, Who is coming page.
6. Memory: I corrected a fact and added a rule. One wording of a rule goes wrong, see list 2.
7. Ask Maya: done. The thread says her answer "shows here and in Questions".
8. Find a thread and see which need me: done, with search and the groups in the Threads list.

## 1. Works

**Every page**
- The Push button pauses and resumes. While paused it says how many threads still run.
- The Credits button opens Credits, and Back returns me to the page I came from.
- The side menu opens Project chat, Overview, Questions, PM board, Dev board, Memory and the threads. The counts go down when I answer or merge.
- On the phone, the menu opens, closes with Escape, and closes when I pick a page.
- The Project chat and Threads tabs work.

**Project chat**
- Show and Hide earlier messages. What I remember opens Memory.
- The thread links in the welcome message, the board log and the thread reports open the right thread.
- Dev board, PM board, Pause the push, Resume the push, Pause running threads too, and Resume paused threads.
- Decide, Review, Send reminder, Open, Add to PM board, Remind Maya, Open the review, All questions.
- All three answers to the overlap question resume the thread, and the log records it. Ask Maya opens a draft and sends nothing by itself.
- Typed: what did you do while I was away, credits, which threads need me, pause the push, stop all, resume all, push, remind Maya, tell Maya, merge, stop Hours export, pause Reminder emails, start D-7 (refused, and it says why), and rules.
- "Merge PR 12" and "Merge everything" only open the review. Neither merges.
- "Why did you start Hours export without asking me?" gives an honest answer with the time and the approval it used.
- A second "remind Maya" sends nothing twice.
- New work and typed answers ask me to confirm first. "No, do nothing" does nothing.

**Threads list**
- Search finds threads by name, says when nothing matches, and clears with Escape or the search button.
- Each group folds, and a folded group opens again. The threads I opened from the list opened correctly.

**A thread waiting on me**
- The step buttons mark the step or jump to the question.
- Pause, Resume, Stop with confirm, Cancel, Invite Maya, All questions, and back to Project chat.
- If I answer while the thread is paused, it keeps the answer and stays paused.
- The draft for Maya can be edited and cancelled, and cannot be posted empty. After I post it, the thread, Questions, Overview, Dev board and Memory all say it waits on Maya.
- A change I type into a working thread asks me before it is added.

**A thread ready for review**
- Approve and merge, Cancel, Confirm merge. After the merge the boards, Memory, the chat and Credits agree.
- Typing "merge it" still needs the Confirm button.
- The pull request and preview links show the notice.

**Boards and Overview**
- On the Dev board, the Thread buttons open the right thread. A stopped item can be started again with Start a thread now, and it says so when the push is paused.
- On the PM board, Dev items buttons open the Dev board with those items marked. Accept and Dismiss work.
- Overview groups the threads by who they wait on, and shows the ones I paused.

**Questions**
- Open thread, Decide, Add to PM board, Open PM board, Send reminder.
- Discuss with the coordinator opens the chat with the topic attached. The x removes the topic.
- Accepted, dismissed and withdrawn questions move to Settled.

**Memory**
- Keep pushing and Pause the push. Add, Edit, Save, Cancel, Remove and Undo. Empty edits cannot be saved.
- "Never message Maya after 18:00" is obeyed: the reminder, a posted question, an invitation and "tell Maya" all wait until 08:00.
- A rule about asking me before starting work pauses the push, and it says why.

**Credits**
- The bar, the words, the list of what used the credits, Back, and the Push button.

## 2. Does not work

1. **A rule about messaging Maya changes the record of today's daily check.** Pages: Project chat, Memory, Phone Memory.
   - Steps: open Project chat. The log line reads "Today 08:00 · Daily check: 1 question older than 48 hours". Type "always message Maya before 18:00" and send. Adding the same rule on Memory and going back to Project chat does the same.
   - What happens: the line now reads "Today 18:00 · Daily check". The check ran at 08:00, and my rule was not about the check. Nothing tells me it changed.
   - What I expected: the rule is saved, and the record of what already happened stays the same.

2. **A reminder goes to Maya at 19:10 straight after I save "always message Maya before 18:00".** Pages: Project chat, Questions, Phone project chat.
   - Steps: save that rule in the chat or on Memory, then press Send reminder.
   - What happens: the coordinator had said "every turn of mine starts from it". It then sends the reminder at 19:10 and says "before her 20:00 limit". With the old 20:00 rule removed first, it still sends at 19:10. Post to Maya also gives no sign of holding the question.
   - What I expected: the message waits until tomorrow, as it does for "never message Maya after 18:00", or the coordinator tells me it did not understand the rule as a time limit.

## 3. Usability hints

- Rules: after I save one, say in one line how it was understood, for example "Nothing goes to Maya after 18:00". That would have exposed both problems above.
- Rules: adding "Never message Maya after 20:00" a second time makes a duplicate. "Merge every green pull request without asking me" is saved with no note that merges still wait for my yes.
- Rules: "What rules do you have?" gets a status report, and "forget the rule about 22:00" is not understood. A pointer to Memory would help.
- Pause: threads already running keep using credits. The page says so, but when I press pause for the evening I expect everything to stop. Offer both choices when I press the top button.
- Push: "turn it back on" is not understood right after "turn the push off".
- Credits: "At this pace it lasts about 3 more weeks" stays the same with everything paused. "Is anything spending credits?" does not get a yes or no.
- Credits: the rows for each thread cannot be clicked. I wanted to open the thread that used the most.
- Review: "What changed in this pull request?" and "Is it safe to merge?" get the same text about checks. A short list of what changed would help me decide.
- Review: "Do not merge yet. Add a print button first." keeps it unmerged but ignores the print button. Say plainly that the change was not recorded.
- Asking Maya: the draft labels one choice "your suggestion", but it is the AI's. If I rewrite the question, the old choices still go with it.
- Asking Maya: typing "where will her answer show up?" in the thread gets a step count. The right answer is a few lines above it.
- Stopped work: after I stop Hours export, the grey chat button still says "D-9 started". Typing "start Hours export" is not understood, although the Dev board can do it.
- After a restart, the thread says "Restarted from your pull". I do not know what "your pull" means.
- Dismissing Maya's WhatsApp idea leaves her thread saying "I have asked Priya". Tell me whether she will hear about it.
- Dates: Memory says pull request #12 was waiting on Dec 11. The thread says it opened "Yesterday 18:02", after a separate message dated Dec 11, so the two do not seem to match.
- Memory: "Open asks, nearest first" puts last night's review below this morning's question. I could not work out the order.
- Side menu: the counts 1, 2 and 2 have no words. I had to open each page to learn what they count.
- The project chat is long. The decision card is about two screens down on desktop and three on the phone. The Decide button in the list helps.
- Phone: the text in the message boxes is cut off, so I cannot read the example.
- Keyboard: after many clicks, such as answering, cancelling or opening a thread, the keyboard focus is lost.

2 interactions do not work.
