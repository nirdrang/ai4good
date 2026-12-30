I’d **hold PR #12** until I can inspect the changes and preview the page. I’d also pause the push and pause Hours export separately. It keeps using the kitchen’s credits after I pause the push.

I tested all 15 pages at the requested laptop and phone sizes. I counted each distinct problem once across both devices, including the three output links that showed a mock notice.

## Works

- **Project chat and Overview.** I could see that Google sign-in merged, the coordinator filed and started Hours export, Reminder emails finished step 2, and the sign-up form stopped for my decision. The board history explained why each item moved. I could show and hide earlier messages, follow thread links, and open both boards.
- **Tonight’s priorities.** I could see what needed me first, jump to the overlap decision, open the review, remind Maya about roles, inspect Hours export, and put the WhatsApp idea on the PM board.
- **The overlap decision.** I chose **Warn, then let the volunteer choose**. The form advanced from 2 to 3 of 4 steps, the question moved to Settled, and the PM board updated. I also tried the other two choices and answered in coordinator chat.
- **Asking Maya.** I could edit the suggested question, cancel, reopen it, and post it. I found my wording under **Questions → Waiting on Maya** and in the sign-up thread, where Maya can reply. Project chat also showed that we were waiting for her.
- **Thread controls.** I could invite Maya, send replies, jump to progress, pause and resume a thread, confirm a stop, and restart it from the Dev board. Stopping Hours export put it back in the backlog.
- **Review controls.** I could read the brief, progress and four reported green checks. In a separate sample run, I tried both merge confirmation clicks. The thread closed, the Dev item moved to Done, the PM requirement showed checks running, and Memory recorded the merge.
- **Push controls.** I paused and resumed from the header, project chat and Memory. The home page explained that running threads keep spending. I could pause Hours export separately and find it under Paused.
- **Credits.** Both screens estimated about **three weeks left**. Discovery and PRD chats used the most overall. Who is coming page had the longest bar among the build threads, followed by Shift sign-up form.
- **Memory.** I corrected the sample-shift source, added “Ask me before starting any work that costs more than 50 credits,” and saw both entries saved. I could edit, cancel, save, remove, and add a rule with Enter or Add.
- **Questions and boards.** I could open the relevant thread, start a discussion with the question already filled in, send a reminder, and add Maya’s WhatsApp idea as a suggestion. I could accept or dismiss it on the PM board. Dev board status buttons opened their threads.
- **Finding work.** Search found Hours export by name and PR #12 by number. I could clear the search, collapse and expand groups, and open the rows. **Shift sign-up form** needed my answer and **Who is coming page** needed my review. Shift roles was waiting on Maya.
- **Navigation.** The laptop sidebar, phone menu, Project chat and Threads tabs, return links, board shortcuts, Memory shortcut and Credits control took me to the expected views.

## Does not work

1. **Desktop and phone thread replies.** I sent “Please keep the form to one page” in Shift sign-up form. The thread credited me, but Project chat said “Maya asked,” and Questions listed it as potentially paid new work from Maya. I reproduced this with a review comment on PR #12.
2. **Desktop and phone Memory → Questions → Send reminder.** I changed Maya’s cutoff to 18:00 and sent a reminder at the sample time of 19:10. Chat said it would wait until 08:00 tomorrow. The action card said it had already gone out at 19:10, and Questions marked it reminded.
3. **Desktop and phone Memory → Shift sign-up form → Ask Maya instead → Post to Maya.** With that same 18:00 rule, the thread said it posted the question and Questions said “Asked just now.” I expected it to wait until morning.
4. **Desktop and phone Project chat → Add to PM board.** The coordinator told me to say “tell Maya” to notify her. I typed those exact words. It gave me generic instructions for adding work and rules. I couldn’t tell whether Maya heard back.
5. **Desktop and phone Shift roles → Stop → Confirm stop → Dev board → Start a thread now.** The restarted thread showed Working and said it was holding credits again. Its brief still said only Maya could answer, and Questions showed her question as Withdrawn. I expected it to wait or ask me how to proceed.
6. **PR #12 → Pull request #12: Who is coming page.** I got a mock notice instead of the changes I needed to review.
7. **PR #12 → Preview of the page.** I got the same notice and couldn’t inspect the volunteer list on either screen.
8. **Google sign-in → Pull request #9 (merged).** The output showed the mock notice. I couldn’t check what had already merged.
9. **Desktop and phone Credits.** I opened Credits, tried the usage rows, and asked in chat how many credits were left. I got “plenty left,” bars and a time estimate. I couldn’t get a balance or a per-thread amount.

## Usability hints

- I’d like **Pause new starts** and **Pause all spending** side by side, with the active threads and their current cost visible before I leave for the evening.
- Show me the remaining credits, tonight’s spend, and how much each thread has reserved. I’d like a spending limit I can set and verify alongside the push switch.
- Put **Ready for review** beside **Waiting on you** in Overview. Its badge showed one even though I also had a merge to review.
- Give me a **Request changes** button and a sample diff and preview. I’d like to check who can see volunteer names before I approve a merge.
- Show Maya’s exact outgoing message, sender, Toronto delivery time and status together. I need to distinguish a queued message from one she’s received.
- On my phone, I had to scroll past the progress list and brief to reach the blocking question. Tapping the current step could take me straight to the decision.

9 interactions do not work.