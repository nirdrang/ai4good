# Round 1 review: Maya Chen on the volunteer home (Claude, Playwright, phone 390 x 844 and desktop 1280 x 900)

## 1. Works

- Invited home: right away I see "Invitation · waiting for your answer", the project (Volunteer shift scheduling, Harbor Community Kitchen, Food security), a one-line summary, the skills it needs, and the deadline "answer by 17 December 2026 (6 days left)". I know what it is before I commit. This works on phone and desktop.
- "Read and answer the invitation" opens the invitation stand-in. "Back to Your work" and the browser Back button both bring me home with the invitation still waiting.
- "Act as if I accepted" brings me home with a green note: "You accepted ... the PRD workspace is open". The card turns into "Your project", step 1 "Write the PRD (now)", and the next step is written out. The GitHub line explains that the repository is created when I first open the PRD workspace.
- "Act as if I declined" brings me home with "You declined the invitation. ai4good will look for another match for you." and the no-project card.
- After I accept, "Open the PRD workspace" opens the PRD stand-in. When I come back, "Code on GitHub" is now a real link.
- PRD home: the blue "2 unread answers" badge, the "Questions to the NGO" box (2 unread, 2 still waiting, 2 of 4 answered, and the oldest waiting question with its date) and "Read the answers in the PRD workspace" all tell me the NGO answered and take me there. The badge is a button and works with the keyboard.
- "Act as if I read the answers" and then Back: the badge and the read-answers link are gone, and the box says "No unread answers · 2 questions still waiting".
- "Open UI Design" is greyed out while the PRD is open, with "Opens when you close the PRD." under it. When I press it with the keyboard, the text becomes "UI Design opens when you close the PRD. You close it in the PRD workspace." That answers "when can I design?".
- "Act as if I closed the PRD" brings me home with "You closed the PRD. UI Design is open.", step 2 "UI Design (now)", and "Open UI Design" becomes the main button. It opens the UI Design stand-in. "Read the PRD" opens the PRD as read-only.
- Design home: "Open UI Design", "Read the PRD", "Project page" and "Code on GitHub" all work. "Code on GitHub" opens github.com/ai4good-projects/harbor-volunteer-scheduling in a new tab. The GitHub profile link opens github.com/mayachen-dev in a new tab.
- Back and Forward between home and the stand-in screens (UI Design, Project page) work.
- Profile: I add Python with the Add button or with Enter, set hours to 8, tick Housing, and press Save profile. I get "Your profile is saved." Home shows Python, "Food security, Housing, Education" and "8 hours a week". When I open the profile again, the values are still there. They are still there after I sign out and back in, and after I accept an invitation.
- Skill mistakes get clear messages: an empty or blank skill ("Type a skill first, then press Add."), a duplicate in different case ("You already have Python."), and a 62-character skill ("Keep each skill to 40 characters. This one has 62.").
- Hours mistakes are caught on save: empty, 0, 41, 2.5, -3, 1e1 and letters. The summary at the top ("Fix 1 problem before you save") gets focus and the page scrolls up to it. When I click the problem in the summary, the cursor goes to the hours field. Then I fix it and save.
- If I remove every skill and save, I get "Skills: Add at least one skill." After I remove a skill chip, the cursor goes to the add-skill field, which is handy.
- About you: the counter works and stops at 500 of 500.
- Unsaved changes: Cancel, the "Your work" back link (phone), the "Your work" tab (desktop), the ai4good logo, Account > Your work, Account > Sign out and the browser Back button (when I came from home) all ask "Discard your profile changes?". "Keep editing" keeps my edits and "Discard changes" throws them away. Escape closes the question and puts the cursor back on Cancel.
- Account menu shows my name, email and GitHub. "Your work" and "Your profile" go where they say. Close, Escape and Tab all behave: Tab stays inside the menu, and focus goes back to the Account button.
- Sign out shows "You are signed out" with a Sign in button. The browser Back button does not take me back into my account while I am signed out. Sign in brings me back to Your work with my data.
- No project yet: the page says ai4good matches by hand, that the invitation will show here and that I get an email at maya.chen@example.org. It says to keep my profile current, and "Check your profile" opens the profile.
- Keyboard only: the Tab order follows the page. Enter and Space work on every button. Each new screen puts focus on its heading.
- Desktop layout: there are top tabs for "Your work" and "Your profile", and the profile card sits beside the project. I can see everything without scrolling.

## 2. Does not work

1. Browser Forward does not reopen my profile (phone and desktop, every address). Steps: on Your work, press "Edit your profile" (or the "Your profile" tab), press browser Back, then press browser Forward. The address bar history moves forward, but the screen stays on Your work. I pressed Forward twice and nothing happened. The next click then adds a page after a "ghost" entry. The same thing happens after I save the profile: Back reopens the profile form and Forward stays on it. Forward works for the stand-in screens (UI Design, Project page), so the profile is the odd one out.
2. Browser Forward throws me out of ai4good after I discard changes (phone, the no-project address). Steps: press "Edit your profile", change hours to 8, press browser Back, press "Discard changes" (I am on Your work), then press browser Forward. I land on the page I was on before ai4good (a blank page in my test), not on my profile. Back from there does not bring me back either.
3. If I leave the site, my unsaved profile changes are lost without a warning (phone, profile address). Steps: open the profile address, change hours to 8, then press browser Back or Reload. The page goes away or resets and my changes are gone. No "Discard your profile changes?" question and no browser "leave site?" warning. Inside the app the same edit is protected.

## 3. Usability hints

- On the phone, the only way to my profile besides the long scroll down to "Edit your profile" is the Account menu. A small "Your profile" link near the top, like the desktop tabs, would help.
- "Act as if I read the answers" gives no feedback on the stand-in. The button just disappears, so I was not sure it worked until I went home.
- The questions box shows only one of the two waiting questions ("Waiting since 9 December: ..."). Show both, or say "and 1 more", so I know whether the NGO is the blocker.
- The PRD can be closed while 2 questions to the NGO are still waiting. Home then says they were "not answered before the PRD closed". A heads-up before closing would stop me leaving questions behind. This may belong to the PRD workspace.
- Saving the profile adds a history step, so browser Back after saving reopens the profile form. I expected Back to go to wherever I was before I opened the profile.
- After I decline, there is no trace of the invitation I declined and no way to undo a mis-tap. A line such as "You declined Volunteer shift scheduling on ..." would reassure me.
- No project yet: the page does not say roughly how long matching takes, or whether I can do anything except check my profile. A rough time ("usually within a week") would stop me worrying that I missed something.
- The "6 days left" count is easy to miss on the phone because it is in a bold line below the skill tags. Putting the deadline next to the "waiting for your answer" badge would make it visible at a glance.
- The hours error appears only after I press Save. Showing it when I leave the field would be quicker.
- About you stops at 500 characters with no message. The counter says "500 of 500", which is enough, but a short note that the text was cut would help if I paste a long bio.

3 interactions do not work.
