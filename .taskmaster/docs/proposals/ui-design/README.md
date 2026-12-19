# UI Design: plan

Status: proposal, waiting for the founder's decisions. Nothing here is filed on the board yet.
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

## The data shape

- **Screen.** Belongs to one project. Has a title, the journey it belongs to, the user stories and acceptance criteria it covers, its current revision, and a review status.
- **Revision.** A numbered version of one screen. Records the commit in the project repository, the preview, and the volunteer turn that made it. Never changes after it exists.
- **First draft.** When the PRD closes, a background job proposes the screen inventory and the AI drafts revision 1 of each screen. No human turn is needed. The NGO chat of a screen opens with revision 1.
- **Volunteer screen chat.** The volunteer and the AI. After revision 1, only this chat can make a new revision.
- **NGO screen chat.** The NGO and the AI, one lasting chat per screen. It reads the current revision. It never makes a revision.
- **Request.** Made by the AI from the NGO screen chat when the NGO asks for it, the same way Mark answer complete works in the PRD side chat. It is a question or a change request, anchored to the screen and the revision the NGO saw. States: Open, Answered, Accepted in revision N, Declined with a reason the NGO sees.
- **Volunteer question.** The volunteer can still ask the NGO a question about a screen. It reuses the PRD question and side chat flow.
- **Sign-off.** The volunteer, the revision, the time, and the requests that were open or settled at that moment.

Review status of a screen: Not started, In review, Changes requested (an NGO request is open), Waiting for NGO (a volunteer question is open), Signed off. These are review states, not project lifecycle states. This is five states where REQ-036 has four (its design acceptance criterion "all four review states"): In progress becomes In review, and Changes requested is new. The doc-sync in unit 3 changes that criterion.

## Decisions for the founder

Each decision has a recommendation. The plan below follows the recommendation until the founder answers.

**D1. Sign off per screen or per flow.**
Recommendation: per screen, with a flow check that warns but does not block. REQ-036 already rules that Build starts after one signed-off screen, and a push-mode coordinator gains from small units. Gaps between screens are real, so before a sign-off the AI walks the screen's journey across its neighbours and lists gaps. The volunteer can sign off anyway, as with Close PRD.

**D2. Fidelity, and a later sign-off for the look.**
Recommendation: screens use the default look of the component library, with no brand colours or custom styling. The look is a separate later step and is outside the pilot. A separate look sign-off now adds a second review loop for no build gain.

**D3. Must every element link to an acceptance test.**
Recommendation: no, link per screen. Each screen lists the acceptance criteria it covers. A coverage check shows any acceptance criterion that needs a screen and has none, and any screen with no criterion. Per-element links are slow to keep current and break with each revision.

**D4. Does the AI attach a ready-made proposed change to a request.**
Recommendation: yes, as written text only. The request carries what to change and which acceptance criterion it touches. Nothing runs until the volunteer accepts it, and accepting starts a normal volunteer turn that makes the revision. This keeps the founder's rule that the NGO's AI never changes the screen, and it cuts the volunteer's work on small fixes.

**D5. Does sign-off need the NGO's explicit OK.**
Recommendation: no explicit OK. Sign-off is off while an NGO request on that screen is Open, and while a volunteer question to the NGO about that screen is unresolved (REQ-036 already blocks on the latter). The NGO can mark a screen "Looks right". Signing off without that mark shows a warning with Sign off anyway, the same pattern as Close PRD.

**D6. How sign-off hands work to the proactive coordinator.**
Recommendation: sign-off records the sign-off and two outbox events in one database transaction. One event creates or updates the screen's one UI development item on the project's board (REQ-036 already says this). The other is a "screen signed off" wake event for the coordinator's inbox. The board write runs from the outbox and retries until Linear accepts it, so a Linear failure never leaves a sign-off without its item or its wake. The coordinator proposal (AI4PM-49 (proactive dev coordinator), docs in `../proactive-dev-coordinator/`) plans the inbox and wake loop as its first step. In push mode it starts the build item when nothing blocks it. UI Design does not wait for the coordinator: until the coordinator exists, the event has no reader and the item sits on the board.

This follows REQ-036, which has both an item per sign-off and one planning package job after the last sign-off. REQ-036 also contradicts itself here: an acceptance criterion keeps the development tree empty until the planning package, and the UI item needs a PM requirement link before the package exists. The doc-sync in unit 3 settles both: the item per sign-off is the one exception to the empty tree, and it links to the kickoff-seeded PM requirement. The description of AI4DEV-250 (UI Design screen design) mentions only the job after the last sign-off. Unit 3 corrects that description.

**D7. Drop turn ownership from the 2026-09-21 contract.**
Recommendation: yes. Use the PRD workspace model: no turns, both humans work at the same time, each chat queues its own messages.

**D8. Can the NGO start a screen discussion without a question from the volunteer.**
Recommendation: yes. Every screen has its NGO chat from the moment the screen has a first revision. This differs from the PRD workspace on purpose.

**D9. Where the screens live and how the NGO sees them.**
Recommendation: real code in the project repository, in a `screens/` folder, with sample data only, built with React, Tailwind and shadcn/ui. v0 imports any GitHub repository, so this keeps the handoff path open. The PRD today makes Lovable mandatory (REQ-021) and has the NGO set up Lovable against the repository the platform creates. Lovable cannot import an existing repository (checked in its docs on 2026-10-25), so that PRD text already does not work, with or without screens in the repository. Each revision builds a static preview that the platform stores and shows in a sandboxed frame, so no per-project server is needed. This is unproven and gets a spike (unit 2 below). Choosing the handoff target changes REQ-021, and the choice can change this decision.

## Work, in order

Each unit ends in something a reviewer can check. Board item text follows the controller's screen stages (`.claude/skills/controller/screen-stages.md`).

1. **Founder decisions.** The founder answers D1 to D9. Evidence: the answers in the thread, saved in project memory.
2. **Spike: the AI drafts a screen and its preview.** One agent session takes a closed sample PRD, writes one screen under `screens/` in a test repository with sample data, and builds a static preview the platform can show. Measure time and cost per revision. Evidence: the branch, the preview, the measured numbers. New item, proposed under AI4DEV-161 (UI Design backend parent). Can run in parallel with unit 3.
3. **Screen design of the UI Design screen.** AI4DEV-250 (UI Design screen design), already on the board, In Progress with only a brief. The ui-design skill runs it: a Claude Design canvas in desktop and phone sizes, with volunteer and NGO personas. It ends by updating REQ-036 and `design/design-ui-contract.md` for D1 to D9 through doc-sync, and by writing the acceptance tests as pending stubs. Its description needs the decisions added.
4. **Screen build.** AI4DEV-162 (UI Design screen build), already on the board. Real components on sample data.
5. **Screen wiring, split into backend leaves.** The screen stages put the backend inside screen wiring, AI4DEV-163 (UI Design screen wiring). This backend is too large for one pull request, so AI4DEV-163 becomes a parent with these leaves, each its own pull request:
   1. Screen inventory and first drafts from the closed PRD: the AI proposes screens per journey with their acceptance criteria and drafts revision 1 of each, and the volunteer edits the list. When the PRD was closed with no technical scope, the inventory is empty: the volunteer adds screens by hand, or confirms that the project has no screens, which counts as the last sign-off for the planning package.
   2. Volunteer screen chat and revisions: a volunteer turn makes a commit in the project repository and a preview. Depends on unit 2.
   3. NGO screen chat and requests, reusing the PRD side chat pattern, including D4 proposals.
   4. Volunteer questions to the NGO about a screen, reusing the PRD question flow.
   5. Sign-off and reopen: revision lock, the D5 rule, the D1 flow check, the item upsert, and the D6 wake event.
6. **Wire the screen.** The last leaf of AI4DEV-163 replaces the sample-data transport with the real one and runs the screen's acceptance tests at the integration tier, as the screen stages say.

The planning package after the last sign-off stays where REQ-036 already has it. This plan does not change it.

## Proposed board changes

Nothing is filed until the founder agrees.

- Update AI4DEV-250 (UI Design screen design): add the decisions and this plan's link to its description.
- Update AI4DEV-161 (UI Design backend parent): remove the "earlier scope" it keeps from 2026-09-21, which describes turn ownership.
- File one spike leaf (unit 2) under AI4DEV-161, and five backend leaves (unit 5.1 to 5.5) plus a final wiring leaf (unit 6) under AI4DEV-163 (UI Design screen wiring).
- Fix the coordinator proposal's sentence that the UI Design screen design "stays paused": the board shows AI4DEV-250 In Progress.
- File nothing for the coordinator wake reader. It belongs to the AI4PM-49 (proactive dev coordinator) tree.

## Risks

- **The handoff target is still open.** If the NGO's app goes to Lovable, which cannot import a repository, screen code in the repository may be rebuilt. D9 depends on this.
- **Preview hosting is unproven.** The spike settles it. If a static preview does not work, each project needs a running preview, which costs money per project.
- **Who pays for screen turns.** REQ-036 charges PRD authoring to the project's USD. The founder said on 2026-11-27 that the platform pays for AI in the pilot; that is in project notes, not yet in the decision log. Screen turns are agent sessions and cost more than chat turns. The spike measures this, and the founder decides who pays.
- **The coordinator rule conflict.** REQ-026 says the coordinator never pushes. The coordinator proposal changes that through doc-sync. D6 needs that change before the coordinator acts on the wake event.
- **Two chats per screen can drift.** The NGO sees revision N while the volunteer makes revision N+1. Requests stay anchored to the revision the NGO saw, and the NGO chat shows when a newer revision exists.
