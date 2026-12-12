# Volunteer home, round 12: persona review by Maya Chen (Claude lane)

I am Maya Chen, a volunteer developer in Lisbon who gives about six hours a week. I drove all ten boards in headless Chromium at the stated sizes (phone 390 x 844, desktop 1280 x 900). I acted only through clicks, typing and keys. The scripts and screenshots are in /tmp/vh-review/r12-claude/.

## 1. Works

Jobs I came to do:
1. Main and Desktop: as soon as the page opens, I see "Invitation · waiting for your answer". It shows the project (Volunteer shift scheduling, Harbor Community Kitchen, Food security), a one-paragraph summary, skill tags and the deadline (17 December 2026, 6 days left). I knew what the project was before I committed to anything.
2. "Read and answer the invitation" opens the invitation stand-in. "Act as if I accepted" brings me home with "You accepted. Volunteer shift scheduling is your project now, and the PRD workspace is open." The card becomes "Your project" at step 1, Write the PRD. The GitHub line tells me the repository is created when I first open the PRD workspace.
3. "Act as if I declined" brings me home with "You declined the invitation. ai4good will look for another match for you." The page then shows "No project yet". "Back to Your work" leaves the invitation open and unchanged.
4. After I accept, "Open the PRD workspace" opens the PRD stand-in. When I come back, "Code on GitHub" has become a real link.
5. PhonePrd and DesktopPrd: "Questions to the NGO" tells me at a glance that 2 answers are new and unread, that 2 of 3 questions are answered, and which question is still waiting and since when (9 December). The blue "2 unread answers" badge, "Read the answers in the PRD workspace" and "Open the PRD workspace" all open the PRD workspace. "Act as if I read the answers" removes the badge and changes the line to "No unread answers".
6. When can I design? A greyed "Open UI Design" button says "Opens when you close the PRD." When I tap it, it explains: "UI Design opens when you close the PRD. You close it in the PRD workspace." "Act as if I closed the PRD" brings me home with "You closed the PRD. UI Design is open." The steps change to "PRD closed" and "UI Design (now)", and "Open UI Design" opens the UI Design stand-in.
7. When I close the PRD with a question still open, the home says the question was "not answered before the PRD closed". That is honest and clear.
8. PhoneDesign and DesktopDesign: "Open UI Design", "Read the PRD" (the stand-in says it is read-only now) and "Project page" all open their stand-ins. "Back to Your work" works from each one.
9. Profile from the home page ("Edit your profile"): I typed Python and pressed Add (Enter also works), changed hours to 8 and ticked Housing. "Save profile" brings me home with "Your profile is saved." The card then shows Python, "Food security, Housing, Education" and "8 hours a week". When I open the profile again, the form still holds the new values.
10. "Code on GitHub" points to the project's repository and opens in a new tab, and it says so. My own GitHub link does the same. I did not follow either link, because the review allows no other address.
11. PhoneNew and DesktopNew: "No project yet" explains that ai4good matches by hand, that the invitation will show here and that I will get an email at maya.chen@example.org. It tells me to keep my profile current, and "Check your profile" opens the profile.
12. Account menu: it shows my name, email and GitHub account, with "Your work", "Your profile" and "Sign out". "Sign out" shows "You are signed out" with "Sign in". "Sign in" brings me back to the same state, including an accepted invitation.
13. The menu closes with the X button, with Escape and with a click outside it. Each time, focus goes back to the Account button. Tab stays inside the menu while it is open.
14. Desktop top bar: "Your work", "Your profile" and the ai4good logo all go where I expect. The current page is highlighted.

Mistakes I tried:
15. Hours left empty, or set to 0, 41, -3, 2.5, "abc" or 1e3: "Save profile" does not save. A red summary says "Fix 1 problem before you save", and the field shows "Enter a whole number of hours from 1 to 40." The summary is a link that moves focus to the field. The error goes away once I type a valid number. A value of 40 saves.
16. When I remove every skill, focus moves to the add field. Save then says "Add at least one skill."
17. Add with an empty or blank skill says "Type a skill first, then press Add." "typescript" says "You already have TypeScript." A 48-character skill says "Keep each skill to 40 characters. This one has 48."
18. Unsaved changes: "Your work" (the back link and the top bar), the logo, Cancel, the Account menu's "Your work" and "Sign out" all ask "Discard your profile changes?". The dialog names the reason ("You are leaving your profile" or "You are signing out"). "Keep editing" keeps my edits, and so do Escape and a click outside the dialog. "Discard changes" leaves without saving, and the old value of 6 hours is still there. When I change a value and then change it back, Cancel leaves without asking.
19. Keyboard only: Tab reaches every control in a sensible order, with a clear focus ring. Enter on the invitation, then "Act as if I accepted", worked. I also did the whole profile edit with the keyboard: type the skill and press Enter, set the hours, press Space on Housing, then Enter on Save. Enter in the hours field also saves.
20. The About text stops at 500 characters, and the counter shows "500 of 500 characters".

## 2. Does not work

None. Every button, link, field, checkbox and menu I tried did what I expected on all ten pages.

## 3. Usability hints

1. On the phone, the header has no direct way to reach my profile. I have to open Account, or scroll past the whole project card to "Edit your profile". A "Your profile" item in the phone header, like the desktop one, would help.
2. The step pills ("1 · Write the PRD (now)", "2 · UI Design") look like buttons, and nothing happens when I tap them. The dashed "2 · UI Design" pill also looks a lot like the dashed, disabled "Open UI Design" button just below it. Make the pills look less like buttons.
3. The home tells me that 2 answers are unread, but not what the NGO said. I have to open the PRD workspace to read them. A one-line preview of each new answer would save me a trip between other things.
4. After I decline, the home says only "You declined the invitation". It does not name the project, and there is no way to undo it if I tapped by mistake. Name the project, and say whether I can change my mind and how.
5. A skill typed as " python " is saved as "python" in lower case, next to "TypeScript" and the "Python" that GitHub shows. Offering the usual spelling would keep my profile tidy.
6. When I paste a long About text, it is cut at 500 characters with no message. Only the counter shows that the text was cut. A short note would help.
7. The invitation says "6 days left" until 17 December. Today is 12 December for me, which is 5 days. This may only be the sample's fixed date. Please check the countdown against the real date.
8. "Your profile is saved." stays at the top of the home page until I leave it. That is fine, but it could fade or have a close button.

ALL WORKS
