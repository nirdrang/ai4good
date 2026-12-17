# Persona review: Maya Chen, volunteer developer (phone 390 x 844 and desktop 1280 x 900)

## 1. Works

- Main (phone) and Desktop: the invitation is the first thing on my home. It has a clear "Invitation · waiting for your answer" tag, the project name (Volunteer shift scheduling), the NGO (Harbor Community Kitchen · Food security), a two-line summary, skill tags, and the deadline "17 December 2026 (6 days left)". I knew what the project was about before I committed to anything.
- "Read and answer the invitation" opens the invitation placeholder. "Act as if I accepted" brings me back to Your work with the banner "You accepted…", the project card, the step chips "1 · Write the PRD (now)" and "2 · UI Design", and the next step in one sentence. Same result on phone and desktop.
- "Act as if I declined" brings me back to "No project yet", with the banner "You declined the invitation. ai4good will look for another match for you."
- "Open the PRD workspace" opens the PRD placeholder. "Act as if I closed the PRD" moves the chips to "1 · PRD closed / 2 · UI Design (now)", and "Open UI Design" becomes active.
- Before the PRD is closed, "Open UI Design" is greyed out with "Opens when you close the PRD." under it. Clicking it does nothing, which is what I expect.
- PhoneDesign and DesktopDesign: "Open UI Design", "Read the PRD" (it says the PRD is read-only now) and "Project page" each open their placeholder. "Back to Your work" returns from every placeholder.
- PhonePrd and DesktopPrd: the "2 unread answers" badge and the "Questions to the NGO" box tell me at a glance that 2 of 3 questions have answers and one has waited since 9 December, and they quote that question. "Read the answers in the PRD workspace", then "Back to Your work", clears the badge and shows "No unread answers".
- PhoneDesign: "All 5 questions answered." is clear.
- "Code on GitHub" (on the project card) and my "github.com/mayachen-dev" link open in a new tab, and the home page stays where it was.
- Profile, phone and desktop: I added Python (with the Add button and with Enter), set hours to 8, ticked Housing, and pressed Save profile. I got "Your profile is saved." and the home card showed Python, "Food security, Housing, Education" and "8 hours a week". Reopening the editor showed the same values.
- A skill typed in the box but not added is still added when I press Save profile.
- Hours: empty, 0, 41, -3, 2.5, 99999 and the letter "e" are all refused. I get "Fix 1 problem before you save" at the top, focus moves to that box, the field turns red with "Enter a whole number of hours from 1 to 40.", and clicking the summary line puts me in the hours field. The error goes away once I type 8. The arrow keys stop at 40.
- Removing every skill and saving: refused with "Add at least one skill."
- Add with an empty box, or only spaces: "Type a skill first, then press Add." Adding "react" again: "You already have React." A 60-character skill: "Keep each skill to 40 characters. This one has 60."
- About you: the counter reads "500 of 500 characters" and stops there.
- Unsaved changes: Cancel, the "Your work" back link, the ai4good logo, the desktop "Your work" tab, Account > Your work and Account > Sign out all ask "Discard your profile changes?". "Keep editing" keeps my 8. "Discard changes" leaves and keeps the old 6 hours. Escape closes the question and keeps my edits. If I add a skill and remove it again, Cancel leaves without asking, which is right.
- Leaving the profile with no changes goes straight back, with no question.
- Account menu: it shows my name, email and GitHub, with Your work, Your profile and Sign out. Close and Escape both close it, and focus returns to the Account button. Tab stays inside the menu.
- Sign out shows "You are signed out" with a Sign in button. Sign in brings me back to my home in the same state (for example, the accepted project with the PRD closed).
- PhoneNew and DesktopNew: "No project yet" explains that matching is done by hand, that I get an email at maya.chen@example.org, and that I should keep my profile current. "Check your profile" opens the editor.
- Desktop: the "Your work" and "Your profile" tabs switch pages, and the current tab is highlighted. The ai4good logo goes home.
- Keyboard alone: Tab order follows the page, focus outlines are clearly visible, and Enter works on every button. Space ticks the cause boxes. Enter in the hours field saves. After a placeholder or an accept, focus lands on the page heading. Removing a skill with Enter moves focus to the skill box.
- No horizontal scrolling on the phone pages, and no page errors on any page.

## 2. Does not work

1. PhonePrd (the same on DesktopPrd): I pressed the big "Open the PRD workspace" button. The placeholder says that is where I "read their answers". I pressed "Back to Your work", and the badge still said "2 unread answers" and "2 new answers you have not read". Only the small "Read the answers in the PRD workspace" link clears it. Both buttons open the same workspace, so I expected the badge to clear either way. This may be a simplification of the preview, but as the volunteer I saw the badge stay.

## 3. Usability hints

- On the phone, the invitation deadline sits below the summary and the tags. I would like "Answer by 17 December (6 days left)" next to the tag at the top, because not keeping the NGO waiting is my main worry.
- "1 question still waiting for the NGO" tells me the date but not whether anyone has chased it. A line like "ai4good reminded them on …", or a way to nudge, would help me know whether I should wait or work around it.
- After I read the answers, the "Read the answers" link disappears. I can still get there through "Open the PRD workspace", but a plain "See all questions and answers" link would help me find old answers again.
- PhonePrd lets me act out closing the PRD while one NGO question is still open. The home does not warn me that I am closing with an unanswered question. If that is allowed, a short note would help.
- On the phone, "Code on GitHub" is a small text link between the NGO name and the step chips. It is easy to miss. "Project page" sits at the very bottom, below the UI Design button. I had to scroll to find it.
- PhoneNew: the page does not say how long matching usually takes, or whether I can say I am free now. A rough time ("most volunteers hear from us within two weeks") would calm me.
- On the phone there is no "Your profile" shortcut in the header. It is only in the Account menu and at the bottom of the home. That is fine, but desktop has it as a tab, and I looked for it there first.
- The hours field has tiny up and down arrows. On a phone, bigger minus and plus buttons would be easier to tap.

1 interaction does not work.
