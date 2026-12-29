# Round 4 · Priya Raman (volunteer developer) · Claude

I drove all 15 pages in headless Chromium through Playwright, at the given viewports. I clicked, typed, pressed keys and scrolled. I did not run any script that changes a page. My scripts and screenshots are in /tmp/coord/review/claude4-vol/.

## 1. Works

Tasks 1 to 8:
- Home, desktop and phone: the welcome message, "What I did on your boards" (Checked, Blocked, Started, Filed, Moved, each with a time) and "Tonight, in this order" (5 ranked asks) tell me what happened while I was away and what it needs from me. Every thread chip in the welcome message opens that thread.
- Answering the paused question: choosing an option (Block, Warn or Allow) on the home card or in the thread resumes the thread. The status changes to "Working · 3 of 4 steps", the chat logs "You chose: ...", the board log shows "Resumed", and the sidebar badges go down.
- Review: on Who is coming page, "Approve and merge" asks "Confirm merge of #12". Confirming marks the thread Done ("all 4 steps") and updates the sidebar. The PR and Preview links say plainly that the mock has no links.
- Pause the push: the top "Push on" button, "Pause the push" in the boards card, typing "Pause the push" in the chat, and the Memory radio button all pause it. The label reads "Push paused", the text says "I start nothing without you", and it warns me that Hours export keeps running and using credits. "Resume the push" and the top button turn it back on. On Memory, the radio buttons change the top button too. The pause also carries to the Memory page in the same session.
- Credits: the top Credits button opens the page with the bar, "plenty left, about 3 more weeks" and the green, yellow and red legend. Asking the chat "What did you spend credits on" answers: the discovery and PRD chats used the most, then the who is coming page and the sign-up form. "← Back" works.
- Memory: Edit on the "Sample shifts" fact opens a field with Save and Cancel. Save shows "Edited today · ...". "Add" saves my new rule with "today". Remove takes the rule away. Typing a rule in the chat ("Never start a paid service without asking me") saves it as a rule.
- Ask Maya: "Ask Maya (NGO) instead" on home or in the thread opens an editable question and shows the choices Maya will see. "Post to Maya" posts it. The thread changes to "Waiting on Maya", and the question appears under Questions, "Waiting on Maya · 2", "Asked just now". Cancel brings the options back.
- Threads: search opens and focuses at once. Typing "roles" filters to Shift roles, and Esc clears the filter. The groups (Ready for review, Waiting on you, Waiting on Maya, Working, Done or stopped) tell me who each thread waits on, and each group collapses and opens.

Other interactions:
- Sidebar on desktop (Project chat, Overview, Questions, PM board, Dev board, Memory, all 6 threads), the Project chat and Threads tabs, "← Project chat", "All questions", "🧠 What I remember", and "Show earlier messages" / "Hide earlier messages".
- "Send reminder" and "Remind Maya" on home: the reminder goes at 19:10, before my 20:00 rule. "Send reminder" on Questions marks the question "reminded".
- "Add to PM board" on home: the chat explains suggestion S-1 and says Maya was not told. On the PM board, Accept and Dismiss on S-1 both work, and Accept posts a chat message.
- Thread Pause and Resume. Stop, then Confirm stop: the thread is stopped, and the dev board moves D-9 to Backlog with "Start a thread now", which restarts it.
- "Invite Maya (NGO)" adds Maya to the thread. The step chips at the top scroll to the progress card.
- Dev board "Thread: ..." buttons open the matching threads.
- "Discuss with the coordinator" opens the chat with "About the Shift sign-up form question:" already filled in.
- On the phone, the menu opens the drawer, every drawer item navigates and closes the drawer, and Esc or a tap outside closes it. The Push and Credits buttons work. All phone home buttons behave like desktop.

## 2. Does not work

1. Review page (DeskReview): I clicked "Approve and merge", then changed my mind. "Confirm merge of #12" has no Cancel. Esc and a click elsewhere did not back out. The only way out was to reload the page. For a merge, I expect a clear way to say no.
2. Thread pages, Stop (DeskThread, Hours export and the other threads): "Confirm stop" also has no Cancel, and Esc does not undo it. To back out I had to reload.
3. Paused thread (DeskThread): I typed "Warn them, then let them choose" in "Reply in this thread" and pressed Send. The AI answered "Understood. I will do that in the current step." But the thread still says "This thread is paused on a question for you", the status stays "Waiting on you", and the options card stays. My typed answer did not answer the question. The same happens on the review page: "make the names bigger before I merge" gets "Understood", but the thread stays Ready for review with the merge button.
4. Questions page (DeskQuestions, and after "Add to PM board" on home): "Add to PM board" on the WhatsApp question makes the question disappear with no message. "Settled · 0 · Nothing here." does not change, so I cannot see what happened to it from this page.
5. Phone home (Phone.dc.html) on a phone-sized mobile browser: the page opens zoomed out at desktop width, with tiny unreadable text. The other phone pages (Threads, Thread, Questions, Memory, Credits) fit the screen correctly. At a plain 390 px window it looks fine.

## 3. Usability hints

- My main worry is credits. The Credits page shows bars with no numbers or percentages, and no per-night or per-thread amounts. I cannot see "what used the most last night" or what Hours export has cost since it started at 06:12 without my say. Add amounts or percentages to the rows, and make each row open its thread.
- One click on a decision option answers it at once, with no confirm or undo. One click on Remove deletes a rule, and the page says "a removed line never comes back". For a person who fears the AI doing things she did not approve, an undo (for a few seconds) or a confirm would help.
- Accepting S-1 (WhatsApp) says it will "start the first one under your push". That item "may need a paid service". It should say clearly that it will stop before it spends on a paid service.
- After "Post to Maya", nothing says where Maya's answer will show up (the thread, the project chat, Questions, or a notification). One line such as "Her answer appears here and in your project chat" would help.
- After Pause, the 19:02 welcome message rewrites itself to "The push is paused now". An old message that changes is confusing. Log "You paused the push at 19:xx" as a new entry instead.
- The "D-9 started" chip at the end of the chat looks like a button but is disabled and does nothing.
- The "Thread (AI) ·" heading has no time on the Shift roles and Google sign-in threads.
- Esc does not close the Memory Edit box, the merge confirm, or the stop confirm.
- "Discuss with the coordinator" fills the chat box but does not put the cursor in it.
- Questions has a big "Decide" button, but it only opens the thread. The choices could appear right there.
- The Reminder emails thread shows Maya's WhatsApp question but has no "Add to PM board" button there. I had to go back to home or Questions.
- The Dev board says "you can also start one yourself", but only a stopped item shows "Start a thread now". The PM and Dev board cards (D-7, R-1 and so on) are not clickable.
- On the phone, Questions, Memory and Credits have no Project chat / Threads tabs. Only Credits has "← Back", so I have to use the menu.
- Both "Overview" and "Threads · 6" exist. It is not clear how they differ.
- The Credits legend wraps oddly ("the NGO is told" / "early" breaks across lines).

5 interactions do not work.
