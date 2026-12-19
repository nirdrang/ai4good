# Round 4 review: Maya Chen, volunteer (Claude, Playwright on phone 390 x 844 and desktop 1280 x 900)

## 1. Works

- Invitation page, phone and desktop: as soon as I opened my home, the green card told me I have an invitation waiting. It showed the project (Volunteer shift scheduling), the NGO (Harbor Community Kitchen, food security), a short description, the skills it needs, and the deadline (17 December 2026, 6 days left). I knew what the project was about before I committed to anything.
- "Read and answer the invitation" opened the invitation stand-in. "Act as if I accepted" brought me back to my home with the message "You accepted. Volunteer shift scheduling is your project now, and the PRD workspace is open." My project card showed step 1 "Write the PRD (now)", a note that the repository is created when I first open the PRD workspace, and an empty "Questions to the NGO" box.
- "Act as if I declined" brought me back with "You declined the invitation. ai4good will look for another match for you." and the "No project yet" card.
- After I had answered, the browser Forward button took me to the invitation page again. It said "You already answered this invitation" and did not let me answer twice.
- "Back to Your work" on the invitation page, without answering, left the invitation waiting.
- After I accepted and opened the PRD workspace once, "Code on GitHub" became a real link on my home.
- PRD page: "Open the PRD workspace", "Read the answers in the PRD workspace" and the blue "2 unread answers" badge all opened the PRD workspace.
- The "Questions to the NGO" box told me how many answers were new, how many questions were still waiting, and quoted the oldest waiting question with its date.
- "Act as if I read the answers" confirmed it on the PRD page. Back on my home, the blue badge was gone and the box said "No unread answers · 2 questions still waiting for the NGO".
- "Open UI Design" was greyed out with "Opens when you close the PRD." Clicking it did nothing, which I expected.
- "Act as if I closed the PRD" brought me home with "You closed the PRD. UI Design is open." The steps changed to "PRD closed" and "UI Design (now)". The unanswered question was marked "not answered before the PRD closed". The main button became "Open UI Design", and it opened the UI Design page. "Read the PRD" opened the PRD as read-only.
- UI Design page (scenario after the PRD is closed): "Open UI Design", "Read the PRD", "Project page" and "Code on GitHub" were all there. The Code link and my GitHub link open in a new tab and say so.
- Project page opened the project page stand-in. "Back to Your work" worked from every stand-in page.
- Profile, phone and desktop: I added Python with the Add button and with Enter, changed my hours to 8, and ticked Housing. "Save profile" took me home with "Your profile is saved." The profile card showed Python, "Food security, Housing, Education" and "8 hours a week". When I opened the profile again, the values were still there.
- Profile mistakes were caught clearly. Empty, 0, 41, -3, 2.5, 1e1 and 999999 hours each gave "Hours a week: Enter a whole number of hours from 1 to 40." Letters could not be typed. Removing every skill gave "Skills: Add at least one skill." An empty or blank skill gave "Type a skill first, then press Add." A duplicate gave "You already have React." A skill of 45 characters gave "Keep each skill to 40 characters. This one has 45." The About box stops at 500 characters and counts them.
- The error box at the top lists every problem. Clicking a problem in that box jumps to the field.
- Saving with no causes and an empty About works. The card then shows "None picked".
- Unsaved profile changes: Cancel, the "Your work" link, the ai4good logo, the desktop "Your work" tab, the browser Back button and "Sign out" each asked "Discard your profile changes?". "Keep editing" kept my 8 hours. "Discard changes" put back 6 hours. Escape closed the question and kept my edits. A reload or leaving the site brought up the browser's own "leave page?" warning.
- Account menu: it shows my name, email and GitHub. "Your work", "Your profile", "Close", Escape and a click outside all work. Focus goes back to the Account button when the menu closes.
- Sign out showed "You are signed out" with a Sign in button. The browser Back button did not show my data again. Sign in brought me back. My accepted project, my read answers and my profile change (8 hours) were all still there.
- No project yet page: it says ai4good matches by hand and will show the invitation here and email me at maya.chen@example.org. It says to keep my profile current meanwhile. "Check your profile" opens the profile.
- Desktop: the "Your work" and "Your profile" tabs in the header work and show which page I am on. The profile sits beside the work card. All the flows above work the same.
- Keyboard: Tab reaches every button, link, checkbox and field in a sensible order, each with a visible focus ring. Enter opens buttons. Space ticks checkboxes. Enter in the hours field saves the profile.
- Scrolling the long phone page works, and the header stays on top. The browser Back and Forward buttons move between my home, the profile and the stand-in pages as I expected.
- No errors in the browser console on any page.

## 2. Does not work

1. Phone home (?scenario=prd), phone profile (?scenario=profile) and desktop profile (?scenario=profile): when I press Shift+Tab to go backwards, the focused control can end up hidden behind the sticky header.
   - Phone home: I pressed End, clicked an empty spot, then Shift+Tab about 8 times. "Open the PRD workspace" had focus, but it sat under the header (top 6 px, bottom 54 px; the header ends at 60 px), so I could not see it. "2 unread answers" (top 0 px) and "Code on GitHub" (top 49 px) were hidden the same way.
   - Phone profile: Shift+Tab up from Save profile. The "Hours a week" field had focus at the top edge, under the header.
   - Desktop profile: Shift+Tab up from Save profile. "Remove Accessibility" had focus at top 0 px, under the 64 px header.
   - With the keyboard alone, I lose track of where I am.

## 3. Usability hints

- When I Cancel the profile, or come back from any stand-in page, I land at the top of Your work with focus on the heading. On the phone I had scrolled down to "Edit your profile", so I have to scroll down again to find my place. Returning focus to the button I started from would help.
- After I accepted the invitation, the browser Back button took me out of ai4good altogether instead of to the home I saw before. That is not wrong, but it surprised me for a second.
- On the phone there is no "Your profile" tab, only "Edit your profile" at the bottom of the page and the Account menu. A link to my profile near the top would make it faster to update my hours between other things.
- In the scenario after the PRD is closed, "Read the PRD" and "Project page" look alike. A short line saying which one holds my writing and which one the NGO sees would help.
- The "2 unread answers" badge is good. On the PRD page, putting a waiting question and an unread answer in the same box made me read it twice. One line per kind would be quicker.
- "6 days left" is clear. On the invitation card it would also help to say what happens if I do not answer in time.

1
