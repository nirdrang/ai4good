# Coordinator screens: review record

Requirement: REQ-026 (platform task management), the push of decision d119, with the work-state names of the cadence item. Screen: the project coordinator, the project's AI agent, as the volunteer sees it on desktop and phone and as the NGO sees it on a phone.
Canvas: https://claude.ai/artifact/MMzfyMadS3XcJAnhoyE9m4, version VERSION.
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
9. Questions: waiting on you, waiting on Maya, Settled. NGO ideas become PM board suggestions that turn into work only through Accept.
10. The NGO phone: a menu badge with the count of open questions, each question with who asked, since when, what it holds up and Priya's suggestion; discussions the NGO was invited to; "What changed this week"; a chat with the coordinator; and "Your app so far" with a fixed 100%.

## Design decisions

Each row: the decision, why, the evidence, the result. PRD marks a decision that changes the requirement (decision d121).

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
| 10 | NGO ideas become PM board suggestions with Accept and Dismiss; the NGO is told only when the volunteer asks. | The NGO cannot start paid work; d119 lets only the volunteer push. | Round 3 (Codex). | Boards, AT-026.39. PRD. |
| 11 | The NGO's progress card counts parts as done, being built, waiting and not started against a fixed 100%; "answered" counts as waiting; each part says whose answer it waits on; the board columns say "Not started yet" and "Being built or waiting on an answer". | A zero "To do" read as "nothing for me" (round 10, Codex); the cadence item's states. | Rounds 5 and 10. | Boards, AT-026.41. |
| 12 | The NGO's chat topic chip: asking about a question opens chat with the topic shown above the message box; the NGO's note stays only on the answer; an unsent chat message stays in the box; answering clears the topic. | Round 9 (Codex): the note moved into chat and was lost from the answer; round 11 (Codex): a copied note went to Priya twice and an unsent message was lost. | round-9 and round-11 codex-ngo. | Boards, AT-026.40. |
| 13 | PM board cards name their dev items and open the dev board. | Round 9 (Codex): the cards did nothing. | round-9-codex-vol. | Boards. |
| 14 | Step badges jump to their step; the current step jumps to the open question or to Approve and merge. | Rounds 7 and 10. | round-10-claude-vol. | Boards, AT-026.35. |
| 15 | Overview and Threads group a thread by who owes its open question, even when the volunteer paused it; the PM board says stopped or paused when its thread is. | The menu badge and the page disagreed, and the board the NGO reads said "being built" for stopped work. | round-13-claude-vol, round-13-codex-vol. | Boards, AT-026.34. |
| 16 | "fuel" is "credit" everywhere, with no icon. | Change order 021. | design/change-orders/021-fuel-is-called-credit.md. | Boards. |

### Hints and findings declined

| Hint or finding | Lanes | Why declined |
| --- | --- | --- |
| Pull request, preview and merged-PR links show a notice | Codex (every round) | The canvas has no GitHub. The coded screen links out to the real pull request and preview. |
| Browser Back leaves the app | Claude, Codex (NGO) | Separate boards share no address history. Screen build uses routes, so Back works there. |
| Exact credit numbers, per-thread amounts, a spending limit | Codex (every round) | Founder ruling: a bar only, no amounts, project-wide. |
| "Change my answer" for the NGO | Claude | The answer goes to Priya at once; the NGO can say more in the discussion or chat. |
| Bottom tabs for the NGO | agy, Claude | Three pages and a badge on the menu; tabs would take a fifth of the phone height. |
| One name for the AI on both sides | Claude | The volunteer works with a coordinator; the NGO gets an AI helper. On the NGO's pages the words are now the same everywhere, because the kitchen has a shift coordinator of its own. |
| Undo for Remove in Memory | Claude | A removed line never comes back by design; the volunteer can add it again. |
| Confirm before Invite Maya | Codex | Inviting is reversible and costs nothing. |
| Badge meanings, Overview vs Threads, "On" pill label, legend spacing, "pull" wording | Claude, Codex | Copy and spacing polish for screen build. |
| Accept warns for paid services | Codex | The rule "ask before paid services" in Memory covers it; the thread asks at the moment of spend. |

## Persona reviews

ROUNDS

## Completion

COMPLETION
