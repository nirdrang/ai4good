# Round 6 · Priya Raman (volunteer developer, Harbor Community Kitchen) · Claude

I drove all 15 pages in headless Chromium through Playwright, at the viewport sizes in the brief. I acted only through clicks, typing and keys. My scripts are in /tmp/coord/review/claude6-vol/.

## 1. Works

My eight tasks:
- Task 1, what happened while I was away. On Project chat (desktop and phone), the welcome message names the four threads that changed. "What I did on your boards" lists each action with a time and a tag (Checked, Blocked, Started, Filed, Moved). "Tonight, in this order" ranks my five to-dos. "Show earlier messages" opens Dec 10 and 11, and "Hide earlier messages" closes them again.
- Task 2, answering the paused question. On the waiting thread (desktop and phone), each of the three choices (Block, Warn, Allow) worked in one click. The thread went to "Working · 3 of 4 steps", the AI confirmed my choice in words, and the Questions badge went from 3 to 2. Answering from the chat card did the same thing, and it also removed item 1 from "Tonight" and noted that the shift swap item starts when the sign-up form merges.
- Task 3, review and merge. "Approve and merge" asks first: "Confirm merge of #12" or "Cancel". Cancel brings the button back. Confirm marks the thread Done with all 4 steps. Afterwards the thread list shows it under "Done or stopped", the dev board shows the who is coming item as Done, the PM board shows the coordinator requirement as "Merged, checks running", and the chat says the requirement moves to Done once its acceptance checks pass. The pull request and preview links say plainly that the mock has no links.
- Task 4, pausing the push. The header "Push on" button, "Pause the push" in the chat card, and "Resume the push" all toggle it. Every place updates together: the header, the boards card, the "Tonight" text, and the Memory radio buttons. Changing the Memory radio buttons also changes the header. Typing "Pause the push for tonight" or "Turn the push back on" in the chat also works. When paused, the chat warns that Hours export keeps running and using credits. That is exactly what I needed to know.
- Task 5, credits. The header Credits button opens Project credits: "plenty left", about 3 more weeks, a green/yellow/red legend, and "What used the credits" for each thread. "← Back" returns to the page I came from (chat, thread list, memory or a thread). The chat answer to "How much credit is left?" matched the page.
- Task 6, memory. "What I remember" and the Memory link both open it. Editing a fact, then pressing Enter or Save, changes the line to "Edited today · …". Cancel leaves the line unchanged. "Add" and Enter both add a rule dated today, and Add is disabled when the box is empty or blank. Save is disabled when an edit is empty. Remove takes the line out. A rule I typed in the chat ("Never start work after 23:00") appeared under "Rules you gave me".
- Task 7, a question for Maya. "Ask Maya (NGO) instead" (on the thread, the phone thread and the chat card) opens an editable draft that lists the choices Maya will see. "Post to Maya" posts my edited text, the thread changes to "Waiting on Maya", the AI says nothing is spent while it waits, and the Questions page lists my edited question under "Waiting on Maya · Asked just now". Cancel closes the draft.
- Task 8, finding threads. Search on the Threads page filters as I type ("roles", "sign", "#12"). "zzz" shows "No thread matches". Escape clears the search, and the search icon closes it. Thread groups (Ready for review, Waiting on you, Waiting on Maya, Working, Done or stopped) each collapse and expand on desktop and phone. The "!" marks and group names make it clear which threads need me.

Everything else I tried:
- Sidebar: Project chat, Overview, Questions, PM board, Dev board, Memory, and all six thread rows. The Overview rows open their threads. The tabs Project chat and Threads · 6.
- Phone: ☰ opens the menu, Escape closes it, and the menu items navigate. The "On" header button toggles to "Paused". Credits opens.
- Chat: every inline thread chip (💬 and ↰ cards, including those in the earlier messages), "Dev board" and "PM board" in the boards card, Decide, Review, Open, "Open the review", "All questions", and the 🧠 links.
- "Send reminder" and "Remind Maya" send the reminder at 19:10 and say it is before her 20:00 limit. The Questions page shows "· reminded".
- "Add to PM board" (from the chat and from Questions) creates suggestion S-1 with Accept and Dismiss buttons on the PM board. Accept says the coordinator files build items at the next check. Dismiss removes it. On Questions, the item moves to "Settled".
- Questions: "Open thread: …", "Decide", and "Discuss with the coordinator", which opens the chat with "About the … question:" already typed.
- Thread header: "Invite Maya (NGO)" posts a note that Maya was invited. "Pause" changes to "Resume" and back. "Stop" asks "Cancel" or "Confirm stop", and a confirmed stop sends Hours export back to the dev board backlog with a "Start a thread now" button, which restarts it.
- The step chips at the top of a thread highlight that step in the progress list (desktop) or scroll to it (phone).
- Dev board: each "Thread: …" button opens its thread.
- The Send buttons are disabled while the box is empty, and Enter sends.
- A normal instruction in a thread reply ("Keep the form to one page please") gets a sensible answer.
- No page errors on any page.

## 2. Does not work

1. DeskReview (the thread ready for review): I typed "Looks good" in "Reply in this thread" and pressed Enter. I also tried "What do the 4 checks cover?". Both times the thread went from "Ready for review" back to "Working · 3 of 4 steps", the "Approve and merge" button disappeared, and the AI said "I will make that change, run the checks again and ask you to review once more." An approval or a plain question pulled my pull request out of review and started rework that spends credits, which I did not ask for. This is exactly my fear.
2. DeskThread (the thread waiting on me): I typed "Why do you recommend a warning?" in the reply box and pressed Enter. The AI answered "Understood. I will do that in the current step." It treated my question as an order and did not answer it.
3. Project chat: I typed "What did you do while I was away?" and pressed Enter. The answer says reminder emails are "on step 3 of 5". The thread, the sidebar and the welcome message all say 2 of 5. The answer also leaves out that the coordinator started Hours export on its own, which is the thing I most want to hear about.
4. Project chat: I typed "Stop the hours export" and pressed Enter. The coordinator did not stop it or point me to the thread. It gave the generic reply ("If this is new work, start it with 'add'…"). The chat placeholder says I can tell it what to do, but it cannot stop a thread it started itself.

## 3. Usability hints

- Reviewing a pull request: the review thread only says "4 of 4 checks green" and links to the pull request and the preview. I need a short summary of what changed, which checks ran, and what merging will cause (for example, which item it unblocks and whether the push then starts it and spends credits).
- I am worried about spending, but credits have no numbers anywhere. "Plenty left", a bar and "about 3 more weeks" are all I get. "What used the credits" has grey bars and no amounts, and the rows do not open their threads. "Uses a few credits" on a decision choice does not tell me how many. Please show numbers or at least percentages.
- One-click actions with no undo: the three decision buttons commit at once. Remove in Memory deletes a line at once, and the page itself says "a removed line never comes back". "Invite Maya (NGO)" messages Maya at once, although Memory lists messages to Maya as a major decision. Please add a confirm step or an Undo for a few seconds.
- After "Confirm stop", the thread says "Pull the item again to restart it". "Pull" is jargon. It also does not say whether the push will start the stopped item again at its next check, because the item is unblocked and back in the backlog. I need to know that a stop is a real stop.
- Accepting Maya's WhatsApp idea on the PM board gives no reminder that it "may need a paid service". With the push on, I expect the coordinator to start it by itself. The accept step should repeat the cost warning.
- After I post a question to Maya, the thread says only "I will wait for Maya's answer." Please tell me where her answer will show: this thread, the Questions page, or the chat. I had to guess and go check Questions. The Shift roles thread (waiting on Maya) has no "Send reminder" button. I can only remind Maya from the chat or Questions.
- The "Questions 3" badge counts questions that wait on Maya, not only on me. A badge should count only what needs me. On the phone, nothing on the home screen shows how many things need me until I open ☰.
- On the phone, the header says only "On", not "Push on", and Credits has no "plenty left" text, just a small bar.
- Overview and the Threads tab show almost the same list with different groupings and orders. In Overview, "Ready for review" sits below "Paused", even though it needs me. I would keep one list.
- After the merge, the chat still shows "Open the review" and the Dec 10 card for Google sign-in still says "Ready for review". Old cards should show their current state.
- "D-9 started" in the chat looks like a button but does nothing. It is a status label.
- In the Memory edit box, Escape does not cancel the edit. Enter saves, so I expected Escape to cancel.
- Dates and times do not add up. The review thread says the page was built "Dec 11 19:05" but the pull request was opened "Yesterday 18:02", and Memory says yesterday was Dec 11. The Google sign-in thread shows "Thread (AI) ·" with no time.
- "Discuss with the coordinator" types the start of my message but does not put the cursor in the box. I had to click into it.
- The dev board says "you can also start one yourself", but before I stopped a thread there was no start button anywhere on it.

4 interactions do not work.
