# Project page: review record

Requirement: REQ-010 (the project page), with REQ-036 for the PRD and UI Design workspaces and REQ-032 for the reference files. Screen: the public project page and the private workspaces panel of its participants, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/YRCFnvr4yRtv1YY4oJpNRj, version 1796979139-73fc (interrogate fixes and round 8).
Copy for screen build: `design/canvas/project-page/project/` (all boards and `canvas.json`). The canvas player (`support.js`) is not committed.

## How this design was made

The founder delegated screen design on 2026-11-28 ("Fully autonomous I will review ui in a single pass."). On 2026-12-11 the coordinator started this item after the founder asked to keep working through the boards; the pilot now goes past Discovery to a closed PRD and signed-off screens in UI Design. The board item set the pilot scope: project identity and the ways into the PRD and UI Design workspaces for the NGO and the assigned volunteer, while the requirement tree, activity, cadence and money wait. Every product call below is the lead's and waits for the founder's review on the pull request. The persona reviews stand in for a walkthrough.

## Boards

- `Main.dc.html`: the whole page in one component, with props `device` (`phone` or `desktop`), `viewer` (`ngo`, `volunteer` or `public`) `stage` (`open`, `prd` or `design`) and `waiting` (`yes` or `no`: whether a question waits for the NGO).
- `Main` (phone) and `Desktop`: Dana, the kitchen admin, while Maya writes the PRD.
- `PhoneVolunteer` / `DesktopVolunteer`: Maya, the assigned volunteer, while she writes the PRD.
- `PhoneDesign` / `DesktopDesign`: Dana after the PRD is closed, in UI Design.
- `PhonePublic` / `DesktopPublic`: a signed-out visitor, in UI Design.
- `PhoneOpen` / `DesktopOpen`: Dana before a volunteer is matched.
- `DesktopCaughtUp`: Dana while the PRD is written, with no question waiting (added after interrogate).

Sample: Volunteer shift scheduling, posted by Dana Okonkwo, admin of Harbor Community Kitchen (United Kingdom, vetted). Maya Chen (GitHub mayachen-dev) accepted on 2 December and closed the PRD on 9 December in the UI Design sample. The same NGO, project and volunteer as the intake, organisation home, volunteer home and invitation canvases. The PRD workspace, UI Design, the brief, Your projects, Your work, the public list, the sign-in page and the files open a placeholder with a way back.

## What the screen does

1. The project card: the stage chip, the title, the NGO with its initials, country and "Vetted by ai4good", then the volunteer, the code link (or "No code yet" before a match), the size and the causes. A participant also sees which parts are private ("Everything here is public except Your workspaces, the reminder to answer, and opening the files" for the NGO) and "See what anyone sees".
2. When the NGO is holding things up, an amber control under the stage chip says so ("Maya is waiting for 2 answers from you", or "for your answer about 1 screen" in UI Design) and moves focus to the button that answers. With no question waiting it is absent and the chip reads "Now".
3. Your workspaces, for the NGO admin and the assigned volunteer only, marked private: the PRD workspace and UI Design. Each has a written state (Waiting for you, Now, Locked, Closed, Not started) and one line on what happens next. While the PRD is open the NGO's button is "Answer Maya's 2 questions" and the volunteer's is "Open the PRD workspace"; UI Design shows locked with who opens it, and pressing it explains instead of opening. After the PRD closes, UI Design comes first ("Review Maya's screens" for the NGO, "Open UI Design" for the volunteer) and the PRD reads "Closed" with "Read the PRD". Before a match the panel has no button.
4. Where the project is: six steps (request posted, planning chat, volunteer matched or looking for a volunteer, requirements, UI Design, building), each done, now or not yet by its mark, and in words for screen readers.
5. What the kitchen needs: the public request text, the posted date, the urgency and "Read the full brief", for every viewer.
6. What the tool will do: before the PRD closes, a plain empty state; after it closes, the requirements of the closed PRD with priority and status, and "0 of 5 must-haves done". The screen-build sample marks one must-have done and one in progress, because building starts once a screen is signed off, so it reads "1 of 5 must-haves done".
7. Reference files: name, type, size, "added by the kitchen", date and description for every viewer; Open only for the NGO admin, the assigned volunteer and the platform admin; one public note says who can open the files, and only the NGO sees the advice to add only files without real names or private details.
8. See what anyone sees switches a participant to the exact public page under a fixed notice, with Back to your view (the phone header Back does the same).
9. The header: on desktop, Your projects and Public projects for the NGO, Your work for the volunteer, Public projects for a visitor; on a phone, Back to the same place. Account opens a dialog with name, email, role, Sign out and Close; Tab stays inside it and Escape closes it. Sign out shows the public page with a notice and puts focus on Sign in. The sign-in placeholder signs back in, or cancels.
10. Every control is at least 44 px high and nothing scrolls sideways at 390 px.

## Design decisions

Each row: the decision, why, the evidence, the result. PRD marks a decision that went to the PRD (decision d112) at the end.

| # | Decision | Why | Evidence | Result |
| --- | --- | --- | --- | --- |
| 1 | Pilot page: identity, stage steps, need and brief, requirement list after PRD close, file metadata, and the private workspaces panel. Activity, Q&A log, fuel and Lovable, cadence and repo signals are not drawn. | The board item's pilot scope; the platform pays for AI in the pilot and no build runs yet, so money and code signals would be empty. | Board item text; pilot plan; d110. | PRD (REQ-010 clause; the full-page clauses stand). |
| 2 | One page for every viewer; the private parts are the workspaces panel, the NGO's waiting reminder, the file Open buttons, the scope note and the NGO's file advice. Every other section reads the same for every viewer. | REQ-010's two-layer rule: the public projection is identical, private workspaces sit outside it (d80). | REQ-010, AT-010.01. | PRD. |
| 3 | The panel lists the PRD workspace then UI Design, each with a written state and one next-step line; UI Design stays visible but locked with who opens it. | The participants' question is "what do I do now and when does the next part open". Aligned with the volunteer home design (its decisions 4 and 5). | Volunteer home review record; REQ-036 (Close PRD opens UI Design). | PRD. |
| 4 | Pressing the locked UI Design button explains instead of opening; it stays focusable, not disabled. | Round 1: the disabled-looking button did nothing and said nothing (4 defects, Claude lane). | round-1-claude.md defects 1 to 4. | Fixed. |
| 5 | The NGO's button names the action ("Answer Maya's 2 questions") and an amber control near the title says Maya is waiting and moves focus there; in UI Design the same for the screen question; the state chip reads "Waiting for you". | Dana's worry is keeping Maya waiting; three lanes asked for the waiting signal near the top, with its age. | Rounds 1 to 4 hints (Claude, Codex, agy). | PRD (waiting count, oldest age, one control). |
| 6 | After the PRD closes, UI Design is listed first and the PRD shows "Closed" with Read the PRD. Workspace entries are not numbered. | Round 3 (agy): the active step was below the closed one on a phone. | round-3-agy.md hint. | PRD. |
| 7 | "See what anyone sees" previews the public page without signing out; a fixed notice says the brief, file names and descriptions are public; Back to your view and the phone Back return. | Rounds 1 and 2 (Claude, Codex) asked for it; checking privacy by signing out was the only way. | round-1-claude.md, round-2-codex.md hints; round-3-codex.md defect 2. | PRD. |
| 8 | The uploader of a file is "the kitchen" for every viewer, never a person. | Showing "Dana" to participants and "the kitchen" to the public broke the equality rule for file metadata; a stranger learns no staff name. | AT-010.01; round 1 privacy hint. | PRD. |
| 9 | "Read the full brief" is public, in the need section, for every viewer. | The Discovery brief is on the public card since d96; a participant-only brief button broke the equality rule. | d96, AT-010.01. | Boards. |
| 10 | Before a match the step reads "Looking for a volunteer", the panel has no button and its private note names only the admin. | Round 1: the open-stage page still named Maya; rounds 2 and 3: "Volunteer matched" contradicted "looking". | round-1-claude.md text notes; round-2-codex.md, round-3-agy.md hints. | Fixed. |
| 11 | Plain words beside product terms: "The PRD is the list of what the tool must do"; building "starts once the first screen is signed off" (REQ-036 lets Build start after one signed-off screen); no "pilot" or "canvas" in the copy. | Every lane stumbled on PRD and pilot; the terms stay because the workspaces carry them. | All rounds. | Boards. |
| 12 | The NGO alone sees a line under the public file note: add only files without real names or private details. | Round 2 (Claude) privacy worry. | round-2-claude.md hint. | Boards. |
| 13 | The header goes first in the Tab order; on load the page body takes the keyboard so Page Down scrolls. | Round 1 defect 7 (keys did nothing), rounds 3 and 4 defects (Tab skipped the header). In the coded screen the document scrolls, so this only shapes the board. | round-1-claude.md, round-3-codex.md, round-4-codex.md. | Fixed on the boards. |
| 14 | Signing in from the public page signs in as Dana in the preview, with a Cancel button; signing out puts focus on Sign in. | Round 4 (Codex) defect: the public board could not sign in; agy asked for Cancel. | round-4-codex.md, round-4-agy.md. | Fixed. |
| 15 | Moving to the answer button scrolls only the page body, so the header stays in view. | Round 4 (Codex) defect: the header was cut off. | round-4-codex.md defect 1. | Fixed. |
| 16 | Dates agree with the story: Maya accepted on 2 December and closed the PRD on 9 December. | Round 1: the closed date came before the accept date. | round-1-claude.md text notes. | Fixed. |
| 17 | Pop-ups cover the whole page, header included, and signing out closes any open pop-up and returns to the top. | Round 5 (Codex): Account opened over a placeholder and sign-out left it open; round 6 (Codex): the signed-out notice was out of view. | round-5-codex.md, round-6-codex.md. | Fixed. |

### Hints declined

| Hint | Lanes | Why declined |
| --- | --- | --- |
| Hide or fully disable the locked UI Design button | Claude, agy (rounds 2 to 5) | The volunteer home keeps the same button focusable with its reason (its decision 5); a screen-reader user hears the reason only from a focusable control. |
| Rename PRD and UI Design ("Agree what the tool should do", "Review the screens") | Codex, agy | The workspaces and the volunteer screens use these names; the page explains each in plain words. |
| A rough time to UI Design ("usually a week") | Claude | No data yet; the topics count is the honest signal. |
| A step after Building (handover) | agy, Claude | Building and handover are after the pilot and not designed. |
| Phone Back reads "Your projects"; Public projects on the phone header | Claude, agy | Same pattern as the organisation home; the Back button's accessible name says where it goes. |
| A note that the volunteer agreed to show the GitHub name | Claude | The invitation design's first-consent disclaimer covers it (REQ-007). |
| The amber waiting control opens the questions directly | Claude | It moves focus to the button that opens them, so the user sees what opens before it opens. |
| "Answer now" opens the PRD workspace directly | Claude, Codex (round 7) | It moves focus to the one button that opens the workspace, beside the topic counts and the question age; two controls that open the same place would split one action. Screen build can revisit with the real workspace. |
| "Welcome back" after sign-in | Claude | Sign-in has its own screen; the workspaces returning is the signal. |
| Escape leaves the public preview | Claude | The boards add no global key handlers; Back to your view stays on screen. |

### After interrogate

Three adversaries (Codex GPT-6.2 Sol xhigh, Gemini 4 Neon high, Claude Opus medium) reviewed commit 3fd00eb. Each finding below was rerun against the boards or the text and changed the design.

| # | Finding (lanes) | Change |
| --- | --- | --- |
| I1 | The GitHub link was 17 px high (all three). | The link is at least 44 px high on every board. |
| I2 | The NGO's waiting reminder sat outside the private panel, against "everything is public except Your workspaces" (Opus, Gemini). | The scope note names the reminder; AT-010.24 and the PRD clause list the private parts outside the equality rule. |
| I3 | The private note said ai4good sees the panel, the PRD clause said no one else does (Opus, Gemini). | The panel is for the NGO admin and the assigned volunteer only; the notes no longer name ai4good. |
| I4 | The file Open button was for participants only, but REQ-032 and AT-010.10 let the platform admin download (all three). | AT-010.24 and AT-010.31 give the platform admin the Open button and no panel. |
| I5 | No board showed the NGO with nothing to answer (Opus, Codex). | New prop `waiting` and board `DesktopCaughtUp`: chip "Now", no reminder, "Open the PRD workspace". |
| I6 | The UI Design reminder had no test (Gemini). | AT-010.26 and the PRD clause cover it. |
| I7 | AT-010.27 said UI Design starts after a volunteer accepts; the board says it opens when the PRD closes (Codex, Gemini). | The test matches the board, which matches REQ-036. |
| I8 | Step states were words only for screen readers, the test asked for visible words (Codex, Gemini). | The test asks for the mark plus words for screen readers. |
| I9 | The requirement list after PRD close conflicted with REQ-036, which writes PM requirements after the last screen sign-off (Codex, Gemini). | The list reads from the closed PRD (test and clause). |
| I10 | "Building starts after every screen is signed off" conflicted with REQ-036 (Gemini). | Copy: Maya can start building any screen once it is signed off. |
| I11 | The brief line and file note differed by viewer inside public sections (Gemini). | One brief line and one file note for every viewer; the NGO's advice is its own line. |
| I12 | The preview header keeps the account, the test said "exactly" (Opus, Codex); AT-010.31 offered the brief before publication (Codex); Account dialog keys had no test (Codex). | AT-010.29 says the page body; AT-010.31 starts from a published project; AT-010.32 covers the dialog keys. |

Declined: the locked UI Design button explains itself on press, while the volunteer home design (not yet merged) has its locked button do nothing (Codex). Round 1 showed a silent button confused the persona; the two screens should agree at screen build.

Persona round 8 then ran on all eleven boards; every lane ended ALL WORKS. Two of its hints were applied as copy: the Building step says Maya can start building any screen once it is signed off (Claude: it looked stuck), and the NGO's scope note names the reminder only while one shows (Claude). A headless Chromium probe of all eleven boards then showed no page errors, no control under 44 px and no sideways scroll.

## Persona reviews

Each lane drove the canvas boards, served locally with the canvas player, in headless Chromium, and judged its own screenshots. The same prompt on three models: Codex GPT-6.2 Sol (high), Gemini 4 Neon (high) through the Antigravity CLI, and Claude Opus (medium). Persona: Dana Okonkwo, the kitchen's only admin, not technical, mostly on a phone, worried about keeping Maya waiting and about privacy. Reports: `loop/items/AI4DEV-302/codex-review/`.

| Round | Looks (Claude, Codex, agy) | Clarity | Sure what happens next | Does not work (Claude, Codex, agy) | Changed after |
| --- | --- | --- | --- | --- | --- |
| 1 | 8, –, – | 7, –, – | 6, –, – | 7, –, – | Locked button explains; public sign-in text; keyboard scrolling; open-stage copy without Maya; dates; public note; waiting age; volunteer can read the brief |
| 2 | 8, 8, – | 8, 7, – | 7, 8, – | 0, 1, – | Public sign-in keeps the place; Answer Maya's 2 questions; See what anyone sees; one name for the PRD stage; plain words for building; file privacy note; brief public; uploader is the kitchen; Looking for a volunteer |
| 3 | 8, 8, 9 | 8, 7, 8 | 7, 8, 9 | 0, 2, 0 | Header first in Tab order; preview notice fixed under the header; phone Back leaves the preview; waiting control near the title; UI Design first after PRD close; Waiting for you chip; Sign in and come back |
| 4 | 8, 8, 9 | 9, 7, 8 | 8, 8, 8 | 0, 3, 0 | Jump scrolls the body only; body takes the keyboard on load; public board signs in; Cancel on sign-in; waiting control in UI Design; focus on Sign in after sign out |
| 5 | 8, 8, 9 | 8, 7, 8 | 7, 8, 8 | 0, 2, 0 | Pop-ups sit above the sticky header, so nothing behind them can be pressed; signing out closes an open pop-up |
| 6 | 8, 8, 9 | 8, 7, 8 | 8, 9, 8 | 0, 1, 0 | Signing out returns to the top, where the signed-out notice is; the waiting control ends with "Answer now" |
| 7 | 8, 8, 9 | 8, 8, 9 | 8, 9, 9 | 0, 0, 0 | Nothing: every lane ended ALL WORKS |
| 8 | 8, 8, 9 | 8, 8, 8 | 7, 7, 9 | 0, 0, 0 | After interrogate, with the new board: every lane ended ALL WORKS; two copy hints applied (see After interrogate) |

## Completion

The screen is complete in both sizes (lead's call, 2026-12-11). All eleven boards passed round 8 on all three lanes with no defect, and both sizes were reviewed in every round, so the phone does not move to screen build. Screen build takes the boards as they are; real routes and browser history (the phone Back leaving the site from a placeholder, round 3 Claude) belong to screen wiring.

## PRD and contract changes

Decision d112 (`loop/state/decisions.jsonl`). REQ-010 gains one clause, "Your workspaces (pilot)", in `loop/out/pure-s4-req-007-012.md`, assembled into `.taskmaster/docs/prd-mvp.md` and `requirements/req-010.md`. Row 13 of `design/ui-ux-instructions.md` names the pilot design. Acceptance tests AT-010.24 to AT-010.32 are new, pending, in a new suite `tests/at/suites/req-010/` that registers all 32 ids; the manifest gains D6 Project page with its three stage leaves, and the screen wiring leaf verifies 24 to 32.

Known gaps: the full requirement tree with hierarchy (AT-010.06), activity, the Q&A log, fuel and Lovable status, cadence and repo signals, and NGO file add and remove from the page (AT-010.11) are not on the pilot design; their clauses and tests stand. AT-010.08 (the full tree on every public project) also stands for screen wiring. The locked UI Design button differs from the volunteer home design (see After interrogate). The decision number d112 may collide with sibling design threads (the volunteer home uses d111).
