# Volunteer home review, as Maya Chen (phone 390 x 844, desktop 1280 x 900)

## 1. Works

- Main and Desktop: the invitation card is the first thing I see on Your work. It says "New invitation · waiting for your answer" and gives the project name, the NGO, the cause, a one-line summary, the skills it needs and the match date. I knew what it was about before I committed to anything.
- Main and Desktop: "Read the invitation" opens the invitation stand-in. "Act as if I accepted" brings me back to Your work with "You accepted. Volunteer scheduling is your project now, and the PRD workspace is open." The card becomes my project card, at step 1 "Write the PRD (now)".
- Main: "Act as if I declined" brings me back to "No project yet" with "You declined the invitation. ai4good will look for another match for you."
- Every stand-in page: "Back to Your work" returns me to the same state, with focus on the "Your work" heading.
- PRD pages (phone and desktop), and Main after I accept: "Open the PRD workspace" opens the PRD stand-in. "Act as if I closed the PRD" moves the steps to "1 · PRD closed / 2 · UI Design (now)" and shows "You closed the PRD. UI Design is open."
- PRD pages: "Open UI Design" is greyed out and says "Opens when you close the PRD." That answered "when can I start designing" at a glance.
- Design pages, or after I close the PRD: "Open UI Design" opens the UI Design stand-in. "Read the PRD" opens the PRD stand-in, which no longer offers to close the PRD.
- PRD pages: the "Questions to the NGO" box says "2 new answers since your last visit · 1 question still waiting for the NGO". Design pages: "None waiting. All 5 questions are answered."
- "Project page" opens its stand-in on every project page.
- "Code on GitHub" opens a new tab to github.com/ai4good-projects/harbor-volunteer-scheduling. "github.com/mayachen-dev" opens a new tab to my GitHub. Both links say "(opens a new tab)".
- No-project pages: the text tells me that matching is done by hand, that the invitation will show on this page, and that an email goes to maya.chen@example.org. "Check your profile" and "Edit your profile" both open the editor.
- Profile: I typed Python and clicked Add, and it was added. Typing a skill and pressing Enter also adds it. A blank skill is ignored. Each skill's x removes it.
- Profile: the Housing checkbox ticks with a mouse click and with Space.
- Profile: hours 8 and Save profile. I land on Your work with "Your profile is saved." The summary card shows Python, "Food security, Education, Housing" and "8 hours a week". I opened the editor again and the values were still there. Signing out and back in kept them too (Desktop).
- Profile: a Python skill typed but not added still got saved when I clicked Save profile.
- Profile validation: an empty hours value, 0, 41, 2.5, -3 and 999 are all refused with "Fix 1 problem before you save." and "Enter a whole number of hours from 1 to 40." The field will not take letters.
- Profile: removing every skill and saving is refused with "Add at least one skill."
- Profile: the About box stops at 500 characters, and its counter updates.
- Profile: Cancel with no changes goes straight back to Your work. Cancel with changes asks "Discard your changes?". "Keep editing" keeps my edits, and "Discard changes" throws them away (Housing was unticked when I came back).
- Profile: pressing Enter in the hours box saves the form.
- Account panel (every page): it shows my name, email and GitHub, with Your work, Your profile and Sign out. Close, Escape and a click outside all close it, and focus goes back to Account.
- Sign out shows "You are signed out" with a Sign in button. Sign in brings me back to Your work in the same state.
- Desktop: the top bar "Your work" and "Your profile" switch pages, and the current one is highlighted.
- Keyboard on home pages: Tab goes Account, the main action, my GitHub link, then Edit your profile. Enter activates buttons. After each screen change, focus lands on the new page heading.

## 2. Does not work

1. Account panel, keyboard (every page, phone and desktop). Steps: Tab to Account, press Enter, then press Tab past "Sign out" (or Shift+Tab from "Close"). Focus leaves the panel for the page underneath, and the panel stays open on top. After that, Escape no longer closes it. On Main, when I pressed Enter, the invitation page I could not see opened, and the Account panel was still covering it. With the mouse I then could not click "Read the invitation" at all, because the open panel was in the way.
2. Unsaved profile edits lost through the Account menu (PhoneProfile, DesktopProfile). Steps: change hours to 12, open Account, then choose "Your work". I land on Your work with my old 6 hours and no warning. Cancel asks before throwing my changes away, but this path does not.
3. Unsaved profile edits lost through the desktop top bar (DesktopProfile). Steps: change hours to 12, then click "Your work" in the top bar. My change is gone with no warning.
4. Unsaved profile edits lost on sign out (PhoneProfile). Steps: change hours to 12, then Account > Sign out > Sign in. I land on Your work, my edit is gone, and nothing asked me first.

## 3. Usability hints

- The invitation has no "reply by" date or other sign of how long the NGO will wait. My worry is keeping them waiting, so a deadline or "the NGO is waiting since 9 December" on the card would help.
- The "Questions to the NGO" box cannot be clicked. To read the 2 new answers I have to guess that they are in the PRD workspace. Make the box a link to those answers. Also, "2 new answers since your last visit" was still there after I opened the PRD workspace and came back.
- After I closed the PRD, the question that was "still waiting for the NGO" turned into "All 5 questions are answered". I could not tell whether closing the PRD is allowed while a question is still open. Say so on the PRD card.
- "Fix 1 problem before you save." sits at the top and does not say which field. On the phone, the hours field is far below it, off screen. Name the field and make the message a link that jumps to it.
- I typed "python" when Python was already there, and nothing happened, with no message. Say "You already have Python."
- A skill longer than 40 characters is cut short without a word. Say what the limit is.
- When I remove a skill with the keyboard, or press "Keep editing", focus drops to the page itself. A screen reader user loses their place. Move focus to the next skill or to the form.
- Escape does not close the "Discard your changes?" box. I expected it to mean "Keep editing".
- On the phone, the only way from my profile back to Your work is Account or Cancel. A visible "Your work" link at the top of the profile would be quicker.
- When I sign in again after signing out from my profile, I land on Your work, not on the page I was on.
- The browser Back button (or the phone back swipe) leaves the app for a blank page, because every screen shares one address. It would make me nervous on the phone. This may be a limit of the preview only.
- The profile editor has no main page area for screen readers (every home page has one).
- On the phone profile, the Add button is pushed almost against the right edge of the card, past the margin of everything else.
- "Read the PRD" on a closed PRD opens a page that talks about writing the PRD and asking the NGO questions. Say that it is read-only now.
- The "You accepted…" and "Your profile is saved." messages disappear after any move. That is fine, but the step chips ("1 · Write the PRD (now)") did a better job of telling me what to do next.

4 interactions do not work.
