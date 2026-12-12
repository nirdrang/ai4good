# Volunteer home: review record

Requirement: REQ-014 (the volunteer dashboard), with REQ-007 for the invitation and the profile fields and REQ-036 for the PRD workspace and UI Design. Screen: the volunteer home, the first screen of the volunteer dashboard, and its profile editor, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/Am7bTs4hNp8i2U2s4QFhd4, version 15 (1797065185-00d4, published 2026-12-12).
Copy for screen build: `design/canvas/volunteer-home/project/` (all boards and `canvas.json`). The canvas player (`support.js`) is not committed.

## How this design was made

The founder delegated screen design on 2026-11-28 ("Fully autonomous I will review ui in a single pass."). On 2026-12-11 the coordinator started this item after the founder asked, through their personal agent, to keep working through the boards; the pilot plan now goes past Discovery to a closed PRD and signed-off screens in UI Design. Every product call below is the lead's and waits for the founder's review on the pull request. The persona reviews stand in for a walkthrough.

## Boards

- `Main.dc.html`: the whole screen in one component, with props `device` (`phone` or `desktop`) and `start` (`invited`, `new`, `prd`, `design` or `profile`).
- `Main` (phone) and `Desktop`: a new invitation, no project yet.
- `PhoneNew` / `DesktopNew`: no invitation and no project.
- `PhonePrd` / `DesktopPrd`: the assigned project while its PRD is open, with NGO answers waiting.
- `PhoneDesign` / `DesktopDesign`: the PRD is closed and UI Design is open.
- `PhoneProfile` / `DesktopProfile`: the profile editor.

Sample: Maya Chen, volunteer developer in Lisbon, GitHub mayachen-dev. Project: Volunteer shift scheduling, Harbor Community Kitchen (the same NGO and project as the intake, organisation home and invitation canvases). The invitation page, the PRD workspace, UI Design and the project page have their own canvases; here their buttons open a placeholder. The invitation placeholder offers "Act as if I accepted" and "Act as if I declined", and the PRD placeholder offers "Act as if I closed the PRD", so a reviewer can walk the whole journey on one board.

## What the screen does

1. The heading "Your work" greets the volunteer. On desktop the top bar has Your work and Your profile; on both sizes the Account button opens a dialog with the name, email and GitHub account, Your work, Your profile and Sign out.
2. An open invitation shows first, as a card with a green border: "Invitation · waiting for your answer", the project title, the NGO and its cause, the public summary, the skills it needs, "Read the brief and answer by 17 December 2026 (6 days left)" and "ai4good matched you on 10 December and emailed you". One button, "Read and answer the invitation", opens the invitation page. Accept and decline are on that page, not on the home.
3. After accepting, the home shows "Your project": title, NGO, "Code on GitHub", two step chips "1 · Write the PRD (now)" and "2 · UI Design", one line on what to do next, a "Questions to the NGO" box, "Open the PRD workspace", a locked "Open UI Design" with "Opens when you close the PRD." (pressing it opens nothing and the note says that UI Design opens when the PRD is closed in the PRD workspace), and "Project page". Right after accepting, the next line says "start writing the PRD"; later it says "keep writing". After declining, the home says ai4good will look for another match.
4. The questions box gives new answers since the last visit, questions still waiting and answered of total, quotes the oldest waiting question with its date, and links to the answers in the PRD workspace. A blue badge beside the title ("2 unread answers") opens the answers too. The new-answer count clears only when the volunteer reads the answers in the PRD workspace (on the board, "Act as if I read the answers"); opening the workspace, coming back, or closing the PRD leaves the counts as they were. A new project says no questions yet.
5. When the PRD is closed, the chips read "1 · PRD closed" and "2 · UI Design (now)", "Open UI Design" becomes the main button and comes first, and "Read the PRD" opens the read-only PRD. The next line says the volunteer's part in the pilot ends when they have signed off every screen (only the developer signs off, REQ-036).
6. With no invitation and no project, the home explains that ai4good matches by hand, that the invitation will show here and arrive by email, and that matching uses the profile, with "Check your profile".
7. The profile card (right column on desktop, below the work on a phone) shows the name, the GitHub link, public repositories, contributions this year and top languages from GitHub, skills, causes, hours a week, the bio and "Only ai4good sees this profile. It is not public."
8. The profile editor shows the GitHub figures read-only, then skills (chips with remove buttons and an add field, up to 40 characters each, duplicates noted), causes from the platform's existing set as checkboxes, hours a week (whole number 1 to 40), and the bio (up to 500 characters with a counter). Save checks every field; the error summary names each problem as a link to its field. Save returns to the home with "Your profile is saved."
9. Every way out of the editor with unsaved changes (Cancel, the phone back link, the desktop Your work tab, Account > Your work, Account > Sign out) asks "Discard your profile changes?" in a dialog that holds focus, and says what the volunteer is doing; Keep editing, Escape and a click outside keep the edits. The logo on Your work scrolls back to the top.

## Design decisions

Each row: the decision, why, the evidence, the result. PRD marks a decision that went to the PRD at the end.

| # | Decision | Why | Evidence | Result |
| --- | --- | --- | --- | --- |
| 1 | The home has three parts: open invitation, assigned project, private profile. No fuel, Lovable credit, completion credit or key reveal. | Pilot scope on the board item; the gateway and its key are roadmap (d110); the platform pays for AI in the pilot. | Board item text; d110; pilot plan. | PRD: REQ-014 clause, the other parts join when their requirements ship. |
| 2 | Accept and decline live only on the invitation page; the home card has one button. | Consent needs the brief and the first-project disclaimer, which belong to the invitation page; a one-tap accept on the home skips both. | REQ-007 consent gates; the invitation design thread. | PRD (REQ-014 clause). |
| 3 | The card shows the answer-by date and says the brief is read before answering. | Aligned with the invitation design: answer-by 7 days after the match; the brief is readable before accepting. Persona round 1 asked for a deadline. | Message from the invitation and consent design thread, 2026-12-11. | Applied. |
| 4 | The project shows two workspace steps, PRD then UI Design, and UI Design stays visible but locked with its reason until the PRD is closed. | The volunteer asks "when can I start designing"; a hidden button answers nothing. Close PRD opens UI Design (REQ-036). | REQ-036; persona round 1 found the answer at a glance. | PRD (REQ-014 clause). |
| 5 | The locked UI Design button is focusable (aria-disabled), not disabled. | Persona round 2: keyboard and screen-reader users never heard the reason. | round-2-claude.md hint. | Applied. |
| 6 | The NGO questions box gives counts, quotes the oldest waiting question with its date and links to the answers. | The volunteer's worry is keeping the NGO waiting; counts alone did not say whether to nudge. | Rounds 1 and 2 hints. | PRD (REQ-014 clause names the counts and the oldest waiting question). |
| 7 | Closing the PRD does not change the waiting count, and a new project says no questions yet. | Round 2 defects: the sample counts contradicted the story. | round-2-claude.md defects 2 and 3. | Fixed. |
| 8 | The profile is shown and edited on the home and marked private. | REQ-007 profile fields are what the hand match reads; REQ-014 forbids a public profile in v1. | REQ-007, REQ-014. | PRD (REQ-014 clause). |
| 9 | Skills are free text up to 40 characters; causes come from the platform's existing set; hours are a whole number 1 to 40; the bio is up to 500 characters. | REQ-007 says causes are chosen, never typed; the limits keep the match readable. The numbers are lead calls. | REQ-007. | Boards only. |
| 10 | Unsaved profile edits are never dropped without asking, on every way out, including sign out. | Round 1 found three ways that lost edits silently. | round-1-claude.md defects 2 to 4. | PRD (REQ-014 clause). |
| 11 | The Account dialog keeps Tab inside it and closes with Escape, Close or a click outside. | Round 1 defect 1: focus left the dialog. | round-1-claude.md. | Fixed. |
| 12 | The error summary lists each problem as a link that moves focus to its field. | Round 1 hint: the phone summary was far from the field. | round-1-claude.md. | Applied. |
| 13 | Volunteer navigation is Your work and Your profile, not the five-item starting hypothesis. | Open projects and Help have no screen in the pilot. | ui-ux-instructions section 6 called the nav a starting hypothesis. | Screen rules updated. |
| 14 | "Code on GitHub" sits under the NGO name. | Round 2: developers look for the repository first. | round-2-claude.md hint. | Applied. |
| 15 | New answers stay unread until the volunteer reads them in the PRD workspace; opening the workspace, coming back, or closing the PRD does not clear them. | Lanes disagreed: Codex (rounds 3, 5 and 6) lost the reminder when a visit cleared it; Claude and agy (round 5) expected both buttons to behave alike. Reading as the trigger satisfies both, and the read-only PRD still lets the volunteer read them (round 7, Codex and agy). | round-3-codex.md, round-5-*.md, round-6-codex.md, round-7-codex.md, round-7-agy.md. | PRD: AT-014.11 restated. Boards: "Act as if I read the answers" on the PRD placeholder. |
| 16 | The "unread answers" badge is a button that opens the answers. | Codex tapped it first (round 5 hint, round 8 defect). | round-5-codex.md, round-8-codex.md. | Applied. |
| 17 | The discard question is a dialog over the page: it holds focus, a click outside or Escape keeps editing, and the form behind it cannot change. | Codex round 5: the form stayed active; agy round 5: Escape failed after a click outside. | round-5-codex.md, round-5-agy.md. | Applied; AT-014.15 restated. |
| 18 | Pressing the locked "Open UI Design" explains the rule instead of doing nothing. | Aligned with the project page screen build, whose round 1 persona was confused by a silent button. | Message from the project page thread, 2026-12-12. | Applied; AT-014.10 restated. |
| 19 | After the PRD closes, "Open UI Design" comes before "Read the PRD". | Claude round 9: on the phone the next action was below the fold. | round-9-claude.md hint 1. | Applied. |
| 20 | Phone tap targets are at least 44 px (logo, skill remove, GitHub link); the skill row stays inside the card; long unbroken text wraps. | agy round 5 measured 20 px and 36 px targets and an 11 px overflow (Codex saw the overflow too); a 120-character word widened the desktop column. | round-5-agy.md, round-5-codex.md. | Fixed. |
| 21 | Enter in an empty skill field says "Type a skill first, then press Add.", like the button; a failed Add note gives way to the save error. | agy rounds 5 and 6. | round-5-agy.md, round-6-agy.md. | Fixed. |
| 22 | The next line says "start writing the PRD" right after accepting. | agy round 5 hint. | round-5-agy.md. | Applied. |
| 23 | The logo on Your work scrolls to the top and focuses the heading. | agy round 6: the logo did nothing while scrolled down. | round-6-agy.md. | Fixed. |
| 24 | The volunteer signs off the screens; the NGO does not. The next line says the volunteer's part ends when they have signed off every screen. | The board said the NGO signs off, which REQ-036 forbids. | Interrogate, Claude adversary. | Fixed. |
| 25 | After the PRD closes, a question still waiting reads "not answered before the PRD closed". | The closed workspace marks it as an open point the NGO can no longer answer. | Interrogate, Codex adversary; REQ-036 after close. | Fixed; AT-014.11 restated. |
| 26 | "Code on GitHub" appears once the PRD workspace has opened, because the first open creates the repository. | REQ-036 creates the repository on first open; the link pointed at nothing before that. | Interrogate, Codex adversary. | Fixed; AT-014.09 restated. |
| 27 | Keep editing returns focus to the control that opened the question; edits put back to the saved values leave without asking; Add and Save use the same skill length check; Escape works in the Account dialog after a click on its text. | Codex round 10; interrogate adversaries. | round-10-codex.md; interrogate reports. | Fixed. |
| 28 | Until the PRD workspace first opens, the card says "the repository is created when you first open the PRD workspace" in place of the link. | Round 11: both lanes found the link missing after accepting, with no reason given. | round-11-claude.md, round-11-codex.md. | Fixed; AT-014.09 restated. |

### Hints declined

| Hint | Lanes | Why declined |
| --- | --- | --- |
| Show the project's length or hours a week on the invitation card | Claude round 2 | The confirmed brief, on the invitation page, carries scope; the home card shows only the public listing. |
| Say on the PRD card whether closing the PRD is allowed with a question open | Claude round 1 | Close PRD rules belong to the PRD workspace (REQ-036), not the home. |
| Return to the page the volunteer was on after sign-in | Claude round 1 | Sign-in is its own screen; the home is the volunteer's landing page. |
| Escape on a placeholder goes back | Claude round 2 | Placeholders stand in for other screens. |
| Shorten the profile card on the phone home | Claude round 2 | The invitation and the project already come first; the profile follows. |
| Say that Sign in uses GitHub | Claude round 2 | The sign-in screen (its own canvas) owns this. |
| Put the answer-by date next to the invitation tag | Claude rounds 5 and 7 | The date sits next to the button it applies to, and the whole card fits on the first phone screen (tag at 193 px, date at 434 px, button at 556 px of 844). |
| A reminder line or a nudge for a question still waiting | Claude round 5 | Chasing the NGO belongs to the PRD workspace (REQ-036). |
| Warn when closing the PRD with a question open | Claude rounds 5, 6, 8, 9 and 10 | Close PRD is in the PRD workspace (REQ-036); the home keeps showing the waiting question honestly. |
| A "Your profile" link in the phone header | Claude rounds 5, 7, 8 and 10 | The phone header keeps the logo and Account; the profile is one tap away in Account and on the home card. |
| Say how long matching usually takes | Claude rounds 5, 7 and 8 | There is no measured matching time in the pilot; a promise would be invented. |
| Show the time commitment on the invitation | Codex round 5, Claude round 10 | The confirmed brief on the invitation page carries scope (REQ-007). |
| Preview the newest NGO answer on the home | Claude rounds 6, 8 and 9 | Answers are read in the PRD workspace, where they mark as read; the home keeps counts and the oldest waiting question. |
| Larger plus and minus buttons for hours | Claude round 5 | The number field opens the numeric keypad on a phone; screen build uses the native field. |
| A sticky Save on the phone profile | Codex round 5 | The form is one screen of fields plus the bio; screen build can revisit with real keyboards. |
| A cap on the number of skills | agy round 5 | No requirement limits it; the match reads the list by hand. |
| A note after "Act as if I read the answers" | Claude rounds 7 and 10 | Placeholder-only control; the PRD workspace canvas owns the real reading. |
| "Nothing to save" when saving with no change | Claude rounds 8 and 9 | Saving an unchanged profile is harmless and the confirmation is still true. |
| Keep the typed text after a duplicate skill | Claude round 9 | The note names the existing skill; retyping a variant is one step. |

### Known gaps

- The PRD workspace must show the NGO's answers, and mark them read, also after the PRD is closed; today's read-only workspace shows only the side chat (interrogate, Codex adversary). The wiring leaf names this dependency on REQ-036.
- The pilot home shows one project. When the full dashboard ships, AT-014.01 (all current projects) and REQ-007's open candidacies need a place on this screen.

### Limits of separate boards, carried to screen build

- Keyboard scrolling (Page Down, Space) needs a click first, because each board scrolls an inner box (agy round 6). The real screen scrolls the page.
- The browser Back button and the phone back gesture leave the board, because each board is one page. Screen build gives each view a real route, and the unsaved-changes question covers the browser Back too (round 2 defect 1).

## Persona reviews

Each round ran three lanes on the same prompt (`loop/items/AI4DEV-301/codex-review/prompt.txt`): Codex gpt-6.2-sol at xhigh, agy gemini-4-neon-high, and Claude Opus at medium. Reports are in `loop/items/AI4DEV-301/codex-review/`.

| Round | Canvas | Claude | Codex | agy | What changed |
| --- | --- | --- | --- | --- | --- |
| 1 | early | 4 defects | not signed in | not signed in | Account focus trap; unsaved edits guarded on every way out (rows 10, 11, 12). |
| 2 | early | 3 defects | not signed in | not signed in | Sample counts; long skill note; locked button focusable (rows 5, 7, 14). |
| 3 | early | ALL WORKS | 3 defects | ALL WORKS | Unread kept after a plain visit; empty Add note; discard prompt keys. |
| 4 | 7 | 2 defects | 3 defects | hung, no report | Long chip overflow; Account focus on the current page; logo hidden when signed out. |
| 5 | 8 | 1 defect | 3 defects | 3 defects | Rows 15, 17, 20, 21, 22. |
| 6 | 9 | ALL WORKS | 2 defects | 3 defects | Rows 15, 21, 23. |
| 7 | 10 | ALL WORKS | 3 defects (2 are browser Back) | 1 defect | Answers readable after the PRD closes (row 15); row 18; browser Back put out of the prompt's scope. |
| 8 | 11 | ALL WORKS | 1 defect | ALL WORKS | Row 16. |
| 9 | 12 | ALL WORKS | ALL WORKS | quota reached, no run | Row 19 (hint). |
| 10 | 13 | ALL WORKS | 2 defects (1 is the board scrolling limit) | not run (quota) | Row 27. |
| 11 | 14 | 1 defect | 1 defect (the same) | not run (quota) | After interrogate (rows 24 to 27); row 28. |
| 12 | 15 | ALL WORKS | ALL WORKS | not run (quota) | None. |

agy's last run (round 8, canvas 11) ended ALL WORKS. Its Gemini quota then ran out (resets about 3.5 hours later), so it did not see canvases 12 and 13. Claude and Codex reviewed every later canvas.

## Completion

The screen is complete in both sizes: every lane ended ALL WORKS on the boards this stage keeps, and both the phone and the desktop boards carry every view. Screen build takes the limits listed above (browser Back, keyboard page scrolling).
