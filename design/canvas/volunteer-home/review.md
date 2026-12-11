# Volunteer home: review record

Requirement: REQ-014 (the volunteer dashboard), with REQ-007 for the invitation and the profile fields and REQ-036 for the PRD workspace and UI Design. Screen: the volunteer home, the first screen of the volunteer dashboard, and its profile editor, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/Am7bTs4hNp8i2U2s4QFhd4, version VERSION.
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
2. An open invitation shows first, as a card with a green border: "Invitation · waiting for your answer", the project title, the NGO and its cause, the public summary, the skills it needs, "Read the brief and answer by 17 December 2026 (6 days left)" and "ai4good matched you on 10 December and emailed you". One button, "Read the invitation", opens the invitation page. Accept and decline are on that page, not on the home.
3. After accepting, the home shows "Your project": title, NGO, "Code on GitHub", two step chips "1 · Write the PRD (now)" and "2 · UI Design", one line on what to do next, a "Questions to the NGO" box, "Open the PRD workspace", a locked "Open UI Design" with "Opens when you close the PRD.", and "Project page". After declining, the home says ai4good will look for another match.
4. The questions box gives new answers since the last visit, questions still waiting and answered of total, quotes the oldest waiting question with its date, and links to the answers in the PRD workspace. Opening the PRD workspace clears the new-answer count. A new project says no questions yet.
5. When the PRD is closed, the chips read "1 · PRD closed" and "2 · UI Design (now)", "Open UI Design" becomes the main button and "Read the PRD" opens the read-only PRD. The next line says the pilot ends when the NGO signs off the screens.
6. With no invitation and no project, the home explains that ai4good matches by hand, that the invitation will show here and arrive by email, and that matching uses the profile, with "Check your profile".
7. The profile card (right column on desktop, below the work on a phone) shows the name, the GitHub link, public repositories, contributions this year and top languages from GitHub, skills, causes, hours a week, the bio and "Only ai4good sees this profile. It is not public."
8. The profile editor shows the GitHub figures read-only, then skills (chips with remove buttons and an add field, up to 40 characters each, duplicates noted), causes from the platform's existing set as checkboxes, hours a week (whole number 1 to 40), and the bio (up to 500 characters with a counter). Save checks every field; the error summary names each problem as a link to its field. Save returns to the home with "Your profile is saved."
9. Every way out of the editor with unsaved changes (Cancel, the phone back link, the desktop Your work tab, Account > Your work, Account > Sign out) asks "Discard your profile changes?" and says what the volunteer is doing; Keep editing and Escape keep the edits.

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

### Hints declined

| Hint | Lanes | Why declined |
| --- | --- | --- |
| Show the project's length or hours a week on the invitation card | Claude round 2 | The confirmed brief, on the invitation page, carries scope; the home card shows only the public listing. |
| Say on the PRD card whether closing the PRD is allowed with a question open | Claude round 1 | Close PRD rules belong to the PRD workspace (REQ-036), not the home. |
| Return to the page the volunteer was on after sign-in | Claude round 1 | Sign-in is its own screen; the home is the volunteer's landing page. |
| Escape on a placeholder goes back | Claude round 2 | Placeholders stand in for other screens. |
| Shorten the profile card on the phone home | Claude round 2 | The invitation and the project already come first; the profile follows. |
| Say that Sign in uses GitHub | Claude round 2 | The sign-in screen (its own canvas) owns this. |

### Limits of separate boards, carried to screen build

- The browser Back button and the phone back gesture leave the board, because each board is one page. Screen build gives each view a real route, and the unsaved-changes question covers the browser Back too (round 2 defect 1).

## Persona reviews

ROUNDS

## Completion

COMPLETION
