# Round 3 — Priya Raman (volunteer developer), persona review

I drove all 15 pages in headless Chromium with Playwright, at 1280 x 900 for desktop and 390 x 844 for phone. I clicked, typed and pressed keys only. My scripts are in /tmp/coord/review/claude3-vol/.

## 1. Works

- **Finding out what happened while I was away (Project chat).** The welcome message names each thread with a link. The card "What I did on your boards" lists each action with a time and a label: Checked, Blocked, Started, Filed, Moved. It says when the next check is (20:02). The card "Tonight, in this order" ranks my five to-dos. Each thread link in these cards opens the right thread.
- **The buttons in "Tonight".** Decide opens the sign-up form thread at its question. Review opens the who is coming page thread. Open opens Hours export. Send reminder and Remind Maya send the reminder, tell me "before her 20:00 limit", and mark the question "reminded". Add to PM board files suggestion S-1 and tells me it did not tell Maya.
- **Show earlier messages / Hide earlier messages.** Both work, and the thread chips inside the older messages open their threads.
- **Answering the paused question.** I can answer in the chat card or in the thread itself: Block, Warn, or Allow. The thread resumes and goes to "Working · 3 of 4 steps". The Questions badge goes from 3 to 2. The question moves to "Settled · You decided" with my answer. The R-1 percentage goes from 27% to 36%.
- **Ask Maya (NGO) instead.** It opens an editable draft question with the choices Maya will see. Post to Maya puts my question in the thread, and the thread says "Nothing is spent while I wait". The thread moves to "Waiting on Maya". The question shows under Questions > Waiting on Maya as "Asked just now", and the chat card changes to "Posted to Maya as a question". Cancel brings the decision choices back.
- **Reviewing and merging pull request #12.** "Approve and merge" turns into "Confirm merge of #12", so one stray click cannot merge. After the confirm, the thread is Done (all 4 steps). D-8 moves to Done on the dev board. R-3 shows "Merged, checks running · 100%" on the PM board.
- **The pull request and preview links under Outputs.** They show a clear note that the mock has no links.
- **Pausing the push.** "Push on" in the header, "Pause the push" in the boards card, the Memory radio button, and typing "Pause the push for tonight" in the chat all pause it. Everything stays in sync: the header, the "Push paused" tag, the "I start nothing without you" text, and the Memory radio. The pause also warns me that Hours export keeps running and using credits until I stop it from its thread. That is exactly my worry, and it answers it.
- **Turning the push back on.** "Resume the push", the header button, "Resume the push" typed in the chat, and the single word "push" all turn it back on.
- **Thread Pause / Resume / Stop.** Pause shows "Paused", and the Overview has a Paused lane: "Paused by you. Nothing is spent while paused." Resume restores the thread. Stop asks "Confirm stop" first, then marks the thread Stopped and drops its question from Questions.
- **Credits.** The header Credits button opens Project credits: "plenty left", "about 3 more weeks", a green/yellow/red legend, and "What used the credits" with a bar per thread. Asking in the chat "How many credits are left and what used the most?" gives a clear answer: the Discovery and PRD chats, then the who is coming page and the sign-up form.
- **Memory.** The page shows push mode, rules, dated facts and open asks. For a rule or a fact, Edit gives a field with Save and Cancel. Enter also saves, and the line is then marked "edited today". I corrected the "inferred, not confirmed" rota fact. The rule field adds a rule dated "today", and Add stays disabled while the field is empty. Remove removes the line. A rule typed in the chat ("never start work after 23:00") is saved, and the 🧠 chip in the reply opens Memory with that rule listed. "🧠 What I remember" also opens Memory.
- **The PM board suggestions.** "add a printable rota page" typed in the chat becomes S-2. Accept marks the suggestion "Accepted by Priya", and Dismiss removes it.
- **The Threads list.** The groups are Ready for review, Waiting on you, Waiting on Maya, Working, and Done or stopped. The collapse arrows work. The search finds "roles", Escape clears it, and a search with no match shows an empty list. Each row opens its thread.
- **Seeing which threads need me.** The left list shows "!" and "Waiting on you". The Overview cards open the right thread.
- **The Questions page.** Open thread, Decide, Add to PM board and Send reminder all work. "Discuss with the coordinator" opens the chat with "About the Shift sign-up form question: " already filled in.
- **Dev board.** Every "Thread: …" button opens the right thread.
- **Invite Maya (NGO).** It adds Maya to the thread, with a line saying she sees it in plain words.
- **Reply in a thread.** My reply shows, and the AI acknowledges it. Send stays disabled while the field is empty.
- **Phone pages.** The ☰ menu opens all sections and threads, and Escape closes it. The tabs, the header push toggle and the Credits button work. Merge with confirm works. Ask Maya and Post to Maya work. The chat works. PhoneThreads, PhoneThread, PhoneQuestions, PhoneMemory and PhoneCredits behave the same as the desktop pages.
- **All nine desktop pages.** Each opens in its own view and behaves the same as Main.

## 2. Does not work

1. **Project chat (Main and Phone): "tell Maya" is not understood, though the coordinator told me to type it.** Steps: click "Add to PM board" in Tonight. The reply ends with: say "tell Maya" if you want her to know. Type "tell Maya" and press Enter. The coordinator answers with its generic text ("Noted. If this is new work, start it with "add"…") and does not tell Maya.
2. **Project chat: the single word "pause" does not pause the push, but "push" turns it on.** Steps: type "pause" and press Enter. I get the generic "Noted…" answer and the push stays on. The longer "Pause the push for tonight" does work. Because "push" alone works, I expected "pause" alone to work too.

## 3. Usability hints

- **Credits:** I cannot see how much is left. "Plenty left" and a bar have no number or percent. The bars in "What used the credits" have no values, so I cannot compare tonight's spend with last week's. The kitchen's credits are my main worry, so show an amount or a percent, and what was spent today.
- **One click on Block, Warn or Allow commits the decision at once** and resumes paid work, with no confirm or undo. Merge and Stop both ask "Confirm…". A decision that spends credits should at least offer an undo for a few seconds.
- **Accepting S-1 (the WhatsApp reminder) on the PM board gives no warning about the paid service,** although the question said it "may need a paid service". The text says the coordinator files build items at the next check, and during my push it would start them. Show the cost and say that paid work will stop for my yes.
- **The chat understands only a few fixed phrases.** "merge", "stop hours export" and "Ask Maya whether volunteers can bring a friend" all get the same generic "Noted…" answer. It should at least point me to the right button, for example "Open the who is coming page to merge" or "Stop it from its thread".
- **In Memory, clicking Edit does not put the cursor in the field.** I started typing and my text went nowhere, so I had to click into the field. Remove deletes at once, and the page says a removed line "never comes back". That needs a confirm or an undo.
- **The step chips at the top of a thread** (for example "Open a pull request") look like separate buttons, but each one only scrolls to the top of the thread. They do not jump to that step.
- **"D-9 started" in the chat looks like a button but does nothing** (it is disabled). The "#12" and "2 outputs" chips in the Threads list are also not separate links.
- **The review screen does not show what changed.** It has no list of changed files, no list of the four checks, and no one-line summary of the pull request. With only "Approve and merge" and two outside links, merging feels blind.
- **After "Post to Maya", nothing says where her answer will show.** I found it under Questions > Waiting on Maya. The confirmation could say "Her answer will come back in this thread and in the project chat."
- **The badges are confusing.** Project chat 1, Overview 1 and Questions 3 count different things, and nothing says what each number means.
- **On the phone, the header push button says only "On".** "Push on" or "Push: on" would be clearer.
- **The coordinator contradicts the list.** Asked "what did you do while I was away?", it says reminder emails are "on step 3 of 5", while the list and the thread show "2 of 5 steps".
- **The credit legend on the Credits page wraps oddly.** "the NGO is told early" and "the NGO tops up" have stray gaps and line breaks.
- **The Dev board says "you can also start one yourself",** but I found no Start button on any item.

2 interactions do not work.
