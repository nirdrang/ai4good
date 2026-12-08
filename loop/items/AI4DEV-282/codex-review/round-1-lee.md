# Review as Lee: organisation profile and Your projects (sample data)

I am Lee. I volunteer for NGOs as a product designer and I check keyboard use and accessibility. I used all four addresses at phone size (390 by 844, touch) and at desktop size (1280 by 900). I did one full pass on each page with the keyboard alone: Tab, Shift+Tab, Enter, Space and Escape. My scripts and screenshots are in /tmp/review/run-lee.

## 1. Works

- First sign-in, both sizes: the Tab order follows the page. It goes Account, name, what you do, country, website, logo, then Save and continue. No field is skipped.
- I could see where the keyboard focus was everywhere. "Choose a logo" shows a clear blue ring even though the real file input is hidden.
- I saved an empty form by keyboard. A red box said "There are 3 problems to fix" and focus moved to it. Each problem is a button. Pressing Enter on a problem took me straight to that field. Each field turned red and showed its own message, and the message is joined to the field so a screen reader reads it.
- The problem box changes while you fix things. It went from 3 problems to 2 when I typed a name.
- Wrong values are caught with clear words. A 130-character name gave "Shorten the name to 120 characters or fewer. It has 130." A 719-character description gave a similar message. "not a website" and "http://" both gave "Enter a web address such as harborkitchen.org.uk, or leave it empty." The character counter shows "719 of 600".
- Pressing Enter inside a text field submits the form and shows the problem box. That is what I expect.
- Choosing a country with the keyboard works. Typing "United King" in the list chose United Kingdom.
- Logo, at both sizes. You can open the file picker by tapping "Choose a logo" or by pressing Enter on it with the keyboard.
- A 2.9 MB picture was refused: "Choose an image of 2 MB or less. This one is 2.9 MB. It was not added, so your initials show." Focus moved to that message.
- A .txt file was refused, with its name in the message.
- A text file renamed to .png was refused: "This file is not a picture that can be opened."
- A good PNG gave "Logo added." The button changed to "Replace the logo" and a Remove button appeared. Remove put focus back on "Choose a logo". A wide logo was cropped to a square and looked fine.
- On desktop, the "How it looks on a project card" preview updates while I type the name, country, description and website.
- Save and continue shows "Saving…" and then opens Your projects. A green message says "Your organisation profile is saved." Focus goes to the "Your projects" heading. The logo, the "Not vetted yet" badge and the website link all show beside the projects.
- Changing the website later works at both sizes. On desktop I used "Edit the profile". On phone I used Account, then "Organisation profile". I saved, saw "Profile changes saved.", and the new website link showed straight away.
- Leaving an edit without saving:
  - Cancel with changes asks "Discard your changes?" Focus goes to "Keep editing". Escape and "Keep editing" both put me back on Cancel with my text kept. "Discard changes" puts back the old profile.
  - Cancel with no changes leaves at once, with no question.
  - The phone's on-screen "Back" button asks the same question.
  - Opening Account while editing says "Signing out now discards the changes you have not saved" and offers "Discard changes and sign out" or "Keep editing".
- Saving an edit with a required field empty shows the same problem box, and focus moves to it.
- The Account panel, both sizes:
  - It opens with Enter or a tap, and focus moves into it.
  - Tab stays inside the panel and goes round: Organisation profile, Sign out, Close.
  - Escape, Close and tapping outside all close it, and focus goes back to the Account button.
- Sign out shows "You are signed out" with focus on that heading. Sign in brings me back.
  - After sign in, my saved website was still there.
  - When I signed out in the middle of the first sign-in, signing in again brought me back to "Finish your organisation profile".
- Four projects page, both sizes:
  - Every card has a heading, a coloured state label, one line on what is waiting and a clear main button. I could see that "Volunteer scheduling" needs me now: "The AI asked 3 questions that are waiting for your answer."
  - The draft explains that only admins see it.
  - "Brief ready for review" says the team will email me.
  - The declined card opens with Enter, Space or a tap. It explains why it was declined and suggests what could fit instead.
- Each button opens its placeholder screen, and focus goes to the new heading. This worked for Continue the Discovery chat, View the public card (both), Continue the draft, Read the brief, Read the past Discovery chat, Public projects (desktop) and Start a new project.
- "Back to Your projects" puts focus back on the exact button I came from. That is good focus return.
- Discard draft:
  - The question names the draft and says it cannot be undone. Focus goes to "Keep the draft".
  - Escape and "Keep the draft" both put focus back on "Discard draft".
  - "Discard the draft" removes the card. It shows "Draft discarded. You can start a new project." and a "Start a new project" button appears.
- Vetted page: the badge reads "founder-vetted". The profile says "The ai4good team vetted your organisation on a call. Volunteers see 'founder-vetted' on your cards." The phone profile section opens and closes with a tap or Space.
- Desktop navigation marks "Your projects" as the current page for screen readers.
- No sideways scrolling on any page at 390 wide. I checked with a 120-character name, a 480-character description and a very long website address, and all of them wrap.
- Every button and link I measured is at least 44 pixels tall. The only exception is the hidden file input, which has a large visible label.
- No errors in the browser console on any page.

## 2. Does not work

1. **Phone, every page:** I cannot reach the public project list. At desktop size the top bar has "Your projects" and "Public projects". At phone size the bar shows only Account. The Account panel has only Organisation profile, Sign out and Close. I could not find Public projects anywhere on the phone, so I could not see my cards the way volunteers see them.
2. **Phone, the browser's back button:** it does not go back to Your projects. It leaves the site, and unsaved edits are lost with no warning. Steps: open Account, then Organisation profile. Change the name. Press the browser's back button. The page left the app completely, to a blank page, and my changes were gone. The screens inside the app are not added to the browser history, so Back skips them. This also happened from the placeholder screens.
3. **Both sizes: the "Discard the draft?" and "Discard your changes?" questions do not keep focus.** Screen readers call them alert dialogs. Steps on Your projects with four projects: press Discard draft, then press Tab twice. Focus leaves the question and goes to "Read the brief" on the next card, while the question stays open. The same happens with Cancel on the profile edit page. A keyboard or screen reader user can wander away with a "this cannot be undone" question still open.

## 3. Usability hints

- On desktop, the profile edit page has no "Back" link. The "Your projects" and "Public projects" links also disappear from the top bar. The only ways out are Cancel and Save. The phone has a "Back" button, so desktop could have the same, or keep the top links.
- In the first sign-in, opening Account puts focus straight on "Sign out", because there is no "Organisation profile" in the list. If I press Enter twice by mistake, I am signed out. Put focus on the panel heading or on Close first.
- "Not vetted yet" says the team will email me to arrange a call, but not what vetting changes. Does it change what volunteers see? Does it let me do anything new? I had to open the vetted page to learn about the "founder-vetted" label. Say on the not-vetted card what changes after vetting.
- "founder-vetted" is an odd word for a volunteer to read. "Vetted by ai4good" would be clearer.
- On the phone, the vetted explanation and the "Edit the profile" button are hidden inside the closed "Organisation profile" section. I first looked for editing in the Account panel.
- "View the public card" looks like an underlined link but works as a button. Screen readers say "button" while it looks like a link. Make it one or the other.
- After "Remove" on a logo, nothing is said: the status area stays empty. After adding a logo, "Logo added." is said. Say "Logo removed. Your initials show." to match.
- The red box title "There are 3 problems to fix" is plain text, not a heading. A heading would let screen reader users jump to it.
- The four-projects page tells me to "post or discard your draft first" before I can start another project. It is the first line under the title, but no button is there. A "Start a new project" button that is turned off, with the reason next to it, would show me where it will appear.
- On desktop, the Tab order reaches the organisation profile panel only after all four projects, even though the panel sits at the top right. That is fine, but a "Skip to organisation profile" link or a landmark list would help keyboard users.
- On the phone, the "card preview" and "What happens next" boxes from desktop do not show while I fill in the profile. I could not check how my card would look on the phone before saving.

3 interactions do not work.
