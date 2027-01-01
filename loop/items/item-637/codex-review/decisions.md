# NGO trial screen build: persona findings and decisions

| Round | Lane | Finding | Kind | Decision | Reason |
| --- | --- | --- | --- | --- | --- |
| 1 | Codex | "Answer Priya's question" and "1 from you" on the progress page land at the top of home, above the trial card, not at the question. | Does not work | Fixed: both open home with focus on the questions. | The trial card sits above the questions, so home's top is no longer the question. |
| 1 | Codex | The chat helper does not say who puts the app online. | Does not work | Declined. | The coordinator's scripted chat, and an open founder decision (the NGO's OK before online, where the app is hosted). |
| 1 | Codex | Say in the works question who puts the app online and whether the NGO is asked again. | Hint | Declined. | The same open founder decision; declined in the design for the same reason. |
| 1 | Codex | A reminder beside Undo when a later report exists. | Hint | Declined. | The works question already names the open reports; both records stay on record with their times. |
| 1 | Codex | "4 of 6 parts" beside "7 parts" and "40%" confuses. | Hint | Declined here, carried to screen wiring. | Two independent sample worlds; in wiring both read the PM tree, one source. |
| 1 | Codex | Rename the "Questions and updates" menu entry. | Hint | Declined. | Coordinator menu, decided in its own design. |
| 1 | Codex | Say whether Priya sees what the NGO asks the chat. | Hint | Declined. | Coordinator chat, not this screen. |
| 2 | Codex | Discard on the unsent-report strip drops a typed report at once; the form's Discard asks first. | Does not work | Vote 1 below: B, ask first (d51eee4f). | Both fit; the personas chose. |
| 2 | Codex | The chat does not say who puts the app online. | Does not work | Declined, as round 1. | Open founder decision. |
| 2 | Codex | A "Your reports" shortcut even with no fix waiting. | Hint | Declined. | The reports sit right under the card; the fix link exists for the case that matters. |
| 3 | Codex | After a send-back, the green "you told Priya it works" line shows with no Undo. | Does not work | Behaviour kept, wording fixed: "Before you sent the app back, you told Priya it works for you". | The PRD keeps the statement on record after a send-back and allows Undo only during the trial; the line was the build's own (no board), and it read as current. |
| 3 | Codex | After checking a fix the page jumps to the top. | Hint | Fixed: the message is pinned under the header, as the canvas has it, instead of scrolling to it. | Review record item 6. |
| 3 | Codex | The chat, the menu name, who puts it online, and the two sample worlds' counts. | Does not work and hints | Declined, as rounds 1 and 2. | Open founder decision, coordinator code, sample-data limit carried to wiring. |
| 4 | Codex | After "works now" on a fix, the progress page says the part is "ready to try". | Does not work | Fixed: the part says "built · you said it works now". | Design decision 8: the progress page takes each part's state from its reports and must not contradict them. |
| 4 | Codex | A report that names Maya and Harbor Community Kitchen before and after as if they changed. | Does not work | Not a defect. | The report names the same values on both sides; nothing changed on the page. |
| 4 | Codex | Two buttons both called Undo; a Menu label; reports near the top; the chat, who puts it online, the sample counts. | Hints and does not work | Declined. | Undo sits inside the answer it takes back on the canvas; the menu is coordinator code; the rest as rounds 1 to 3. |
| 5 | Codex | The chat says "Nothing waits on you" while a fix waits for the NGO's check. | Does not work | Carried to screen wiring; not fixable here. | The chat runs on the coordinator's sample world, which does not hold the trial's reports. In wiring the chat answers from the same source as the screen, and its "what waits on you" must count fixes waiting for a check. No interaction of the trial screen failed in round 5. |
| 5 | Codex | Send-back on the first screen; rename and confirm "works now"; who puts it online; the sample counts. | Hints | Declined. | The canvas decided the two answers and the form (review record, hints declined); open founder decision; sample-data limit. |
| 6 | Codex | With an unsent report and an unsent check of a fix, coming back restored only the report. | Does not work | Not reproduced. | The lead ran the round's steps (r6.mjs in the Claude adversary worktree): both strips show, and the check's Continue brings back "Saturday is missing". The persona likely tapped the first strip. |
| 6 | Codex | The answer buttons move down when "app opened" shows; ask whether a new report is about a waiting fix; the chat, the counts, who puts it online. | Hints | Declined. | The canvas places the opened note beside the button tapped (design decision 23); a same-problem shortcut was declined in the design; the rest as earlier rounds. |

Gemini: a recorded dropout every round until 2 January 21:55 Israel time (no allowance), as the coordinator asked on 2026-12-31.

## Vote 1: Discard on the unsent-report strip (round 2 finding)

Option A, today's build and the canvas: one tap on the strip's Discard throws a typed report away. Option B: the strip asks "Throw away what you wrote?" first, as the form's Discard does. The new reason beyond the design record: on a phone, Continue and Discard sit side by side, so one mis-tap loses a typed report. Both options fit, so the NGO personas vote (/ux-decision). Eight voters, Codex 4 and Claude 4; Gemini has no allowance and its seats go to the others. Six of eight settles it; a split goes to a fresh judge.
Codex votes (gpt-6.2-sol, high): B, A, B, B. Claude votes (opus, medium): A, B, B, B. Result: B, 6 of 8, settled; built in d51eee4f. Ballot and votes in loop/items/item-637/vote-1/.

Problems the voters reported, and decisions:

| Problem | Voters | Decision | Reason |
| --- | --- | --- | --- |
| The page greets "Hi Maya" whatever the voter's name. | Claude 5 to 8 | Declined. | Sample data: the voters played other NGO people on Maya's sample page. |
| The strip does not say which report it is. | Claude 5 to 8 | Declined. | The canvas decided the strip's wording; Continue opens the report, and with B a typed report is never lost by one tap. |
| No message after a report is thrown away. | Claude 5 to 8 | Declined. | The strip disappearing is the result the NGO asked for; B already asked before it. |
| The project name in the header is cut off. | Claude 5 | Declined here. | Coordinator header, not this screen. |
| "Discard" is unclear; "Throw away" is clearer. | Codex 4 | Declined. | The canvas names the button; B's question says "Throw away what you wrote?". |
| In B, "Yes, discard" or "Keep it" appears where the thumb just tapped. | Codex 1 to 3 | Declined. | A double tap lands on "Yes, discard" only from Continue's place, and Continue's tap opens the form before the question shows. |
