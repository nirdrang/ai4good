# Volunteer home, round 11: persona review as Maya Chen

I am Maya Chen, a volunteer developer in Lisbon. I used each page in headless Chromium at its stated size: 390 x 844 for the phone pages and 1280 x 900 for the desktop pages. I clicked, typed and used the keyboard only through the page. I did not click the GitHub links because they open github.com, which is outside the allowed addresses. I checked where each one points instead. My scripts and screenshots are in /tmp/vh-review/r11-claude/.

## How the nine tasks went

1. **Is there an invitation, and what is it about?** Yes, right at the top of Main and Desktop: "Volunteer shift scheduling", Harbor Community Kitchen, Food security. The card has a two-line summary, three tags, and "answer by 17 December 2026 (6 days left)". I knew what the project was before I committed to anything.
2. **Accept.** "Read and answer the invitation", then "Act as if I accepted". Home showed a green "You accepted..." banner, "Your project", the step "1 · Write the PRD (now)", and "Open the PRD workspace" as the main button. Declining showed "You declined..." and the no-project card.
3. **Write the PRD.** "Open the PRD workspace" took me there on every page that has a project.
4. **Did the NGO answer?** On the PRD pages, "Questions to the NGO" says "2 new answers you have not read · 1 question still waiting... 2 of 3 answered", and quotes the open question with its date. After "Act as if I read the answers", home changed to "No unread answers" and the blue badge went away.
5. **When can I design?** "Opens when you close the PRD." sits under a greyed "Open UI Design" button. After "Act as if I closed the PRD", the steps changed to "PRD closed / UI Design (now)" and "Open UI Design" took me to UI Design.
6. **Profile.** I added Python (with Enter and with Add), set hours to 8, ticked Housing, and saved. "Your profile is saved." appeared, and the card showed Python, "Food security, Housing, Education" and "8 hours a week". The values were still there when I opened the form again, and after I signed out and back in.
7. **The code.** "Code on GitHub" under the project name points to github.com/ai4good-projects/harbor-volunteer-scheduling.
8. **No project yet.** The card says ai4good matches by hand, shows the invitation here, and emails maya.chen@example.org. Meanwhile I should keep my profile current, and "Check your profile" opens the form.
9. **Sign out and in.** Account, then Sign out, showed "You are signed out" with a Sign in button. Sign in took me back to Your work with my state kept.

## 1. Works

- Main and Desktop: "Read and answer the invitation" opens the invitation stand-in, and focus lands on its heading.
- "Act as if I accepted" shows the accepted banner and the project card. Focus goes to "Your work".
- "Act as if I declined" shows the declined banner and the no-project card. "Check your profile" from there opens the form.
- "Back to Your work" works on every stand-in: invitation, PRD workspace, UI Design, Read the PRD and Project page.
- "Open the PRD workspace" works on Main after I accept, and on PhonePrd and DesktopPrd.
- The "2 unread answers" badge and "Read the answers in the PRD workspace" both open the PRD workspace. "Act as if I read the answers" clears the badge and the count, and the change survives sign out and sign in.
- "Open UI Design" is disabled during the PRD and does nothing when clicked. The note "Opens when you close the PRD." is tied to it.
- "Act as if I closed the PRD" moves the steps on, unlocks "Open UI Design", adds "Read the PRD", and says what happened to the unanswered question ("not answered before the PRD closed").
- On PhoneDesign and DesktopDesign, "Open UI Design", "Read the PRD" (it says the PRD is read-only now) and "Project page" all open their stand-ins.
- Account menu, on every page: it opens and puts focus on Close. Tab stays inside the menu. Escape, Close and a click outside all close it, and focus returns to Account. Its "Your work", "Your profile" and "Sign out" all work.
- Desktop top bar: "Your work" and "Your profile" switch pages and show which one is current. The ai4good logo takes me to Your work.
- Sign out, then Sign in, on every page. Accepting, reading answers and saving the profile are all kept.
- Profile, adding a skill: Enter in the field adds it, and so does Add. A duplicate ("python") gets "You already have Python." Blank or spaces get "Type a skill first, then press Add." A 45-character skill gets "Keep each skill to 40 characters. This one has 45."
- Profile, a typed skill I forgot to Add was still saved when I pressed Save profile.
- Profile, hours: empty, 0, 41, 100, -3, 2.5 and 1e1 are each refused with "Enter a whole number of hours from 1 to 40." Letters cannot be typed into the field.
- Profile, removing every skill and saving gets "Add at least one skill."
- Profile, mistakes: the red "Fix N problems before you save" box at the top lists each problem, and clicking a line puts me in that field. The box updates as I fix things.
- Profile, Enter in the hours field saves the form.
- Profile, causes: unticking every cause and clearing "About you" saves, because both are optional.
- Profile, "About you" stops at 500 characters and shows "500 of 500 characters".
- Unsaved changes: Cancel, "Your work", the logo, Account > Your work and Account > Sign out all ask "Discard your profile changes?". "Keep editing" keeps my values. Escape closes the question. "Discard changes" goes on and drops the change.
- If I change something and then change it back, Cancel leaves without asking, which is right. The Account menu warns "You have unsaved profile changes".
- Cancel with no changes goes straight back to Your work.
- Keyboard only: I could Tab to the invitation, press Enter, accept, Tab to "Open the PRD workspace" and press Enter. The Tab order on the profile form follows the screen, and Space ticks a cause.
- After a profile save, I return to Your work with "Your profile is saved." and focus on the heading.

## 2. Does not work

1. **"Code on GitHub" is missing right after I accept, then appears later** (Main and Desktop). Steps: Read and answer the invitation, then Act as if I accepted. The project card has no "Code on GitHub" link. Opening "Project page" and coming back does not add it either. After I open the PRD workspace and press "Back to Your work", the link is suddenly there. Nothing on the page said the code would only exist later, so after accepting I could not find my project's code and could not tell why.

## 3. Usability hints

- Right after I accept, tell me where the code is, or say "your repository is created when you open the PRD workspace", so the missing link does not look like a bug.
- The green confirmation banners ("You accepted...", "Your profile is saved.") stay until I leave the page, and they have no close button. A close button, or letting them fade, would help on the small phone screen, where the banner pushes the project card down.
- The step chips ("1 · Write the PRD (now)", "2 · UI Design") look like buttons, but tapping them does nothing. Make them look less clickable, or make them open their stage.
- On the phone, my profile card sits far below the project, and the header has no "Your profile". I find it only through Account or by scrolling. A profile entry in the phone header, like the desktop's, would save a scroll.
- When I remove a skill with the keyboard, focus jumps to the "Add a skill" field. With several skills to remove, I would expect it to move to the next skill's remove button.
- After the PRD closes with a question unanswered, the page says it was "not answered before the PRD closed", but not whether the NGO can still answer or where I would see it. One sentence about that would stop me wondering.
- On the PRD pages, the blue "2 unread answers" badge and the "Read the answers in the PRD workspace" link do the same thing. That is fine, but the badge sits beside the title and reads like a status label, not a button.
- The no-project page answers "what happens next" well. It does not say how long a match usually takes, or how I can tell ai4good I am available. Even a rough "usually within two weeks" would calm me, and I would not keep checking the page.
- The invitation card does not say how many hours a week the project needs. Since I give about six hours a week, that would help me decide before I open the brief.
- The design-stage note ("Your part in the pilot ends when you have signed off every screen") is very useful. The PRD stage would benefit from a similar line about how long the PRD usually takes.

1 interaction does not work.
