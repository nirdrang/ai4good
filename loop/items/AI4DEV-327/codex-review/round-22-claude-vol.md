# Round 22, Priya Raman, volunteer developer (Claude)

How I tested: headless Chromium, 1280 x 900 and 390 x 844. I clicked every control on the content of all 15 pages from a fresh load, then ran longer tasks and typed messages. The desktop sidebar and top tabs are the same on every page: I clicked each of them on the home page, and used many of them from the other pages, but not every one from every page. On the phone I opened the PM board and Dev board from the menu and read them; I pressed their card buttons only on the laptop. I did not manage to press the small x inside the thread search box; Escape and the search button both clear it. No page raised a script error and none scrolls sideways.

## 1. Works

My eight tasks
1. While I was away: the home page says what it filed, started and paused, with times, and ranks tonight's five things. Asking "what did you do while I was away?" gives the same story.
2. Answering the paused question: all three choices work in the chat and in the thread. The thread goes back to Working, the question moves to Settled, the badges and the Dev board follow. A typed "warn them" asks before it records. I can change my answer later, and it asks first.
3. Review and merge: Approve and merge asks for a second press, and Cancel backs out. After the merge the Dev board, PM board, Overview, Memory and activity log all agree. A typed "merge it" or "yes" never merges. The pull request and preview links show the known notice. A change request asks first, then takes the thread out of review.
4. Pause and resume the push: works from the top button, the card, the Memory choice and a typed message. It names the two threads that still use credits and offers to pause them too. "Resume paused threads" and "resume all" bring them back.
5. Credits: plenty left, about 3 more weeks, Discovery and PRD chats used the most. Back returns me to the page I came from.
6. Memory: Edit, Save (button or Enter), Cancel, Remove, Undo and Add work. An empty edit or a blank rule cannot be saved. A removed fact stayed away after I merged #12. Changing the Maya rule to 18:00 really held the reminder and my question until 08:00. "Never message Maya" really stopped the reminder.
7. Ask Maya: I can edit the draft, cancel it, or post it. It says the answer shows in the thread and in Questions, and the question is there under Waiting on Maya.
8. Threads: search finds by name and by #12, says when nothing matches, and the groups show what needs me. Groups fold and unfold.

Everything else
- Sidebar, top tabs, thread links in messages, "All questions", "Open thread", "Decide", "Review", "Open", "Open the review", "What I remember", and Show or Hide earlier messages.
- Pause, Resume, Stop with confirm and Cancel, and "Start a thread now" on the Dev board after a stop. Invite Maya.
- Step buttons at the top of a thread mark the matching step, the question or the merge button.
- PM board "Dev items" and Dev board "Thread" buttons go to the right place (laptop).
- WhatsApp idea: Add to PM board, Open PM board, Accept, Dismiss. It becomes work only after I accept it.
- "Discuss with the coordinator" opens the chat with the topic attached, and the x removes the topic.
- Send reminder and Remind Maya send once and say so. A second request is refused.
- "Start shift swap" is refused, with the reason that the sign-up form blocks it.
- Phone: the menu opens, and closes with Escape, the button or a tap outside. Ask Maya, merge, stop, pause, search and memory edits work.

## 2. Does not work

1. **The coordinator says Maya answered, when she did not.** Project chat (laptop and phone). Steps: open the Shift roles thread, press Stop, Confirm stop, press "← Project chat", type "did Maya answer?" and send. It replies "Maya answered the shift roles question. See the Shift roles thread." She never answered. The Questions page lists that question as "Withdrawn", and the thread has no answer. "did you remind Maya?" gets the same false reply. I expected: "No. You stopped Shift roles, so the question was withdrawn."
2. **The coordinator says Maya already has a reminder, when none was sent.** Project chat (laptop and phone). Steps: from a fresh page, stop the Shift roles thread as above, go back to Project chat, type "remind Maya" and send. It replies "Maya already has a reminder from tonight, so I will not send another one." I sent no reminder and the log shows none. I expected: "There is no open question to remind her about."

These two matter to me because they are exactly my worry: the AI tells me something happened with Maya that did not.

## 3. Usability hints

- Going back to Project chat drops me near the bottom, past "What I did on your boards" and "Tonight, in this order". Bring me back to where I was, or to the top.
- "Is #12 safe to merge?" and "what changed in #12?" in the project chat only get the general status list. In the thread, "what changed?" tells me about the checks, not the change. A short summary of the change beside Approve and merge would help me decide.
- "Stop all" pauses but "resume reminder emails" typed in its thread does not resume; it tells me to press Resume. "Turn it back on" is not understood either. If I can pause by typing, let me resume by typing, or add a Resume button to that reply.
- The top "Push on" button looks like a status label, and one tap changes it at once. On the phone it only says "On". "Pause push" and "Resume push" would be clearer.
- Asking what Hours export cost, or what the push used overnight, gives the same general credits answer. I want to know what the work it started by itself has used.
- If I remove two memory lines in a row, only the last one can be undone. Keep Undo for each.
- The same rule can be added twice, and Memory then counts it as two rules. Tell me I already have it.
- Escape does not leave an edit in Memory, although it closes the search and the phone menu.
- "Forget the rule about 20:00" does nothing and does not point me to Memory.
- "Let it through" is one of the choices Maya sees, but typed in the thread it is not read as an answer.
- The badges 1, 2 and 2 on Project chat, Overview and Questions count different things. A word on hover would explain them.
- On the phone, the long example text in the message, reply and rule boxes is cut off, and editing a long fact shows only its end in one line. A shorter example and a taller edit box would help.

2
