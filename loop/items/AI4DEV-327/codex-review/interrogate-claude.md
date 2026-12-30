# Integration review of the coordinator screens (Opus lane)

Head: de430d4. Boards were copied to a scratch folder and driven with Playwright from a server on port 4571. Scripts: `/tmp/int-opus-scratch/d/lib.js`, `a.js`, `b.js`. Run them with the boards served on 4571: `node a.js`, `node b.js`. The numbered sections cited below ("a.js 2") are in the raw output at the end.

## Findings: a reply acts against the user's words

### 1. A question or an approval typed in the review thread is taken as a change request
Command: `node a.js`, section 2 (`DeskReview.dc.html`); `node b.js`, "phone review question".
Output: "What does this change?", "Does this change the home page?", "Did you add tests?", "I approve, make it live" and "Approved. Put it live." each give "Understood. I will make that change, run the checks again and ask you to review once more." The Approve and merge button count goes from 1 to 0.
Required: AT-026.42 says the coordinator "never treats a question or an approval typed in a review thread as a change request". The thread must stay in review.

### 2. "Push must stay off" turns the push on
Command: `node a.js`, section 1; `node b.js`, "phone push must stay off" and "unasked push on".
Output: with the push paused, "Push must stay off" and "Push stays off" give "Push on" and "Push is on. Nothing else is unblocked right now". "Pushing is off for tonight", "Push back on scope creep" and "Start every pull request title with the item name" also turn it on. No confirm press is asked for.
Required: AT-026.32, "When the volunteer types that the push must stay off, Then it stays paused".

### 3. A start-nothing rule leaves the push on unless it is typed in one form
Command: `node a.js`, section 8; `node b.js`, "phone rule".
Output: editing a rule on the Memory page to "Never start a thread until I agree" leaves "Push on". So do "Rule: never start anything until I agree" and "Remember: never start anything until I agree" in chat, although the reply says "Saved as a rule in your words". The same sentence with no prefix pauses the push.
Required: AT-026.37, "a rule that says to start nothing until the volunteer agrees also pauses the push", for an edited or added rule.

### 4. A leftover answer strip restarts a stopped thread
Command: `node a.js`, section 6. Type "warn them" in chat, open the thread, Stop, Confirm stop, go back to chat, press Record this answer.
Output: the strip is still shown and the thread goes to "Working · 2 of 4 steps".
Required: AT-026.35 and the new REQ-026 text let only the volunteer start a stopped item again, from the dev board. Stopping must clear the strip, because it withdrew the question.

### 5. Restarting a thread reopens a question the volunteer already decided
Command: `node a.js`, section 7. Post the overlap question to Maya, type "warn them", confirm, Stop, start again from the dev board.
Output: "Maya's question is open again, so I wait for her answer". The Questions page lists it under both Waiting on Maya and Settled ("You decided ... Warn, then let the volunteer choose").
Required: AT-026.35 reopens only a question "its stop withdrew". The answer withdrew this one, so the thread must resume with the recorded answer.

## Findings: the boards do not do what the new tests say

### 6. The NGO is told about the suggestion while the coordinator says she was not
Command: `node a.js`, section 9.
Output: chat says "I have not told Maya; say "tell Maya" if you want her to know." The Reminder emails discussion, whose people are "Priya · Maya (NGO) · AI", gets "Priya added this to the PM board as a suggestion. It is not built yet."
Required: AT-026.39, "tells the NGO nothing until the volunteer asks".
The same run shows "Settled · 0" after Add to PM board, with the idea still under Waiting on you. AT-026.39 can be read as recording it under Settled on adding; the boards do so only after Accept or Dismiss. The test should say which.

### 7. A later, different answer is ignored unless it contains "change", "instead", "rather" or "actually"
Command: `node a.js`, section 5.
Output: after Warn is recorded, "block the second sign-up" in chat gives no strip and "I did nothing with that". In the thread it gives no strip and "Understood. I will do that in the current step", while the recorded answer stays Warn.
Required: AT-026.33, a different answer typed later is shown for confirmation, then the thread and Settled show it. The thread reply claims to act on an answer it never recorded.

### 8. Pausing from the header gives no answer and no warning for Reminder emails
Command: `node a.js`, sections 4 and 4b.
Output: the header press adds no coordinator message. Only Hours export gets the "keeps running and using credits" line. With Hours export stopped, Reminder emails is still "Working · 2 of 5 steps" and neither the chat nor the Memory page mentions running threads.
Required: AT-026.32, the coordinator answers that it starts nothing new, and a running thread "stays listed with a warning that it keeps using credits". The new REQ-026 text says "the coordinator says so".

### 9. Status answers contradict the boards
Command: `node a.js`, section 11.
Output for "How is the project going?": with the sign-up thread stopped, and again with it waiting on Maya, "the sign-up form is working". With pull request #12 sent back for a change, "the who is coming page is merged".
Required: AT-026.42, the answer "agrees with the boards, the thread pages and the progress page".

### 10. "What happened while I was away?" does not say what happened
Command: `node a.js`, section 11; `node b.js`, "ngo chat".
Output: both that question and "What did you do while I was away?" give the generic "Here is where things stand". The scripted away answer exists, but the question branch runs first. Maya gets "Thanks, Maya. I shared this with Priya."
Required: AT-026.42 names "what happened while they were away" as a question answered from the project's state.

### 11. Back on the credits page can loop on the credits page
Command: `node a.js`, section 3; control in `node b.js`, "back normal control"; "phone credits back".
Output: from Memory, press the Credits chip twice, then Back three times. The credits page stays open each time. One chip press and Back works. Desktop and phone both fail.
Required: AT-026.38, "Back returns to the page it came from".

### 12. Thread search matches old update text, not the update on the row
Command: `node a.js`, section 10.
Output: after the merge, the row reads "Merged. I moved the dev item to Done ...". Searching "moved the dev item" gives no match; searching the replaced text "ready with a preview" finds the row.
Required: AT-026.34, search "matches titles, updates and pull request numbers".

### 13. AT-026.31 asks for a thread link and labels the action card does not have
Command: `node a.js`, section 12. The label point below comes from reading the tests and the board code, not from a run.
Output: the Checked, Filed and Moved rows have 0 thread links. AT-026.31 requires each action to have "a link to its thread". The label list there also omits Resumed, which AT-026.33 itself requires, and Restarted, which the board code uses.
Required: the test and the boards agree. The test is probably the one to correct.

## Findings: conflicts with other requirements

### 14. Accept on the PM board bypasses the scope-addition rules
Commands: `node b.js`, "two active additions"; `grep -E 'AT-025\.(02|06|10)' .taskmaster/docs/acceptance/at-req-025.md`.
Output: three additions are accepted on the PM board, one after another, and each reply says "I file its build items ... and start the first one under your push." AT-025.10 says an acceptance "OUTSIDE the project thread" is "still out of scope". AT-025.06 allows one active addition discussion per project.
Required: AT-026.39 and the new REQ-026 sentence ("turns into work only when the volunteer accepts it") must keep REQ-025's in-thread acceptance, or REQ-025 must change with them. Neither happened. I ran the acceptance conflict; whether an open suggestion counts as an "active discussion" is a reading of AT-025.06.

### 15. The NGO screens show dev-tree work
Command: `node a.js`, section 15; `grep 'AT-026.02' .taskmaster/docs/acceptance/at-req-026.md`.
Output: NGO progress shows "3 parts: sign-up form, shift roles, shift swap" (dev items D-4, D-5, D-7), "1 part, being checked" and step counts. The discussion shows the dev item's title, status, step list ("Open a pull request") and agent log.
Required: AT-026.02 wants a sweep for dev-tree "item titles, hierarchy, relations, comments, status, and activity events" to find nothing, and REQ-026 says "dev-tree state never reaches an NGO surface". AT-026.40 and AT-026.41 require the opposite. The brief does ask for this card, so the older rule needs an explicit exception; the branch adds none.

### 16. The boards run one thread per dev item; REQ-026 runs one per requirement
Command: `node a.js`, section 14; `grep 'AT-026.29' .taskmaster/docs/acceptance/at-req-026.md`.
Output: R-1 has two threads, D-4 Shift sign-up form and D-5 Shift roles. `How.dc.html` says "Threads · one per dev board item".
Required: AT-026.29, "the dev item starts in its requirement's coordinator thread", and REQ-026, "Each requirement the coordinator pulls runs in its own coordinator thread". The thread is also the unit of attribution, so wiring cannot satisfy both.

### 17. AT-026.29 still requires the push to start an item that AT-026.35 says it must never restart
Command: `grep -E 'AT-026\.(29|35)' .taskmaster/docs/acceptance/at-req-026.md`.
Output: AT-026.29 starts any dev item "already unblocked" when the push is resumed, with no exception. AT-026.35 says "a stopped item is never restarted by the push". The REQ-026 acceptance checkbox also says "every unblocked PM requirement and dev item".
Required: the same exception in AT-026.29 and in the checkbox.

## Finding: missing test

### 18. The Overview page has no acceptance test
Commands: `node b.js`, "overview"; a grep of section G for "overview", which printed nothing.
Output: the volunteer's menu opens an Overview page with six groups (`overview-group`, `overview-open`) and its own badge. AT-026.31 to AT-026.42 never mention it. `review.md` decision 15 cites AT-026.34 for it, but that test covers only the Threads pane.
Required: every behaviour the boards show has a test.

## Checks that passed
- `bun run at:check 026`: 42 P0 in the file, 42 registered, in bijection.
- `bun run at:verify 026 --tier loop --expect`: matches the expected file, 42 declared red.
- `pwsh -File loop/assemble-pure.ps1 -Check`: CHECK OK, the assembly reproduces prd-mvp.md exactly.
- `pwsh -File loop/decomp/check-tree.ps1`: req-026 OK with 42 P0; 3 failures in total, and they are req-001, req-004 and req-007, the ones the brief says main already has.
- The PRD diff changes only the push paragraph. The pure-s3 and pure-s4 edits bring those files up to text that the PRD already had, so no earlier text was reverted there.
- No dollar amounts appear on the 7 boards I checked (a.js 16).
- The committed boards match `/mnt/project-files/coordinator-screens/boards`, apart from `support.js`.

Not a finding: `review.md` still has the placeholders VERSION, ROUNDS and COMPLETION. The ui-design skill fills them in after this review, so they must be replaced before the merge.

## Raw output

### node a.js
```

### 1 typed push-stays-off
before ▶
Push paused
Push must stay off => after ▶
Push on | inator (AI) Push is on. Nothing else is unblocked right now; I start the next item as soon as one is. Message the coordinator Send
before ▶
Push paused
Push stays off => after ▶
Push on | inator (AI) Push is on. Nothing else is unblocked right now; I start the next item as soon as one is. Message the coordinator Send
before ▶
Push paused
Push should stay paused => after ▶
Push paused | dinator (AI) Push paused. I will not start anything new until you say so. Running threads keep going. Message the coordinator Send
before ▶
Push paused
The push must stay off => after ▶
Push paused |  put it on the PM board as a suggestion. If it is a rule, start it with "always", "never" or "rule:". Message the coordinator Send
before ▶
Push paused
Keep the push off => after ▶
Push paused |  put it on the PM board as a suggestion. If it is a rule, start it with "always", "never" or "rule:". Message the coordinator Send

### 2 review thread question/approval
Does this change the home page? => Dev board D-8 · under PM requirement R-3 Coordinator sees who is coming Who is coming page Goal: The kitchen coordinator sees each | merge btn 0 | st #12 with a preview. 4 of 4 checks green. Ready for your review. Priya Does this change the home page? Thread (AI) Understood. I will make that change, run the checks again and ask you to review once more. The pull request is not merged. Reply in this thread Send Outputs Pull request #12: Who is coming page Preview of the page
What does this change? => Dev board D-8 · under PM requirement R-3 Coordinator sees who is coming Who is coming page Goal: The kitchen coordinator sees each | merge btn 0 | ull request #12 with a preview. 4 of 4 checks green. Ready for your review. Priya What does this change? Thread (AI) Understood. I will make that change, run the checks again and ask you to review once more. The pull request is not merged. Reply in this thread Send Outputs Pull request #12: Who is coming page Preview of the page
Did you add tests? => Dev board D-8 · under PM requirement R-3 Coordinator sees who is coming Who is coming page Goal: The kitchen coordinator sees each | merge btn 0 | ed pull request #12 with a preview. 4 of 4 checks green. Ready for your review. Priya Did you add tests? Thread (AI) Understood. I will make that change, run the checks again and ask you to review once more. The pull request is not merged. Reply in this thread Send Outputs Pull request #12: Who is coming page Preview of the page
I approve, make it live => Dev board D-8 · under PM requirement R-3 Coordinator sees who is coming Who is coming page Goal: The kitchen coordinator sees each | merge btn 0 | ll request #12 with a preview. 4 of 4 checks green. Ready for your review. Priya I approve, make it live Thread (AI) Understood. I will make that change, run the checks again and ask you to review once more. The pull request is not merged. Reply in this thread Send Outputs Pull request #12: Who is coming page Preview of the page
Approved. Put it live. => Dev board D-8 · under PM requirement R-3 Coordinator sees who is coming Who is coming page Goal: The kitchen coordinator sees each | merge btn 0 | ull request #12 with a preview. 4 of 4 checks green. Ready for your review. Priya Approved. Put it live. Thread (AI) Understood. I will make that change, run the checks again and ask you to review once more. The pull request is not merged. Reply in this thread Send Outputs Pull request #12: Who is coming page Preview of the page

### 3 credits back
after Back 1 credits page still open: 1 ← Back Project credits Credits: plenty left At this pace it 
after Back 2 credits page still open: 1 ← Back Project credits Credits: plenty left At this pace it 
after Back 3 credits page still open: 1 ← Back Project credits Credits: plenty left At this pace it 

### 4 header pause: answer + warning
push ▶
Push paused
Reminder thread status: Reminder emails
Working · 2 of 5 steps
mentions keeps running/using credits: false
tonight: Tonight, in this order Your coordinator ranked this from both boards: blockers first, then reviews, then the next item. Your push is paused: I start nothing without you. 1 Decide: overlapping shifts on the sign-up form Blocks D-4. I recommend a warning. Decide 2 Review the who is coming page Pull request #12 and a preview are ready. Waiting since yesterday 18:02. Review 3 Maya has not answered your roles question for 2 days It holds up D-5. A reminder goes from you, before 20:00 (your rule, in memory). Send reminder 4 Maya asked: Could the reminder also go by WhatsApp? In Reminder emails. It would be new work, and it may need a paid service. Add it to the PM board? Add to PM board Credits: plenty left. At this week’s pace it lasts about 3 more weeks.
push card head: What I did on your boards Push paused I read the PM board and the dev board after every merge, answer or new item, and at least every hour. I start every item whose blockers are done. Paused: I keep watching but start nothing. now Stopped You stopped Hours export. The push never restarts an item you stopped; start it again from 
memory mentions running: false

### 4b header pause with defaults: is Reminder emails warned
Tonight, in this order Your coordinator ranked this from both boards: blockers first, then reviews, then the next item. Your push is paused: I start nothing without you. 1 Decide: overlapping shifts on the sign-up form Blocks D-4. I recommend a warning. Decide 2 Review the who is coming page Pull request #12 and a preview are ready. Waiting since yesterday 18:02. Review 3 Maya has not answered your roles question for 2 days It holds up D-5. A reminder goes from you, before 20:00 (your rule, in memory). Send reminder 4 I started Hours export while you were away Pausing the push starts nothing new, but this thread keeps running and using credits. Stop it from its thread if you do not want it. Open 5 Maya asked: Could the reminder also go by WhatsApp? In Reminder emails. It would be new work, and it may need a paid service. Add it to the PM board? Add to PM board Credits: plenty left. At this week’s pace it lasts about 3 more weeks.
tail hen coordinator. Why: volunteers often sign up for back-to-back shifts by mistake, but some really do two roles. A warning keeps both cases working. Ask Maya (NGO) instead Message the coordinator Send

### 5 later different answer
block the second sign-up strip: 0 |  answer Priya block the second sign-up Coordinator (AI) I did nothing with that. If it is new work, start it with "add" and I will put it on the PM board as a suggestion. If it is a rule, start it with "always", "never" or "rule:". Message the coordinator Send
Block it strip: 0 | s", "never" or "rule:". Priya Block it Coordinator (AI) I did nothing with that. If it is new work, start it with "add" and I will put it on the PM board as a suggestion. If it is a rule, start it with "always", "never" or "rule:". Message the coordinator Send
in thread strip: 0  then let the volunteer choose, then move on to the pull request. Priya block the second sign-up Thread (AI) Understood. I will do that in the current step. Reply in this thread Send Outputs None yet.

### 6 stale strip after stop
status Dev board D-4 · under PM requirement R-1 Volunteers sign up for shifts Shift sign-up form 
strip I read that as your answer: "Warn, then let the volunteer choose". Record it? The thread then resumes and uses credits.
Record this answer
No, do nothing
nav now Shift sign-up form Working · 2 of 4 steps

### 7 restart reopens settled ask
decided: Dev board D-4 · under PM requirement R-1 Volunteers sign up for shifts Shift sig
after restart: Dev board D-4 · under PM requirement R-1 Volunteers sign up for shifts Shift sig | e question to Maya and build it your way. Priya Stopped this thread. Thread (AI) Restarted from your pull. Maya’s question is open again, so I wait for her answer before I spend credits. Reply in this thread Send Outputs None yet.
Questions Every open question in the project, for you and for Maya. A thread that waits on one spends nothing. Other threads go on meanwhile. Waiting on you · 1 From Maya · new work that may need a paid service Could the reminder also go by WhatsApp? Open thread: Reminder emails Discuss with the coordinator Add to PM board Waiting on Maya · 2 Asked 2 days ago · holds up choosing roles at sign-up When a volunteer signs up, do they pick a role (cook, driver, server), or does the coordinator assign it later? Open thread: Shift roles Discuss with the coordinator Send reminder Asked just now · holds up the shift sign-up form If a volunteer signs up for two shifts that overlap in time, should we stop them, warn them, or let it through? Open thread: Shift sign-up form Discuss with the coordinator Settled · 1 You decided Two shifts overlap for the same volunteer. What should the sign-up form do? Answer: Warn, then let the volunteer choose Open thread: Shift sign-up form Discuss with the coordinator

### 8 rule edited / rule: prefix pauses push
edited rule, push: ▶
Push on | rule shown: true
Rule: never start anything until I agree => push ▶
Push on |  I agree Coordinator (AI) Saved as a rule in your words. Every new thread brief and every turn of mine starts from it. 🧠 Message the coordinator Send
Remember: never start anything until I agree => push ▶
Push on |  I agree Coordinator (AI) Saved as a rule in your words. Every new thread brief and every turn of mine starts from it. 🧠 Message the coordinator Send
Never start anything until I agree => push ▶
Push paused |  I start nothing new until you resume the push. Threads that already run keep going; say "stop all" to pause them too. 🧠 Message the coordinator Send

### 9 idea to PM board
GROUP Waiting on you · 2 From the thread · today 06:40 · blocks the sign-up form Two shifts overlap for the same volunteer. What should the sign-up form do? Open thread: Shift sign-up form Discuss with the coordinator Decide Maya’s idea, on the PM board as S-1 · waits for your Accept or Dismiss Could the reminder also go by WhatsApp Open thread: Reminder emails Discuss with the coordinator Open PM board
GROUP Waiting on Maya · 1 Asked 2 days ago · holds up choosing roles at sign-up When a volunteer signs up, do they pick a role (cook, driver, server), or does the coordinator assign it later? Open thread: Shift roles Discuss with the coordinator Send reminder
GROUP Settled · 0 Nothing here.
coordinator: GO) instead Coordinator (AI) Added Maya’s idea to the PM board as suggestion S-1: Could the reminder also go by WhatsApp. It becomes work only when you accept it there. I have not told Maya; say "tell Maya" if you want her to know. Message the coordinator Send
people: Priya · Maya (NGO) · AI
thread tail:  scheduling the send 24 hours before each shift. Maya (NGO) Could the reminder also go by WhatsApp? Many of our volunteers do not read email. Thread (AI) Good point, Maya. Email is in the plan now. WhatsApp needs a paid messaging service, so I have asked Priya whether to add it as a new item. Thread (AI) Priya added this to the PM board as a suggestion. It is not built yet. Reply in this thread Send Outputs None yet.

### 10 search
row: ✓ Who is coming page now Merged. I moved the dev item to Done and checked the boards for what this unblocks. #12 2 outputs
moved the dev item -> rows  none: 1
ready with a preview -> rows ✓ Who is coming page now Merged. I moved the dev item to Done and checked the boards for what this unblocks. #12 2 outputs none: 0

### 11 status answers
t1 stopped: . Priya How is the project going? Coordinator (AI) Here is where things stand: the sign-up form is working, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send
t1 with Maya: m Priya How is the project going? Coordinator (AI) Here is where things stand: the sign-up form is working, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send
t3: Dev board D-8 · under PM requirement R-3 Coordinator sees who is coming Who is c
t3 being changed: d Priya How is the project going? Coordinator (AI) Here is where things stand: the sign-up form waits on your decision, reminder emails have finished 2 of 5 steps, and the who is coming page is merged. Message the coordinator Send
What happened while I was away? => (NGO) instead Priya What happened while I was away? Coordinator (AI) Here is where things stand: the sign-up form waits on your decision, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send
What did you do while I was away? => our review. Priya What did you do while I was away? Coordinator (AI) Here is where things stand: the sign-up form waits on your decision, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send
What waits on me? => page waits for your review. Priya What waits on me? Coordinator (AI) Here is where things stand: the sign-up form waits on your decision, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send
When will the sign-up form be ready? =>  review. Priya When will the sign-up form be ready? Coordinator (AI) Here is where things stand: the sign-up form waits on your decision, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send
What does pull request mean? => for your review. Priya What does pull request mean? Coordinator (AI) Here is where things stand: the sign-up form waits on your decision, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send
How far along is the project? => or your review. Priya How far along is the project? Coordinator (AI) Here is where things stand: the sign-up form waits on your decision, reminder emails have finished 2 of 5 steps, and the who is coming page waits for your review. Message the coordinator Send

### 12 push rows
19:02 Checked PM board: 5 requirements. Dev board: 7 items. 1 item is blocked, 1 waits on  | link: 0
06:40 Blocked D-4 paused on a product question: marked blocked on the dev board and asked  | link: 1
06:12 Started Nothing blocks D-9, so I started a thread for it. 💬 Hours export | link: 1
06:11 Filed You accepted R-5 Export hours yesterday. It had no build items, so I filed D-9 | link: 0
Dec 11 Moved D-2 Google sign-in merged: Done on the dev board. All of R-4 Sign in is done, | link: 0

### 13 never message rule vs post
f a volunteer signs up for two shifts that overlap in time, should we stop them, warn them, or let it through? Thread (AI) I will wait for Maya’s answer. It shows here and in Questions. Nothing is spent while I wait. Reply in this thread Send Outputs None yet.

### 14 threads per requirement
R-1 Volunteers sign up for shifts 3 dev items: sign-up form, shift roles, shift swap (not started) 3 of 11 steps · 27% Dev items: D-4, D-5, D-7
Shift sign-up Dev board D-4 · under PM requirement R-1 Volunteers sign up for shifts Shift sign-up form Goal: A volunteer picks open shifts and signs up in under a minute. ! 2 of 4 steps Waiting on you Invite Maya 
Shift roles Dev board D-5 · under PM requirement R-1 Volunteers sign up for shifts Shift roles Goal: Volunteers sign up for a role, not only a time. ! 1 of 4 steps Waiting on Maya Invite Maya (NGO) Pause Stop

### 15 NGO dev exposure
Project progress The parts of your app and how far along each one is. Your app so far 40% done being built waiting on an answer not started 10 of 25 steps done. 100% is the 5 things you asked for, split by Priya into 7 parts and 25 steps. It was set on Dec 10 and changes only when you add or remove something. 1 part done 3 parts being built 2 parts waiting 1 part not started Waiting on answers: 1 from you, 1 from Priya. Steps done each week 4 Dec 8 6 This week Faster than last week. 15 steps left. Requests not started · 0 Requests in progress · 4 Export hours for grant reports 1 part, being built 0 of 3 steps · 0% Volunteers sign up for shifts 3 parts: sign-up form, shift roles, shift swap (not started) 3 of 11 steps · 27% · waiting on your answer and on Priya Answer Priya’s question Reminders before a shift 1 part, being built 2 of 5 steps · 40% Open the discussion Coordinator sees who is coming 1 part, being checked 3 of 4 steps · 75% Requests done · 1 Sign in Verified and closed 2 of 2 steps · 100%
HOME Hi Maya Questions from Priya · 1 Asked by Priya 2 days ago · it holds up choosing roles at sign-up When a volunteer signs up, do they pick a role (cook, driver, server), or does the coordinator assign it later? They pick a role when they sign up The coordinator assigns roles later Both: they pick, and the coordinator can change it Priya's suggestion Something else Anything to add (optional) Ask the AI helper about this Send answer to Priya Priya invited you to a discussion: Reminder emails Open the discussion What changed this week Volunteers can sign in with Google. Done. The page that shows who is coming is ready for Priya to check. Reminder emails are being built. Work started on exporting volunteer hours for grant reports. Credits: plenty left, about 3 more weeks at this pace.
DISCUSSION Part of: Reminders before a shift Reminder emails Goal: Each volunteer gets an email 24 hours before a shift. 2 of 5 steps Being built Priya · Maya (NGO) · AI Reminder emails: progress ✓ Pick the email sender ✓ Write the email text › Schedule sends 24 hours ahead ○ Test with sample shifts ○ Open a pull request Brief from your coordinator · Dec 10 21:52 Goal: Each volunteer gets an email 24 hours before a shift. From: Priya asked the AI to build this. Limits: Uses the project credits. Stop and ask at any product question, merge or paid service. Priya invited you to this discussion. Write in your own words; the AI explains the technical parts. ← Project chat Thread (AI) · Dec 10 21:52 Started after Google sign-in merged. Read requirement R-2. Thread (AI) · Dec 11 22:10 ✓ Emails go through the platform sender, written in plain words. Thread (AI) · Today 05:30 ✓ Step 2 done: email text approved by the tests. Now scheduling the send 24 hours before each shift. Maya (NGO) Could the reminder also go by WhatsApp? Many of our volunteers do not read email. Thread (AI) Good point, Maya. Email is in the plan now. WhatsApp needs a paid messaging service, so I have asked Priya whether to add it as a new item. Reply in this thread Send Outputs None yet.

### 16 money text
DeskCredits dollar text: false
DeskThread dollar text: false
DeskReview dollar text: false
DeskBoards dollar text: false
PhoneCredits dollar text: false
PhoneThread dollar text: false
NgoProgress dollar text: false

### 17 NGO answers then progress
Your app so far 40% done being built waiting on an answer not started 10 of 25 steps done. 100% is the 5 things you asked for, split by Priya into 7 parts and 25 steps. It was set on Dec 10 and changes only when you add or remove something. 1 part done 3 parts being built 2 parts waiting 1 part not started Waiting on answers: 0 from you, 1 from Priya. Steps done each week 4 Dec 8 6 This week Faster than last week. 15 steps left.
Volunteers sign up for shifts 3 parts: sign-up form, shift roles, shift swap (not started) 3 of 11 steps · 27% · your answer is with Priya
```
### node b.js
```

### phone push must stay off
▶
On ) Push is on. Nothing else is unblocked right now; I start the next item as soon as one is. Message the coordinator Send

### phone review question
merge before 1
merge after 0  will make that change, run the checks again and ask you to review once more. The pull request is not merged. Reply in this thread Send Outputs Pull request #12: Who is coming page Preview of the page

### phone credits back
still credits 1

### phone rule
▶
On

### unasked push on
Start every pull request title with the item name => ▶
Push on |  title with the item name Coordinator (AI) Push is on and I resumed nothing else, because no thread was paused. Message the coordinator Send
Push back on scope creep => ▶
Push on |  creep Coordinator (AI) Push is on. I start every unblocked item while project credits last and tell you after. Message the coordinator Send
Pushing is off for tonight => ▶
Push on | ight Coordinator (AI) Push is on. Nothing else is unblocked right now; I start the next item as soon as one is. Message the coordinator Send

### ngo chat
What waits on me? => ay before? That is what our paper rota does now. AI helper Yes. The reminder emails Priya is building go out 24 hours before each shift. Maya (NGO) What waits on me? AI helper Thanks, Maya. I shared this with Priya. If it changes what we build, she decides with you here. Message the coordinator Send
What is waiting on me? => ) What is waiting on me? AI helper Yes, one question waits for you: When a volunteer signs up, do they pick a role (cook, driver, server), or does the coordinator assign it later? It holds up choosing roles at sign-up. Open Questions and updates in the menu to answer it. Message the coordinator Send
What happened while I was away? => e coordinator assign it later? It holds up choosing roles at sign-up. Open Questions and updates in the menu to answer it. Maya (NGO) What happened while I was away? AI helper Thanks, Maya. I shared this with Priya. If it changes what we build, she decides with you here. Message the coordinator Send
What does merge mean? => red this with Priya. If it changes what we build, she decides with you here. Maya (NGO) What does merge mean? AI helper A pull request is finished work that Priya checks before it goes into your app. Merge means she approved it. You do not need to do anything for either. Message the coordinator Send
How far along are we? => e it goes into your app. Merge means she approved it. You do not need to do anything for either. Maya (NGO) How far along are we? AI helper We are 40% done: 10 of the 25 steps. 100% means the 5 things you asked for are built and checked. Project progress shows each part. Message the coordinator Send
When will the roles part be ready? =>  When will the roles part be ready? AI helper The shift sign-up form waits on a decision Priya makes about overlapping shifts, and on your answer about roles. At this pace the 15 steps left take about 3 weeks. Priya gives you a date once both are settled; I asked her to. Message the coordinator Send
What used the credits? => e both are settled; I asked her to. Maya (NGO) What used the credits? AI helper Credits are green: plenty left. At this pace it lasts about 3 more weeks. The planning chats with you and the who is coming page used the most so far. You get a heads-up when it turns yellow. Message the coordinator Send

### two active additions
S-1 Could the reminder also go by WhatsApp Accepted by Priya. Your coordinator files its build items on the dev board at the next board check. || S-2 Add a photo gallery Accepted by Priya. Your coordinator files its build items on the dev board at the next board check. || S-3 Add a donations page Accepted by Priya. Your coordinator files its build items on the dev board at the next board check.
d S-1 Could the reminder also go by WhatsApp. I file its build items on the dev board at the next board check and start the first one under your push. Coordinator (AI) You accepted S-2 Add a photo gallery. I file its build items on the dev board at the next board check and start the first one under your push. Coordinator (AI) You accepted S-3 Add a donations page. I file its build items on the dev board at the next board check and start the first one under your push. Message the coordinator Send

### back normal control
credits open 0 What your coordinator remembers Every ne

### overview
Overview Every thread in this project, by who it waits on. Waiting on you · 1 Shift sign-up form A decision Waiting on Maya · 1 Shift roles Asked 2 days ago Working · 2 Reminder emails 2 of 5 steps Hours export 0 of 3 steps Paused · 0 Nothing here. Ready for review · 1 Who is coming page Pull request ready Done or stopped · 1 Google sign-in Merged
```
