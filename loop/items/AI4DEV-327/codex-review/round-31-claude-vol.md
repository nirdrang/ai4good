# Round 31, Priya Raman (volunteer developer)

I used a real browser (headless Chromium through Playwright) on all 15 pages: laptop 1280 x 900, phone 390 x 844. Not everything was tried twice: where the phone and the laptop share a control, I tried the main ones on the phone and the odd cases on the laptop.

## 1. Works

**My eight jobs**
1. What happened while I was away: the welcome message and "What I did on your boards" tell me what was filed, started, blocked and moved, with times. "Tonight, in this order" gives me five things to do. Asking "What did you do while I was away?" gives the same story. "Did you spend anything without asking?" openly names Hours export, started at 06:12.
2. Answer the paused thread: all three answers work, from the chat card or the thread. The thread goes to Working, and Questions, Overview and the badges follow. Typing "warn them" asks me to confirm first.
3. Review and merge: Approve and merge needs a second press, and Cancel works. After the merge, the dev board, PM board, memory and chat all agree. Typing "merge pull request 12" or "yes" never merges. "Make this change" takes the pull request out of review.
4. Pause and resume the push: the top button, the chat card, the Memory choice and typed words all work. It tells me which threads still run and use credits, and "Pause running threads too" stops those. "Resume paused threads" shows on the card, and "resume all" works.
5. Credits: the bar says plenty left, about 3 more weeks. Discovery and PRD chats used the most; of the threads, Who is coming page did.
6. Memory: I corrected the sample shifts fact (marked "Edited today") and added a rule, with Add and with Enter. Remove has Undo. Cancel and Escape leave an edit alone, and an empty line cannot be saved.
7. Question for Maya: I can edit the text, cancel, or post. An empty question cannot be posted. After posting, the thread says her answer shows there and in Questions, and it is listed under Waiting on Maya.
8. Find a thread: search filters as I type, says when nothing matches, and Escape or x clears it. The groups and sidebar show which threads need me.

**Everything else I tried**
- Every sidebar item, the Project chat and Threads tabs, the phone menu (open, close, Escape), and Back on Credits, which returns to the page I came from.
- Every thread link in the welcome message, the board log and the thread updates; "Decide", "Review", "Open", "Open the review", "All questions", "What I remember".
- Show and hide earlier messages.
- Send reminder and Remind Maya: sent once, then the button turns off. With an earlier quiet hour it waits until 08:00.
- Add to PM board, then Accept or Dismiss: Questions, chat and the Reminder emails discussion follow. "Tell Maya" works after a dismissal.
- Thread controls: Pause, Resume, Stop with Confirm and Cancel, Invite Maya, reply, progress steps (the matching line lights up).
- A stopped thread goes to the backlog, and "Start a thread now" brings it back.
- Dev board thread buttons; PM board "Dev items" buttons (the right card lights up).
- Overview cards; opening and closing thread groups; the #9 and #12 marks.
- Questions: Open thread, Discuss with the coordinator (and x to drop the topic), Decide.
- Pull request and preview links show the expected notice.
- Rules about Maya are respected everywhere I tried: reminder, question, invitation, chat. "Never message Maya" stops each one until I make an exception.
- "Don't pause the push" and "pause the push at 22:00" change nothing and say so.

## 2. Does not work

1. **Accepting new work ignores my rule about when work may start.** Project chat (Main), then PM board.
   Steps: type "never start work after 18:00" in the chat (it says the rule is saved). Press "Add to PM board" on Maya's WhatsApp idea. Open PM board and press Accept. Go back to Project chat.
   What I got: "I file its build items on the dev board at the next board check and start the first one under your push." The next check is at 20:02 and it is already after 19:00, so this promises to start work tonight, against my rule.
   What I expected: that it files the items and waits, or at least mentions the rule. The dev board does this for Shift swap ("starts when D-4 merges, if your start rule allows it"). This is my exact worry: work I did not allow, on the kitchen's credits. Without the rule, or with the push paused, the message is right.

## 3. Usability hints

- **Phone buttons break in the middle of words.** On Memory, Edit, Remove and Add show as "E / di / t" and "Re / mo / ve". "What I remember" and the "Recommended" label break too. Keep each on one line, or put the buttons under the text.
- **"Pause the push" is not a full stop.** Two threads keep using credits. The page says so, but the button does not. Offer "Pause everything" beside it.
- **My own start against a rule is silent.** With "Never start work after 18:00" saved, "Start a thread now" and answering a question both set a thread to work after 19:00 without a word. It is my own press, but one line would help.
- **A rule can disagree with the push.** "Always ask before starting a thread" pauses the push. When I press Push on again, it says it starts every unblocked item and does not mention that rule.
- **Held messages look sent.** When my rule holds a question until 08:00, the thread and Questions say so, but the project chat says "Posted to Maya as a question".
- **Invite Maya acts at once,** with no confirmation and no way to take it back. Merge and Stop both ask twice.
- **Some plain sentences miss.** "Ok do that" after its own suggestion gets "I changed nothing". "Let Maya decide" in the thread does not open the question for Maya. "Forget the 20:00 rule" does not point to Memory. "What did you merge?" gets a general status.
- **"Block Maya from messaging me" was read as my answer to the shifts question.** It asked before recording, so nothing happened, but it was odd.
- **"Hi Maya, ..." in a shared discussion** was read as a change to the work. I would expect to be able to just talk to her there.
- **The home page is long.** On the phone, the decision that blocks work is about three screens down, and "Tonight" starts below the board log. Put "Tonight" first.
- **D-4, R-1, S-1** are hard to keep apart. Show the name beside the code everywhere, as in "D-4 Shift sign-up form".
- **The three red badges** (1, 2, 2) count different things. A short hint on each would help.
- **"Restarted from your pull"** is odd wording. "Restarted by you" is clearer.

1 interaction does not work
