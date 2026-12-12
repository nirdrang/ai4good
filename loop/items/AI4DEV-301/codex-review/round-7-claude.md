# Volunteer home, round 7: persona review (Maya Chen)

I am Maya Chen, a volunteer developer in Lisbon. I give about six hours a week. I used each board at its named size (phone 390 x 844, desktop 1280 x 900) in headless Chromium, through clicks, typing, and the keyboard only. My scripts and screenshots are in /tmp/vh-review/r7-claude/.

## 1. Works

Tasks I came to do:
1. Is there an invitation (Main, Desktop)? Yes. The green card at the top says "Invitation · waiting for your answer". It shows the project title, the NGO, the cause, a short summary, skill tags, and the deadline "17 December 2026 (6 days left)". I learned what the project is about before I committed to anything.
2. Answering it: "Read and answer the invitation" opens the invitation placeholder. "Act as if I accepted" brings me back home with "You accepted. Volunteer shift scheduling is your project now, and the PRD workspace is open." The card is now "Your project", with step 1 "Write the PRD (now)" and "No questions yet". "Act as if I declined" brings me back with "You declined the invitation…" and the "No project yet" card. "Back to Your work" with no choice keeps the invitation waiting.
3. Getting to the PRD: "Open the PRD workspace" is the main green button on the PRD pages and after I accept. It opens the PRD placeholder.
4. Has the NGO answered? Yes, I can see it at a glance on PhonePrd and DesktopPrd. A blue "2 unread answers" tag sits next to the title. The "Questions to the NGO" box says "2 of 3 answered", and it quotes the question still waiting, with "Waiting since 9 December". "Read the answers in the PRD workspace" opens the PRD. After "Act as if I read the answers", the tag goes away and the box says "No unread answers".
5. When can I design? The step chips and the line "Opens when you close the PRD." under the locked "Open UI Design" button say it plainly. When I click the locked button, nothing happens, which is what I expect. "Act as if I closed the PRD" brings me home with "You closed the PRD. UI Design is open." The step is now "UI Design (now)", "Open UI Design" opens the UI Design placeholder, and "Read the PRD" says the PRD is read-only. PhoneDesign and DesktopDesign show the same thing.
6. Profile: I added Python (with the Add button, and also with Enter), changed the hours to 8, and ticked Housing. Save sends me home with "Your profile is saved.", and the summary card shows Python, "Food security, Housing, Education" and "8 hours a week". When I open the profile again, all three changes are still there. On desktop, after I accepted the invitation, the project card also stays in place.
7. Code: "Code on GitHub (opens a new tab)" is right under the project title. It points to the project repository and opens in a new tab.
8. No project yet (PhoneNew, DesktopNew): "No project yet" explains that ai4good matches people by hand, that the invitation will show here, and that I get an email at my address. "Check your profile" opens the profile, and Cancel brings me back.
9. Sign out and in: Account, then Sign out, shows "You are signed out" with a Sign in button. Sign in brings me back home, and my state stays: on desktop, the accepted project and the 8 hours were both still there.

Every other interaction:
- The Account dialog shows my name, email and GitHub, with Your work, Your profile, Sign out and Close. Escape closes it and puts focus back on Account. A click outside closes it. Tab stays inside the dialog.
- The ai4good logo takes me to Your work. The desktop "Your work" and "Your profile" tabs both work. The phone back link "‹ Your work" works.
- "Project page" opens its placeholder on every page, and "Back to Your work" works everywhere.
- The github.com/mayachen-dev link opens a new tab.
- Hours: an empty value, 0, 41, -3, 2.5, "abc" and 999999 are all refused. A red box at the top says "Fix 1 problem before you save", and the field shows the message "Enter a whole number of hours from 1 to 40". When I click the error in the box, it takes me to the field. When I fix the value, the error goes away.
- When I remove every skill and save, the page asks me to "Add at least one skill." When I press Add on an empty field, it says "Type a skill first". When I add "react", it says "You already have React". When I add a skill of 60 characters, it says "Keep each skill to 40 characters. This one has 60." An entry of only spaces is ignored.
- The About field stops at 500 characters and the counter follows what I type. When I save it empty, the bio line disappears from home. When I untick all causes, home shows "None picked".
- Unsaved changes: Cancel, the back link, the logo, the desktop tabs, Account > Your work, and Account > Sign out all ask "Discard your profile changes?". Keep editing is the default, and it keeps my value. Escape keeps editing. Discard leaves the page and the old values stay. When I change the hours and then put them back, nothing asks, which is right.
- Keyboard only: the Tab order is logical on every page. Enter opens the invitation, accepts it, and adds a skill. Space ticks a cause. Enter in the hours field saves. The arrow keys change the hours. After each screen change, focus goes to the page heading.
- No script errors on any page.

## 2. Does not work

None found. Every button, link, field, checkbox and menu I tried did what I expected, on all ten pages.

## 3. Usability hints

- Phone: "Your profile" is not in the header. I reach it through the Account menu or the "Edit your profile" button at the very bottom, under the GitHub statistics. A "Your profile" link near the top, like on desktop, would help.
- Phone, invitation page: the deadline line comes after the summary and the tags. I worry about keeping an NGO waiting, so I want "answer by 17 December (6 days left)" next to the "waiting for your answer" tag at the top.
- The locked "Open UI Design" button looks almost like a real button with a dashed border. It is greyed and the note sits under it, but on a phone I tapped it before I read the note. A lock icon, or a plain text line in its place, would be clearer.
- "Act as if I read the answers" (PRD placeholder) gives no message. The button just disappears, so I was not sure anything happened until I went back home.
- When I remove a skill chip, focus jumps to the "Add a skill" field and nothing says "React removed". With a screen reader I would not know it worked.
- If I reload the profile with unsaved changes, they are lost with no warning (the in-app exits do warn).
- "Your profile is saved." stays at the top of home until I leave the page. That is fine, but a way to close it would be tidy.
- "No project yet": it says what happens next but not how long matching usually takes. A line like "Most volunteers hear within N weeks" would calm the worry about missing something. It does tell me to keep the profile current, which is the one thing I can do meanwhile.
- PhoneDesign: "Your part in the pilot ends when the NGO signs off the screens." is good. A rough date or the number of screens left would tell me how much of my 6 hours a week this needs.

ALL WORKS
