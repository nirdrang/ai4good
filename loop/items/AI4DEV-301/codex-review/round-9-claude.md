# Volunteer home, round 9: persona review as Maya Chen

I drove all ten pages in headless Chromium through Playwright, at 390 x 844 for the phone pages and 1280 x 900 for the desktop pages. I acted only through clicks, typing and keys. The scripts and screenshots are in /tmp/vh-review/r9-claude/. No page threw a script error or a console error.

## 1. Works

**Invitation (Main, Desktop)**
- The home tells me at once that ai4good has invited me: a green-bordered card says "Invitation · waiting for your answer". It names the project (Volunteer shift scheduling), the NGO (Harbor Community Kitchen · Food security), gives a one-paragraph summary, lists the skills (Web forms, Calendars, Email reminders), and shows a deadline: "answer by 17 December 2026 (6 days left)". I knew what the project is about before I committed to anything.
- "Read and answer the invitation" opens the invitation placeholder, and focus moves to its heading.
- "Act as if I accepted" brings me home. A green note says "You accepted…". The card turns into "Your project" with step 1 "Write the PRD (now)", "Open the PRD workspace" as the main button, and "No questions yet. You ask the NGO questions in the PRD workspace."
- "Act as if I declined" brings me home with "You declined the invitation. ai4good will look for another match for you." and the "No project yet" card.
- "Back to Your work" on the invitation placeholder returns me to the home, with the invitation still waiting.

**PRD and questions (PhonePrd, DesktopPrd, Main after accepting)**
- "Open the PRD workspace" opens the PRD workspace placeholder.
- The "2 unread answers" badge next to the project title and the link "Read the answers in the PRD workspace" both open the PRD workspace.
- The "Questions to the NGO" box answers my question straight away: "2 new answers you have not read · 1 question still waiting for the NGO. 2 of 3 answered." It also quotes the question that is still waiting and says when I asked it (9 December).
- "Act as if I read the answers", then "Back to Your work": the badge goes away and the box says "No unread answers · 1 question still waiting".
- "Open UI Design" is greyed out and does nothing while the PRD is open. The line under it says "Opens when you close the PRD", so I know when I can start designing.
- "Act as if I closed the PRD" brings me home with "You closed the PRD. UI Design is open." The steps change to "1 · PRD closed" and "2 · UI Design (now)". "Open UI Design" now opens the UI Design placeholder, and "Read the PRD" opens a read-only PRD placeholder.
- On Main, after accepting, I closed the PRD without asking any question. The box then said "No questions were asked during the PRD."

**Design stage (PhoneDesign, DesktopDesign)**
- The stage is clear: "2 · UI Design (now)" and "Next: design the screens in UI Design with the NGO…". "Open UI Design", "Read the PRD" and "Project page" each open their placeholder. "All 5 questions answered." is shown.

**Project code and links**
- "Code on GitHub (opens a new tab)" opens the project repository, github.com/ai4good-projects/harbor-volunteer-scheduling, in a new tab, on every page that has a project. The profile link github.com/mayachen-dev also opens in a new tab.
- "Project page" opens the project page placeholder.

**No project yet (PhoneNew, DesktopNew)**
- The page says what happens next: ai4good matches by hand, and the invitation will show here and come by email to maya.chen@example.org. It also says what I can do in the meantime: keep my profile current. "Check your profile" opens the profile editor.

**Profile (PhoneProfile, DesktopProfile, and "Edit your profile" or "Your profile" from every home)**
- Typing "Python" and pressing Enter adds the skill and clears the field. The "Add" button also adds a skill.
- Hours changed to 8, and the Housing checkbox ticked. "Save profile" takes me home with the note "Your profile is saved." The profile card shows Python, "Food security, Housing, Education" and "8 hours a week". When I open the editor again, the same values are there. They are still there after I sign out and sign back in.
- Saving from PhonePrd keeps my project state on the home.
- Mistakes are caught, each with a clear message, a summary box at the top, and the field outlined in red:
  - Hours left empty, 0, 41, -3, 2.5, 1e1 or 999999: "Enter a whole number of hours from 1 to 40."
  - Letters cannot be typed into the hours field at all.
  - " 8 " with spaces is accepted as 8.
- Clicking the error in the summary moves me to the hours field. The summary goes away once I fix the value.
- Removing every skill and saving: "Skills: Add at least one skill." The profile does not save.
- Pressing Add with an empty field: "Type a skill first, then press Add."
- Adding "react" when React is already there: "You already have React."
- A 60-character skill: "Keep each skill to 40 characters. This one has 60."
- "About you" stops at 500 characters, and the counter updates. An empty "About you" saves.
- Unticking all causes saves, and the home shows "Causes: None picked".
- Unsaved changes: "Cancel", the "< Your work" back link, the ai4good logo, the desktop top-bar "Your work", Account > "Your work" and Account > "Sign out" all ask "Discard your profile changes?". "Keep editing" keeps my values. "Discard changes" leaves, and my old values (6 hours, no Housing) are back. Escape closes the question and keeps my edits.
- "Cancel" with no changes goes straight home.

**Account, sign out and sign in (all pages)**
- "Account" opens a panel with my name, email and GitHub, plus "Your work", "Your profile" and "Sign out". Escape closes it and puts focus back on the Account button, and so do a click outside it and "Close". Tab stays inside the panel.
- "Sign out" shows "You are signed out" with one "Sign in" button. "Sign in" brings me back to my home in the same state, including an accepted invitation.

**Keyboard alone**
- The Tab order follows the page on both phone and desktop. With only Tab and Enter (or Space) I went through the whole journey: open the invitation, accept, open the PRD workspace, close the PRD, open UI Design, go back, open Account, sign out and sign in.
- On the profile, Enter in the skill field adds the skill and does not submit the form. Space ticks a checkbox. Enter in the hours field saves. A skill's remove button works with Enter, and focus then goes to the "Add a skill" field.
- After every page change, focus lands on the new heading.

## 2. Does not work

Nothing. Every button, link, field, checkbox and menu I tried did what I expected on every page.

## 3. Usability hints

1. **Phone, after the PRD is closed (PhoneDesign, and PhonePrd after closing):** the action I now need, "Open UI Design", is below the fold. "Read the PRD" sits above it as the first button under the questions box. Put "Open UI Design" first, or above the questions box, while UI Design is the current step.
2. **A question still waiting after the PRD is closed:** after closing the PRD, the home still says "1 question still waiting for the NGO", but I can no longer write the PRD. Say what happens to that answer: does it still matter, and where will I read it?
3. **Answers are not on the home:** the home tells me two answers came in, but I have to open the PRD workspace to read even one line of them. A short preview of the newest answer would save a trip when I check on my phone between other things.
4. **Discard question on sign-out:** the question offers only "Discard changes" or "Keep editing". When I am leaving on purpose, a "Save and leave" choice would save me from scrolling back to "Save profile".
5. **Checking that my profile saved on the phone:** after "Save profile" I land at the top of the home, and the updated skills, causes and hours are far down the profile card. Saying in the note what changed (for example "Saved: Python added, 8 hours a week, Housing added") would let me confirm without scrolling.
6. **Duplicate skill:** when I add a skill I already have, my typed text is cleared. The message is clear, but keeping the text would let me correct it, for example change "react" to "React Native".
7. **Saving with no change:** "Save profile" with nothing changed still says "Your profile is saved." That is harmless, but "Nothing to save" would be more honest.
8. **On the phone, the profile is only in the Account panel or at the bottom of the home.** On desktop it is in the top bar. One tap less on the phone would help, because keeping my profile current is what the "No project yet" page asks me to do.
9. **"Project page" and "Code on GitHub" are separate small links.** Before I opened them, I did not know which one was the place for the project. A few words under "Project page" (for example "public page, same for everyone") would help.

ALL WORKS
