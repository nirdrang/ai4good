# Persona review: Maya Chen, volunteer developer (Lisbon, about 6 hours a week)

I drove all ten pages in headless Chromium through Playwright, at 390 x 844 for the phone pages and 1280 x 900 for the desktop pages. I acted only by clicking, typing, pressing keys and scrolling. I read each page's accessibility tree and took screenshots. I did not follow the two GitHub links, because they would open an address outside the list. I checked their targets instead.

## 1. Works

- Main (phone) and Desktop: at the top of "Your work" I saw straight away that I have an invitation. The card shows "Invitation · waiting for your answer", the project (Volunteer shift scheduling, Harbor Community Kitchen, Food security), a one-line summary, the skill tags, the deadline (17 December 2026, 6 days left) and that ai4good emailed me. I knew what the project was before I committed to anything.
- "Read and answer the invitation" opens the invitation placeholder. "Act as if I accepted" brings me back to Your work with a green "You accepted…" message. The card turns into "Your project" with the steps (1 · Write the PRD (now), 2 · UI Design), a "Next:" line, a "Questions to the NGO" box, "Open the PRD workspace", a greyed-out "Open UI Design" with "Opens when you close the PRD.", and "Project page".
- "Act as if I declined" brings me back with "You declined the invitation. ai4good will look for another match for you." and the "No project yet" card.
- "Back to Your work" on every placeholder (invitation, PRD workspace, UI Design, Project page) returns me to the same state.
- "Open the PRD workspace" opens the PRD placeholder. "Act as if I closed the PRD" returns me with "You closed the PRD. UI Design is open." Step 1 becomes "PRD closed", step 2 becomes "UI Design (now)", and "Open UI Design" is enabled and opens the UI Design placeholder. "Read the PRD" opens a read-only PRD placeholder.
- "Open UI Design" while the PRD is still open cannot be clicked, and the line under it says why.
- PhonePrd and DesktopPrd: the questions box says "2 new answers you have not read · 1 question still waiting for the NGO. 2 of 3 answered." and quotes the waiting question with its date. "Read the answers in the PRD workspace" opens the PRD placeholder. When I come back, the box says "No unread answers" and the link is gone.
- PhoneDesign and DesktopDesign: "5 of 5 answered", "Read the PRD", "Open UI Design" and "Project page" all open their placeholders.
- "Code on GitHub" is on the project card on every page with a project. It points to the project's repository and is marked "opens a new tab". My own GitHub link is marked the same way.
- Profile update on phone and desktop: I typed Python and pressed Enter, and separately I clicked Add. Both added a Python chip. I set hours to 8, ticked Housing and clicked Save profile. I got "Your profile is saved." and the side card showed "TypeScript React Postgres Accessibility Python", "Food security, Housing, Education" and "8 hours a week". When I opened Edit your profile again, the form kept all three changes.
- If I type a skill but forget to press Add, Save profile still adds it.
- Pressing Enter in the hours field saves the profile.
- Skill mistakes: an empty skill gives "Type a skill first, then press Add." A duplicate typed as "python" gives "You already have Python." A 45-character skill gives "Keep each skill to 40 characters. This one has 45." and blocks Save with a summary at the top.
- Hours mistakes: empty, 0, 41, -3, 8.5, 999999 and typed letters all block Save. The error summary says "Enter a whole number of hours from 1 to 40.", the field is marked invalid, and clicking the summary line moves focus to the field.
- Removing every skill and saving gives "Fix 1 problem before you save: Skills: Add at least one skill." With hours also empty, the summary lists both problems.
- The About box stops at 500 characters and the counter shows "500 of 500 characters".
- Unsaved changes are caught in the app on every route I tried: Cancel, the "< Your work" back link, the ai4good logo, the top Your work tab (desktop), Account > Your work and Account > Sign out. Each shows "Discard your profile changes?" with a reason ("You are leaving your profile." or "You are signing out."). "Keep editing" keeps my values, "Discard changes" restores the saved values, and Escape closes the question and puts focus back in the form.
- Cancel with no changes leaves the profile without asking.
- Account menu (phone and desktop): it opens with focus on Close and shows my name, email and GitHub. Tab stays inside the menu. Escape, Close and a click outside all close it, and focus returns to Account. "Your work" and "Your profile" go where they say.
- Sign out shows "You are signed out" with Sign in. Sign in brings back Your work in the same state as before, for example still accepted with the PRD open. The logo does nothing while I am signed out, which is right.
- Desktop top tabs "Your work" and "Your profile" work and show which one is active. They also work from a placeholder.
- "Check your profile" (No project yet) opens the profile form.
- Keyboard only: Tab reaches the logo, Account, the main action, my GitHub link and Edit your profile in a sensible order. Enter opens the invitation and moves focus to its heading. Enter on "Act as if I accepted" returns focus to the "Your work" heading. Enter on a chip's "Remove" removes it, and Space ticks a cause.
- No page scrolls sideways at its size, and no page showed a script error.

## 2. Does not work

1. Phone browser Back skips past the app's own screens. I opened PhoneNew and then Main (phone), and clicked "Read and answer the invitation". On the invitation screen I pressed the browser's Back. I expected Your work again. Instead the browser left this page and went back to the previous page (PhoneNew). The address never changes when I move between Your work and the other screens, so Back does not know about them. On a phone, Back or a swipe is the first thing I try.
2. Browser Back from the profile throws away unsaved changes with no warning. I opened Main and then PhoneNew, clicked "Check your profile", typed 12 in hours and pressed the browser's Back. The page left at once, with no "Discard your profile changes?" question and no browser warning, and the change was gone. Reloading with unsaved changes did the same. Every in-app way out asks first, so this one surprised me.

## 3. Usability hints

- No project yet (PhoneNew, DesktopNew, and after a decline): it tells me ai4good matches by hand and will email maya.chen@example.org, but not how long a match usually takes or whether I am in a queue. The only thing I can do meanwhile is "Check your profile". A rough wait time, a "pause matching" or "available from" date, or a short "what a project looks like" link would help me plan my six hours.
- After I decline there is no undo and no "tell us why". If I declined by mistake, I would not know whom to contact.
- After the PRD is closed (PhonePrd and DesktopPrd, after "Act as if I closed the PRD"), the box still says "1 question still waiting for the NGO", but the link to read answers is gone. I cannot tell whether the NGO can still answer, or where an answer would show up. Say what happens to open questions when the PRD closes.
- "No unread answers · none waiting. 5 of 5 answered." (PhoneDesign) reads oddly. "All 5 questions answered" is clearer at a glance.
- Opening "Read the answers in the PRD workspace" and coming straight back marks the answers as read even though I read nothing. The real screen should mark them read only once I have seen them.
- "Questions to the NGO" in the PRD stage is the thing I most want to see at a glance. On the phone the waiting question sits under the step chips and the "Next:" text, so I have to read the whole card. A short count badge such as "2 new answers" near the project title would help.
- On the phone the only way to the profile is Account > Your profile or the "Edit your profile" button at the bottom of the page, below the project card. That is fine, but the profile summary on the phone pushes "Edit your profile" well below the fold.
- When I remove a skill chip with the keyboard, focus jumps to the "Add a skill" field, not to the next chip. Removing several in a row by keyboard takes extra Tabs.
- After a save I land on Your work, not on the profile. That is fine, but the "Your profile is saved." message disappears as soon as I move on, so on the phone I scroll down to check that the change stuck.
- The About box quietly stops at 500 characters when I paste more. A short note that the rest was cut would help.
- The browser tab title stays the same (for example "Edit your profile, phone") on every screen, so with several tabs open I cannot tell where I am.
- The "Code on GitHub" link is small, underlined text under the organisation name. As a developer I would use it a lot, so a clearer button, or showing the repository name, would help.

2 interactions do not work.
