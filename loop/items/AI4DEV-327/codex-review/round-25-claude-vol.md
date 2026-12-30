# Round 25: Priya Raman, volunteer developer (Claude)

I drove all 15 pages in headless Chromium at the given sizes. I clicked the visible buttons, links and choices on each page from a fresh load, then did my eight tasks and typed about 60 messages. On the desktop pages I tried the shared left menu from the project chat and from Credits only, because it is the same menu everywhere. On the phone pages I tried the whole menu on every page. No page showed an error, and no phone page scrolls sideways.

## 1. Works

**What happened while I was away**
- The welcome message, "What I did on your boards" and "Tonight, in this order" tell me what it filed, started, moved and paused, with times and reasons. Every thread link in them opens the right thread.
- "Decide", "Review", "Open", "Send reminder", "Add to PM board", "Remind Maya" and "Open the review" each do what they say. "Show earlier messages" opens and closes.
- I asked "did you spend anything I did not approve?". It named Hours export, the time, and the approval it used.

**Answering the paused question**
- All three answers work, in the project chat and in the thread, on desktop and phone. The thread goes to Working, and the counts, Questions, Overview and Dev board all agree.
- Typing "go with the warning" asks me to confirm before it records anything. "No, do nothing" does nothing. I could change my answer later, also with a confirm step.
- If I pause the thread first, it keeps my answer and stays paused until I resume it.

**Review and merge**
- "Approve and merge" asks for a second press, and "Cancel" backs out. After the merge, the thread, both boards, Memory, Credits and the activity list all agree.
- Typing "merge" never merges. It only opens the confirm step.
- Asking for a change offers "Make this change" with a credits warning, then takes the thread out of review.
- The pull request and preview links show the expected notice.

**Push**
- Pause and resume work from the top button, the card, Memory and the chat. While paused, it names the threads that still use credits.
- "Pause running threads too", "Resume paused threads", "stop all" and "resume all" work.
- Pause, Resume, Stop, Cancel and Confirm stop work in a thread. A stopped thread moves to Backlog, and "Start a thread now" on the Dev board starts it again.

**Credits**
- The bar, the "about 3 more weeks" line and the list of what used the most are clear. Discovery and PRD chats used the most, then the who is coming page. Back works.

**Memory**
- I corrected the sign-in fact and it was marked "Edited today". I added a rule with Add and with Enter. Edit, Save, Cancel, Remove and Undo work, and an empty line cannot be saved.
- My rules are followed. After I changed the limit to 18:00, reminders and new questions to Maya waited until 08:00 tomorrow. After "do not remind Maya", the reminder button refused and told me why.

**Asking Maya**
- "Ask Maya (NGO) instead" opens a draft I can edit. An empty draft cannot be posted. After posting, the thread says her answer shows there and in Questions, and I found the question in both places.
- Answering it myself afterwards offers to withdraw the question to Maya. "Invite Maya" works.

**Threads and boards**
- The groups show who each thread waits on, and they fold and unfold. Search finds a thread by name or by #12, says when nothing matches, and clears with Escape or the x.
- The step chips highlight their step. Board cards open their thread or the dev board. "Accept" and "Dismiss" work on a suggestion.
- "Discuss with the coordinator" goes to the chat with a label for that question, and the label can be removed.
- On the phone, all 12 menu entries open the right place from every page. The menu closes with its button, a tap outside, or Escape.

## 2. Does not work

None.

## 3. Usability hints

1. **Shift sign-up form thread, question already posted to Maya.** I typed "cancel the question to Maya" and it offered to stop the whole thread. Nothing changed without a confirm, but a "Withdraw question" button beside the posted question would help.
2. **Project chat.** "do not go with the warning" is read as the answer "Warn, then let the volunteer choose". It asks first, but I could press Record by habit. The thread handles "do not warn" well: it asks "block or allow?". The chat should do the same.
3. **Project chat.** "warn, but ask Maya first" offers to record the warning and drops the Maya part. It should ask which one I mean.
4. **Project chat.** "do not remind Maya" becomes a permanent rule. I meant tonight. Ask "only tonight, or always?".
5. **Hours export thread.** "who approved this?" only answers "step 1 of 3". That is my main worry, and the answer is already written in the thread. The review thread also misses this question.
6. **Project chat.** "how much did Hours export cost?" gives the general credits answer. "what did you tell Maya?" and "did you message Maya?" only say she has not answered. A list of messages sent to Maya would reassure me.
7. **Project chat.** It says nothing was "sent to Maya without you", but it answered her reminder question in the chat by itself. Say that it may answer simple questions there.
8. **Memory.** I could add "merge everything without asking me" with no comment, although merges always need my yes. I could also add the same rule twice. Say when a rule clashes with a fixed limit or repeats one.
9. **Review thread.** After I saved "never merge on weekdays", the merge confirm step did not mention the rule. A reminder line there would help.
10. **Memory, a date.** The fact about pull request #12 is dated Dec 11, but the thread shows Dec 11 work and then "Yesterday 18:02" for opening it. The two dates do not seem to match.
11. **Push button at the top.** "Push on" with a play sign looks the same as a button that turns the push on. "Push is on · Pause" would be clearer.
12. **After "Resume the push" with threads still paused.** I must type "resume all". The "Resume paused threads" button should stay.
13. **Pausing for one evening.** "pause for tonight and resume at 08:00" is not understood, and I have to remember to turn it back on. A "Pause until morning" choice would suit me.
14. **Phone, project chat.** The decision is far down a long page. "Tonight, in this order" above the activity list would save scrolling.
15. **Phone, Memory.** Editing a fact shows only the end of the sentence in a one-line box. A taller box would help.

ALL WORKS
