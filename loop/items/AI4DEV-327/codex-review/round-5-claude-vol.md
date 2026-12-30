# Round 5 · Priya Raman (volunteer developer, Harbor Community Kitchen) · Claude

I went through all 15 pages in headless Chromium at the sizes given: desktop 1280 x 900 and phone 390 x 844. I did the eight tasks first. Then, on each page, I clicked every button, link, radio button, chip and menu item, starting each one from a fresh page load, and I typed in every field.

## 1. Works

- **Project chat, desktop and phone. What happened while I was away.** The welcome message names the four threads that moved. "What I did on your boards" lists each action with its time and type: Checked, Blocked, Started, Filed, Moved. "Tonight, in this order" ranks five things for me, each with its own button. Every thread name in these messages opens that thread.
- "Show earlier messages (Dec 10 and 11)" opens the older history, and "Hide earlier messages" closes it again. The thread links and the "All questions" and 🧠 links inside the older history all work.
- **Answering the paused question.** Block, Warn or Allow, chosen from the chat card, from the thread on desktop or from the thread on phone, resumes the thread at once. The thread shows "3 of 4 steps · Working". The chat logs "Resumed", and the Questions page moves the question to Settled with my answer. The Questions count drops from 3 to 2.
- **Reviewing pull request #12.** "Approve and merge" asks "Confirm merge of #12". Cancel puts the button back. Confirm marks the thread Done and closed. The dev board moves D-8 to Done, and the PM board shows R-3 as "Merged, checks running". The chat logs "now · Moved · D-8 merged". Merging also works from the phone, by opening the thread from the chat.
- The pull request and preview links show a note that the design preview has no real links. That is fine for a preview.
- **Pausing and resuming the push.** All of these work, and each one changes the header pill, the "What I did" badge and the "Tonight" text together:
  - the header pill, on desktop and on phone
  - "Pause the push" and then "Resume the push" in the chat
  - the two radio buttons on the Memory page
  - typing "pause" or "stop the push for tonight" in the chat
- When the push is paused, the Hours export line warns that the thread keeps running and using credits. That is exactly the warning I wanted. The Credits page also changes its text to "Your push is paused, so nothing new starts".
- **Credits.** The header chip opens Project credits, and "← Back" returns to the page I came from. "What used the credits" shows a bar for each thread and for the Discovery and PRD chats. Asking the chat "how many credits are left?" or "what used the most credits?" gives a correct short answer.
- **Memory.**
  - "What I remember", in the chat and in the menu, opens Memory.
  - Edit, Save and Cancel work on a fact. My corrected fact shows "Edited today".
  - "Add" adds a new rule dated "today", and so does pressing Enter in the rule field.
  - Typing "rule: never start work after 23:00" in the chat saves the rule and it appears on the Memory page.
  - Remove works on rules and on facts.
  - All of this also works on the phone.
- **Asking Maya.** "Ask Maya (NGO) instead" opens a question the AI drafted for Maya, which I can edit. It shows the choices she will see, and "Post to Maya" is greyed out while the text is empty. Posting adds my edited text to the thread and the thread replies "Nothing is spent while I wait". The thread status becomes "Waiting on Maya", and the Questions page lists my question under "Waiting on Maya · Asked just now". Cancel brings back the original choices.
- **Finding a thread.** Threads tab → "Search threads" puts the cursor in the field. Typing "remind", "#12" or "overlap" filters the list, "zzz" shows "No thread matches", and Esc clears the search. The groups are Ready for review, Waiting on you, Waiting on Maya, Working, and Done or stopped. Each group header folds and unfolds, and each row opens its thread. The sidebar marks threads that need me with "!".
- **Inside a thread:**
  - The step chips at the top scroll to that step and highlight it.
  - Pause, then Resume, puts the thread back to "Waiting on you".
  - Stop asks "Confirm stop" and Cancel undoes the request. Confirm stops the thread and the dev board offers "Start a thread now", which restarts it.
  - "Invite Maya (NGO)" adds her to the discussion.
  - "← Project chat" goes back to the chat.
  - Replying in the thread with Send works.
- **Questions page.**
  - "Open thread", "Decide" and "Send reminder" (marks it "reminded") work.
  - "Add to PM board" creates S-1 and shows "Waiting for your Accept or Dismiss".
  - "Discuss with the coordinator" opens the chat with "About the Shift sign-up form question:" already typed in the message field.
- **Boards.**
  - Every "Thread: …" button on the dev board opens its thread.
  - On the PM board, S-1 has Accept and Dismiss, and both work. Accept is logged in the chat.
- Chat buttons "Send reminder" and "Remind Maya" send the reminder, which is logged with the time and "before her 20:00 limit". "Add to PM board" also works from the chat. "D-9 started" is greyed out, which is correct.
- Typing "add a WhatsApp reminder" creates a suggestion, and "tell Maya" tells her about it.
- **Phone.** The ☰ menu opens the full sidebar, and it closes with Esc, a tap outside, or ☰ again. All menu items work, and the Project chat and Threads tabs work.

## 2. Does not work

1. **Project chat (desktop):** I typed "pause", then "turn the push back on". The push stayed paused. The coordinator answered with its general "Noted. If this is new work, start it with 'add'…" reply. It understands "pause" and "stop the push for tonight" but not this ordinary way of turning it back on, so I had to find the "Resume the push" button.
2. **Credits (DeskCredits and PhoneCredits):** On the Credits page I clicked the "Credits" chip in the header again. It took me to Project chat instead of leaving me on Credits. I expected it to stay put.
3. **Memory (DeskMemory, and the same on PhoneMemory):** I clicked Edit on a rule, deleted all the text and clicked Save. Nothing happened and no message appeared. Save looks active, but the box just stays open. Either grey out Save, as "Post to Maya" does, or say why it will not save.

## 3. Usability hints

- **Header push button.** It shows a ▶ play icon while the push is ON, so it reads like "press to start". One click pauses everything, with no confirmation and no hint that it is a switch. On the phone it only says "On", and I could not tell what is on. Please use "Push on · tap to pause", and a pause icon while it runs.
- **Two "Pause" buttons on a thread page.** The header pill pauses the whole push, and the thread's Pause pauses only that thread. On the phone they are a few centimetres apart. Label the thread one "Pause this thread".
- **The amount of credits left.** "Plenty left" and a bar are all I get. I cannot see a number or a percentage, or what one thread costs. On the phone the header chip has no words at all, only a bar.
- On the Credits page, the "What used the credits" rows cannot be clicked to open the thread.
- The colour legend wraps oddly, with stray gaps in "getting low,  the NGO is told  early" and "work stops until  the NGO tops up".
- **Actions that spend credits with no confirmation:** "Start a thread now" on the dev board, and Accept on the PM board for the WhatsApp suggestion. Accept says it will "start the first one under your push", but this is the idea that "may need a paid service". I did not approve that spending, and that is my main worry. Show the expected credit cost, or ask before starting anything that touches a paid service.
- **One click answers a decision, with no undo.** The Block, Warn and Allow cards send at the first click. A mis-tap on the phone would change the product.
- **Remove in Memory deletes at once,** and the page says "a removed line never comes back". Please ask first, or offer an Undo for a few seconds.
- **Where Maya's answer will show up.** This is still not spelled out. After "Post to Maya" the thread only says "I will wait for Maya's answer". I had to guess that her answer comes back into this thread and the Questions page. Say it in one line: "Her answer will appear here and in Project chat; you get a notice."
- I also cannot see how Maya receives the question: email, or her own view.
- **The Questions badge.** It counts Maya's open questions together with mine (3 = 2 for me + 1 for Maya). After I sent a question to Maya it still said 3, although only 1 waited on me. Show only the ones that need me, or split the badge.
- **Three similar lists of threads:** Overview, the Threads tab and the sidebar. I could not see what Overview adds. The "1" badges on Project chat and Overview do not say what they count, and they do not clear when I open them.
- **The chat replies to anything it does not understand with the same generic line.** "stop hours export" and "turn the push back on" both got it. Pointing me to the right button would help, for example "Stop it from its thread: [Hours export]".
- "What did you do today?" answers with current status, not with what it did. It also says reminder emails are on "step 3 of 5" while everywhere else says "2 of 5 steps".
- **After I merged #12,** the chat's "Open the review" button and the welcome line "opened a pull request" stayed as they were. They looked like the review was still open.
- **Typing "add a WhatsApp reminder" and then clicking "Add to PM board"** made two suggestions for the same idea (S-1 and S-2). Please warn about the likely duplicate.
- **The dev board says "you can also start one yourself",** but nothing has a Start button until I stop a thread. D-7 Shift swap, which is blocked, has no way to start or open it. The R-numbers and D-numbers on the board cards cannot be clicked.
- **The review screen** has no list of the 4 checks and no short summary of what changed, only two links. I would like "what changed" and the check names on the page before I merge.
- **Small things:**
  - Esc does not close a Memory edit box.
  - "Discuss with the coordinator" types the starting text but does not put the cursor in the message box.
  - A stopped thread says "Pull the item again to restart it". "Pull" is jargon; the button on the board is called "Start a thread now".

3 interactions do not work
