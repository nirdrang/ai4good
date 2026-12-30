# UI Design: plan

Status: the founder answered D1 to D9 on 2026-12-19 (09:36 Israel time) and picked an option for each. The new items and the updates under "Proposed board changes" are not filed yet.

In the examples, Priya is the volunteer and Maya is the NGO's person. The real screens show the real names.
Written 2026-12-19 from the founder's direction in the project chat that day.

## Goal

After the volunteer closes the PRD, the AI drafts simple screens from it. The NGO discusses each screen with the AI. The AI never changes a screen for the NGO. It turns what the NGO says into questions and change requests for the volunteer. The volunteer makes the changes and signs off each screen. A sign-off hands that screen's build work to the proactive dev coordinator.

## What the founder settled

- The volunteer signs off screens. The NGO never signs off. This matches REQ-036 and `design/design-ui-contract.md`.
- Each screen has a discussion between the NGO and the AI, like the side chats of the PRD workspace.
- The AI in that discussion does not change the screen. It posts questions and change requests to the volunteer, and the volunteer makes the change.

How this plan reads the last point: the NGO's chat never produces a new screen revision. The volunteer still uses an AI agent in the volunteer's own screen chat to make the change. If the founder meant that the volunteer edits screens without AI, decision D4 and the revision unit below change.

## What already exists, and what this changes

REQ-036 has a section "Design review after PRD close", and `design/design-ui-contract.md` (accepted 2026-09-21) describes the same workspace. Three parts of that text conflict with the founder's direction:

1. **Turn ownership.** The contract gives one human the turn at a time, with "Send question & hand over" and an explicit hand back. The PRD workspace dropped turns: both humans work at the same time. The founder now points at the PRD workspace as the model.
2. **Who starts a discussion.** In the contract, and in the PRD workspace, the NGO only answers questions that the developer posts. The founder's direction gives the NGO its own discussion on every screen, which the NGO can start.
3. **Who changes the screen.** The contract has the developer and the AI lead the review and the project agent edit files. That stays for the volunteer's side. The NGO's side never edits.

The rest of the contract stays: the screen inventory from the closed PRD, the badge carousel with one stationary preview, a status per screen (with the fifth state named below), sign-off of the current revision only, one UI development item per signed-off screen, Build after one screen, and reopen keeps the last accepted revision on the item.

The PRD workspace backend is on main (the PRD workspace item, merged in PR 118). Its chats, turns, questions, side chats, money and git-commit tables (`prd_chats`, `prd_turns`, `prd_questions`, `prd_ledger_entries`, `prd_git_ops` and others) are the pattern to reuse.

## UI decisions are shown as screens

The founder's standing rule (2026-12-19): a request for the founder's decision about UI is published as an artifact that shows the screen for each option, with the recommendation. The same rule applies inside the product's sign-off flow:

- A volunteer question to the NGO about a screen shows the current revision, and each option the volunteer offers as its own draft preview.
- An NGO request shows the revision the NGO saw and the AI's draft of the change (D4).
- The NGO's answer and the volunteer's accept or decline are recorded against those previews, so the sign-off record shows what each person looked at.

## Founder additions, evening of 2026-12-19

From the founder's review of the walkthrough videos:

- **Point at an element** ("I want to see option for dev to ask a change or question the AI on specific ui element"). Above each preview, Point at lets a person tap one part of the screen. The part is outlined, a chip "Pointing at: Week filter" sits above the composer, and the message carries the element, the screen and the revision. The volunteer's AI can answer or change that element. The NGO uses the same tool, and the NGO's AI still only turns it into a request. This settles the contract's open "general element selection" follow-up for the pilot: elements are picked from handles the screen code carries, not from free regions.
- **More usable NGO discussion** ("want mor ui usability for the ngo discussion"). The AI offers reply chips (Walk me through it, Something is missing, Explore on my own), walks the NGO through a screen by outlining each part in turn, asks follow-ups with chip answers, and shows the request it wrote for the NGO to Send or Edit. The Questions tab lists the NGO's requests with their state (waiting, accepted in revision N, declined with the reason) and the volunteer's questions to answer. A revision switch compares the last revision the NGO saw with the new one.
- **A persona run per screen** ("I want to have for each screen a persona run that will try to come up with usability enhancements for the ui design"). Reading: this is part of the product. After each new revision, AI personas built from the PRD's users and roles (for example an older volunteer on a phone, a shift lead, a first-time volunteer) tap through the mock flow and post usability suggestions to the volunteer, each drawn as a draft beside the current screen (D4), with how many personas hit the problem. The volunteer accepts or declines; a decline keeps its reason. A suggestion that would change a PRD criterion, money, consent or privacy cannot be applied to the screen. It opens on the volunteer's side as a question draft for the NGO, which the volunteer edits, sends or declines. This follows the founder's 2026-12-18 rule for usability hints. Runs cost money per revision; the spike measures it.

## Persona review of the mocks, 2026-12-19

Four persona runs reviewed the decision screens and both flow videos. Codex and Gemini each played the NGO coordinator and the volunteer. Each run said it could do the job only with help. Their reports are in the project files, under `ui-design-decisions/persona-review/`. The screens adopt these changes:

1. **"Looks right" says what it does** (item 29 has the final words). After the tap the NGO sees "You said this looks right", and can take it back until sign-off.
2. **The NGO side uses plain words.** It never shows PRD, revision, wireframe, sign off, criterion ids, commits or file paths. A compare view reads "Before" and "Latest".
3. **Pointing has a visible mode.** "Tap the part you mean" and Cancel show while a person picks. The tag sits beside the element, not over it.
4. **A sent request locks.** Its Send and Edit buttons turn into "Sent to Priya, waiting for her reply".
5. **The AI does not reword an answer.** The NGO's answer to a volunteer question reaches the volunteer as the NGO wrote it. The NGO sees and edits the text, the screen stays in view, and the button reads "Send answer to Priya".
6. **Compare is one full-width view.** A Before / Latest toggle highlights what changed, instead of two shrunk columns side by side (this refines D4).
7. **Wireframes keep readable labels.** Shift names, times and button text appear inside the grey boxes; blank bars read as "still loading" (this refines D2).
8. **Each screen has one status that names who acts next.** For example "Waiting for Maya's OK", "Changes requested by Maya" or "Ready to sign off". A screen list shows every screen with its status in words.
9. **The journey warning helps the volunteer fix the gap.** "Keep working" is the primary button and jumps to the gap. The override reads "Sign off and start build".
10. **The signed-off preview stays viewable.** An edit after sign-off opens a new draft. The screen reopens when the volunteer confirms that draft, not before.
11. **A volunteer's AI edit or persona fix shows as a preview first.** It becomes a revision only after Confirm, and nothing reaches the NGO without the volunteer's OK.
12. **Acceptance criteria show their PRD wording,** not only their ids.
13. **The Questions tab shows an unread count.**

A second round on the re-recorded videos found 1 blocker where the first found 7. It added these changes:

14. **"Looks right" and "Request a change" sit under every screen that needs the NGO's look,** from the first visit, not only after a change. Before the tap the NGO reads "You can take this back until Priya approves".
15. **An approved screen offers "Tell Priya about a problem"** for that screen. Both people see the same lock wording. The report goes to the volunteer and changes neither the sign-off nor the progress. The volunteer starts a new draft from it, or declines it with a reason.
16. **The volunteer sees the NGO's request in the NGO's own words,** with the part the NGO pointed at. The sketch is labelled "AI draft for Maya's request", and the NGO sees the same sketch before sending.
17. **Every draft uses the Before / Draft toggle.** This covers the volunteer's AI edits, persona fixes and NGO requests. Every changed part is marked, and the pre-confirm action is "Discard draft".
18. **"Ask Maya" appears on every screen and on each NGO request card.** One composer shows who the message goes to.
19. **The volunteer's Questions tab counts what needs the volunteer.** A disabled sign-off button says what blocks it.
20. **One status bar is pinned above the chat** and updates in place. The NGO's counter reads "checked 1 of 4" as soon as the NGO taps.
21. **The sign-off button names the screen and version,** for example "Sign off Shift details v2 and start build".
22. **A persona suggestion that needs the NGO opens as an editable question,** and it can be declined.
23. **The volunteer's messages say "ai4good's build agent", not "the coordinator".** An NGO's own staff often have the title coordinator.
24. **The answer to a volunteer question goes in one "Reply to Priya" box.** The chips fill that box, "Back to questions" sits at the top, and the unread count clears on send.

A third round, with items 14 to 24 built into the videos, found no blockers. It added these changes:

25. **Actions belong to the version on screen.** On "Before", the Looks right, Confirm and Accept buttons are replaced by "Go to the latest to review".
26. **A disabled sign-off button lists every open prerequisite,** such as the NGO's OK and each open question, with links. Every open volunteer question on the screen blocks "Looks right", and so sign-off (see the progress rules below).
27. **The volunteer's Questions count is labelled "needs you".** Items that wait on the NGO are counted separately.
28. **An NGO request leads with the final text the NGO sent,** followed by the NGO's chat words. The volunteer can also choose "Edit draft with AI", or decline with a reason.
29. **"Looks right" says what follows.** Beside it: "This tells Priya she can approve and start building this screen. You can take it back until she approves." Before the NGO sends a request, its picture is labelled "Example of the change you are asking for · not sent yet".
30. **The selected tile in the status bar always matches the screen in view.** An incoming request adds a badge to its tile and never switches the selection.
31. **A signed-off preview stays usable for practice and pointing.** A change needs an explicit "Start v3 draft" action, which says that confirming v3 reopens the screen and clears the NGO's OK. Discarding the draft leaves v2 signed off.
32. **The journey check warns only about gaps that touch the screen being signed off.** It never blocks (D1). Other gaps show as notes and stay linked from the signed-off screen.
33. **A sent reply shows as a message with "Send a correction".**
34. **The NGO side stays plain.** The NGO's own bubbles read "You", and an approved screen reads "Priya's team is building it". Places read "1 place left", and a whole shift row can be tapped.

Not adopted yet, for the founder: voice notes for the NGO, batching several persona fixes into one version, waiting time with a nudge, a flow map, an evening digest, edge-case sample data, a "needs my check" list, resume where you stopped, test samples such as the last place left, alerts only for questions and updates, accepting several persona suggestions as one revision, and a "what changed since your last visit" view.

## Progress rules shared with the project page

The project page shows a progress bar for each step, and the UI Design bar counts this review. A persona vote settled the rules on 2026-12-28; the founder did not pick them. The counting rules are in REQ-010 (change order 023). The REQ-036 rewrite in unit 3 must carry these:

- **Three equal steps per screen:** drafted, the NGO says "Looks right", the volunteer signs off.
- **A change request returns the screen to Drafted.** This applies before sign-off; item 15 covers a signed-off screen. The request clears a "Looks right" already given, and the percent drops. The line that explains the drop names the screen and says that a new version is being made. It does not blame the person who asked. If the volunteer declines the request, the screen stays at Drafted until the NGO taps "Looks right" again.
- **An open volunteer question blocks "Looks right",** not only sign-off. There is no per-question choice.
- **The NGO can answer "Not sure".** That hands the question back to the volunteer, who settles it, so an NGO without the answer is never stuck.

## The data shape

- **Screen.** Belongs to one project. Has a title, the journey it belongs to (derived from the user stories when the inventory is made; the PRD has no journey field), the user stories and acceptance criteria it covers, the PM requirements those stories belong to, its current revision, and a review status. A screen that the volunteer adds by hand can have no criterion, but it always names a PM requirement.
- **Revision.** A numbered version of one screen. Records the commit in the project repository, the preview, and what made it: the first-draft job for revision 1, a volunteer turn for every later one. Never changes after it exists.
- **Draft.** A proposed change to a screen: an NGO request, a persona suggestion or a volunteer AI edit. It records the revision it was drawn from. Accept and Confirm work only while that is still the current revision. If the screen has moved on, the AI redraws the draft on the current revision first, and the volunteer sees the new comparison. What the NGO sent is kept as sent.
- **First draft.** When the PRD closes, a background job proposes the screen inventory and the AI drafts revision 1 of each screen. No human turn is needed. The NGO chat of a screen opens with revision 1. The founder (2026-12-19): "When moving from prd workspace to ui design the system will design all screens with a mock ui flow for sign off". So the first draft covers every screen at once, and the preview is one clickable flow with sample data: buttons and links move between the screens, so the NGO walks a journey, not single pictures. Each screen keeps its own revision and sign-off. While the job runs, each screen shows Drafting, Failed or Waiting for credit. The volunteer can retry a failed screen. A retry or a top-up continues with the missing screens and does not redraw or charge again for finished ones.
- **Volunteer screen chat.** The volunteer and the AI. After revision 1, only this chat can make a new revision.
- **NGO screen chat.** The NGO and the AI, one lasting chat per screen. It reads the current revision. It never makes a revision.
- **Request.** Made by the AI from the NGO screen chat when the NGO asks for it, the same way Mark answer complete works in the PRD side chat. It is a question or a change request, anchored to the screen and the revision the NGO saw. States: Open, Answered, Accepted in revision N, Declined with a reason the NGO sees. A request names the acceptance criterion it touches, or says that there is none. The PRD is frozen, so a request that adds a feature or changes a criterion is new scope: the volunteer handles it as a scope addition (REQ-025), with a linked PM item, before a screen that contains it can be signed off.
- **Volunteer question.** The volunteer can ask the NGO a question about a screen, either from an AI suggestion or directly with "Ask Maya about this screen", optionally pointing at one element (founder, 2026-12-19: "there should be an option for dev to send ngo question on a screen"). It reuses how the PRD workspace posts a question and opens a side chat. It does not reuse the answer that the AI writes there: the NGO sends its own text, and can send a correction (items 5, 24 and 33). States: Open, Answered, Handed back, Settled. While it is Open or Handed back, the NGO cannot mark the screen "Looks right". "Not sure" is a valid answer and hands the question back. The volunteer then settles it with a short note that the NGO sees.
- **Sign-off.** The volunteer, the revision, the time, and the requests that were open or settled at that moment.

Review status of a screen: Not started, In review, Changes requested (an NGO request is open), Waiting for NGO (a volunteer question is open), Signed off. In review shows as "Waiting for Maya's OK", or as "Ready to sign off" once every prerequisite is met: the NGO's "Looks right" on the current revision, no open request and no unresolved question. An unresolved question always shows before "Ready to sign off". A question that the NGO handed back waits on the volunteer, so it leaves Waiting for NGO, and the screen reads "Priya to settle a question". When a request and a question are both open, the status is Changes requested, and the sign-off button lists both. These are review states, not project lifecycle states. This is five states where REQ-036 has four (its design acceptance criterion "all four review states"): In progress becomes In review, and Changes requested is new. The doc-sync in unit 3 changes that criterion.

## Decisions for the founder

Each decision had a recommendation. The founder's answer is recorded under each one; where it differs, the plan follows the answer. The options are drawn as screens on the decision page https://claude.ai/artifact/EJhJYxLYxuG827BuV3bgTs (private to the founder).

**D1. Sign off per screen or per flow.**
**Answer: a.** Recommendation: per screen, with a flow check that warns but does not block. REQ-036 already rules that Build starts after one signed-off screen, and a push-mode coordinator gains from small units. Gaps between screens are real, so before a sign-off the AI walks the screen's journey across its neighbours and lists gaps. The volunteer can sign off anyway, as with Close PRD.

**D2. Fidelity, and a later sign-off for the look.**
Recommendation (not taken): screens use the default look of the component library, with no brand colours or custom styling. The look is a separate later step and is outside the pilot. A separate look sign-off now adds a second review loop for no build gain.

**Answer: b, grey wireframe boxes.** The screens are still code (D9), drawn with a wireframe style: grey boxes and plain labels in place of styled controls. The look comes later.

**D3. Must every element link to an acceptance criterion.**
The criteria come from the closed PRD: its technical scope holds user stories, each with acceptance criteria in plain words (REQ-036). They become acceptance tests only later, in the planning package after the last sign-off.
Recommendation: no, link per screen. Each screen lists the acceptance criteria it covers. A coverage check shows any acceptance criterion that needs a screen and has none, and any screen with no criterion. Per-element links are slow to keep current and break with each revision.

**Answer: a, with the comment "Not clear".** It was explained again in the thread the same morning. The pick stands, and the founder sees the coverage check drawn on the real screen in unit 3.

**D4. Does the AI attach a ready-made proposed change to a request.**
Recommendation: yes, drawn as a screen. The request carries what to change, which acceptance criterion it touches, and a draft preview of the screen with the change beside the current revision. The draft is not a revision: the screen does not change until the volunteer accepts, and accepting makes the draft the next revision through a normal volunteer turn. This keeps the founder's rule that the NGO's AI never changes the screen, cuts the volunteer's work on small fixes, and follows the rule below that a UI decision is shown as screens. A text-only proposal is cheaper (no preview build per request) but the founder picked the drawn one. If the spike shows that draft previews cost too much, that goes back to the founder.

**Answer: a.**

**D5. Does sign-off need the NGO's explicit OK.**
Recommendation (not taken, see the answer): no explicit OK. Sign-off is off while an NGO request on that screen is Open, and while a volunteer question to the NGO about that screen is unresolved (REQ-036 already blocks on the latter). The NGO can mark a screen "Looks right". Signing off without that mark shows a warning with Sign off anyway, the same pattern as Close PRD.

**Answer: b, the NGO must OK it.** Sign-off stays off until the NGO marks the current revision "Looks right". A new revision clears the mark. Open NGO requests and unresolved volunteer questions still block as well. Risk: an NGO that is away holds the screen; the volunteer can remind the NGO, and other screens are not blocked. The planning package does wait, because it runs after the last sign-off.

**D6. How sign-off hands work to the proactive coordinator.**
Recommendation: sign-off records the sign-off and two outbox events in one database transaction. One event creates or updates the screen's one UI development item on the project's board (REQ-036 already says this). The other is a "screen signed off" wake event for the coordinator's inbox. The board write runs from the outbox and retries until Linear accepts it, so a Linear failure never leaves a sign-off without its item or its wake. One prerequisite does not exist yet: no Supabase code writes to Linear (the REQ-026 task-management writer). The coordinator's wake loop is on main: `coordinator-linear-hook` receives a project's Linear changes and wakes the coordinator. In push mode (change order 022) it starts the build item when nothing blocks it.

**Answer: a, with the comment "A signed off screen should change the linear item which cordinator rely on".** So the Linear item is what the coordinator reads. Sign-off changes the screen's Linear item (its Design dependency is met and it carries the accepted revision), and the coordinator wakes on that change, not on a separate event of ours. The outbox stays only to make the Linear write retry until it lands.

The review of this plan ran the wake loop on main and found three things it does not do yet:

- **It ignores changes made by our own Linear app,** so that the coordinator does not wake itself in a loop. A sign-off written by that app would never arrive. So after Linear accepts the write, the outbox worker applies the same change to the coordinator's copy of the board and wakes it (leaf 5.6). The guard stays.
- **It starts a dev item only when a PM requirement is above it in the parent chain.** A plain link is not enough. So the first sign-off creates the item as a child of the screen's PM requirement. When a screen serves several requirements, the volunteer picks the parent in the screen list, and the others are linked.
- **It starts an item once and does not read the accepted revision.** So a second sign-off starts nothing. The rule is: if the build has not started, the item takes the new revision. If it is in progress, the item takes the new revision and the coordinator tells the running build. If it is Done, sign-off opens a follow-up item under the same requirement, because REQ-026 keeps the finished item's state and history. This needs work in the coordinator, listed under the board changes. It comes before leaf 5.6, so that no build starts without its revision. Sign-off writes the screen id, the revision number and the commit as fixed lines in the item's description, and the coordinator reads them from there.

This follows REQ-036, which has both an item per sign-off and one planning package job after the last sign-off. REQ-036 also contradicts itself here: an acceptance criterion keeps the development tree empty until the planning package, and the UI item needs a PM requirement link before the package exists. The doc-sync in unit 3 settles both: the item per sign-off is the one exception to the empty tree, and it is a child of the kickoff-seeded PM requirement. Sign-off records which board item holds each accepted revision of a screen. The planning package uses that record to find the screen's current item and keeps it; a finished earlier item stays as history. It creates items only for work that the screen items do not cover, and each of those waits on the screen items it needs. The description of AI4DEV-250 (UI Design screen design) mentions only the job after the last sign-off. Unit 3 corrects that description.

**D7. Drop turn ownership from the 2026-09-21 contract.**
**Answer: a.** Recommendation: yes. Use the PRD workspace model: no turns, both humans work at the same time, each chat queues its own messages.

**D8. Can the NGO start a screen discussion without a question from the volunteer.**
**Answer: a.** Recommendation: yes. Every screen has its NGO chat from the moment the screen has a first revision. This differs from the PRD workspace on purpose.

**D9. Where the screens live and how the NGO sees them.**
**Answer: a.** Recommendation: real code in the project repository, in a `screens/` folder, with sample data only, built with React, Tailwind and shadcn/ui. v0 imports any GitHub repository, so this keeps the handoff path open. The PRD today makes Lovable mandatory (REQ-021, and the product promise of one delivery model) and has the NGO set up Lovable against the repository the platform creates. Lovable cannot import an existing repository (checked in its docs on 2026-10-25), so that PRD text already does not work, with or without screens in the repository. Each revision builds a static preview that the platform stores and shows in a sandboxed frame, so no per-project server is needed. This is unproven and gets a spike (unit 2 below). Choosing the handoff target changes REQ-021, and the choice can change this decision.

## Work, in order

Each unit ends in something a reviewer can check. Board item text follows the controller's screen stages (`.claude/skills/controller/screen-stages.md`).

1. **Founder decisions.** The founder answers D1 to D9. Evidence: the answers in the thread, saved in project memory.
2. **Spike: the AI drafts screens and their preview.** One agent session takes a closed sample PRD, writes two linked screens under `screens/` in a test repository with sample data, and builds one clickable static preview the platform can show. Then it makes one revision, one draft from an NGO request and one persona run. Measure time and cost of each separately. Evidence: the branch, the preview, the measured numbers. New item, proposed under AI4DEV-161 (UI Design backend parent). It can run beside the canvas work of unit 3.
3. **Screen design of the UI Design screen.** AI4DEV-250 (UI Design screen design), already on the board, In Progress with only a brief. The ui-design skill runs it: a Claude Design canvas in desktop and phone sizes, with volunteer and NGO personas. It ends with a doc-sync and with the acceptance tests as pending stubs. Both wait for the spike's result, because D4 and D9 depend on it. The doc-sync covers:
   - REQ-036 and `design/design-ui-contract.md`, for D1 to D9 and the progress rules.
   - REQ-010, whose private Design workspace still has an "explicit NGO handoff" (D7).
   - REQ-026, for the item per sign-off before the planning package, the follow-up item after Done, and how the package keeps screen items.
   - AT-026.08 and AT-036.01, which keep the development tree empty until the planning package.
4. **Screen build.** AI4DEV-162 (UI Design screen build), already on the board. Real components on sample data.
5. **Screen wiring, split into backend leaves.** The screen stages put the backend inside screen wiring, AI4DEV-163 (UI Design screen wiring). This backend is too large for one pull request, so AI4DEV-163 becomes a parent with these leaves, each its own pull request:
   1. Charge screen work to the project credit: screen turns, NGO chats, drafts and persona runs reserve and spend from the same balance as the planning chat. Depends on unit 2.
   2. Screens, revisions and first drafts: the records, the commit and the preview per revision, and element handles in the generated code. The first-draft job proposes screens per journey with their acceptance criteria and drafts revision 1 of each, with progress, retry and the coverage check (D3). The volunteer edits the list. When the PRD was closed with no technical scope, the inventory is empty: the volunteer adds screens by hand, or confirms that the project has no screens, which counts as the last sign-off for the planning package. Depends on 5.1.
   3. Volunteer screen chat: a volunteer turn makes a draft, and Confirm makes it the next revision. It carries the stale-draft rule and the element reference that every message, request and question can hold. Depends on 5.2.
   4. NGO screen chat and requests, reusing the PRD side chat pattern: the walk through a screen, D4 drafts, "Looks right", and the scope-addition path for new features. Depends on 5.3.
   5. Volunteer questions to the NGO about a screen, with Handed back and Settled, and the reminder to an NGO that is away. Depends on 5.3.
   6. Sign-off and reopen: revision lock, the D5 rule, the D1 journey check, problem reports on signed-off screens, and the Linear item change that the coordinator reads (D6). Depends on 5.4 and 5.5, on the coordinator item under the board changes, and on the two REQ-026 pieces that do not exist yet: the project's Linear workspace and the development-item writer (D1.L1 and D3.L2 in `loop/decomp/req-026.md`).
   7. Feed the project page: screens drafted, checked and signed off, the newest event, and the questions that wait, in place of the fixed zeros in `project-page.ts`. Screen work states go to `work_state_changes`. Depends on 5.6.
   8. Persona run per revision: personas from the PRD users and roles, suggestions with drafts, and question drafts for the critical ones. Depends on 5.3 and 5.5.
   9. The planning package after the last sign-off. The manifests `loop/decomp/req-036.md` and `loop/decomp/req-026.md` give it, and sign-off, to AI4DEV-164 (sign-off into Build), which the board shows Canceled since the 2026-10-24 restatement. So no live item owns the package today. Leaf 9 owns it, and the manifests are corrected to name it. Depends on 5.6.
6. **Wire the screen.** The last leaf of AI4DEV-163 replaces the sample-data transport with the real one and runs the screen's acceptance tests at the integration tier, as the screen stages say.

The planning package stays as REQ-036 describes it, apart from its owning item (leaf 5.9) and the rule that it keeps existing screen items (D6).

**How the agent writes to the repository.** REQ-036 says the AI never pushes to the repository, and CLAUDE.md keeps every key, the GitHub token included, inside edge functions. So the agent session that drafts a screen returns files and a built preview. An edge function commits them through the GitHub API, the same way the PRD tools commit topics. The agent holds no GitHub token.

**Money.** The project's balance comes from the credit ledger (the database function `project_fuel_available_micros`, which keeps its old name in code). That ledger accepts spending only from planning-chat turns today: each spend row must name one, and only their reservations are held back. The PRD money tables (`prd_fund_credits`, `prd_ledger_entries`) are separate and do not touch that balance. So copying the PRD pattern would leave screen work uncharged. Leaf 5.1 extends the credit ledger and its reservations to screen work.

## Proposed board changes

The boards are moving from Linear to GitHub Issues. The items below are filed there once the new board works. The project boards that the product creates for each NGO stay on Linear.

- Update AI4DEV-250 (UI Design screen design): add the decisions and this plan's link to its description.
- Update AI4DEV-161 (UI Design backend parent): remove the "earlier scope" it keeps from 2026-09-21, which describes turn ownership.
- File one spike leaf (unit 2) under AI4DEV-161, and nine backend leaves (unit 5.1 to 5.9) plus a final wiring leaf (unit 6) under AI4DEV-163 (UI Design screen wiring).
- Correct `loop/decomp/req-036.md` and `loop/decomp/req-026.md`: they still name AI4DEV-162 as screen review, AI4DEV-163 as NGO handoff, and the Canceled AI4DEV-164 as the sign-off and package owner.
- Fix the coordinator proposal's sentence that the UI Design screen design "stays paused": the board shows AI4DEV-250 In Progress.
- File one item in the AI4PM-49 (proactive dev coordinator) tree, under AI4DEV-325 (coordinator development parent): the coordinator reads the screen and the accepted revision from the item, passes them to the build it starts, and tells a running build once about each newer revision. It is built and tested against a sample item, with two revisions that have the same title. Leaf 5.6 depends on it.
- Mark leaves 5.6 and 5.9 as blocked by the REQ-026 items for the Linear workspace and the development-item writer. If those have no items yet, they are filed with the REQ-026 tree.

## Risks

- **The handoff target is still open.** If the NGO's app goes to Lovable, which cannot import a repository, screen code in the repository may be rebuilt. D9 depends on this.
- **Preview hosting is unproven.** The spike settles it. If a static preview does not work, each project needs a running preview, which costs money per project.
- **Who pays for screen turns.** REQ-036 charges PRD authoring to the project's USD. In the pilot that money is a credit the platform grants to the NGO (d117). Screen turns are agent sessions and cost more than chat turns. The spike measures how much of a project's credit they use.
- **Two chats per screen can drift.** The NGO sees revision N while the volunteer makes revision N+1. Requests stay anchored to the revision the NGO saw, and the NGO chat shows when a newer revision exists.
