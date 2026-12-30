# Round 2 review: Priya Raman (volunteer developer, Harbor Community Kitchen)

I drove all 15 pages in headless Chromium through Playwright, at 1280 x 900 for the desktop pages and 390 x 844 for the phone pages. My scripts are in /tmp/coord/review/claude2-vol/. A script clicked every button, link, radio button and field on every page, starting from a fresh load each time. Then I ran the eight tasks by hand, typing and pressing keys.

## 1. Works

Tasks:
- Task 1, what happened while I was away. The project chat opens with "Welcome back, Priya" and a box called "What I did on your boards". It lists times and labels (Checked, Blocked, Started, Filed, Moved), so I could see that the coordinator filed D-9 Hours export and started it by itself at 06:11 and 06:12. Below that, "Tonight, in this order" lists the five things it wants from me. The same works on the phone.
- Task 2, answering the paused thread. I opened Shift sign-up form from the sidebar, from "Decide" in Tonight, from "Decide" on the Questions page, and from the dev board. I chose "Warn, then let the volunteer choose". The thread went to Working 3 of 4 and the thread replied. The Questions count went from 3 to 2, and the question moved to "Settled · 1" with "You decided". The chat card changed to "You chose: ...", and the decision dropped off Tonight. Choosing on the chat card instead of in the thread also worked. All three options work on desktop and on phone.
- Task 3, review and merge. "Review", "Open the review" and the sidebar #12 all open Who is coming page. "Approve and merge" asks "Confirm merge of #12" first, and does nothing until I confirm. After I confirmed: the thread showed Done, all 4 steps and "merged and closed". D-8 moved to Done on the dev board. R-3 on the PM board showed 100%. Overview put the page under "Done or stopped". The review item dropped off Tonight. This also works on the phone. The PR and preview links say plainly that the mock has no links, which is fair.
- Task 4, pausing and resuming the push. The header button "Push on" / "On", the "Pause the push" button in the chat, the Memory radio "Pause the push", and typing "Pause the push for tonight please" in the chat all pause it. The header then reads "Push paused". The chat explains "I keep watching but start nothing", and the reply "Running threads keep going" is honest. Resuming works through the header button, "Resume the push", the Memory radio, and the message "Resume the push". The header and the Memory radio stay in step. The Credits page text changes too ("Your push is paused, so nothing new starts").
- Task 5, credits. The header "Credits" chip opens Project credits. It shows "plenty left", "about 3 more weeks", what green, yellow and red mean, and a bar for each piece of work. Discovery and PRD chats are clearly the biggest bar.
- Task 6, memory. "What I remember" in the chat and Memory in the menu both open it. Edit on a fact opens a field with Save and Cancel. Save marks the line "Edited today". Cancel keeps the old text, and Save on an empty field is refused. "Add" and the Enter key both add a new rule dated "today", and the Add button stays off until I type. Remove takes the right line away. A rule typed in the chat ("Never start a new thread after 22:00") is saved as a rule too.
- Task 7, a question for Maya. "Ask Maya (NGO) instead", in the thread or on the chat card, opens "Question for Maya" with the question already in plain words. I could edit it, and it shows the choices Maya will see. Cancel brings my three choices back. "Post to Maya" posts my edited words in the thread. The thread goes to "Waiting on Maya", the sidebar and the Questions page update ("Waiting on Maya · 2", "Asked just now"), and the thread says "Nothing is spent while I wait".
- Task 8, finding a thread by name. The search icon on Threads opens a field. "roles" and "#12" filter the list, "zzz" says "No thread matches", and clearing the field brings everything back. The groups (Ready for review, Waiting on you, Waiting on Maya, Working, Done or stopped) and the "!" marks in the sidebar show me which threads need me. Each group header folds and unfolds.

Every other interaction:
- Every sidebar entry (Project chat, Overview, Questions, PM board, Dev board, Memory, and all six threads) opens the right view, on every desktop page.
- The Project chat and Threads tabs switch views. "← Project chat" in a thread goes back.
- In the chat, every thread name chip and every "↰" thread reply opens the right thread. So do the "💬" links in the board log, "Open" for Hours export, "All questions", and the chat card's own "Shift sign-up form" link.
- "Send reminder" and "Remind Maya" send one reminder at 19:10, inside my "never after 20:00" rule. Both buttons then turn into a "Reminder sent" button I cannot press, so I cannot remind her twice. "Send reminder" on the Questions page marks the question "reminded".
- "Add to PM board" for Maya's WhatsApp idea creates suggestion S-1 on the PM board, and the chat says it becomes work only when I accept it. Accept and Dismiss on the PM board both work, and both get a reply in the chat.
- "Show earlier messages" and "Hide earlier messages" work.
- The chat box: Send stays off while the box is empty or holds only spaces. Both Enter and Send post the message, and I get an answer.
- In the thread: Pause becomes Resume and back. Stop asks "Confirm stop", and confirming stops the thread. Typing a reply and pressing Enter posts it. "Invite Maya (NGO)" adds her to the discussion.
- On the Questions page: "Open thread: ..." and "Discuss with the coordinator" both go where they say.
- Overview rows open their thread. On the dev board, each "Thread: ..." button opens its thread.
- On the phone: ☰ opens the menu, every menu entry goes to the right place and closes the menu, and tapping outside the menu closes it.
- The keyboard: Tab moves through the controls with a visible outline, and Enter presses the focused button.
- No page showed a script error.

## 2. Does not work

1. Project chat (Main.dc.html, and the same on Phone.dc.html). Steps: press "Pause the push", or the header "Push on" button, then look at "Tonight, in this order". Item 4, "I started Hours export while you were away ... Stop it from its thread if you do not want it", disappears. The coordinator itself says "Running threads keep going". So Hours export still runs and still uses credits, and pausing hides the one reminder that it is running. That is the item I would most want to see when I pause. It comes back only when I resume.
2. Threads (DeskThreads.dc.html and PhoneThreads.dc.html). Steps: click the search icon, then type "reminder". The search field opens, but the cursor is not in it, so my typing goes nowhere. I have to click into the field a second time.
3. A thread ready for review, then Memory (DeskReview.dc.html). Steps: press "Approve and merge", then "Confirm merge of #12", then open Memory. The fact now reads "Dec 11 · Pull request #12, who is coming page, merged by you today." But today is Dec 12: the PR opened "yesterday" at 18:02, and the facts already have a Dec 12 entry. So the memory records the merge with the wrong date.

## 3. Usability hints

- Credits: I cannot find out how much is left in numbers. There is no amount, no percentage, and no figures on the "What used the credits" bars. I can only compare bar lengths. The right column shows thread status ("Waiting on you", "Done") instead of credits, which made me think it was the cost. The rows cannot be clicked to open the thread. I asked the chat "What did Hours export cost so far?" and it answered about other threads. Please show a number per row and the total left.
- Phone header: the Credits chip shows only a small bar with no "plenty left" text, so I cannot read the state at a glance on the phone.
- Push button: it shows a ▶ play icon both when on and when paused, so I cannot tell if it is a status or a button, and what pressing it will do. Pausing happens on one tap with no confirmation. That is fine, but the label could say "Pause push" or "Resume push".
- Pause has two meanings. The push pause starts nothing new, but running threads keep spending. The thread "Pause" stops one thread. If I want everything to stop tonight, I have to pause each running thread one at a time. I would like a "Pause the push and all running threads" choice.
- The dev board says "you can also start one yourself", but no item has a start button. The PM board cards (R-1 to R-5) cannot be opened at all. When I typed "Start the shift swap item" in the chat, the reply was a canned "Noted. If this is new work, start it with add...".
- "Confirm stop" and "Confirm merge of #12" have no Cancel. Escape and clicking elsewhere do not back out, so after a misclick I have to leave the page. Please add a Cancel next to each one.
- Memory Remove has no confirmation and no undo, and the page says "a removed line never comes back". One slip removes "Never message Maya after 20:00" for good. Please add an Undo.
- The step chips at the top of a thread ("Handle overlapping sh...") look clickable but do nothing. On the phone, the question I must answer sits more than a full screen down, below the progress and the brief. A tap on the "?" chip should jump to it.
- I found the question for Maya, but not where her answer will show. "I will wait for Maya's answer" does not say whether her answer appears in this thread, in the project chat, or on Questions, or whether I am notified. Please say so in one line when the question is posted.
- Questions: a decision I make moves to "Settled". Maya's WhatsApp idea, once added to the PM board, just disappears from Questions. For the record I would expect it under Settled too ("Added to PM board as S-1").
- Accepting S-1 (WhatsApp, "may need a paid service") makes the coordinator say it will "start the first one under your push". Given my worry about credits and paid services, I want it to say clearly that it will stop and ask before any paid service.
- "Overview" in the menu and the "Threads" tab show nearly the same list in two places. The "Project chat 1" and "Overview 1" badges do not say what the 1 is.
- "Invite Maya (NGO)" adds her at once with no preview of what she will see. That is fine during the day, but it should respect my 20:00 rule too.
- The Credits legend wraps oddly ("Yellow: getting low,  the NGO is told  early", with extra spaces and line breaks).
- On the phone, Escape does not close the ☰ menu. This only matters on a laptop with a narrow window.

3 interactions do not work.
