# Round 29, Priya Raman (volunteer developer)

I opened all 15 pages at the sizes given and drove them with Playwright. I pressed every button, link and field on each opening screen from a fresh load, then ran longer flows. Most of the longer flows and nearly all the typed messages were on the laptop pages. On the phone I ran the menu, push, review and merge, ask Maya, memory and search flows.

## 1. Works

**The eight things I came to do**
1. While I was away: Project chat says what the coordinator did, with times and a link to each thread, and lists tonight's five items in order. It owns up to starting Hours export by itself.
2. Answer the paused thread: Block, Warn and Allow each record my answer and set the thread to Working. The counts, Questions and boards follow. If I paused the thread first, it keeps my answer and stays paused.
3. Review and merge: Approve and merge asks for Confirm merge of #12, and Cancel backs out. A typed "merge it" or "yes" never merges. After the merge, both boards, Overview, Memory and the chat agree.
4. Pause the push and turn it back on: works from the top bar, Project chat, Memory and by typing. It tells me that two threads still run and use credits, and offers "Pause running threads too" and "Resume paused threads".
5. Credits: the bar says plenty left, about 3 more weeks. Discovery and PRD chats used the most, then Who is coming page.
6. Memory: I corrected a fact (it then says "Edited today"), added a rule, removed lines and used Undo. A line I removed did not come back after a merge. An empty edit or rule cannot be saved.
7. Ask Maya instead, from the thread or the decision card: I can edit the draft, Post or Cancel. It then shows in the thread and under Questions, Waiting on Maya, and says her answer will show in both. An empty question cannot be posted.
8. Threads: search finds by name, by #12 and by D-9, says so when nothing matches, and Escape clears it. The groups show which thread waits on me, and they fold and unfold.

**Everything else I pressed**
- Every left menu item, thread name, tab, "All questions", "Project chat" and Back button goes where it says.
- Show and Hide earlier messages. What I remember.
- Send reminder and Remind Maya: sent once, then the button is off. With my rule changed to 18:00, reminders, questions and invitations wait until 08:00.
- Add to PM board, then Accept or Dismiss. Accept says it does not start work while the push is paused.
- Thread Pause, Resume, Stop, Confirm stop, Cancel and Invite Maya. "Start a thread now" on the Dev board restarts a stopped thread.
- The step buttons at the top of a thread move to that step and highlight it.
- Dev board and PM board buttons. Questions: Open thread, Decide, Discuss with the coordinator, and the x on the topic.
- Asking for a change to #12: it asks first, says it uses credits, then takes the thread out of review everywhere.
- A rule such as "never start a thread without asking me" also pauses the push and says so.
- Typed "do not merge", "do not pause" and "stop at 22:00" change nothing, and the reply says so.
- Pull request and preview links show the known notice.
- Phone: the menu opens, and closes by Escape, by a tap outside or by choosing an item. No page scrolls sideways.

## 2. Does not work

1. **Asking Maya about a question from "Discuss with the coordinator" sends a different, loose question.** (Desktop, Questions)
   - Steps: on the overlapping shifts question press Discuss with the coordinator. The box says "About the Shift sign-up form question". Type "ask Maya about this", press Enter, then Post to Maya.
   - Expected: that question goes to Maya and the thread waits on her.
   - What happened: the draft and the sent question are "Can you tell us about this?", which means nothing to Maya. Questions lists it as "holds up nothing yet", and the overlapping shifts question still waits on me.
   - "ask Maya what to do about overlapping shifts" also makes a separate question that "holds up nothing yet", with or without the topic. On the WhatsApp topic, "ask Maya why" sends her only "Why?".
   - Typing exactly "ask Maya" works, and so does the Ask Maya (NGO) instead button.
   - I do see the draft words before I post. The topic is understood for other messages: "add it" on the WhatsApp question works.

2. **Memory gives the wrong date for pull request #12.** (Desktop and Phone, Memory; minor)
   - Steps: open Memory and read Project facts, dated. It says "Dec 11 · Pull request #12, who is coming page, waits for your review."
   - The same page says that review has waited "since yesterday 18:02". The roles question was asked on Thursday, Dec 11, "2 days ago", so today is Dec 13 and yesterday was Dec 12. The thread also lists "Dec 11 17:05" and "Yesterday 18:02" as separate days.
   - Expected: Dec 12. I was checking facts here, and every thread starts from them.

## 3. Usability hints

- **Same rule twice.** Adding "Never message Maya after 20:00" again gives two identical lines. Say that I already have it. Adding "after 18:00" also leaves the 20:00 rule beside it; offer to replace it.
- **Pause does not stop the spending.** It is stated clearly, but in the evening I want one choice at that moment: "pause new work only" or "pause everything".
- **Questions get a status list.** "Should I merge #12?", "can I stop hours export?" and "what is D-7?" all get the same summary.
- **"what changed?" on the pull request thread** gives the checks, not the changes. A short list of changes would help me decide on the merge.
- **"stop it" right after asking about Hours export** offers to pause everything. Offer to stop that one thread.
- **"start hours export again"** in Project chat is not understood after I stop it. Point me to the Dev board.
- **"remind Maya" inside the Shift roles thread** gets "Noted" and sends nothing. Say to use Send reminder.
- **"forget the rule about Fridays"** is not understood. Point me to Memory.
- **"approve the who is coming page"** in Project chat is not understood, though "merge #12" is.
- **"D-9 started"** stays as a grey button after I stop Hours export. Change it to "D-9 stopped" or remove it.
- **"Restarted from your pull"** is unclear. Say "You started this again".
- **Thread search for "waiting on you"** finds nothing. Let it match the status.
- **Badges** show Project chat 1, Overview 2 and Questions 2 for overlapping things. One total for me would be clearer.
- **Phone:** the small links in the chat are only 15 to 21 pixels high. Editing a long fact shows only its end; use a taller box.

2
