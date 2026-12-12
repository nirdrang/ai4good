# Volunteer home, round 10: Maya Chen's review

I am Maya Chen, a volunteer developer in Lisbon who gives about six hours a week. I drove all ten pages in headless Chromium at the sizes named (phone 390 x 844, desktop 1280 x 900), through clicks, typing and keys only. My scripts and screenshots are in /tmp/vh-review/r10-claude/. No page showed a script error.

## 1. Works

My core tasks:
1. Invitation (Main, Desktop): the green card at the top says "Invitation · waiting for your answer". It shows the project (Volunteer shift scheduling, Harbor Community Kitchen, Food security), a two-line summary, skill tags, and the deadline "17 December 2026 (6 days left)". I knew what it was about before I committed to anything.
2. Answering: "Read and answer the invitation" opens the invitation placeholder. "Act as if I accepted" brings me home with the green note "You accepted. Volunteer shift scheduling is your project now, and the PRD workspace is open." The card becomes "Your project" with step 1 "Write the PRD (now)", "No questions yet", and "Open the PRD workspace". "Act as if I declined" brings me home with "You declined the invitation. ai4good will look for another match for you." and the "No project yet" card. "Back to Your work" leaves the invitation unanswered and still visible.
3. Writing the PRD: "Open the PRD workspace" is the big green button on PhonePrd and DesktopPrd, and also right after I accept.
4. NGO answers: the box "Questions to the NGO" says "2 new answers you have not read · 1 question still waiting for the NGO. 2 of 3 answered." It also quotes the open question with "Waiting since 9 December". The blue "2 unread answers" badge and "Read the answers in the PRD workspace" both open the PRD workspace. After "Act as if I read the answers", the badge is gone at home and the box says "No unread answers".
5. Designing: "Open UI Design" is dashed, with "Opens when you close the PRD." under it. Tapping it does nothing, which is correct. After "Act as if I closed the PRD", the note says "You closed the PRD. UI Design is open.", step 2 is "(now)", and "Open UI Design" opens the UI Design placeholder. On PhoneDesign and DesktopDesign it is the main button, and "Read the PRD" opens a read-only PRD placeholder.
6. Profile, from PhoneProfile, DesktopProfile, "Edit your profile", "Check your profile", desktop "Your profile", and the Account menu: I typed Python and pressed Enter, and the chip was added and the field cleared. I set hours to 8, ticked Housing, and pressed Save profile. I got "Your profile is saved." and the home card shows Python, "Food security, Housing, Education" and "8 hours a week". When I opened the editor again, all three changes were still there. This also works with the keyboard alone, and Enter in the hours field saves.
7. Code: "Code on GitHub" opens github.com/ai4good-projects/harbor-volunteer-scheduling in a new tab. My own GitHub links open github.com/mayachen-dev in a new tab.
8. No project yet (PhoneNew, DesktopNew): it explains that ai4good matches by hand and that the invitation will show here and come by email to maya.chen@example.org. It also says to keep my profile current, and "Check your profile" opens the editor.
9. Sign out and sign in: Account, then Sign out, shows "You are signed out" with one "Sign in" button. Sign in brings me back to the same home.

Everything else I tried:
- Account menu: it opens with focus on Close. Escape, the X, and tapping outside all close it, and focus goes back to Account. Tab stays inside the menu. "Your work" and "Your profile" go where they say.
- Desktop top bar: "Your work", "Your profile" and the ai4good name all go to the right page. The current page is marked.
- The "< Your work" link on the phone profile and Cancel with no changes both go home.
- Hours mistakes: empty, 0, 41, -3, 2.5, 1e2, and letters are all refused with "Fix 1 problem before you save" and a red message under the field. The summary link puts me in the field. The error clears as soon as I type a good number. 1 and 40 save, and 1 shows as "1 hour a week".
- Skill mistakes: Add with an empty field, or with only spaces, says "Type a skill first, then press Add." Typing "react" says "You already have React." A skill of 45 characters is refused with "Keep each skill to 40 characters. This one has 45." When I removed every skill, focus went to the add field, and Save said "Skills: Add at least one skill."
- About you stops at 500 characters, and the counter follows.
- Unsaved changes: Cancel, "< Your work", the ai4good name, Account then Your work, and Account then Sign out all ask "Discard your profile changes?". The menu routes also say whether I am leaving or signing out. "Keep editing" keeps my change, and Escape does the same. "Discard changes" goes home with the old values. A change that I undid myself does not ask. Account then "Your profile" while I am already on it keeps my change and does not ask.
- Keyboard: the tab order follows the screen and every control has a clear focus ring. Enter works on every button I reached, and Space ticks a cause. After each page change, focus moves to the new heading.
- Phone tap targets: all buttons and links are at least 24 px. The cause checkboxes are 20 px, but each sits in a full-width row that I can tap anywhere.

## 2. Does not work

Nothing. Every interaction I tried did what I expected.

## 3. Usability hints

- Before I accept, I want to know how much time this takes: weeks and hours a week. The invitation card shows the deadline to answer, but not the commitment. I give six hours a week, so that is the first thing I would check.
- On the PRD placeholder, "Act as if I read the answers" just disappears and I stay on the same screen with no note. I was not sure it had done anything until I went home. A short note, like the ones for accepting and closing, would help.
- After I close the PRD with one question still unanswered, home still says "1 question still waiting for the NGO", and the closed PRD is read-only. I cannot tell what happens to that question now, or whether the NGO's late answer will reach me in UI Design. One line about it would reassure me.
- Pressing Enter in an empty skill field does nothing silently, while the Add button explains "Type a skill first". The two should give the same message.
- On the phone there is no visible "Your profile" link at the top. I reach it through Account or the "Edit your profile" button far down the page. This was fine, but on the phone the profile card under my project is long. I would like the profile summary folded on the phone, so that the project stays the main thing.
- "Keep editing" sends focus to the last cause I ticked, not back to Cancel. This is harmless, but it surprised me when I used the keyboard.
- "Your part in the pilot ends when the NGO signs off the screens" is useful. A date or a rough "usually takes about N weeks" would help me plan my six hours.

ALL WORKS
