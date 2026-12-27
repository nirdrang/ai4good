# Round 11 persona review: Priya Raman (volunteer developer)

I reviewed as Priya. I build the shift scheduling app for Harbor Community Kitchen in my evenings, and I let the coordinator push the project by itself. I drove all 15 pages in headless Chromium at the given sizes, by clicking, typing, pressing keys and scrolling. I reloaded a page each time I wanted to start again.

## How the eight tasks went

1. **What happened while I was away, and what it wants tonight.** Easy. The first chat message names each thread that moved. "What I did on your boards" lists each board change with a time. "Tonight, in this order" gives me five ranked things to do, and each has its own button.
2. **Answer the paused question.** Easy. I used the card on the home chat and the same card in the thread. One click on "Warn, then let the volunteer choose" resumed the thread. The status, the step count, the Questions count (3 to 2) and the board log all updated.
3. **Review the pull request and decide on the merge.** I found and finished it ("Approve and merge", then "Confirm merge of #12"). The boards, the memory fact and the Overview all updated. I could not really review it: the pull request link and the preview link only say that the mock has no links.
4. **Pause the push, then turn it back on.** Easy. The header button, the "Pause the push" button on the card, the memory radio buttons and typing "Pause the push" or "Resume the push" in the chat all work, and they stay in step with each other.
5. **Credits left and what used the most.** I found it, but only as words and bars. "Plenty left, about 3 more weeks". The longest bar is "Discovery and PRD chats". The page has no numbers.
6. **Memory: correct a fact, add a rule.** Easy. Edit and Save, Enter to save, Cancel, a Save button that is disabled when the field is empty, Add, Enter to add, and Remove all work.
7. **Turn a thread question into a question for Maya.** Easy. "Ask Maya (NGO) instead" opens a draft I can edit, then "Post to Maya" sends it. I had to work out where her answer will show up: the question moves to "Waiting on Maya" on Questions. Nothing tells me whether her answer comes back in the thread, in the project chat, or as a notification.
8. **Find a thread by name and see which threads need me.** Easy. The search filters as I type, shows "No thread matches" for no match, and Escape clears it. The groups are labeled by who the thread waits on.

## 1. Works

- Home (desktop and phone): the header push button switches between "Push on" and "Push paused". The board card, the tonight list and the Hours export note change their text to match.
- Home: "Pause the push" on the board card pauses, and "Resume the push" turns the push back on.
- Home: typing "Pause the push for tonight please" or "Resume the push" in the chat, then pressing Enter, changes the push and gets a reply.
- Home: "Rule: never start work after 23:00" typed in the chat is saved as a rule. It appears in Memory dated "today", with the brain link.
- Home: asking "How many credits are left and what used the most?" gets a clear answer that points me to Credits.
- Home: "Show earlier messages" opens Dec 10 and 11, and "Hide earlier messages" closes them. The thread links, the "↰" thread cards, the brain icons and "? All questions" inside the older messages all go to the right place.
- Home: "What I remember" and the brain icons open Memory.
- Home: the thread links in the welcome message and the "💬" links in the board log open the right thread.
- Home: "Dev board" and "PM board" on the board card open the boards.
- Home: in the tonight list, "Decide" and "Review" open the right threads. "Open" opens Hours export.
- Home: "Send reminder" and "Remind Maya" send the reminder at 19:10 and mention my 20:00 limit. The item leaves the list.
- Home: "Add to PM board" files Maya's WhatsApp idea as suggestion S-1 and says plainly that Maya was not told.
- Home: the "↰" thread update cards and "Open the review" open the right thread. "D-9 started" is greyed out.
- Home: the three answer buttons on the decision card each resume the thread and show "You chose: ...".
- Home: "Ask Maya (NGO) instead" opens an editable draft. "Post to Maya" posts my edited words, the thread changes to "Waiting on Maya", and Questions shows "Asked just now". "Cancel" puts the answer card back.
- Sidebar (desktop) and the ☰ menu (phone): Project chat, Overview, Questions, PM board, Dev board, Memory and every thread row open the right view. On the phone, the menu closes on ☰, on Escape or on a tap outside it.
- Overview: every card opens its thread.
- The Credits header button opens Credits, and "← Back" returns to the view I came from, including from Memory.
- Threads (desktop and phone): search works by name, by text in the summary and by "#12". Collapsing and opening each group works. Each row opens its thread.
- Thread header: "Pause" changes to "Paused" with "Resume", and Resume puts it back. "Stop" asks "Confirm stop" or "Cancel", and both work. "Invite Maya (NGO)" adds her and posts a note.
- Thread: the step chips at the top scroll to the step and highlight its row in the progress list. "?" scrolls to the open question.
- Thread: "← Project chat" goes back to the chat.
- A stopped thread appears in the Backlog on the dev board with "Start a thread now", and that button restarts it.
- Review thread (desktop and phone): "Approve and merge" asks me to confirm. "Cancel" backs out. Confirm merges: the sidebar shows "Done · all 4 steps", the board log adds a "Moved" row, D-8 goes to Done, R-3 shows "Merged, checks running", and the memory fact changes to "merged by you".
- Dev board: each "Thread: ..." button opens the right thread.
- PM board: "Accept" on S-1 says the coordinator files build items at the next check. "Dismiss" removes it.
- Questions (desktop and phone): "Open thread: ...", "Decide", "Add to PM board" and "Send reminder" (marked "reminded") all work. "Discuss with the coordinator" opens the chat with the cursor in the message field.
- Memory (desktop and phone): the radio buttons pause and resume the push, and the header follows. Edit, Save, Enter, Cancel, Add and Remove all work.
- Phone: nothing scrolls sideways on any page I opened.

## 2. Does not work

1. **PM board, "Dev items" buttons jump to the wrong card.** Page: DeskPm (I also tried it from the home sidebar). Steps: click "Dev items: D-6" under R-2 Reminders. The dev board opens, but nothing marks D-6. Press Enter: the **Shift roles (D-5)** thread opens, not Reminder emails. "Dev items: D-8" plus Enter opens Reminder emails (D-6). "Dev items: D-2" plus Enter opens Who is coming page (D-8). Only D-9 and the D-4 group land on the right card. The hidden focus is one card too early, and the item I asked for is never highlighted.
2. **Typing my answer in a paused thread does not answer the question.** Pages: DeskThread and PhoneThread. Steps: in "Reply in this thread", type "Go with the warning" (or "Use the warning") and press Enter. The thread says "Understood. I will do that in the current step." But it stays "Waiting on you", the question card stays open, and Questions still shows 3. The thread says it will act, but its status says it is still paused.
3. **The review thread ignores what I ask.** Page: DeskReview. Steps: type "Can you add the shift times in bold?" and click Send. The reply explains the 4 checks and the merge. It does not say whether the thread will make my change or ask me to merge first.
4. **Asking about cost in a thread gets the question repeated back to me.** Page: DeskThread. Steps: type "what does this cost?" and press Enter. The reply explains the overlapping shifts problem again and gives no word about credits.

## 3. Usability hints

- **Credits have no numbers.** "Plenty left" and grey bars do not tell me how much the kitchen has spent tonight or how much each thread cost. My worry is burned credits, so I want an amount, or at least a percentage, on each row. I also want each row to open its thread.
- **Pausing the push does not stop running work.** The note says Hours export "keeps running and using credits". I would like a "pause everything" choice next to "Pause the push", so I can stop spending in one click before bed.
- **Answers and removals happen on one click, with no undo.** One misclick on a decision option resumes the thread with that answer. "Remove" in Memory deletes a line at once, and the page says "a removed line never comes back". "Dismiss" on the PM board drops Maya's idea without telling her. A short undo, or a confirm step like the one for merge and stop, would make me feel safe.
- **I cannot really review pull request #12 here.** Both output links say the mock has no links. The review page also gives no list of what changed and no acceptance checks to tick off, only "4 of 4 checks green". I only learned what the checks were by asking in the thread.
- **Where does Maya's answer show up?** After "Post to Maya", the thread only says "I will wait for Maya's answer." Please say "Her answer will appear in this thread and in the project chat" (or wherever it will really appear).
- **"Invite Maya (NGO)" goes to Maya at once.** There is no preview and no check against my "never message Maya after 20:00" rule. Messages to Maya are listed as a major decision, so this button should show what she will see first.
- **Accepting S-1 (WhatsApp) gave no warning about the paid service.** The question said it "may need a paid service". Accept should repeat that warning, and say that the coordinator will stop and ask before it pays for anything.
- **On Questions, the WhatsApp item moves to "Settled" while it still waits for me.** It reads "Waiting for your Accept or Dismiss on the PM board". That is not settled.
- **The chat is not in time order.** The 19:02 welcome comes first, then "Yesterday 18:02" and "Today 08:00" further down. In the review thread, "Dec 11 19:05" comes before "Yesterday 18:02", but yesterday 18:02 seems to be the earlier time. Memory lists "Today · ... merged" above "Dec 12 · ...". I could not tell whether today is Dec 12.
- **The board log says D-4 was "marked blocked on the dev board"**, but the dev board shows D-4 only as "Thread: Waiting on you", with no blocked mark.
- **The push button label is unclear.** On the phone it says only "On" or "Paused". It shows the same ▶ play icon in both states, so I could not tell whether it shows the state or is the button to press. "Push: on, tap to pause" would be clearer.
- **"Waiting on you" is not the first group in Threads.** "Ready for review" comes first. The things that block work should come first, as they do in the tonight list.
- **"Discuss with the coordinator" opens an empty chat.** I expected the question to come with me, either quoted or filled in the message field.
- **Thread search does not find "maya" in Reminder emails**, even though Maya's WhatsApp question is in that thread. It searches only the title and the one-line summary.
- **Reminder emails and Shift roles show no question card or reminder button inside the thread.** The thread text says it asked me, or that it is waiting on Maya. To act, I have to go to Questions or the chat.
- **"Start a thread now" restarts the stopped thread exactly as it was**, with no note in the thread that I restarted it. I lose the record of having stopped it.
- **The greyed "D-9 started" button in the chat looks broken.** Plain text would read better.
- **Hours export has said "Reading the board item" since 06:12**, which is 13 hours. That makes me wonder whether it is stuck while it uses credits.
- **On the Credits legend, the words wrap with odd gaps:** "the NGO is told  early" and "work stops until  the NGO tops up".
- **On the desktop thread header, "Stop" wraps onto a line by itself**, away from "Pause".

4 interactions do not work.
