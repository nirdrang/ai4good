# Discovery interface contract

Status: accepted requirements, 2026-09-20. Implementation requires fresh verification.

The Discovery workspace preserves the layout and question flow agreed in this conversation.
It uses the existing application font and theme. The NGO and AI are the two chat participants.

Sources: [Discovery requirement](../.taskmaster/docs/requirements/req-004.md),
[acceptance criteria](../.taskmaster/docs/acceptance/at-req-004.md), and
[funding update](../loop/items/AI4DEV-132/discovery-update.md).
The saved [conversation prototype](references/discovery-conversation.html) records the agreed layout.
Its old credit arithmetic and standalone colors are superseded by this contract.

## Scope boundary

Clarified by the founder on 2026-09-21: the Discovery screen deals only with Discovery.
The stage bar is a separate shared component, a compact view of the process Kanban.
This document calls that component the **process bar**.

| Owner | Responsibility |
| --- | --- |
| Discovery screen | NGO and AI conversation, questions, answers, Discovery brief, Discovery usage, and NGO confirmation. |
| Shared project workspace | Process bar showing Intake, Discovery, Volunteer match, PRD, Design, Build, and Handoff, with the current stage identified. |

The process bar can remain above Discovery in the composed page. Its placement does not make it part of the Discovery screen.
The shared workflow supplies the current stage. The process bar displays that state; it does not approve or advance a gate.
Discovery records its own confirmation through the existing authorized workflow.

Assess Discovery completeness against Discovery requirements only.
Intake, Volunteer match, PRD, Design, Build, Handoff, and publishing retain their own screens and requirements.
AI4DEV-9 (Discovery screen design) groups several screens; its broader scope does not belong inside the Discovery page.
Assess the shared process bar separately from those screens.

## After Discovery: volunteer matching

After the NGO publishes the brief, the process bar highlights **Volunteer match**, before PRD (revised 2026-12-31).
The finished screen offers **Find a volunteer**. Since 2026-11-18 it first shows what volunteers will see, then **Publish brief** publishes the project at once; only a vetted NGO can publish. See Phone redesign, 2026-11-18.
The project has been public since intake as an intake card; publishing swaps the intake need for the Discovery document and opens matching. ai4good then coordinates a volunteer match.
The volunteer must consent, and the NGO must fund kickoff before PRD work begins.
The matching step covers publishing, finding a volunteer, consent, and funding readiness.
These are existing workflow actions and lifecycle states. The label adds no lifecycle state and grants no approval.
The completed Discovery chat stays complete while matching proceeds.
Until the matched volunteer starts work in the PRD screen, the NGO keeps reviewing and editing the Discovery document here; a confirmed edit updates the project page. No public surface shows that an edit happened.
When the volunteer starts PRD work, Discovery closes: the document is frozen as the PRD's source and this screen is read-only, with no message box, no Edit, no file add or remove, and no confirm (d96, AT-004.74).
The closed screen names the revision that the detailed plan uses and shows that revision. When the NGO changed the brief after that confirmation, it says that the later changes are not in the plan.
It has one action, Open the detailed plan. While the plan is still being set up, a line says so in place of the button. The old messages stay readable in a closed Chat history section. An open screen changes to this view when the server refuses its write.

## Workspace layout

- The header shows the project, NGO, Discovery stage, and save state.
- The shared project workspace can display its process bar above the Discovery screen.
- The main column holds the NGO and AI conversation, current questions, answers, and composer.
- A side panel shows the live Discovery brief, confirmed facts, open questions, and review action.
  The Discovery usage card follows the brief, in the side panel and on narrow screens.
- The current gate has one usage gauge. Other gates have no gauges in this workspace.
- On desktop, the brief is a card that opens a side panel beside the chat. On narrow screens, the brief opens in a labeled full-screen panel with Back to chat, without losing the current answer (revision 12).

The shared process bar does not introduce new values into the existing project lifecycle table.
Its labels do not imply that later platform stages are implemented.

## Questions and answers

The AI reuses intake facts and asks the next unresolved question with a short reason.
Independent questions can share a round. A question that depends on another answer waits for that answer.
The interface supports suggested answers, a custom response, and **I'm not sure**.
An uncertain answer remains an open question. The AI must not invent certainty to finish the brief.

The NGO can revise a previous answer. The brief updates and affected dependent answers need review.
The interface preserves the transcript, pending questions, answers, brief, and usage after a reload.
Round navigation and manual answer editing do not consume AI turns.
One submission followed by one completed AI reply counts as one turn, including a reply addressing several independent questions.

This follows the dependency-first questioning discussed from
[Matt Pocock's grill-me skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md).
Use the questioning method without adopting an adversarial tone toward the NGO.

## Completion guidance and Finish Discovery

The Discovery agent must work toward completion. It must not keep an open-ended interview running.
Show a Discovery progress panel above the conversation. It contains the agreed topic count, percentage, remaining topics, and **Finish Discovery**.
This panel belongs to Discovery. It is separate from the shared process bar and the Discovery usage gauge.

Progress equals agreed required topics divided by required topics. It does not measure messages, tokens, credit, time, or AI confidence.
Use a stable checklist. Conditional follow-up questions belong to their existing topic and keep that topic open until resolved.
In the volunteer fixture, six topics cover priority, booking, maintenance, success measure, booking rules, and information handled.
If trained roles require an approval owner, booking rules remain open until that owner is agreed. The denominator stays six.

The agent selects the next unresolved required topic. Each reply must help resolve that topic or explain its blocker.
Reusing intake facts and grouping independent questions can reduce the number of turns.
Optional detail must not delay completion. Unknown facts stay visible; the agent must not invent certainty or repeat the same question indefinitely.

When required topics are agreed, the AI states that Discovery is ready for review and stops asking questions.
The interface replaces the composer with a finish invitation. Completion must stop further automatic model calls and charges.
The **Finish Discovery** action stays reachable throughout, also with no credit. Since 2026-11-18 completion needs an agreed answer to each key topic; see Phone redesign, 2026-11-18. On a phone it is a secondary Review button until every topic is answered or kept open; see Phone redesign, 2026-11-18.
Clicking it opens one review page (revision 12). On a phone the brief comes first; see Phone redesign, 2026-11-18. Elsewhere the open questions come first, each with its importance (Needed before build, A suggestion exists, or Can wait), why it matters, and any suggested answer. The NGO can use the suggestion, answer in the chat, or keep the question open.
The NGO can return to the conversation or acknowledge the gaps and finish anyway.
Unanswered topics, uncertainty, dependent questions, and an empty summary do not block acknowledged completion, except the three key topics (founder 2026-11-18; see Phone redesign, 2026-11-18).
Existing human review holds and data responsibilities remain separate. A missing answer is not a review hold.
If a manual edit or AI reply is in progress, the active button explains how to save, cancel, or stop before review.

The review page then shows the current brief as it stands, each section with its source and an Edit. Saving an edit is free, creates a new revision, and clears the review acknowledgment. There is no AI rewrite, and opening the review makes no model call.
The NGO supplies the existing acknowledgments and selects **Finish Discovery**, which stays unavailable while an edit is open or while a file is still being read. The page says so in plain words (founder decision 2026-10-01).
If gaps remain, require an explicit acknowledgment that the NGO chooses to finish with those gaps open. That checkbox appears only while questions remain open.
That action records the revision, actor, time, and accepted gaps with their reasons. Confirmation survives reload.
It carries available paid funds once under the existing funding rules.
The interface then says **Discovery finished**. AI readiness and 100% topic coverage do not constitute NGO approval.
If the NGO finishes early, show **Finished with open questions** and preserve actual coverage. Stop further AI questions and charges.
The confirmed brief carries the accepted gaps into project review and volunteer matching.
If the NGO changes an answer, reopen affected topics, lower progress where needed, and invalidate the previous approval.

Required checks include incomplete, uncertain, conditional follow-up, ready, confirmed, and edited-after-confirmation states.
Verify that the last answer stops questioning, finishing is free, and repeated completion cannot charge or transfer funds twice.

## Funding panel

Keep these values visible together in one Discovery usage card (revision 12). One two-part bar shows free replies first, then paid credit. One line gives the daily turns left of the grant and credit values; the reset sits in the card's footer. The card stays visible while the brief is open. Since 2026-11-18, on every screen size, no usage card sits above the message box: a short usage line shows only near the limit, and the card's values move to a Reply limits panel; see Phone redesign, 2026-11-18.

| Value | Example | Rule |
| --- | --- | --- |
| Daily free turns | 3 of 10 remaining today | One completed free reply consumes one turn. The daily grant is 10, or 30 when vetted. |
| Paid credit available | $10.00 | This is available USD allocated to this gate, after reservations. |
| Next reply | Free · 1 turn | Free applies when daily capacity remains. |
| Reset | Resets at 03:00 in your time zone | Convert 00:00 UTC to the viewer's actual local time. |

If free capacity is exhausted, the usage line says "Using project credit" with the credit left; Send never names a price [founder 2026-12-10: no price per reply].
Show the paid reservation or turn spending limit where the NGO can inspect it.
If a concurrent request changes the displayed funding mode, refresh that mode before accepting a newly paid submission.
A submission labeled Free cannot silently become Paid.

The **Buy credit** action uses the existing project checkout, acknowledgment, and $50 minimum.
There is no separate paid-credit SKU. A $10.00 example is a remaining balance, not a new minimum purchase.
Buying credit does not replenish daily turns.

A paid reply carries no cost line [founder 2026-12-10: no price per reply]; Reply limits shows the credit used today when it is known.
Keep fractional cents in storage. Small charges must not appear as free because of display rounding.
If final usage is missing, retain the relevant reservation.

## Gauge behavior

Use the unrounded percentage consumed when choosing the color:

| Consumed | Color |
| --- | --- |
| Below 80% | Green |
| 80% through 95%, inclusive | Yellow |
| Above 95% through 100% | Red |

In free mode, the gauge uses the percentage consumed of the daily grant.
Its label identifies the daily limit. Today's turns left of the grant remain visible as text.
In paid mode, it shows consumption against the current gate's paid allocation.
Label reservations separately from settled charges. A paid allocation of zero has an empty state, not a division by zero.
Use labels and numbers in addition to color. Red is a usage warning and does not itself block a funded reply.

When the NGO approves the gate, carry available paid funds to the next allocation once.
Retain pending reservations until settlement. A transfer cannot increase project credit.
Free turns never become dollars. The prototype's former per-gate free grants do not apply to this pilot.

## Required states

| State | Visible behavior |
| --- | --- |
| Free capacity available | Free label, daily turns left of the grant, paid balance, active composer. |
| Daily cap reached, credit available | Paid label, USD balance, next reset. |
| Daily cap reached, no credit | Preserve draft; show Buy credit and applicable reset. |
| Credit exhausted, free eligible | Free composer remains available. |
| Streaming | Show progress; prevent duplicate submission. |
| Failure or automatic retry | Preserve answers; no extra free charge; show retry state. |
| Brief ready | Show review and NGO confirmation of the current revision. |
| Earlier answer edited | Mark dependent answers for review and invalidate old approval. |
| Gate approved | Retain the approved revision and actor; carry only available paid allocation. |
| Fit declined or reopened | Preserve the existing decline, oversight, and admin-overturn rules. |

The AI cannot sign off for the NGO. The server checks role, project access, and brief revision.
Reading, manual editing, review, confirmation, file attachment, and the file read cost no AI turn. A file read is not a turn (founder decision 2026-10-01: a Discovery file is ingested automatically).

## Usability rules from the NGO critique

Added 2026-09-26 with Discovery design revision 5, at the founder's request. Founder approval of revision 5 is pending.
Two agent critics played a non-technical NGO coordinator with a small budget.
DeepSeek V4.1 Flash judged screenshots of the main flow and eleven usage states, on desktop and phone.
GPT-6 Astra at low operated the mock in a browser, in three iterations.
Both critics ended with "ready". The record is in [the critique folder](astra/discovery-critique/README.md).
The rules below stay inside the sections above. They say how the screen presents those rules.

### Progress and finishing

- Before the first answer, the progress panel lists the open topics and offers review and completion with those topics open.
- Finish Discovery in the progress panel opens the review at any time. On the review page Finish stays disabled until the key topics are agreed (founder 2026-11-18); other missing information appears in the review instead of disabling it.
- A file that is still being read keeps Finish Discovery unavailable on the review page. The page says so. The progress button still opens the review (founder decision 2026-10-01).
- After the progress panel scrolls out of view, a compact strip stays at the top of the page.
  The strip shows the percentage, the agreed topic count, and the same enabled Finish Discovery action.
- When the questions are complete, the finish invitation points to Finish Discovery. It does not add a second finish button.

### Conversation and brief

- Each AI reply that saves answers lists the brief topics it added.
- A free reply receipt says "Used 1 free reply". The opening message and a reply to a kept-open answer say "No charge", because they use no free reply (d123).
- Each answered topic in the brief has a labeled Edit button. The brief says that edits are free.

### Usage and money

- The usage card starts with one plain sentence. The sentence says whether the next reply is free and how many free replies remain today.
  If a limit stops free replies, the sentence names the limit and says when free replies return at the next UTC reset.
- If no reply is possible, the next-reply value is "Not available now". The card and composer then omit the paid hold.
- In paid mode, the usage card headline shows paid mode, the credit left, a low-credit warning at yellow and red, and the per-reply hold. No usage line sits beside Send (revision 12).
- Buy credit appears only when free replies are used up. It states the $50 minimum and that credit does not add free replies.
- The pending message says the shown credit already excludes the hold, that only actual usage is charged, and that the hold is not an extra charge.
- Yellow and red gauge captions say that replies still work.
- Limit messages name the Discovery usage card as the place to add credit. They use no position word such as "beside".

### Review and confirmation

- The review page names itself as the last step of Discovery. The process bar keeps Discovery current.
- On narrow screens, a fixed bar jumps to the confirmation card. On wide screens, the confirmation card stays in view while the NGO reads.
- The confirmation card shows no success mark before confirmation.
- A plain explanation follows the data-responsibility checkbox. The checkbox wording does not change.
- The review page shows no stack, complexity tier, build split, cost, or maintenance plan (revision 12). The Lovable explanation, the $25 a month subscription, and the pricing link move to the PRD step.

### Astra revisions 7 to 9, 2026-09-26

Astra added these at the founder's request. The earlier critics did not review them. Founder approval is pending.

Guided interview (revision 7):

- Independent questions appear together by default. The NGO can switch to one question at a time.
  The AI asks dependent follow-up questions only after the answers they depend on.
- Each question shows a suggested approach and its reason. The NGO still makes the decision.
- An uncertain answer gets guidance for finding the missing fact. It does not increase completion.
- A dependent follow-up, such as training approval after trained roles, stays inside its topic. The checklist keeps six topics.

Paid sending (revision 7):

- In paid mode the send button says "Send paid reply". The amount and the temporary hold show in the usage card, not beside Send (revision 12).
- If the credit cannot cover the hold, the gauge caption says "More credit needed to reply". It does not say that replies still work.
  The rule "Yellow and red gauge captions say that replies still work" applies only when the credit covers the hold.

Reading the brief (revisions 8 and 9):

- The opening "View brief" shortcut is removed. The live brief keeps a labeled Edit control on each answered section.
- Each brief section has a viewing arrow. An open section shows the full answer and its question.
  An unanswered section shows the question. An uncertain section also shows the guidance for the missing fact.
- An arrow in the brief heading expands the whole brief across the workspace, with every section open.
  "Back to chat" restores the conversation, the earlier section views, the selected answers, and the message draft.
- Edit from the expanded brief returns to the conversation and uses no turn.
- Reading and expanding stay available when free replies and credit are both empty.
- Expanding the brief does not confirm or finish Discovery. Finish Discovery still opens the final review.

Resolved in revision 12: on a phone, the brief card opens a labeled full-screen panel with Back to chat.

Prototype only: the scenario examples above the workspace load sample conversations and balances. They are review tools, not product.

Stream format: each `data-question` part also carries `recommendation` and `uncertaintyHelp`, in `src/lib/discovery-stream.ts`.

### Claude revision 12, 2026-09-29

The founder approved revision 12 for desktop on 2026-09-29 and accepted these rule changes. The design is on the Claude Design canvas "Discovery brief side panel", boards Interview, Finish, and Phone. Change order 012 records each ruling. Phone versions of the file panel, the Questions card, and the review page are designed in phase 2 with the mock.

Composer and questions:

- The message box starts at one line and grows with the text, on desktop and phone.
- A Questions card sits above the usage card. It lists every asked question as Answered, Not sure, Open, Ready to send, or Coming next.
  Answer focuses that question in the chat. View on an answered question scrolls to and highlights its answer in the chat.
- Every question offers its options with one marked Suggested, and Write my own for free text. Send works with at least one answer; unanswered questions carry over.

Files:

- The first AI reply asks for files while the project has fewer than three Discovery files, points to Add a file, and ends with "Use sample or redacted data, not real records. Your volunteer will see it." (d125).
- On a phone, a Your files button stays in the header between Your brief and Review while the chat scrolls (d125). It opens a full-screen page: the count, the files, the limit line, the warning "Use sample or redacted data, not real records. ai4good and your volunteer will see it." in the normal text color, and Add a file under it. Add a file opens the device's file picker. The page stays open after a file is added and shows its reading progress. The sensitive-data agreement shows on this page when it is needed. Closing or removing a file opened from the page returns to the page. The header buttons keep their height; with large text or on a narrow phone the row wraps and no word is cut. The file list at the end of the chat and the paper clip stay.
- Add a file opens a panel beside the main chat with a drop area and Choose a file, which opens the device's file picker. It lists the accepted types and says to use sample or redacted data that ai4good and the volunteer will see. Cancel adds nothing. When the brief says the tool will handle sensitive personal data (Tier 2), the panel holds the chosen or dropped file and shows its name, a line that the file has not been sent yet, three statements and one checkbox: sample or anonymized records only, the NGO connects real data itself after the tool is finished, and the NGO is responsible if a file holds real data. The box is never ticked for the NGO, and Add this file stays off until it is ticked. Choose another file drops the held file. Nothing is sent before Add this file. The NGO agrees once for each project, and the agreement is stored with the first file.
- Choosing or dropping a file starts the read at once. No question comes first. The panel closes. The founder decided this on 2026-10-01: a Discovery file is ingested automatically.
- The file appears in Your files as Reading with a percent, then Ready with the number of facts. The read never pauses. The read never asks a question.
- Selecting the file opens a read-only panel in the same place. It shows the file name, the size, the read progress, and the facts when the read is ready. It has no answer box. Closing the panel does not stop the read. Focus returns to the control that opened the panel.
- A read uses no reply, no free turn, and no credit. The usage card does not change.
- When the read finishes, its facts enter the brief. The brief marks them as coming from that file. A file fact does not agree a topic. The NGO agrees topics in the chat.
- When the read ends, the chat shows a message at once: "I finished reading (file). Here is what I took from it:", the facts as a list, "Anything to add or correct?", and "It uses 1 free reply." or "It uses credit.", never a price. While a question is open it adds "Or just answer the next question." A file with no facts gets the same invitation. The next reply does not repeat the facts (d123).
- The message moves into view only while the message box is empty. It never moves the screen while the NGO is typing.
- Add or correct points the message box at the file. A line above the box says "About: (file)", with Cancel. Cancel gives back what the box held before. Answers picked for questions stay as drafts.
- A reply about a file is an ordinary reply. The sent message is headed "About (file)". The AI reply lists the changed facts and the facts that went away, and says that the other facts stay as they were. The facts in Your files and in the brief follow.
- The button shows while the chat is open, also when every topic is agreed. It is gone after confirmation. A removed file takes its message with it.
- Finish Discovery on the review page stays unavailable while a file is still being read. After confirmation, Add a file stays disabled.
- There is no "AI can read" switch. Every uploaded file is read. At most three Discovery files while the project is not funded. Intake takes no files (d101), so every file in the panel was added during Discovery.

### Open minor findings

These findings are not requirements. The founder may choose them later.

- The full usage card is below the brief, away from Send.
- On a phone, the first question starts below the first screen.
- Small amounts such as $0.046 show no cents equivalent. Fractional cents must stay visible.
- The process bar label "PRD" has no plain explanation. The process bar labels are fixed above.

## Application theme

The source is [src/styles.css](../src/styles.css) and the app's existing Tailwind and shadcn components.
Inherit the app font; do not load Inter or introduce another web font.
The current application uses the system sans-serif stack supplied by Tailwind.

| Element | Existing token or behavior |
| --- | --- |
| Page and card | `--background`, `--foreground`, `--card`, `--card-foreground` |
| Primary action | `--primary`, `--primary-foreground` |
| Secondary panel | `--muted`, `--muted-foreground` |
| Controls | `--input`, `--border`, `--ring`, existing Button and input variants |
| Selected answer | `--accent`, `--accent-foreground`, visible selected state |
| Corners and spacing | Existing component defaults and `--radius` |
| Errors | Existing destructive tokens |
| Usage warnings | Green, yellow, and red semantic styles that pass contrast in both themes |

Light and dark themes use the existing variables. Do not copy the prototype's independent green page palette.
Keep visible focus, keyboard answer selection, labeled controls, and accessible progress values.
At 320 CSS pixels, no required control or amount may be clipped.

## Phone redesign, 2026-11-18

Founder ruling 2026-11-18, after two persona retests of the canvas in `design/canvas/discovery-phone/` (record: `review.md` there). These rules apply at phone width and replace the phone rules above where they differ. The usage rule, the "I'm not sure" rule, the publish preview and the key topics apply on desktop too. The canvas boards hold the detail.

- **Header.** The project name, the NGO and the save state, an Account button (name, email, organisation, Sign out), the topic count with one segment per topic, and Questions, Your brief and Review buttons. Review is secondary until every topic is answered or kept open and the three key topics are agreed, then primary. No primary Finish Discovery button sits in the header before that. Finishing stays available at any coverage, as above.
- **First screen.** One line says what the answers become. The first AI message, the current question and its answer choices, and the message box fit at 390 by 844.
- **Answering.** One message box. A tapped answer choice, including "I'm not sure yet. Keep it open.", fills the message box, the NGO can change the words, and Send sends it. Sending "I'm not sure yet. Keep it open." unchanged uses no free reply and no credit, and the AI's reply to it is free too (founder 2026-11-18); the sent bubble says "Kept open · no charge". If the NGO edits that text, it is an ordinary answer, charged as usual, and the AI decides whether it settles the topic. MARKED: changes the metering rule that one completed reply uses one free turn. After Send the answer shows in the chat with a waiting line: "Preparing your next question…", or "Updating your brief…" after the last topic. The answer card always shows the question the AI just asked.
- **Usage (founder 2026-11-18, on phone and desktop).** No usage card or bar sits above the message box. A short line above the message box shows only when it matters: when 3 or fewer free replies are left today ("Only 2 free replies left today · no charge"), when none are left, or in paid mode (the credit left and "paid reply", in the gauge's warning colour at yellow and red). Otherwise the chat shows no usage text. The line carries a Reply limits link, and the Account menu always has Reply limits with today's free count. Reply limits opens a panel (full screen on a phone, beside the chat on desktop) with the bar, the values, the reset, the hold, and Buy credit when it applies. The usage values and metering rules above are unchanged; only where and when they show changes. MARKED: changes AT-004.46 and AT-004.72.
- **Questions.** Order: Answer now, then the open questions with Answer, then later topics, then answered topics as one-line rows.
- **Files.** The first AI message offers "Attach a sample rota (optional)", and a paperclip sits beside the message box. The sample-data advice sits above Choose a file.
- **Review.** The brief comes first, each section with Edit. A line at the top gives the number of open questions and jumps to them. The open questions follow the brief, each with an amber "Still to decide" label, its importance, why it matters, its suggestion, Use the suggestion (secondary) and Answer in chat. Using a suggestion shows "Added to your brief" with Undo. Any change to an answer clears the acknowledgments.
- **After finishing.** A status screen shows "Discovery finished" or "Finished with open questions", and offers Find a volunteer and See your brief. Find a volunteer does not publish on its own tap (founder 2026-11-18, on phone and desktop): it shows "What volunteers will see", the brief's sections with open questions marked "Still to decide", and a line with the number of open questions, then **Publish brief** (primary) and **Not yet**, which returns to the status screen unpublished. Publish brief publishes at once, as before. After publishing the screen says what happens next. MARKED: changes the one-tap publish rule above and AT-004.78. A reopened brief keeps its saved or published status and offers Back to project status.
- **Key topics (founder 2026-11-18, on phone and desktop).** Three topics are key: Main priority, Information handled and Maintenance owner. Finish stays disabled until each has an agreed answer; "I'm not sure" does not settle a key topic, and the chat says so when the NGO picks it there. The review lists the missing key topics first, each with "Needed to finish" and Answer in chat, and the Finish button's note names them. Review in the header turns primary only when the key topics are answered. Every other topic can stay open, as before. The gate is enforced in the finish edge function (`decideFinish` refuses with a new reason), and the UI only mirrors it; the AI cannot change which topics are key, because the key flag is set in code on the topic seed and the reply tool has no field for it. MARKED: changes REQ-004 Discovery completion, AT-004.62 and the zero-coverage rule above.
- Every control is at least 44 pixels high.

## Implementation and proof

AI4DEV-175 (Discovery screen design) owns the screen revision under change orders 008 and 009, within AI4DEV-9 (design batch 2 screens).
AI4DEV-158 (Discovery interface wiring) owns implementation through edge functions.
AI4DEV-157 (Discovery usage display) owns the funding display.
AI4DEV-141 (Discovery question flow) owns dependent questions and persistence.
AI4DEV-139 (free-first paid routing) owns mode selection and metering.

Run the revised acceptance criteria against the implementation, including both themes and narrow screens.
Exercise usage boundaries at 79.99%, 80%, 95%, 95.01%, and 100%.
Exercise a funded free turn, paid spillover, UTC reset, vetted daily grant, and a stale Free preview.
Old completion evidence does not establish compliance with these revised requirements.
Check each rule in the usability section on the wired screen, on desktop and at phone width.

The chat uses the Vercel AI SDK, `useChat` from `@ai-sdk/react`, on the mock and on the real page.
The mock swaps only the transport: `design/astra/src/fixture-transport.ts` streams sample replies.
The wired screen keeps the mock's chat code and uses a transport to the `discovery-message` function.
Each reply streams the typed parts in `src/lib/discovery-stream.ts`: question, filed, charge, ready, and usage.
The send route must emit those parts. Today it emits only the reply text and one `data-turn` part.
The critique prompts and capture scripts in `design/astra/discovery-critique/` can repeat the NGO critique on the wired screen.
