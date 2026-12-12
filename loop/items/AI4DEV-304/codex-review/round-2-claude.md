# Round 2 review as Maya Chen (volunteer developer, Lisbon)

I used every page at phone size (390 x 844) and at desktop size (1280 x 900). I used headless Chromium driven by Playwright, and I acted only through clicks, typing, keys, scrolling and the browser Back and Forward buttons.

## 1. Works

- Invitation page, phone and desktop: I can see straight away that ai4good invited me. I see the project (Volunteer shift scheduling), the NGO (Harbor Community Kitchen, Food security), a two-line description of the work, the skills it needs (web forms, calendars, email reminders) and the deadline (17 December 2026, 6 days left). I can read all of this before I commit to anything.
- "Read and answer the invitation" opens the invitation page. "Act as if I accepted" brings me back to my home. My home then says "You accepted…", shows "Your project", puts me on step 1 (Write the PRD, now), explains that the GitHub repository is created when I first open the PRD workspace, and says I have no questions to the NGO yet.
- After I accept and open the PRD workspace once, a "Code on GitHub" link shows on my project. It opens in a new tab and says so.
- "Act as if I declined" brings me back to my home. It tells me that ai4good will look for another match and shows the "No project yet" card.
- "Back to Your work" on every placeholder takes me home and changes nothing.
- Browser Back from a placeholder takes me home. Focus goes to the "Your work" heading.
- PRD page: I can get to the PRD workspace three ways: the blue "2 unread answers" badge, "Read the answers in the PRD workspace" and "Open the PRD workspace". All three work.
- Answers from the NGO: the home says "2 new answers you have not read · 2 questions still waiting… 2 of 4 answered" and quotes the question that is still waiting, with its date. I used "Act as if I read the answers" and went back home. The badge and the link were gone, and the home said "No unread answers".
- "Open UI Design" is clearly greyed out while the PRD is open, with "Opens when you close the PRD." under it. Clicking it or pressing Enter on it does nothing, which is what I expected.
- "Act as if I closed the PRD" takes me home with "You closed the PRD. UI Design is open." The steps now show "PRD closed" and "UI Design (now)". "Open UI Design" and "Read the PRD" both open their placeholders. The PRD placeholder says the PRD is read-only now.
- Questions not answered before the PRD closed are reported honestly ("not answered before the PRD closed"). When no questions were asked, the home says "No questions were asked during the PRD."
- Design page: "Open UI Design", "Read the PRD", "Project page" and "Code on GitHub" are all there and work.
- "Project page" opens its placeholder from the PRD page and from the design page.
- Profile: I added Python by typing and pressing Enter, and also with the Add button. I changed hours to 8 and ticked Housing (clicking the box or its text both work). Then I saved. The home said "Your profile is saved." and showed Python, "Food security, Housing, Education" and "8 hours a week". When I opened the profile again it still had all three changes.
- A skill typed but not yet added is added when I press Save. It is not lost.
- Wrong hours values are refused with a clear message. I tried empty, 0, 41, 2.5, -3, "abc" and 1e1. Each time I got "Enter a whole number of hours from 1 to 40." in a red box at the top and on the field. Focus moved to the box, and its link puts the cursor in the hours field. 1 ("1 hour a week") and 40 save.
- Skills mistakes: Add with an empty or spaces-only field says "Type a skill first". A duplicate ("react") says "You already have React." A skill of 45 characters says "Keep each skill to 40 characters. This one has 45." Extra spaces are trimmed ("  Go  " became Go).
- Removing every skill and saving is refused with "Skills: Add at least one skill." Removing a skill with the keyboard puts focus in the skill field.
- I unticked every cause and emptied About you, then saved. That is allowed, and the home shows "Causes: None picked".
- About you stops at 500 characters and the counter shows "500 of 500 characters".
- Unsaved changes: Cancel, the "Your work" back link, the ai4good logo, the "Your work" tab, Account > Your work, and the browser Back button each ask "Discard your profile changes?". "Keep editing" (or Escape) keeps my changes. "Discard changes" goes home with the old values. Account > Sign out asks the same question with "You are signing out."
- When I opened the profile directly from its own address, changed something and pressed browser Back, the browser's own "leave page?" question came up, so I could not lose my changes silently.
- Ticking a cause and unticking it again does not count as a change. Cancel then leaves with no question. Cancel with no changes goes straight home.
- Enter in the hours field saves the form. Enter in About you adds a new line and does not save.
- No project yet page: it tells me that ai4good matches by hand, that the invitation will show here, and that I will get an email at maya.chen@example.org. It also tells me to keep my profile current. "Check your profile" opens the profile.
- Account menu, phone and desktop: it shows my name, email and GitHub. "Your work", "Your profile", "Sign out", the X button, Escape and a click outside all work. Focus goes into the menu and comes back to "Account" when it closes.
- Sign out shows "You are signed out" with a "Sign in" button. Browser Back keeps me signed out. "Sign in" (by mouse, or Tab and Enter) brings me back to my home, with my earlier changes (answers read) still there.
- Desktop header tabs "Your work" and "Your profile" work and show which page I am on.
- Keyboard alone: the Tab order follows the page on home, profile, placeholders and the menu. Enter opens every button. Visible focus rings show. On placeholders and after navigation, focus lands on the page heading.
- Scrolling the long phone home page works, and the header with Account stays at the top. When I move to another page, it starts at the top.
- My GitHub link and "Code on GitHub" open in a new tab, and both say "(opens a new tab)".
- Reloading a page starts it again from its sample state, as described.

## 2. Does not work

Nothing. Every interaction I tried did what I expected.

## 3. Usability hints

- On the phone, my profile summary is far below my project card. There is no "Your profile" tab in the phone header. I found the profile through Account or by scrolling to "Edit your profile". A "Your profile" entry next to Account on phone would help.
- "Your profile is saved." stays at the top of the home until I leave. That is fine, but it could fade, or I could have a way to dismiss it.
- When I type a duplicate skill, the field is emptied. Keeping my text, or highlighting the existing chip, would make it clearer what happened.
- After I accept an invitation or save my profile, the browser Back button leaves the site, because home is my first page. That surprised me a little, but it is reasonable.
- On the PRD page, three controls (the badge, the "Read the answers" link and the "Open the PRD workspace" button) all go to the same place. That is fine for speed. The badge's blue colour is the strongest thing on the card, and it is good at telling me that the NGO replied.
- A short line on the design page, such as "UI Design opened on <date>", would tell me how long the NGO has been waiting for me, which is my main worry.

ALL WORKS
