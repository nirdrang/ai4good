## A. First impression

I read “Your projects” as Dana’s place to describe a problem and ask for volunteer help on behalf of Harbor Community Kitchen. The screen looked calm and practical, with dark text, generous space and a clear “Start a new project” button on both sizes. On the phone, the amber privacy notice took up much of the form’s first screen, so I could see where to start typing before I could see how to finish.

## B. Does not work

1. **“Continue the Discovery chat” stops at a question.** On the Posted board, I opened Volunteer scheduling’s chat on both sizes. The scripted message asked what the tool should make easier first, and the screen gave me nowhere to answer. [56-phone-reopen-posted-discovery-chat.png](/tmp/claude-0/personas-build/lee/shots/56-phone-reopen-posted-discovery-chat.png), [88-desktop-back-to-discovery-keyboard.png](/tmp/claude-0/personas-build/lee/shots/88-desktop-back-to-discovery-keyboard.png)
2. **“Start a new project” reopens an unlisted draft.** On the Empty board, I picked “No fixed date,” left both text fields blank, waited, and tapped Projects. The board said “No projects yet.” I tapped “Start a new project” and found my previous urgency still selected. [115-phone-projects-after-urgency-only.png](/tmp/claude-0/personas-build/lee/shots/115-phone-projects-after-urgency-only.png), [116-phone-urgency-retained-in-unlisted-draft.png](/tmp/claude-0/personas-build/lee/shots/116-phone-urgency-retained-in-unlisted-draft.png)
3. **Escape stops cancelling the discard prompt after focus leaves it.** On the Filled board at desktop size, I opened “Discard draft,” then pressed Shift+Tab from “Keep the draft.” Focus moved to Account while the prompt stayed open. Escape there left the prompt open. [105-desktop-escape-after-focus-left-discard.png](/tmp/claude-0/personas-build/lee/shots/105-desktop-escape-after-focus-left-discard.png)
4. **The public list asks me to sign in twice.** On the Signed-out board, I activated “Sign in” from the public list on both sizes. I landed on “You are signed out,” with a second “Sign in” button. The second press opened Your projects. [51-phone-sign-in-from-public-list.png](/tmp/claude-0/personas-build/lee/shots/51-phone-sign-in-from-public-list.png), [94-desktop-header-sign-in-first-press.png](/tmp/claude-0/personas-build/lee/shots/94-desktop-header-sign-in-first-press.png)
5. **The volunteer-ready card gives visitors no next step.** On the Signed-out board, I tapped “Donation pickup routes” because the green “Open for volunteers” badge made me expect to read the brief. The list stayed put. [49-phone-public-project-title-tapped.png](/tmp/claude-0/personas-build/lee/shots/49-phone-public-project-title-tapped.png)

## C. Usability hints

1. **Give Dana a next step after posting.** On Posted, the private chat uses a question as its last line and leaves the rest of the viewport empty. Add a labelled “Your reply” field and “Send reply” button. For the scripted preview, put “This preview ends after the first message” directly beneath the message. [56-phone-reopen-posted-discovery-chat.png](/tmp/claude-0/personas-build/lee/shots/56-phone-reopen-posted-discovery-chat.png)
2. **Give Dana a way to correct a public card.** On Posted, Your projects offers the private chat, and a signed-out visitor can read the full card. I couldn’t see a way to fix an accidental disclosure. Add “Edit public card” and “Take down public card” to the posted project, with a fresh preview before publishing edits. [55-phone-posted-sample.png](/tmp/claude-0/personas-build/lee/shots/55-phone-posted-sample.png), [57-phone-signed-out-can-see-posted-card.png](/tmp/claude-0/personas-build/lee/shots/57-phone-signed-out-can-see-posted-card.png)
3. **Show the same publishing sequence on both sizes.** On Empty, desktop has a “What happens next” sidebar. On the phone, the title input starts about 600 pixels down and the intro jumps straight to Discovery. Put “Write your request → Preview and post the public card → Start a private chat” above the fields on both sizes. Shorten the amber notice to “Anyone can see the title, description, urgency and organisation after you post. Keep personal details out of the card.” Keep the expandable privacy details. [02-phone-new-draft.png](/tmp/claude-0/personas-build/lee/shots/02-phone-new-draft.png), [64-desktop-new-project-keyboard.png](/tmp/claude-0/personas-build/lee/shots/64-desktop-new-project-keyboard.png)
4. **Make the boundary between public and private unmistakable.** On Empty at preview and Posted on the public list, I had to look up “Intake,” and opening the live card on the phone scrolled the list heading out of view. Use “Brief in progress” on the card and “Post public card and start private chat” on the posting button. Keep a visible “Public projects” heading when opening the live card. [10-phone-public-card-top.png](/tmp/claude-0/personas-build/lee/shots/10-phone-public-card-top.png), [11-phone-confirmation-unchecked.png](/tmp/claude-0/personas-build/lee/shots/11-phone-confirmation-unchecked.png), [112-phone-view-posted-card-from-chat.png](/tmp/claude-0/personas-build/lee/shots/112-phone-view-posted-card-from-chat.png)
5. **Show partial drafts where Dana can resume them.** On Empty after one urgency answer, show “Untitled project” with “Continue the draft” and “Discard draft.” Start a new project should open a fresh form. [115-phone-projects-after-urgency-only.png](/tmp/claude-0/personas-build/lee/shots/115-phone-projects-after-urgency-only.png)
6. **Give each public-list action one clear destination.** On Signed-out, make the header “Sign in” use the same sign-in action as the second button. Give “Open for volunteers” cards a “View volunteer brief” link so visitors know where to go. [48-phone-signed-out-sample.png](/tmp/claude-0/personas-build/lee/shots/48-phone-signed-out-sample.png), [94-desktop-header-sign-in-first-press.png](/tmp/claude-0/personas-build/lee/shots/94-desktop-header-sign-in-first-press.png)

### Accessibility

- **Focus order.** On Filled at the discard prompt, keep Tab and Shift+Tab between “Keep the draft” and “Discard the draft” until the decision closes. On Empty after a validation error, add clearance beneath the sticky header so it can’t clip the top of the inline “Your projects” focus ring. [80-desktop-discard-shift-tab-focus.png](/tmp/claude-0/personas-build/lee/shots/80-desktop-discard-shift-tab-focus.png), [108-desktop-back-focus-after-error.png](/tmp/claude-0/personas-build/lee/shots/108-desktop-back-focus-after-error.png)
- **Unclear error and required cue.** On Empty with urgency missing, all three cards turn red, making valid choices look individually wrong. The keyboard lands on the first radio, while Chromium exposes the radio group as optional. Add “Choose one” beside the group label, put “Choose one urgency option” above the choices and expose the required state and error on the radio group. [109-desktop-urgency-error-keyboard-focus.png](/tmp/claude-0/personas-build/lee/shots/109-desktop-urgency-error-keyboard-focus.png)
- **Contrast.** On Empty, the blue-grey keyboard ring around Urgent measured about 2.5:1 against the page background. Darken the ring to a colour such as `#475569` so focus is easier to pick out. [68-desktop-keyboard-urgency-focus.png](/tmp/claude-0/personas-build/lee/shots/68-desktop-keyboard-urgency-focus.png)
- **Small target and missing label.** On Empty, the phone description box has an unlabelled resize grip about 10 pixels across. Remove the grip on touch screens and let the box grow with the text. With 2,001 characters, keep the counter and “Shorten by 1 character” beside the field label so the error can be found without scrolling past the entire answer. [99-phone-textarea-grip-before-drag.png](/tmp/claude-0/personas-build/lee/shots/99-phone-textarea-grip-before-drag.png), [34-phone-over-2000-description-submission.png](/tmp/claude-0/personas-build/lee/shots/34-phone-over-2000-description-submission.png)

## D. Works

I tested all four boards in Chromium with the iPhone 15 profile at 390 × 844 and with a 1280 × 900 desktop viewport using the keyboard.

- I wrote and posted the foster-family scheduling project on the phone, selected each urgency option, and checked the title, description, organisation and urgency on the live card. The preview retained my details when I went back to edit, and changing the title cleared the privacy confirmation.
- Preview blocked each missing answer, spaces-only text, an 81-character title and a 2,001-character description. Exactly 80 and 2,000 characters passed, and posting with the checkbox clear sent focus back to it.
- I posted with the desktop keyboard. Account kept focus inside while open and returned it on Escape. I also kept and discarded a draft with the keyboard, and signing out and back in restored the saved draft.
- The core form fields and choices had accessible names, and the full radio and checkbox rows responded to touch. The signed-out visitor view showed the posted card while keeping the private chat and account details out of view.

## E. If I could change only three things

1. Give Dana a clear way to reply when the private chat opens.
2. Show the three steps on both sizes and make “Post public card” explicit.
3. Give admins a way to edit or take down a posted card.

## F. Scores

- **Looks 8/10.** The cards and type are easy to scan, with some crowding at the top of the phone form.
- **Clarity 6/10.** I completed the form with some extra interpretation around “Intake,” the two sign-in presses and the unanswered chat question.
- **Safety about what becomes public 8/10.** The preview and checkbox made posting feel deliberate, with uncertainty about how I could correct the card afterward.

5