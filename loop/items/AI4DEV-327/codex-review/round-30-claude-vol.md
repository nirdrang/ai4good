# Priya Raman, volunteer developer: review of the coordinator pages

I used all 15 pages, laptop at 1280 x 900 and phone at 390 x 844, in headless Chromium. On every page I clicked every button and link once from a fresh load. The left menu is the same on every laptop page, so I clicked all of it from the home page and used parts of it from the others. On the phone I opened most, not all, of the menu entries.

## 1. Works

My eight jobs
1. What happened while I was away: the home page lists each board action with a time, including the one thread it started by itself (Hours export, 06:12). "Tonight, in this order" gives me five things to do. Asking "did you spend anything without asking me?" gets a straight answer.
2. Answer the paused question: Decide takes me straight to the question. Block, Warn and Allow each resume the thread. The boards, Questions, Overview, Memory and Credits all follow. If the thread is paused, my answer is saved and it stays paused.
3. Review and merge: Approve and merge asks me to confirm, Cancel backs out, and Confirm merge closes the thread and moves the dev item to Done. Typing "merge #12" or "yes" never merges. Asking for a change shows a card first ("uses credits"), and Make this change takes it out of review.
4. Pause and resume the push: works from the top button, the home card, the Memory choices (mouse and arrow key) and by typing. It says two threads still run and offers Pause running threads too. Resume the push and "resume all" work, and it says what is still paused.
5. Credits: plenty left, about 3 more weeks. Discovery and PRD chats used the most, then the who is coming page. Back returns to where I was.
6. Memory: edit, save, cancel, Escape, Enter, remove, undo and add a rule all work. "Ask me before you start anything new" also pauses the push. "Don't remind Maya" makes Send reminder refuse.
7. Question for Maya: I can edit it, cancel it or post it. An empty question cannot be posted. It tells me the answer shows in the thread and in Questions, and it is there under Waiting on Maya. If I answer it myself, it offers to withdraw her question.
8. Find a thread: search works by name, PR number, item id and Maya, and says when nothing matches. The groups show who each thread waits on, and they fold and unfold.

Everything else I tried
- Left menu and phone menu (open, Escape, tap an entry), the Project chat and Threads tabs, and all thread links in the chat.
- Show and hide earlier messages, What I remember, Dev board and PM board buttons.
- Send reminder and Remind Maya. A second reminder the same evening is refused.
- Add to PM board, then Accept or Dismiss. "add ..." in chat asks before it adds.
- Dev items buttons on the PM board jump to the right cards and outline them. Thread buttons on the dev board open the right thread.
- Thread step chips highlight the step. Invite Maya, Pause, Resume, Stop, Confirm stop, Cancel, and Start a thread now after a stop.
- Discuss with the coordinator opens the chat with the question attached, and the x removes it.
- Pull request and preview links show the expected notice.

## 2. Does not work

1. Telling the coordinator to keep going with a spending limit stops everything.
   - Page: Project chat, desktop (Main) and phone (Phone).
   - Steps: type "keep going, but do not spend too much" and press Enter.
   - Expected: work goes on, or it says it cannot set a limit and changes nothing.
   - What happened: it paused the push and all four open threads, and answered "Done. The push is paused and I paused every running thread". I had asked it to keep going.
   - The same happens with "please keep going but do not spend more than half", "do not spend more than half of the credits" and "don't spend more than you need". It happened every time, from a fresh load.

## 3. Usability hints

- Spending limit: this is my main worry and there is no way to set one. "limit spending to half" and "set a credit limit" get "I did nothing with that". A limit setting on Credits or Memory would help.
- "keep going" and "unpause" are not understood. "resume" is.
- "what do you need from me tonight?" leaves out Maya's WhatsApp question, though the list on the same page has it.
- "what rules do you have?" gets a status report, and "forget the rule about 23:00" does nothing. Both should point me to Memory.
- The coordinator says "From memory: you have about an hour a night" in the earlier messages, but Memory has no such line. I want to see everything it remembers.
- "do not add whatsapp" was saved as a lasting rule. I meant it for now. Ask first, or offer Undo in the chat.
- Memory accepts the same rule twice, and accepts rules that clash ("it is ok to message Maya after 20:00" beside "Never message Maya after 20:00", or "merge everything without asking me") without a word.
- "tell Maya" typed twice posts the same note to her twice. Reminders already guard against this.
- After Discuss on the WhatsApp question, "yes add it" gets "I do not know what to add", although I came from that question.
- In the review thread, "sort the names please" is only "Noted", while "the names should be sorted" offers to make the change. "what did you change?" lists the checks, not the changes.
- After I invite Maya to a thread, "Maya, should we warn?" is answered by the AI. I cannot tell whether Maya saw it. I also found no way to undo the invite.
- "invite maya" in the project chat is not understood. The button is only inside a thread.
- Clicking Project chat jumps to the bottom of the chat, so I must scroll up to find tonight's list.
- On a laptop, Stop and Approve and merge wrap to a second line under the title, away from the other buttons.
- On the phone, the fact I edit sits in a one-line box and I see only the end of it. A taller box would help.
- Hours export has been "Reading the board item" since 06:12 and it is 19:02. Say when it last did something, so I know it is not burning credits.
- Item numbers such as D-4 and R-5 are used in the home card without names. Add the name beside each.

1 interaction does not work.
