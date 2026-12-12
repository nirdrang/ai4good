# Volunteer home, round 8: persona review (Maya Chen)

I drove all ten pages in headless Chromium at the stated sizes (phone 390 x 844, desktop 1280 x 900), only by clicking, typing and pressing keys. I did not follow the external GitHub links, because the brief allows only the ten preview addresses. I checked that each link points to the right place and opens in a new tab. No page logged an error in the console during any run. Scripts and screenshots are in /tmp/vh-review/r8-claude/.

## 1. Works

Invitation (Main, Desktop)
- The invitation card is the first thing on my home. It names the project, the NGO and the cause, says what the tool does in one sentence, shows tags (web forms, calendars, email reminders), and gives a deadline with the days left ("17 December 2026 (6 days left)"). I know what the project is about before I commit.
- "Read and answer the invitation" opens the invitation placeholder. Focus goes to its heading.
- "Act as if I accepted" brings me home with "You accepted. Volunteer shift scheduling is your project now". The card becomes "Your project" with step 1 "Write the PRD (now)", "Open the PRD workspace", and "No questions yet".
- "Act as if I declined" brings me home with "You declined the invitation. ai4good will look for another match for you." and the "No project yet" card.
- "Back to Your work" from the invitation leaves the invitation unanswered, as I expected.

Project stages (Main after accepting, PhonePrd, DesktopPrd, PhoneDesign, DesktopDesign)
- "Open the PRD workspace" opens the PRD placeholder. "Act as if I closed the PRD" brings me home with "You closed the PRD. UI Design is open." The steps change to "PRD closed" and "UI Design (now)".
- Before the PRD is closed, "Open UI Design" is visibly locked, and "Opens when you close the PRD." under it answers when I can start designing. Clicking it does nothing, which is correct.
- After the PRD is closed, "Open UI Design" opens the UI Design placeholder.
- "Read the PRD" opens the PRD placeholder and says the PRD is closed and read-only.
- "Project page" opens the project page placeholder.
- "Code on GitHub" points to the project repository (github.com/ai4good-projects/harbor-volunteer-scheduling) in a new tab.
- Questions to the NGO: the "2 unread answers" badge next to the title, the line "2 new answers you have not read · 1 question still waiting for the NGO. 2 of 3 answered.", and the waiting question quoted with its date. This tells me at a glance whether the NGO has answered.
- "Read the answers in the PRD workspace" then "Act as if I read the answers" clears the badge, and the line changes to "No unread answers · 1 question still waiting".
- On the design stage the box says "All 5 questions answered."

Account and sign-in (all pages)
- "Account" opens a panel with my name, email and GitHub, plus "Your work", "Your profile" and "Sign out". Focus goes to "Close". Tab cycles inside the panel. Escape, the close button and a click outside all close it, and focus returns to "Account".
- "Your work" and "Your profile" in the panel go to the right place.
- "Sign out" shows "You are signed out" with a "Sign in" button. "Sign in" brings me back to Your work with my state kept. An accepted project or a saved profile is still there after signing back in.
- The "ai4good" logo goes to Your work. On desktop the top bar "Your work" and "Your profile" work, and the current one is highlighted.

Profile (PhoneProfile, DesktopProfile, and "Edit your profile" or "Check your profile" from every home)
- Adding Python by typing and pressing Enter (or Add) works. The field clears and keeps focus.
- Setting hours to 8 and ticking Housing, then "Save profile", brings me home with "Your profile is saved." The profile card shows Python, "Food security, Housing, Education" and "8 hours a week". Reopening the form shows the same values, and they survive signing out and back in.
- The whole form works with the keyboard alone: Tab order is logical, Space ticks a cause, Enter in the hours field saves.
- Mistakes are caught clearly:
  - An empty or blank skill gives "Type a skill first, then press Add."
  - "react" when I already have React gives "You already have React."
  - A 45-character skill gives "Keep each skill to 40 characters. This one has 45."
  - Removing every skill and saving gives a summary at the top: "Fix 1 problem before you save: Skills: Add at least one skill." Clicking the summary puts the cursor in the skill field. Adding a skill clears both messages.
  - Hours left empty, or set to 0, 41, -3, 2.5, 1000, "abc" or "e", is refused with "Enter a whole number of hours from 1 to 40." Arrow Up stops at 40.
  - About you stops at 500 characters, and the counter shows "500 of 500".
- Unsaved changes: Cancel, the "< Your work" back link, the logo, the top bar "Your work", Account > "Your work" and Account > "Sign out" all ask "Discard your profile changes?". The second line fits the case ("You are leaving your profile." or "You are signing out."). "Keep editing" (which has focus first) keeps my 12 hours. Escape also keeps them. "Discard changes" leaves and keeps 6 hours. Discard during sign-out signs me out. Cancel with no changes leaves without asking.

No project yet (PhoneNew, DesktopNew)
- The card explains that ai4good matches by hand, that the invitation will show here, and that I will get an email at maya.chen@example.org. It also says what I can do meanwhile, which is to keep my profile current. "Check your profile" opens the form.

## 2. Does not work

Nothing. Every button, link, field, checkbox and menu I tried did what I expected on all ten pages.

## 3. Usability hints

- Phone header: when the Account button is there, "Volunteer" drops below "ai4good" and touches the line under the header. On the signed-out screen it sits normally. It looks cramped.
- After "Save profile" I land on Your work. On the phone my updated profile card is below the fold, so to check that the change stuck I have to scroll past the project card. The "Your profile is saved." banner helps, but a short summary ("Python added, 8 hours a week") or staying on the profile would save the scroll.
- On the phone there is no direct "Your profile" entry in the header. It is in the Account menu or at the bottom of the home. That is fine once learned, but on the phone "Edit your profile" is the last thing on the page.
- "Save profile" with no changes still says "Your profile is saved." Harmless, but "Nothing changed" would be more honest.
- "No project yet" does not say how long matching usually takes. As someone who does not want to miss an invitation, a rough time ("usually within two weeks") would reassure me.
- PRD stage: "Read the answers in the PRD workspace" and "Open the PRD workspace" go to the same place. Two buttons with the same target make me wonder if they differ. One could be enough, or the first could open straight at the answers.
- I could close the PRD while one question was still waiting for the NGO. After closing, the home still says "1 question still waiting" next to "UI Design (now)". It is unclear whether that question still matters or where its answer will show. A hint when closing ("1 question is still open, it stays visible here") would help.
- The NGO's actual answers are never shown on the home, only counted. That is fine for "at a glance", but a one-line preview of the newest answer would let me decide on my phone whether I need to open the workspace now.

ALL WORKS
