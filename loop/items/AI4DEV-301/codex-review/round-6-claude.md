# Volunteer home, round 6: persona review as Maya Chen (claude lane)

I drove all ten pages with headless Chromium (Playwright from the shell) at the named sizes: phone 390 x 844, desktop 1280 x 900. My scripts (`t1.js` to `t14.js`, `lib.js`, `survey.js`) and screenshots are in /tmp/vh-review/r6-claude/. No page logged a console error or page error. I did not follow the two GitHub links, because they go to an outside address. I only checked that each one opens a new tab (`target=_blank`, `rel=noopener`) and goes to the right place.

## 1. Works

Tasks
1. Main and Desktop: the first thing I see is the invitation card, "Invitation · waiting for your answer". It shows the project (Volunteer shift scheduling), the NGO (Harbor Community Kitchen · Food security), a one-sentence summary, the skills it needs and the deadline ("17 December 2026 (6 days left)"). I can tell what the project is about before I commit to anything.
2. "Read and answer the invitation" opens the invitation placeholder, and focus moves to its heading. "Act as if I accepted" brings me back to Your work. A green notice says "You accepted. Volunteer shift scheduling is your project now…". The card now shows my project, the two steps (step 1, Write the PRD, marked "now"), a Next line, "No questions yet", the Code on GitHub link and the PRD workspace button.
3. "Act as if I declined" brings me back to "No project yet" and shows a notice that ai4good will look for another match.
4. "Open the PRD workspace" opens the PRD placeholder (Main after accepting, PhonePrd, DesktopPrd).
5. PhonePrd and DesktopPrd: the "2 unread answers" badge, plus "2 new answers you have not read · 1 question still waiting for the NGO. 2 of 3 answered", plus the waiting question with its date. I knew right away what the NGO had and had not answered.
6. "Read the answers in the PRD workspace" opens the workspace. When I come back, the badge is gone and the box says "No unread answers". "Act as if I read the answers" does the same.
7. "Open UI Design" is greyed out while the PRD is open and says "Opens when you close the PRD." Clicking it does nothing, as expected. It still takes keyboard focus, so a screen reader can reach the reason.
8. "Act as if I closed the PRD" (from Main after accepting, PhonePrd and DesktopPrd): back home I see "You closed the PRD. UI Design is open." Step 2 now says "(now)", and "Open UI Design" is the main button and opens the UI Design placeholder. "Read the PRD" opens a read-only PRD placeholder.
9. PhoneDesign and DesktopDesign: "All 5 questions answered", and UI Design is marked "now". Read the PRD, Open UI Design and Project page each open their placeholder.
10. Profile (PhoneProfile, DesktopProfile, and "Edit your profile" from any home): I typed Python and pressed Enter, and the skill was added and the box cleared. I set hours to 8, ticked Housing and pressed Save profile. I landed on Your work with "Your profile is saved.", and the summary card showed Python, "Food security, Housing, Education" and "8 hours a week". When I reopened Edit your profile, all three changes were still there. Pressing Enter in the hours box also saves.
11. "Code on GitHub" is on every project card and is marked "(opens a new tab)".
12. PhoneNew and DesktopNew: "No project yet" explains that ai4good matches by hand, that the invitation will show here, and that I will get an email at maya.chen@example.org. "Check your profile" opens my profile, which is the useful thing to do while I wait.
13. Account, then Sign out, shows "You are signed out", and "Sign in" brings me back to Your work. Tested on phone and desktop.

Every other interaction
14. Account menu: it shows my name, email and GitHub account, focus moves into it, Tab stays inside it, and Escape, the X button and a click outside each close it, with focus going back to the Account button. "Your work" and "Your profile" in the menu go to the right place.
15. The ai4good logo, the "< Your work" back link on the profile (phone), and the "Your work" and "Your profile" tabs in the desktop header all go where I expected. The current tab is highlighted and marked as the current page.
16. "Back to Your work" on every placeholder returns me home with focus on the "Your work" heading.
17. Hours mistakes: empty, 0, 41, -3, 2.5, 999, and letters (the box will not take them) all block the save. Each one shows a red "Fix 1 problem before you save" box at the top and a red message under the field. The up arrow key stops at 40.
18. Skill mistakes: Add with an empty box says "Type a skill first, then press Add." Adding "react" or "python" again says "You already have React." / "You already have Python." A 45-character skill says "Keep each skill to 40 characters. This one has 45." Spaces only are ignored.
19. Removing every skill and then saving shows "Skills: Add at least one skill." The links in the error box move focus to the right field. Each error goes away as soon as I fix it.
20. About you: the text stops at 500 characters, and the counter shows "500 of 500". A long text with no spaces stays inside the phone screen. Unticking every cause is allowed, and the card then says "None picked".
21. Leaving with unsaved changes through Cancel, the logo, the "Your work" link, Account then Your work, or Account then Sign out asks "Discard your profile changes?" (for Sign out it says "You are signing out"). Escape and "Keep editing" keep my edits and put me back in the field. "Discard changes" leaves, and the profile is back to 6 hours when I reopen it. Clicking the "Your profile" tab while already on the profile (desktop) keeps my edits.
22. Keyboard only: Tab reaches every control in a sensible order on every page. Enter opens the invitation, accepts it, and saves the profile. Space ticks the cause boxes. Focus always lands on the new page heading after a move.

## 2. Does not work

Nothing. Every button, link, field, checkbox and menu I tried did what I expected on all ten pages.

## 3. Usability hints

1. Phone home: my profile card sits below the project card, so on 390 x 844 I have to scroll to see my hours and skills. That is fine for me. But the phone header has no "Your profile" link like the desktop header does. I found it through Account or "Edit your profile".
2. PRD stage: the home tells me two answers are new but not which questions they answer. One line per new answer (the question, plus "answered 11 Dec") would let me decide on my phone whether I need to open the workspace now.
3. Closing the PRD from PhonePrd while a question is still waiting gives no warning. Afterwards the home still lists the waiting question under the UI Design step. That is honest, but a short "1 question still open, close anyway?" in the PRD workspace would save me from closing too early.
4. The skill box lets me type past 40 characters and only complains when I press Add. A live "38 of 40" counter, like the About you one, would tell me before I hit the limit.
5. Removing a skill with the X has no undo. If I remove the wrong one, I have to type it again or Cancel and discard every other edit.
6. Escape on a placeholder page does nothing. That is fine for a full page, but I reached for Escape out of habit after the Account menu taught me to.
7. "Act as if I read the answers" gives no sign that it did anything until I go back home. That is minor, and only in the preview.
8. On the phone, the "Volunteer" label sits under the logo and looks slightly loose next to the Account button. That is cosmetic.
9. The invitation card is clear and calm, and the deadline with the days left is exactly what stops me keeping an NGO waiting. I would keep it as it is.

ALL WORKS
