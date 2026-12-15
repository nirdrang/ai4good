# Persona review: Maya Chen, volunteer home (design preview)

Driven with headless Chromium (Playwright) at phone 390 x 844 and desktop 1280 x 900. Scripts and screenshots are in /tmp/vh-review/r2-claude.

## 1. Works

- Main (phone) and Desktop: the invitation card is the first thing on the page. In one screen I can see the project name, the NGO, the cause, a one-line description, the tech (Web forms, Calendars, Email reminders), and the answer-by date (17 December 2026). I know what I am asked to do before I commit to anything.
- "Read the invitation" opens the invitation placeholder. Focus moves to its heading. "Back to Your work" returns me to the unchanged invitation.
- "Act as if I accepted": home changes to "Your project" with a green banner, "You accepted. Volunteer shift scheduling is your project now, and the PRD workspace is open." The steps "1 · Write the PRD (now)" and "2 · UI Design" appear, and the next action is clear.
- "Act as if I declined": banner "You declined the invitation. ai4good will look for another match for you." Home goes to "No project yet".
- "Open the PRD workspace" (phone and desktop) opens the PRD workspace placeholder. "Act as if I closed the PRD" returns me home with "You closed the PRD. UI Design is open." UI Design is now the main green button.
- "Read the answers in the PRD workspace" opens the PRD workspace. The box "Questions to the NGO" tells me at a glance how many answers are new and how many questions are still waiting.
- "Open UI Design" is greyed out during the PRD, with "Opens when you close the PRD." under it, so I know when designing can start. After the PRD is closed, it opens the UI Design placeholder.
- "Read the PRD" (PRD closed) opens the PRD workspace, which says it is read-only now.
- "Project page" opens the project page placeholder, and "Back to Your work" returns me home.
- "Code on GitHub" opens the project repository in a new tab, and the link says it opens a new tab.
- "github.com/mayachen-dev" opens my GitHub profile in a new tab.
- "Edit your profile", "Check your profile", the desktop "Your profile" tab, Account > "Your profile" and the phone "< Your work" back link all go where they say.
- Profile: I added Python with the Add button and with Enter, changed hours to 8, ticked Housing, and saved. The banner says "Your profile is saved." The home card shows Python, "Food security, Education, Housing" and "8 hours a week". When I open the profile again, all three changes are still there.
- Hours validation: empty, 0, 41, -3, 2.5 and 1e1 are all refused. The error summary "Fix 1 problem before you save", with "Hours a week: Enter a whole number of hours from 1 to 40.", appears at the top and an error shows under the field. Typing letters puts nothing in the field. 1 and 40 save ("1 hour a week" is singular, which is nice).
- Removing every skill and saving shows "Skills: Add at least one skill." With two problems, the summary counts both. Each summary link moves focus to the field it names. The summary updates while I fix things.
- Duplicate skills are caught, also with a different case and extra spaces ("python" and "  react  " both give "You already have …"). Empty and blank skills are ignored. Skills are limited to 40 characters. Text like `<b>bold</b>` shows as plain text. A long skill wraps and does not break the phone layout.
- After I remove a skill, focus goes to the "Add a skill" field.
- "About you" stops at 500 characters with a live counter. An empty About and no causes both save, with Causes shown as "None picked".
- Unsaved changes: Cancel, the "< Your work" back link, the desktop "Your work" tab, Account > "Your work" and Account > "Sign out" all show "Discard your profile changes?" Each prompt says what I am doing ("You are leaving your profile" or "You are signing out"). Focus goes to "Keep editing". "Keep editing" keeps my 8 hours. "Discard changes" goes where I asked, including signing out. Escape closes the prompt. "Save profile" with the prompt open still saves. If I change something and then change it back, Cancel leaves with no prompt.
- Cancel with no changes goes straight home.
- Account menu: it shows my name, email and GitHub. The Close button, Escape and a click outside all close it, and focus returns to "Account". Tab and Shift+Tab stay inside the open menu. "Your work" and "Your profile" in the menu work.
- Sign out shows "You are signed out" with a "Sign in" button. Sign in brings me back to the same home, and an accepted project is still there.
- Keyboard only: every control can be reached with Tab and has a visible focus ring. Enter opens the invitation, accepts it and opens the profile. Space ticks a cause. Enter in the hours field saves. After each screen change, focus lands on the new heading.
- Reloading a page starts it again from its sample state, as the brief says.
- No console errors on any page.

## 2. Does not work

1. Browser or phone Back button (PhoneProfile, and any screen inside a page). Steps: open a page, open Edit your profile (or any placeholder), change hours to 8, press the browser Back button. Result: I leave the whole home and land on the page I visited before. There is no "Discard your profile changes?" prompt, so my change is lost without a warning. On my phone, the back gesture is how I go back, so I would hit this often. The in-page screens (profile, placeholders) do not add browser history entries.
2. Main (phone and desktop): just after "Act as if I accepted", the brand-new project already says "2 new answers since your last visit · 1 question still waiting for the NGO". I accepted a second ago and never asked anything, so this confused me. (This may only be the sample data, but it is what I saw.)
3. PhonePrd and DesktopPrd: "Open the PRD workspace", then "Act as if I closed the PRD". Before, the box said "1 question still waiting for the NGO". After, it says "None waiting. All 5 questions are answered." Closing my PRD should not answer the NGO's open question. I would not trust this box now. If the PRD cannot close while a question is open, the page should say so.

## 3. Usability hints

- I do not want to miss an invitation. Only the "No project yet" card says you email me at maya.chen@example.org. The invitation card could also say "We emailed you on 10 December" and remind me before the deadline. A "2 days left" counter next to "answer by 17 December" would help.
- The invitation card shows no time estimate (weeks, hours a week) or project length. I give 6 to 8 hours a week, so that is the first thing I want to know before I open the invitation.
- "Questions to the NGO" gives counts but not which question is still waiting or since when. One line such as "Waiting since 3 Dec: Do volunteers swap shifts themselves?" would tell me whether to nudge the NGO.
- With the keyboard, the greyed "Open UI Design" button is skipped in Tab order, so a keyboard or screen-reader user never hears "Opens when you close the PRD." Make it reachable (aria-disabled) or link the hint to the step pill.
- Escape on a placeholder screen does nothing. "Back to Your work" is the only way back. That is fine, but with the Back-button problem above there is no quick way back.
- A skill longer than 40 characters is cut without a message ("…audits" became "…audit"). A short "40 characters max" message when I hit the limit would help.
- On the phone, the profile card repeats below the project and makes the home long. When I have a project, a collapsed "Your profile: 6 h/week, 4 skills · Edit" would keep the project actions on the first screen.
- "Project page" and "Code on GitHub" are small text links under the buttons. I found them, but "Code on GitHub" could sit next to the step pills, because developers look for the repo first.
- Sign in after sign out goes straight back in with no form. That is fine for a preview, but say in the copy that it signs in with GitHub.

3 interactions do not work.
