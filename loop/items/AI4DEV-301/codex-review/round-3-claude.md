# Persona review: Maya Chen, volunteer developer (Lisbon, about 6 hours a week)

I drove all ten pages in headless Chromium at the screen size named for each one. Phone pages were 390 x 844 and desktop pages 1280 x 900. I acted only by clicking, typing, pressing keys and scrolling. I blocked outside addresses, so the GitHub links opened an empty new tab and did not load GitHub.

## 1. Works

- Main and Desktop (new invitation): the green "Invitation · waiting for your answer" card is the first thing I see. It gives the project (Volunteer shift scheduling), the NGO (Harbor Community Kitchen · Food security), a two-line summary, the skills tags (Web forms, Calendars, Email reminders) and the deadline (17 December 2026, 6 days left). I knew what it was about before I committed to anything.
- "Read the invitation" opens the invitation stand-in. "Act as if I accepted" brings me back to Your work with the message "You accepted. Volunteer shift scheduling is your project now, and the PRD workspace is open." The card turns into "Your project", with the steps "1 · Write the PRD (now)" and "2 · UI Design", a "Next:" line, "Questions to the NGO", and the buttons "Open the PRD workspace", "Open UI Design" (locked) and "Project page".
- "Act as if I declined" shows "You declined the invitation. ai4good will look for another match for you." and the "No project yet" card.
- "Back to Your work" on every stand-in screen takes me back, and the state stays as it was.
- "Open the PRD workspace" and "Read the answers in the PRD workspace" both open the PRD stand-in. "Act as if I closed the PRD" shows "You closed the PRD. UI Design is open." The steps change to "1 · PRD closed / 2 · UI Design (now)", "Open UI Design" unlocks, and "Open the PRD workspace" becomes "Read the PRD", which shows "The PRD is closed and read-only now."
- "Open UI Design" is locked while the PRD is open: clicking it does nothing, and the note under it says "Opens when you close the PRD." Once I closed the PRD, it opened the UI Design stand-in. This worked on Main, Desktop, PhonePrd, DesktopPrd, PhoneDesign and DesktopDesign.
- PhonePrd and DesktopPrd: "Questions to the NGO" says "2 new answers since your last visit · 1 question still waiting for the NGO. 2 of 3 answered." It quotes the waiting question and its date (9 December). When I came back from the PRD workspace, it said "No new answers". PhoneDesign and DesktopDesign show "No new answers · none waiting. 5 of 5 answered."
- "Project page" opens the project page stand-in on every page that has a project.
- "Code on GitHub" is right under the project name, marked "(opens a new tab)", and opens a new tab. "github.com/mayachen-dev" does the same.
- Profile editing (Main, PhoneProfile, DesktopProfile, and "Edit your profile", "Check your profile", the Account menu "Your profile" and the desktop top bar "Your profile"):
  - I added Python with the Add button and with Enter in the skill field. Enter adds the skill and does not submit the form.
  - I ticked Housing with a click and with Space, and set hours to 8 by typing and with the arrow keys.
  - "Save profile" goes back to Your work with "Your profile is saved." The summary card shows Python, "Food security, Education, Housing" and "8 hours a week".
  - When I opened the profile again, Housing was still ticked and the hours were still 8. Pressing Enter in the hours field also saves.
- Validation:
  - Empty hours, 0, 41, -3, 2.5, 1e1 and 999999 each give a red box at the top, "Fix 1 problem before you save: Hours a week: Enter a whole number of hours from 1 to 40.", and focus moves to it. The item in the box is a link that puts focus in the hours field, and that field is marked invalid.
  - Letters cannot be typed in the hours field.
  - Removing every skill and pressing Save gives "Skills: Add at least one skill." The error goes away once I add one.
  - "python" when I already have Python gives "You already have Python."
  - A 60-character skill gives "Keep each skill to 40 characters. This one has 60."
  - An empty skill, or one made of spaces, is ignored.
  - "About you" stops at 500 characters, and the counter shows it. A long unbroken word wraps on the summary card.
  - Hours 1 shows "1 hour a week" (singular) and 40 is accepted.
- Unsaved changes:
  - With unsaved changes, "Your work" (phone breadcrumb and desktop top bar), "Cancel", Account > "Your work" and Account > "Sign out" each show "Discard your profile changes?" with the right reason ("You are leaving your profile." or "You are signing out."). Focus goes to "Keep editing".
  - "Keep editing" and Escape close the question and keep my edits. "Discard changes" goes home without the edits.
  - If I change something and then change it back, Cancel leaves without asking.
- Account menu (phone and desktop): it shows my name, email and GitHub user, with Your work, Your profile, Sign out and Close. Focus starts on Close, Tab stays inside the menu, and Escape closes it and puts focus back on Account. A click outside also closes it.
- "Sign out" shows "You are signed out" with one "Sign in" button. "Sign in" brings me back to Your work in the same state as before: the accepted project, the closed PRD and the saved 8 hours were all still there.
- PhoneNew and DesktopNew: "No project yet" says that ai4good matches by hand, that the invitation will show here, and that I will get an email at maya.chen@example.org. It says to keep my profile current, and "Check your profile" opens the profile.
- Keyboard only: Tab order follows the screen on every page and the focus ring is clearly visible. Enter works on every button. After each screen change, focus lands on the new heading. The locked "Open UI Design" button is announced as unavailable and points to its note.
- Desktop top bar: "Your work" and "Your profile" switch pages and highlight the page I am on.

## 2. Does not work

None. Every interaction I tried did what I expected, or what the stand-in screen said it would do.

## 3. Usability hints

- The invitation card has the deadline but no direct Accept or Decline. I understand the brief lives on the invitation page. Still, a small "Decide by 17 Dec" next to the button, or the button text "Read and answer the invitation", would make it clearer that the answer happens one click away.
- After I decline, there is no trace of the invitation and no way to change my mind, not even "You declined Volunteer shift scheduling on …". As someone afraid of a mis-tap on the phone, I would like a short undo, or a line saying who to contact.
- "6 days left" and "answer by 17 December" are easy to miss as body text. A reminder that the deadline is near (for example in the last 2 days) would match my worry about keeping the NGO waiting.
- "Questions to the NGO" is a nice touch. The link "Read the answers in the PRD workspace" sits inside the grey box and is easy to miss next to the big green "Open the PRD workspace" button, which goes to the same place. One button could do both jobs.
- After the PRD is closed (PhonePrd once I close it), the box still says "1 question still waiting for the NGO". It is unclear whether that question still matters once the PRD is read-only.
- "The pilot ends when the NGO signs off the screens" uses "pilot" without saying what it means for me. Is my work over after UI Design?
- The success messages ("Your profile is saved.", "You accepted…") stay at the top until I move to another screen. On a long phone page I may not see them after I scroll.
- On the phone, the "Discard your profile changes?" box shows at the bottom of the form, far from the "Your work" link I tapped at the top. The page does scroll to it and focus moves there, so it works, but a dialog near my tap would feel less like a jump.
- After I remove a skill with the keyboard, focus goes to the "Add a skill" field rather than the next skill. That is slow if I want to remove several skills one after another.
- Saved causes are listed in the order I ticked them ("Food security, Education, Housing"), not in the order of the checklist. That is minor, but it reads as unsorted.
- Escape does nothing on the stand-in screens and on the profile page. Escape as "back" would help keyboard users like me.
- While the Account menu is open, clicking the Account button again does not close it. I have to use Close, Escape or a click outside.
- On the phone there is no direct "Your profile" link in the header. It is only in the Account menu or at the bottom of the page under "Edit your profile". That is fine for me, but the desktop top bar is quicker.

ALL WORKS
