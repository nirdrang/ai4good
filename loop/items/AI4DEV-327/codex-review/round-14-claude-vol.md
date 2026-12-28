# Round 14: Priya Raman (volunteer developer), all 15 pages, desktop 1280 x 900 and phone 390 x 844

Driven with Playwright through clicks, typing and keys only. Screenshots and scripts are in /tmp/coord/review/claude14-vol/.

## My eight tasks
1. What it did, and what it wants tonight: done. "What I did on your boards" and "Tonight, in this order" answer both, and it says plainly that it started Hours export by itself.
2. Answer the paused question: done, in the thread, in the project chat, and by typing "warn".
3. Review and merge #12: done. The merge needs a second click, "Confirm merge of #12".
4. Pause and resume the push: done in four places (top button, chat card, Memory, typed message).
5. Credits: done. Plenty left, about 3 weeks. Discovery and PRD chats used the most; of the threads, Who is coming page did.
6. Memory: done. I corrected the paper rota fact and added "Never start work after 23:00". A different rule caused problem 1 below.
7. Question for Maya: done. The thread says her answer "shows here and in Questions".
8. Find a thread and see which need me: done.

## 1. Works
**Top bar and moving around**
- The push button switches between on and paused everywhere. The credits button opens Credits, and Back returns me to the page I came from.
- Every side menu entry and every thread in it opens the right page. Badges go down when I decide or accept something.
- The Project chat and Threads tabs work. On the phone the menu opens, closes with Escape, and closes when I pick a page.

**Project chat**
- Show and hide earlier messages, What I remember, all thread names, Dev board, PM board, All questions.
- Tonight's buttons: Decide, Review, Send reminder, Open, Add to PM board. The list renumbers when something is settled.
- Remind Maya and Open the review. The three answers. Ask Maya instead opens an editable draft in the thread and sends nothing yet.
- Pause the push also tells me that Hours export keeps running and using credits. That is what I needed to know.
- Typed messages, with Send or Enter: "pause the push", "push", "resume the push", "stop all", "remind maya", "tell Maya", "add a waitlist...", credits questions, "why did you start hours export?", and a 23:00 rule.
- "merge" and "stop hours export" take me to the thread with the confirm button showing. Neither acts by itself. "pause hours export" pauses it at once.
- "warn them" asks me to confirm before it records an answer. "No, do nothing" does nothing.

**Threads list**
- Search by name, the "No thread matches" message, and Escape to clear. Groups fold and unfold. Each row I clicked opens its thread. The groups show clearly who each thread waits on.

**A thread**
- Step chips jump to and highlight the step. Pause, Resume, Stop, Cancel, Confirm stop, Invite Maya, All questions, back to Project chat.
- Ask Maya: edit, Cancel, Post to Maya. My edited words show in the thread and under "Waiting on Maya" in Questions.
- Answering while the thread is paused keeps it paused, and it says so.
- Stop moves the item to the backlog with "Start a thread now", and that starts it again.

**Review thread**
- Pull request and preview links show the known notice. Approve and merge, Cancel, Confirm.
- After the merge, the dev board, PM board and project chat all update.
- Asking for a change takes it out of review and says "The pull request is not merged". A typed "merge" is then refused with a reason.

**Boards**
- Every thread button on the dev board opens its thread. Every "Dev items" button on the PM board opens the dev board with those items outlined.
- Accept and Dismiss on Maya's suggestion.

**Questions**
- Open thread, Decide, Send reminder, Add to PM board, Open PM board. Discuss with the coordinator opens the chat with the topic attached, and the x removes it. A settled question shows my answer.

**Memory**
- Both push choices, add a rule, edit, save, cancel, remove. An empty edit cannot be saved.
- Changing the Maya rule to 19:00 really holds the reminder until 08:00 tomorrow.

**Phone**
- The same main actions work, and no page scrolls sideways.

## 2. Does not work
1. **A rule about one kind of work pauses my whole push.** (Desktop Memory and Desktop Project chat)
   - Steps: on Memory, with the push on, type "Ask me before starting anything that needs a paid service" and press Enter.
   - Expected: the rule is saved, and only paid-service work waits for me.
   - Got: the rule is saved, and the push also flips to "Push paused". Memory gives no message about it, so I could lose an evening of work and not know why. In the project chat the same words, and "Never start anything that needs a paid service without asking me", also pause everything, but there it tells me.
2. **A paused or waiting thread says it will do the work now.** (Desktop Threads, then the thread)
   - Steps: open Hours export, press Pause, reply "add a column for the role". Or open Shift roles, which waits on Maya, and reply "They pick a role".
   - Expected: "Noted. I stay paused until you resume", or for Shift roles, "Is this your answer in place of Maya's?"
   - Got: "Understood. I will do that in the current step." The status stays Paused or Waiting on Maya. I cannot tell if it is working and spending credits, or if my answer to Maya's question counted.
3. **An entry disappears from "What I did on your boards".** (Desktop Project chat)
   - Steps: choose "Warn, then let the volunteer choose". The log gains "now, Resumed: Your decision unblocked D-4". Then pause that thread, or type "stop all", and look at the log again.
   - Expected: the Resumed entry stays, and a Paused entry is added.
   - Got: the Resumed entry is gone and nothing records the pause. When I resume the thread, the entry comes back. This log is how I check what the AI did, so it must never lose a line.

## 3. Usability hints
- **Dates disagree.** Earlier messages show me merging Google sign-in on Wednesday, Dec 10, and Reminder emails started "after Google sign-in merged" on Dec 10 at 21:52. The board log, Memory and the threads list say Dec 11. Memory also dates #12 waiting for review Dec 11, but the thread shows the page finished on Dec 11 at 19:05 and #12 opened "yesterday 18:02". For a record I rely on, use one set of dates.
- **The badges do not count my review.** Overview says 1 waiting on me, but #12 also needs me. Count both, or put reviews under "Waiting on you". Three different badge numbers (1, 1, 3) are hard to read, and the 3 includes Maya's question.
- **Accepting the WhatsApp idea does not repeat the cost warning.** Questions says it may need a paid service, but the PM board card with Accept does not. Put the warning on the card, and say if the push will start it by itself.
- **Remove in Memory is instant and has no undo**, while the page says a removed line never comes back. Add Undo or a confirm step.
- **A decision ticks its step straight away.** "Handle overlapping shifts" turns green the moment I answer, before anything is built. Show it as in progress.
- **Paused push, old wording.** The chat card still says "I start every item whose blockers are done" before "Paused: ... start nothing". The dev board still says D-7 "starts when D-4 merges". Change both while the push is paused.
- **"Stop all", then "Resume the push"**, leaves the threads paused. The reply says "until you resume", which I read as the push. Say that each thread must be resumed, or offer "Resume all".
- **Some chat answers miss the question.** "What do you remember" returns a status summary. "Start shift swap" gets "I did nothing with that" instead of "it is blocked by D-4". "Accept S-1" is not understood, and it should point to the PM board.
- **Review needs more on the page.** There is no short summary of what changed or which 4 checks passed next to Approve and merge. I must leave for GitHub to decide.
- **Credits rows are not links.** I clicked Reminder emails to see why it used credits, and nothing happened. Link each row to its thread.
- **Stop button layout.** On desktop, Stop drops to a second line by itself. After I press it, Pause sits between Cancel and Confirm stop. Keep Cancel and Confirm stop together.
- **Phone details.** When the push is paused, the project name wraps to three lines and the top is cut off. The round "C" beside Project chat is squashed. "Dev items" from the PM board scrolls past the top of the first outlined card. The message box hint is cut off.

3 interactions do not work.
