# Round 23: Priya Raman, volunteer developer (Claude)

I clicked every enabled button, link and menu on all 15 pages from a fresh load, in headless Chromium at the given sizes (1280 x 900 and 390 x 844). I then did the eight tasks and typed about 80 messages. No page errors, and no page scrolls sideways.

## 1. Works

**My eight tasks**
1. What happened while I was away: the welcome message, "What I did on your boards" (with times) and "Tonight, in this order" told me. It said that it started Hours export by itself, and why.
2. Answering the paused question: all three choices work, from the project chat and from the thread, on laptop and phone. The thread goes to Working. The boards, Questions, Overview, Memory and the badges all follow. A typed "warn them" asks "Record this answer" first, and "No, do nothing" does nothing.
3. Reviewing and merging #12: Approve and merge, Cancel, then Confirm merge of #12. A typed "merge it" or "yes" never merges. After the merge the dev board shows Done and the PM board says "Merged, checks running". Asking for a change offers "Make this change", which takes the thread out of review.
4. Pausing the push and turning it back on: works from the top button, the chat card, Memory and typed words. It says which threads still run and use credits. "Pause running threads too" and "Resume paused threads" work. An answer given while a thread is paused is kept, and the thread stays paused.
5. Credits: "plenty left", about 3 more weeks. Discovery and PRD chats used the most, then the Who is coming page. The page and the chat say the same.
6. Memory: Edit, Save, Cancel, Remove, Undo and Add work, and Enter saves. An empty edit cannot be saved. After I changed the rule to 18:00, the reminder, the question and the invitation to Maya all waited until 08:00.
7. Asking Maya: "Ask Maya (NGO) instead", edit the words, Post to Maya, Cancel. An empty question cannot be posted. The thread says that her answer shows "here and in Questions", and the question is listed there.
8. Finding a thread: search works by name, by #12 and by "maya", and gives a clear message for no match. The list groups show which threads need me.

**Everything else**
- Every sidebar item, phone menu item, tab, thread link, "Open thread", "Dev items" and "Thread:" button opens the right place. Credits "Back" returns to where I was.
- Show and hide earlier messages, the thread groups (close and open) and the step chips (they mark the step in the list) work.
- Pause, Resume, Stop, Confirm stop, Cancel, and "Start a thread now" for a stopped item work.
- Send reminder and Remind Maya work, and a second typed "remind maya" is refused politely.
- Add to PM board, Accept, Dismiss, "tell Maya" and "Discuss with the coordinator" (with its x) work. Accept posts my yes in Maya's discussion, as it says.
- Invite Maya works. The pull request and preview links show the known notice.
- Typed rules are saved. "Ask me before starting a new thread" also pauses the push. "Start shift swap" is refused, because the sign-up form blocks it.

## 2. Does not work

1. **Asking to merge one thread opens the merge of another.**
   - Page: Desktop and Phone, Project chat (home).
   - Steps: I typed "merge the sign-up form" and pressed Enter. I also tried "merge hours export", and on the phone "merge the reminder emails thread".
   - Result: each time it moved me to the Who is coming page with "Confirm merge of #12" ready to press. Nothing there says that the thread I named has no pull request. Back in the chat it only says "I opened the who is coming page. Press Confirm merge of #12 to merge it".
   - The same happens in the reply box of the Who is coming page thread: "merge the sign-up form" opens Confirm merge of #12 and says "Press Confirm merge at the top to merge it".
   - I expected: "The sign-up form has no pull request yet, so there is nothing to merge." One more click merges something that I did not name.

2. **Telling a working thread to stop, by its name, becomes a build note and the work goes on.**
   - Page: the Hours export thread, opened from Desktop home and from Phone Threads.
   - Steps: open Hours export, type "stop the hours export thread" in the reply box, press Enter.
   - Result: "Noted. I add this to the current step: "stop the hours export thread". It shows in the pull request you review." The thread stays Working and there is no Confirm stop. "stop working on this", "cancel this" and "do not start this, I did not approve it" get the same answer.
   - "stop", "please stop" and "stop this thread" do open Confirm stop there, and "stop hours export" does so in the project chat.
   - I expected Confirm stop, or "I did nothing". This is my main worry: I say stop, and it keeps using credits.

## 3. Usability hints

- In the project chat, "resume reminder emails" gets "I did nothing with that", although "pause reminder emails" works there. In the paused thread it tells me to press Resume. Let the words work both ways.
- "I want to stop hours export because I did not approve it" also gets "I did nothing with that", with advice about new work and rules. It should offer the stop.
- "Tell Maya the page is ready" gets "There is nothing new to tell Maya right now". It should offer to post my words, as "ask Maya if..." does.
- After "Discuss with the coordinator" on the roles question, "why does this matter?" gets the general status list and not an answer about that question.
- After I post a question to Maya, "did Maya answer?" in the thread gets "This thread is on step 3 of 4". I also found no way to take the question back or to answer it myself.
- I found no way to change my decision on overlapping shifts. "Undo my decision" does nothing. A "Change my answer" link would help.
- "Forget the rule about 23:00" does nothing in the chat. It should point me to Memory.
- The same rule can be added twice in Memory and then shows twice.
- Escape does not close an open edit in Memory. I must press Cancel.
- The dates do not agree. Memory dates "Pull request #12 waits for your review" Dec 11. The thread shows Dec 11 for the page and then "Yesterday 18:02" for the pull request, and Maya was asked on Dec 11, "2 days ago". That makes yesterday Dec 12.
- On the credits page, a second press on Credits at the top closes the page and goes to the chat. I expected it to stay.
- The project chat is long. The question I must answer is at the very bottom, and on the phone "Tonight, in this order" starts below the first screen. Put tonight's list above the board log.
- The badges (1, 2, 2) do not say what they count. A short label or tooltip would help.
- On the phone, "All questions" and the thread links in the cards are only about 15 pixels high and hard to tap.
- On the laptop, Stop sits alone on a second line in the thread header, away from Pause.

2
