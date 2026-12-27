# Round 8 review: Priya Raman (volunteer developer, Harbor Community Kitchen)

I drove all 15 pages in headless Chromium at the sizes given: 1280 x 900 for desktop, 390 x 844 for phone. I clicked, typed, pressed Enter and Escape, and scrolled. I reloaded a page each time I wanted a clean start. I also clicked every button, link, tab, radio and toggle on every page from a fresh load. No page showed a console error.

## 1. Works

Tonight's tasks
- Finding out what happened while I was away (Project chat). The welcome message names the four threads that moved. "What I did on your boards" lists every board action with its time: checked, blocked, started, filed, moved. "Tonight, in this order" ranks what it wants from me. This was the first thing I saw, and it answered my main worry: Hours export was started by the AI, and it tells me so and says how to stop it.
- Answering the paused thread. Each of the three answers worked from the chat card and from the thread page, on desktop and phone: Block, Warn (recommended), Allow. The thread went to "Working · 3 of 4 steps". A "Resumed" line was added to the board log. The ranked list renumbered. The Questions badge went from 3 to 2, and the Project chat and Overview badges cleared. The Decide button on Questions also took me to the thread, and choosing there moved the question to "Settled · You decided".
- Reviewing the pull request (DeskReview). "Approve and merge" asks me to confirm: "Confirm merge of #12" or Cancel. Cancel put the button back. Confirm marked the thread Done, all 4 steps. It said "This thread is merged and closed" and removed the reply box. On the Dev board, D-8 moved to Done, and Review went to 0. On the PM board, R-3 now reads "Merged, checks running · 100%". The pull request and preview links show a clear note that the mock has no links.
- Pausing and resuming the push. Every control I tried works and stays in step with the others:
  - the "Push on" pill in the header, on every page
  - "Pause the push" and "Resume the push" in the chat
  - the two radio buttons on the Memory page
  - typing "keep pushing" in the chat

  When the push is paused, the text says "I keep watching but start nothing". It also warns me that Hours export keeps running and using credits. That warning is exactly the one I needed. The Credits page text changes to "Your push is paused" too.
- Credits. The Credits pill in the header opens Project credits on every page. It shows "plenty left, about 3 more weeks", a green/yellow/red key, and a bar for each thread and for Discovery/PRD. "← Back" returns to the page I came from: Dev board, Memory or the Shift roles thread.
- Memory, all on desktop and phone:
  - Edit a fact, then Save or press Enter: it shows "Edited today · ...".
  - Cancel restores the old line.
  - Remove deletes a rule or a fact.
  - Add a new rule with the Add button or with Enter: it shows "· today", and Add is grayed out while the field is empty.
  - Typing "Rule: never spend credits on paid services without asking me" in the chat saved it, and it appeared on the Memory page.
  - "🧠 What I remember" and the 🧠 buttons inside the older messages open Memory.
- Asking Maya. "Ask Maya (NGO) instead" opens a draft of the question that I can edit, shows the choices Maya will see, and has "Post to Maya" and Cancel. After posting:
  - the thread shows "Waiting on Maya" and "Nothing is spent while I wait"
  - the chat card shows "Posted to Maya as a question"
  - Questions lists it under "Waiting on Maya · Asked just now"
- Finding a thread by name. The search icon on Threads filters the list as I type. Typing "roles" left only Shift roles. "EMAIL" matched Reminder emails, so case does not matter. "xyz" shows "No thread matches". Escape clears the search. The threads are grouped by who they wait on, and the group headings fold and unfold.

Every other interaction
- The left menu (desktop) and the ☰ menu (phone) reach Project chat, Overview, Questions, PM board, Dev board, Memory and all six threads from every page. The phone menu closes on Escape, when I press ☰ again, and after I choose a place.
- The Project chat and Threads tabs. Every thread name link inside chat messages and the board log (💬 and ↰ links). Show and Hide earlier messages. The links inside the earlier messages: Google sign-in, Shift roles, "? All questions".
- In the ranked list and on chat cards: Decide, Review, Open, "Open the review", "All questions", and "Send reminder" or "Remind Maya". The reminder button turns into a grayed-out "Reminder sent" and posts a chat line. "Add to PM board" adds suggestion S-1, says it was not sent to Maya, and moves the question to Settled.
- Inside a thread:
  - The step chips at the top and in the progress list highlight the matching step and scroll to it.
  - Pause and Resume work.
  - Stop asks for confirmation (Cancel or "Confirm stop"). After a stop, the board log says the push never restarts it, Hours export drops out of tonight's list, and the Dev board shows it in Backlog with "Start a thread now". That button restarted it.
  - "Invite Maya (NGO)" adds Maya to the people on the thread and posts a note.
  - Reply in the thread (Send button or Enter) gets an answer.
  - "← Project chat" goes back to the chat.
- Questions: "Open thread", "Discuss with the coordinator" (opens the chat with an "About the ... question" topic and puts the cursor in the message field), the × that removes the topic, and "Send reminder" (marks the question "reminded").
- Overview: each of the six thread buttons opens the right thread.
- Dev board: each "Thread: ..." button opens its thread.
- The chat message field: Send is grayed out until I type, then Send or Enter posts my message and the AI answers.

## 2. Does not work

None. Every control I tried did something, and what it did matched what its label promised.

## 3. Usability hints

- Credits only says "plenty left". There is no number anywhere: credits left, credits spent tonight, or the cost of each thread. The "What used the credits" bars have no values, so I can see that Discovery used the most but not how much. My worry is the kitchen's credits, so I want at least "about X% left" and a number for each bar. A line for "used since you left" would help most.
- The Questions page says "Waiting on you · 2", but Overview says "Waiting on you · 1", and the menu badges show 3 and 1. Questions counts Maya's WhatsApp idea as waiting on me, and Overview does not. One meaning for "waiting on you" everywhere would stop me from counting twice.
- In the thread list, Shift roles has the same orange "!" as Shift sign-up form, but Shift roles waits on Maya, not me. Who is coming page needs my review and has no mark. To see from the list which threads need me, mark only those that do: the decision and the review.
- On the Threads page, "Ready for review" comes before "Waiting on you". The chat ranks blockers first, so the list should too.
- After I post a question to Maya, nothing says where her answer will show up. "The thread waits for her answer" is all I get. Say it: "Her answer comes back to this thread and to the Project chat, and the thread resumes." The Shift roles thread does not show the question that was sent, and has no "Send reminder" of its own. I had to go to Questions or the chat for both.
- The review page asks me to approve a merge with only "4 of 4 checks green" and a preview link. A short "What changed" list on the page (files or screens touched, tests added) would let me decide without leaving.
- Removing a rule or fact happens at once, with no confirmation and no undo, and the page says "a removed line never comes back". One mis-tap on the phone loses a rule. Add an Undo for a few seconds, or a confirmation.
- Stop asks for confirmation, but Pause on a thread does not. That is fine, but the Pause button stays on a thread that is already paused on my question. I did not know what pausing it adds.
- Wording:
  - After a restart, the thread says "Restarted from your pull". I don't know what "pull" means here. I would expect "restarted from the dev board".
  - The Hours export brief says "From: Your push on Dec 10", but the AI started it this morning from R-5. Say that instead.
  - "yest" in the thread list should be "yesterday".
  - On the phone, the header pill says only "On" or "Paused", with no "Push". On first look I did not know what it turns on.
- The canned AI replies sometimes answer a different question from mine:
  - I asked how many credits Hours export had used, and it told me about Discovery and the sign-up form.
  - I suggested "pick a default role and let Maya change it later", and it offered to remind Maya.

  I know the replies are scripted, but in the real product this is the place I would lose trust.
- A merged and closed thread still shows "Invite Maya (NGO)". It works, but inviting someone to a closed thread looks odd.
- The board log keeps "19:02 Checked: 1 item is blocked" after I unblocked that item. A newer "now" line is added, so this is fine, but the welcome message above still says the sign-up form "paused on a question for you" after I answered it.
- On the phone, the placeholder text in the message, reply and new rule fields is cut off ("Message your coordinator: ask, tell"). A shorter placeholder would fit.
- On the Credits page, the colour key has odd spacing: "the NGO is told  early" has a double gap.

ALL WORKS
