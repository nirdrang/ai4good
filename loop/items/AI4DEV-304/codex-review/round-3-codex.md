I tried all five sample screens at my phone size (390 × 844) and laptop size (1280 × 900). I used the stand-ins for the invitation, PRD, UI Design, and project page. For GitHub, I verified the destinations and new-tab behavior from the sample screens.

## Works

- **Invitation.** I could see that Harbor Community Kitchen wanted a shift scheduler for 60 volunteers, what skills it needed, and when I should answer. **Read and answer the invitation** opened the invitation screen. **Back to Your work** left it pending. Accepting gave me the project and a button to start the PRD. Declining confirmed my answer and told me ai4good would look for another match.
- **PRD and NGO replies.** **Open the PRD workspace**, the unread badge, and **Read the answers in the PRD workspace** all took me to the workspace. After I marked the replies read and went home, the unread badge cleared and the two unanswered questions stayed visible. I could still catch up on unread replies after closing the PRD.
- **Design and project links.** UI Design stayed locked until I closed the PRD. After that, **Open UI Design** took me to design, **Read the PRD** opened the read-only version, and **Project page** opened from both project stages. The design home told me my part ends once I sign off every screen.
- **Code and matching.** **Code on GitHub** appeared after I first opened the PRD workspace on my newly accepted project. It started a new tab for the project repo, and my profile link started a new tab for my GitHub profile. With no project yet, I could see that ai4good matches me by hand, sends an email, and posts the invitation on Your work. **Check your profile** gave me something to do while I wait.
- **Profile.** I added Python, changed my hours to 8, and checked Housing. All three were there when I reopened my profile and when I signed back in. Add and Enter worked, I could remove skills and toggle every cause, and the bio counter respected the 500-character limit. Blank or out-of-range hours, removing every skill, and duplicate or overlong skill entries gave me feedback. The error shortcuts took me to the right fields.
- **Navigation and keyboard.** The logo, profile links, desktop tabs, phone’s **Your work** button, and Account choices took me where I expected. I could scroll to Save and use Tab, Enter, and Space to edit and save. Account closed with its close button, Escape, or a click outside. Sign out and Sign in worked, and browser Back kept me signed out. For unsaved edits, Cancel, navigation away, sign-out, and browser Back warned me. I could keep editing or discard, and ordinary Back and Forward worked between screens.

## Does not work

For the first four, I reloaded while on the named screen, landed on Your work, and reopened that screen before trying the action. I saw the same behavior at both sizes.

1. **Accept after reopening the invitation.** **Act as if I accepted** left me on the invitation screen with the response buttons gone. I only saw the acceptance confirmation and my project after clicking **Back to Your work**.
2. **Decline after reopening the invitation.** **Act as if I declined** also left me on the invitation screen. I had to go back to see that my answer went through and matching would continue.
3. **Close the PRD after reopening the workspace.** **Act as if I closed the PRD** left me in the read-only workspace. I had to go back to see the confirmation and get to **Open UI Design**.
4. **Back to Your work after reopening a stand-in.** My first click left me on the same screen. The second took me home. I reproduced this on the invitation, PRD workspace, UI Design, read-only PRD, and project page.
5. **Browser Back and Forward after a confirmed change.** After I accepted or declined, closed the PRD, or saved 8 hours, Back jumped to the previous sample address in my history. Forward returned me to the starting state of the address I’d just left. The invitation looked pending again, UI Design was locked again, or my hours were back to 6.

## Usability hints

- Give me one deadline I can trust in Lisbon time. The sample says “6 days left” next to 17 December, which was the date of my review.
- When the NGO has replied, make **Read 2 NGO replies** the first action I see. I’d do that before carrying on with the PRD.
- Put the reason UI Design is locked where I can see it beside the button. On my phone, the disabled button fit on the first screen and its explanation sat below the fold.
- Keep **Save profile** within reach on my phone, and say “whole hours” next to the field. If I’m only changing my availability, I’d like to do it without scrolling past the rest of the form or finding out on Save that 8.5 is rejected.

5