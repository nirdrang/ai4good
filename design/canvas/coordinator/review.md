# Coordinator screens: review record

Requirement: REQ-026 (platform task management), the push of decision d119, with the work-state names of the cadence item. Screen: the project coordinator, the project's AI agent, as the volunteer sees it on desktop and phone and as the NGO sees it on a phone.
Canvas: https://claude.ai/artifact/MMzfyMadS3XcJAnhoyE9m4, version 1798526269-233a.
Copy for screen build: `design/canvas/coordinator/project/` (all boards and `canvas.json`). The canvas player (`support.js`) is not committed.

## How this design was made

The coordinator started this item on 2026-12-26 under the founder's standing rule of that day: "From now on, merge every PR that is green, reviewed and has no open question, without asking me." The starting point was the founder's private mock (https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN) and the rulings copied into the item: a Claude Projects layout with the project chat as home, a push pill and a "What I did on your boards" card, credits as a bar only, memory with a brain mark and a Memory page, a Questions panel, the NGO's "Your app so far" card, and walkthrough videos. The lead made every other call; persona lanes played the volunteer and the NGO until every lane reported that all works.

## Boards

- `Main.dc.html` (desktop, 1280 by 900) and `Phone.dc.html` (390 by 844) hold the whole screen. Props: `viewer` (`dev` or `ngo`), `start` (the page it opens on) and `tid` (the thread a thread page shows).
- Desktop wrappers: `Main` (project chat), `DeskThreads`, `DeskThread` (a thread waiting on the volunteer), `DeskReview` (a thread ready for review), `DeskBoards` (dev board), `DeskPm` (PM board), `DeskQuestions`, `DeskMemory`, `DeskCredits`.
- Phone wrappers for the volunteer: `Phone`, `PhoneThreads`, `PhoneThread`, `PhoneQuestions`, `PhoneMemory`, `PhoneCredits`.
- Phone wrappers for the NGO: `NgoHome` (questions and updates), `NgoChat`, `NgoProgress`.
- `How.dc.html`: a note board that says how the boards connect.

Sample: Harbor Community Kitchen's volunteer shift scheduling app. Priya Raman (volunteer developer, Toronto) runs the push; Maya Okafor answers for the kitchen. Six threads: shift sign-up form (paused on a product question), reminder emails, who is coming (pull request #12 ready for review), shift roles (waiting on Maya), Google sign-in (merged), and Hours export (started by the push).

## What the screen does

1. Project chat is home. A catch-up message and the "What I did on your boards" card list each board action since the last visit, with time, label and thread link. "Tonight" ranks what waits on the volunteer.
2. The push pill in the header, the chat card, the Memory page and typed chat all pause and resume the push. Pausing warns that running threads keep using credits; "stop all" pauses the push and every running thread.
3. A paused product question is answered on the decision card, in the thread, or by typing. A typed answer is shown back first and recorded only after a confirm press.
4. The Threads pane groups threads by state, folds each group, and searches titles, updates and pull request numbers.
5. The thread page pins step badges that jump to their step; Stop and Approve and merge need a confirm press and offer Cancel. A stopped item is never restarted by the push; starting it from the dev board reopens its withdrawn question.
6. "Ask Maya instead" drafts a plain question with its choices. Memory rules (for example "Never message Maya after 20:00") hold posts and reminders until morning; the earliest cutoff wins.
7. Memory: dated facts, rules in the volunteer's words, open asks, and how much to do without asking. Edit, add and remove work at once; an empty edit cannot be saved.
8. Credits: one project-wide bar in green, yellow or red with words, the time left at this pace, and "What used the credits". No money amounts.
9. Questions: waiting on you, waiting on Maya, Settled. NGO ideas become PM board suggestions that turn into work only through Accept, which is recorded in the discussion.
10. The NGO phone: a menu badge with the count of open questions, each question with who asked, since when, what it holds up and Priya's suggestion; discussions the NGO was invited to; "What changed this week"; a chat with the coordinator; and "Your app so far" with a fixed 100%.

## Design decisions

Each row: the decision, why, the evidence, the result. PRD marks a decision that changes the requirement (decision d124).

| # | Decision | Why | Evidence | Result |
| --- | --- | --- | --- | --- |
| 1 | Keep the look of the founder's mock: Claude Projects layout, chat as home, Project chat or Threads switch. | Founder ruling in the item. | Item text. | Boards. |
| 2 | One component per size with `viewer`, `start` and `tid` props; one wrapper board per page. | One logic for every board, so a fix reaches every page. | Rounds 1 to 3 found the same defect on several boards before the merge into one component. | Boards. |
| 3 | No viewer switch on the boards and no NGO desktop. | The NGO uses a phone in the item's rulings; a switch let a persona see the other side's data. | Round 1 (Claude, Codex). | Boards. |
| 4 | Credits are project-wide; no per-thread budget or amount. | Founder ruling: a bar only, no amounts. | Item text. | Boards, AT-026.38. PRD. |
| 5 | Pausing the push leaves running threads running and says so; "stop all" pauses them too. | The volunteer's worry is spend she did not approve. | Rounds 2 to 6 (all lanes). | Boards, AT-026.32. PRD. |
| 6 | Stop and merge need a confirm press with Cancel; the push never restarts a stopped item; the board log keeps the stop and the restart. | Irreversible-looking actions need a second press; the log is the volunteer's audit. | Rounds 4, 7 and 10. | Boards, AT-026.35. PRD. |
| 7 | A typed answer is never recorded on the coordinator's reading alone: a strip above the message box shows the option it read, with Record this answer and No, do nothing. The same strip shows a question to Maya before it is posted. | Rounds 5, 6, 9, 11 and 13 each found a new sentence that the scripted reply misread. The shared cause was acting on a guess, not the wording of one reply. A real model guesses too. | round-13-codex-vol defects 1 and 4; round-13-claude-vol. | Boards, AT-026.33, AT-026.36. |
| 8 | Memory rules govern replies: the earliest cutoff to Maya wins, "never remind" stops reminders until an exception, a rule typed as "Remember: never …" is saved as a rule, and a rule to start nothing until the volunteer agrees also pauses the push. | The rules are the volunteer's control over the AI. | Rounds 7, 9, 10 and 13. | Boards, AT-026.36, AT-026.37. |
| 9 | Answering a question resumes the thread unless the volunteer paused it by hand. | A manual pause is the volunteer's word. | Round 6 (Claude). | Boards, AT-026.33. |
| 10 | NGO ideas become PM board suggestions with Accept and Dismiss; the NGO is told only when the volunteer asks. Under a rule against messages to her, the first press of Accept does nothing and says why, and a second press makes one exception. | The NGO cannot start paid work; d119 lets only the volunteer push. REQ-025 needs the acceptance in the NGO's discussion, so it cannot be kept in the volunteer's private chat. | Round 3 (Codex); interrogate-agy finding 3. | Boards, AT-026.39. PRD. |
| 11 | The NGO's progress card counts parts as done, being built, waiting and not started against a fixed 100%; "answered" counts as waiting; each part says whose answer it waits on; the board columns say "Not started yet" and "Being built or waiting on an answer". | A zero "To do" read as "nothing for me" (round 10, Codex); the cadence item's states. | Rounds 5 and 10. | Boards, AT-026.41. |
| 12 | The NGO's chat topic chip: asking about a question opens chat with the topic shown above the message box; the NGO's note stays only on the answer; an unsent chat message stays in the box; answering clears the topic. | Round 9 (Codex): the note moved into chat and was lost from the answer; round 11 (Codex): a copied note went to Priya twice and an unsent message was lost. | round-9 and round-11 codex-ngo. | Boards, AT-026.40. |
| 13 | PM board cards name their dev items and open the dev board. | Round 9 (Codex): the cards did nothing. | round-9-codex-vol. | Boards, AT-026.34. |
| 14 | Step badges jump to their step; the current step jumps to the open question or to Approve and merge. | Rounds 7 and 10. | round-10-claude-vol. | Boards, AT-026.35. |
| 15 | Overview and Threads group a thread by who owes its open question, even when the volunteer paused it; the PM board says stopped or paused when its thread is. | The menu badge and the page disagreed, and the board the NGO reads said "being built" for stopped work. | round-13-claude-vol, round-13-codex-vol. | Boards, AT-026.34. |
| 16 | "fuel" is "credit" everywhere, with no icon. | Change order 021. | design/change-orders/021-fuel-is-called-credit.md. | Boards. |
| 17 | One thread per dev board item. Threads of one requirement share its binding. | The founder's mock says "Threads · one per dev board item", and its boards show two threads under R-1; the older text said one thread per requirement. | interrogate-claude finding 16. | Boards, AT-026.29. PRD. |
| 18 | The NGO sees parts and steps done, recorded on the PM-tree item, and a thread it was invited into, in plain words. Dev item ids, relations, comments and agent logs stay hidden. | The founder's "Your app so far" card needs the counts; the older rule showed the NGO nothing from the build. | Item text; interrogate-claude finding 15, interrogate-codex finding 3. | Boards, AT-026.02, AT-026.40, AT-026.41. PRD. |
| 19 | The board log only grows: every pause, answer, stop, restart and merge adds an entry. | It is the volunteer's audit of the AI; an entry that disappears cannot be trusted. | round-14-claude-vol defect 3. | Boards, AT-026.31. |
| 20 | Only a message that is wholly a resume command turns the push on or resumes threads. Any other sentence about the push leaves it off or pauses it. | A misread sentence must never start spending. | interrogate-codex finding 1, interrogate-claude finding 2. | Boards, AT-026.32. |
| 21 | In the pilot the credits page says that ai4good gives the credits. | Decision d117. | interrogate-codex finding 9. | Boards, AT-026.38. |
| 22 | A decision does not tick its step; the step is done when the work is built. | The step turned green before anything was built. | round-14-claude-vol hint. | Boards. |
| 23 | "Stop all" also holds threads that wait for an answer, and the chat card has one button to pause or resume the running threads. | An answer given during a full pause restarted spending. | round-15-codex-vol. | Boards, AT-026.32. |
| 24 | The NGO can change a sent answer until the volunteer uses it, or keep the old one. The old answer stands until the new one is sent; a cancelled change leaves nothing behind. | Gemini and Claude asked for it in rounds 13 to 15, and the chat gave no way to correct a mistake. | round-13-agy-ngo, round-15-claude-ngo, round-18-codex-ngo. | Boards, AT-026.40. |
| 25 | A line removed from Memory has Undo until the volunteer leaves the page. | Claude and Codex, rounds 13 to 15. | round-15-codex-vol. | Boards, AT-026.37. |
| 26 | From round 16 the personas are told that typed replies are samples: a reply that misses the question is a hint, and a reply that acts unasked or says something untrue is a defect. | A scripted reply cannot answer every sentence, so each round found new sentences. The coded screen uses a real model, and its answers are tested there under AT-026.42. | Rounds 5 to 15. | Persona prompts. |
| 27 | A typed command that names a later time ("stop the push at 22:00", "remind Maya tomorrow"), or that is only a thought ("I might stop all"), changes nothing and says so. The same holds for a condition ("remind Maya only if I approve first"). | The scripted chat dropped the time and acted at once. Acting early under the volunteer's name is the defect. Scheduling is not in the requirement. | round-20-claude-vol, round-20-codex-vol, round-26-codex-vol. | Boards, AT-026.42. |
| 28 | A typed message acts only when it is one plain command for its own place. When the coordinator has to interpret it as new work, a pause, or a change to the work, it shows what it read and asks first, as decision 7 does for answers. Two instructions in one message change nothing, and a thread's box refuses the push, the boards and Memory and points to Project chat. | "Keep pushing but do not merge" paused the push, and "add whatsapp to the pm board" started a change on a finished pull request. Each round found new sentences of this kind, so the fix is the confirm step and not one more pattern. | round-21-claude-vol; a sweep of 107 messages on both message boxes. | Boards, AT-026.42. |
| 29 | The push pill says "Paused · 2 running" while threads still run. | Every Codex volunteer review from round 18 said that "Paused" alone looks like no spending. | round-18 to round-24 codex-vol hints. | Boards, AT-026.32. |
| 30 | The NGO's credits page shows use per requirement; the volunteer's page shows it per piece of work. | REQ-034 and AT-034.13 allow the NGO nothing finer than a requirement. | interrogate-agy finding 2. | Boards, AT-026.38. PRD. |
| 31 | The bar is yellow at 20%, when the NGO is warned, and red at 5%, when the volunteer is warned. Work stops at zero. | Decision d67; the boards said that work stops when credits are "almost empty". | interrogate-agy finding 4. | Boards, AT-026.38. |
| 32 | A "never remind" rule stops reminders only. A rule against messages stops every message to the NGO. | One pattern read both rules as the wider one and blocked invitations. | interrogate-agy finding 5. | Boards, AT-026.36, AT-026.37. |
| 33 | A thread that is ready for review can be stopped when the volunteer asks in words; it has no Stop button at rest. | The reply told her to press a button that was not there. | interrogate-agy finding 1. | Boards, AT-026.35. |
| 34 | A confirm strip goes away when what it asks no longer applies. A changed answer on a paused thread says that the thread stays paused. | The strip promised work on a paused thread. | interrogate-agy finding 6. | Boards, AT-026.33, AT-026.42. |
| 35 | The NGO's coordinator pages add no third consumer of the PM projection. Progress shows the status panel's data, and the chat answers as the project assistant does. | REQ-026 allows exactly two consumers. | interrogate-agy finding 9. | AT-026.03. PRD. |
| 36 | When the coordinator saves a rule about starting work or spending credits and cannot tell whether the rule holds back current work, it says so and offers to pause the push. | Rounds 27, 28, 31 and 32 each found a rule in new words that was saved and then not followed. The shared cause was a promise to follow every rule. | round-27, 28, 31 and 32 claude-vol. | Boards, AT-026.37. |
| 37 | A typed limit on spending changes nothing and says that no limit can be set from the chat. | "Do not spend too much" paused everything. The founder ruled a bar only, with no amounts. | round-30-claude-vol. | Boards, AT-026.42. |
| 38 | A one-use exception to a rule ends when the volunteer does anything else. | An exception left open let a later press break the rule. | round-35-codex-vol. | Boards, AT-026.36. |
| 39 | Message boxes take several lines: Shift+Enter adds a line and Enter sends. | A one-line box dropped the line break. | round-36-codex-vol. | Boards. |

### Hints and findings declined

| Hint or finding | Lanes | Why declined |
| --- | --- | --- |
| Pull request, preview and merged-PR links show a notice | Codex (every round) | The canvas has no GitHub. The coded screen links out to the real pull request and preview. |
| Browser Back leaves the app | Claude, Codex (NGO) | Separate boards share no address history. Screen build uses routes, so Back works there. |
| Exact credit numbers, per-thread amounts, a spending limit | Codex (every round) | Founder ruling: a bar only, no amounts, project-wide. |
| Bottom tabs for the NGO | agy, Claude | Three pages and a badge on the menu; tabs would take a fifth of the phone height. |
| One name for the AI on both sides | Claude | The volunteer works with a coordinator; the NGO gets an AI helper. On the NGO's pages the words are now the same everywhere, because the kitchen has a shift coordinator of its own. |
| Confirm before Invite Maya | Codex | Inviting is reversible and costs nothing. |
| Badge meanings, Overview vs Threads, "On" pill label, legend spacing, "pull" wording | Claude, Codex | Copy and spacing polish for screen build. |
| Credits rows open their thread; estimated weeks beside the bar | Claude, Codex (round 14) | The page answers what used the credits; links are polish for screen build. |
| Small link heights, one-line edit boxes, step names cut on a phone, topic label cleared after one message | Claude, Codex | Layout and keyboard polish for screen build, where the real components set these. |
| The conversation above the brief on the NGO's phone; a progress figure on the NGO's home | Claude, Codex, Gemini | The menu and the progress page give it in one tap; screen build can reorder without a contract change. |
| Withdraw a posted question, a rule for one evening only, pause until morning, an answer that names both an option and Maya | Claude (rounds 24, 25) | These are new behaviors that the requirement does not name. The chat asks before it acts on these sentences, so nothing happens unasked. |
| Decisions and checks nearer the top on a phone, one count for all that needs the volunteer, names of running threads on Credits | Codex, Claude (rounds 18 to 25) | Order and copy polish. Screen build can move these without a contract change. |
| Request changes button beside Approve and merge; a disabled Start with its reason; names of the kinds of badge | Gemini, Claude, Codex (rounds 25 to 27) | Typing the change in the thread does it, the card says what blocks it, and the rest is copy polish for screen build. |
| Back from a discussion returns to the page it was opened from; the discussion opens at the newest message | Gemini, Claude, Codex (NGO) | Routes in screen build give both without a contract change. |
| Threads, credits rows, open asks and dev item links that open or highlight their target; an open search field; a shorter paused label | Gemini, Claude (round 37) | Links and layout polish for screen build. |
| Pause all work beside the push pill, the cost on the decision buttons, one "Needs me" list for decisions and reviews | Codex, Claude (rounds 39 to 42) | The board offers a full pause one press later, and typing "stop all" does it at once. Screen build can place the button beside the pill without a contract change. |
| Sample replies that miss a question, such as "pause for the evening" or "forget the rule" | Gemini, Claude (round 37) | The reply says that nothing changed. The coded screen uses a real model, tested under AT-026.42. |
| Preview what a rule changes before it is saved | Codex | The reply and the Memory page say at once what the rule changed, and Edit or Remove changes it back. |

## Persona reviews

Each lane drove the boards in headless Chromium at the board sizes. The same prompts ran on Codex GPT-6.2 Sol (xhigh), Claude Opus (medium) and Gemini 4 Neon (high). Personas: Priya Raman, a volunteer developer who worries that the AI spends credits unasked, and Maya Okafor at the kitchen, on a phone between shifts. Reports: `loop/items/AI4DEV-327/codex-review/`. A dash is a lane that did not run that round. The numbers are the interactions that do not work, in the order Codex, Claude, Gemini.

| Round | Volunteer | NGO | Changed after |
| --- | --- | --- | --- |
| 1 | 9, 7, – | 6, 6, – | One component per size; no viewer switch; no NGO desktop |
| 2 | 9, 3, – | 4, 2, – | Spend warning when the push pauses |
| 3 | 9, 2, – | 3, 5, – | NGO ideas become suggestions with Accept and Dismiss |
| 4 | 8, 5, – | 2, 4, – | Stop needs a confirm press; credits page Back |
| 5 | 8, 3, – | 1, 3, – | Typed answers that rule an option out ask again |
| 6 | 7, 4, – | 2, 2, – | A thread paused by hand stays paused after an answer |
| 7 | 6, 5, – | 1, 2, – | Step badges jump to their step; Memory rules hold messages |
| 8 | 9, 0, – | 3, 0, – | Chat topic, search and board fixes |
| 9 | 7, –, – | 1, –, – | PM cards open their dev items; NGO note stays on the answer |
| 10 | 8, 4, – | 1, 1, – | Progress words; restart keeps the stop in the log |
| 11 | 5, 4, – | 4, 0, – | Unsent chat text kept; NGO chat topic without a copied note |
| 12 | 6, –, – | 1, –, – | Reply and state mismatches |
| 13 | 9, 5, – | 1, 0, 0 | Confirm strip for typed answers; paused threads grouped by who owes the answer |
| 14 | 4, 3, – | 1, 2, – | Log only grows; status answers from the state; plain words for the NGO |
| 15 | 2, 8, – | 1, 2, – | Pause or resume running threads in one press; Change my answer; Undo in Memory |
| 16 | 3, 1, – | 0, 0, – | Rules against messages also cover the acceptance note; restart line in the chat |
| 17 | 1, 1, – | 0, 0, – | "Tell Maya" follows the rule; a "never merge" rule is saved |
| 18 | 3, 1, – | 4, –, – | A change to a sent answer counts only when it is sent; "show me" and "list" never add work to a board; a "not before" hour in Memory moves the send time |
| 19 | 4, 2, – | 1, 0, – | "Add it" adds the idea under discussion; a thread that is not running cannot be paused; "do not resume" changes nothing; Memory and the board log say what is true after a stop. The Codex NGO finding (chat says an answer is still owed after it was sent) did not reproduce in eight scripted tries, by the reported steps on both start boards |
| 20 | 4, 3, – | –, –, – | A typed command with a later time, or a thought such as "I might stop all", changes nothing |
| 21 | 0, 2, – | –, –, – | The coordinator asks before it acts on a message it had to interpret |
| 22 | 1, 2, – | –, –, – | Replies about Maya's answer and reminder follow a withdrawn question |
| 23 | –, 2, – | –, –, – | A merge request for a thread without a pull request says so; "stop" in any wording opens the confirm step; "What is blocked?" names paused threads |
| 24 | 0, 2, – | 0, 0, – | A note typed in a working thread is confirmed first, and a paid service is never added from a thread; the paused pill counts the threads that still run |
| 25 | –, 0, 0 | –, –, 0 | No change |
| 26 | 1, 2, – | 0, 0, – | The Gemini findings of the adversarial review (decisions 30 to 35); an hour in a rule can also say when messages may go |
| 27 | 2, 1, – | –, –, – | Rules about starting work also hold the push; a conditional command asks first |
| 28 | 4, 2, – | –, –, – | A reminder about another question names that question; replies after a merge say that it is merged |
| 29 | 0, 2, – | 0, –, – | A restarted thread keeps its paused state |
| 30 | –, 1, – | –, 3, – | A typed curly apostrophe reads as a straight one (one cause for the three NGO findings); a spending limit changes nothing |
| 31 | –, 1, – | –, 0, – | The coordinator says when it cannot apply a rule (decision 36) |
| 32 | 0, 2, – | –, –, – | A long link wraps; a rule on accepting work differs from a rule on starting it |
| 33 | –, 1, – | –, –, – | A held reminder says that it is held |
| 34 | –, 1, – | –, –, – | Saving an unchanged Memory line changes nothing |
| 35 | 3, 2, – | 0, 0, – | One-use exceptions end with the next action (decision 38); board list wording |
| 36 | 3, 0, – | –, –, – | Message boxes take several lines (decision 39); an open Memory edit survives a remove; the log shows each resume |
| 37 | 0, 0, 0 | 1, 0, – | Codex tapped an answer in the first 40 milliseconds after a page change, before the page returned to its top, and the tap missed. A page now opens at its top at once |
| 38 | –, –, – | 1, –, – | Send stays beside the message box when a message wraps |
| 39 | 3, 0, – | 0, 0, 0 | "Do not save this as a rule" saves nothing; the account of messages to Maya names the ones the volunteer asked for; an unsaved Memory edit is kept when another edit opens |
| 40 | 3, 0, 0 | –, –, – | Quiet hours written as "7 pm" hold like "19:00"; the reply to "stop all" says where paused threads are listed. The third Codex finding (an unsent message lost) did not reproduce: its session log shows that the tap missed the message box, so no text was typed |
| 41 | 1, –, – | –, –, – | An accepted idea names the hour at which its build items reach the dev board, so a merge before that hour does not look like a missed check |
| 42 | 0, –, – | –, –, – | No change. Every lane has now ended with all works |

## Completion

The screen is complete in both sizes (lead's call, 2026-12-29). The volunteer's pages were reviewed on desktop and phone in every round. The NGO's pages are phone only, by decision 3. Screen build takes the boards as they are.

The chat replies on the boards are written samples. Screen build and screen wiring use a real model, and AT-026.42 checks its answers there.

## PRD and contract changes

Decision d124 (`loop/state/decisions.jsonl`), for design decisions 4, 5, 6, 10, 17, 18, 30 and 35. REQ-026 changes in `loop/out/pure-s5-req-021-026.md`, assembled into `.taskmaster/docs/prd-mvp.md` and `requirements/req-026.md`. Row 29 of `design/ui-ux-instructions.md` names the design. Acceptance tests AT-026.31 to AT-026.42 are new and pending in `tests/at/suites/req-026/`; AT-026.02, AT-026.03 and AT-026.29 are amended. The manifest gains D7 Coordinator screens, and its screen wiring leaf lists the new ids. Two lines that existed only in the assembled PRD were copied back into their pure sections, so the assembly no longer reverts them.

## Known gaps

- AT-034.13 bars any figure tied to a dev item, and the volunteer's credits page shows use per piece of work. Screen wiring needs that requirement to allow it for the volunteer, or the page groups by requirement as the NGO's does.
- The NGO's credits sample has no line for exploration, onboarding or unattributed use, which REQ-034 also lists.
- The boards use sample replies. Pull request and preview links show a notice.
