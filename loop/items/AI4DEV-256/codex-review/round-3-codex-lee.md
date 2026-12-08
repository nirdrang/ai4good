## A. First impression

I took **Your projects** to be where I’d describe a need for Harbor Community Kitchen and check what the public would see before posting. On my phone, the empty board felt calm and **Start a new project** was easy to spot. On desktop, the form had room for a helpful next-steps panel, while on the phone the privacy notice took up most of the first screen.

## B. Does not work

1. **Keyboard focus jumps out of the discard confirmation.** On desktop **Your projects**, with the saved draft, I opened **Discard draft** and pressed Shift+Tab from **Keep the draft**. Focus jumped to **Account** in the header while the confirmation stayed open. [71-desktop-discard-reverse-tab.png](/tmp/claude-0/personas-build/r3/lee/shots/71-desktop-discard-reverse-tab.png)
2. **An open volunteer project leads nowhere.** On the signed-out phone public list, I tapped **Donation pickup routes** expecting to see the brief behind its **Open for volunteers** badge. The list stayed exactly where it was. [93-phone-visitor-volunteer-card-tapped.png](/tmp/claude-0/personas-build/r3/lee/shots/93-phone-visitor-volunteer-card-tapped.png)

## C. Usability hints

1. **Make the public action unmistakable.** On the phone preview, the edit button was above the card. By the time I’d read my longer description and reached the checkbox, editing meant scrolling back up. The posting button also gave the private chat equal billing with the public action. Move **Edit project details** below the card, label the primary button **Post card publicly**, and put **Next, you’ll start a free, private chat** beneath it. [07-phone-public-card-top.png](/tmp/claude-0/personas-build/r3/lee/shots/07-phone-public-card-top.png) · [09-phone-confirmation-without-consent.png](/tmp/claude-0/personas-build/r3/lee/shots/09-phone-confirmation-without-consent.png)
2. **Bring the first field higher on the phone.** On the new-project form, the tall amber notice and introductory copy pushed most of the description box below the fold. Desktop showed the sequence in a side panel, so I could tell when the chat happened and when volunteers could help. Use a short line on both sizes: **Preview and post your card, then work on a brief in a private chat. You choose whether to publish the brief.** Keep the public fields and organisation name in a compact notice above the title, with the personal-detail examples under **What stays private?** [02-phone-new-project-form.png](/tmp/claude-0/personas-build/r3/lee/shots/02-phone-new-project-form.png) · [51-desktop-new-form-keyboard-entry.png](/tmp/claude-0/personas-build/r3/lee/shots/51-desktop-new-form-keyboard-entry.png)
3. **Give volunteers a next step.** On the signed-out public board, the green **Open for volunteers** badge and bold title tell me a brief is ready, but there’s no visible way to get to it. Add a **Read the brief** link to ready cards and rename **Intake** to **Brief in progress**. [93-phone-visitor-volunteer-card-tapped.png](/tmp/claude-0/personas-build/r3/lee/shots/93-phone-visitor-volunteer-card-tapped.png)

**Accessibility**

- **Focus order and contrast.** On the desktop saved-draft board, keep Tab and Shift+Tab between the two confirmation buttons until dismissal. The blue-grey focus ring measured about 2.6:1 against white in the Account screenshot. Darken the outline so it’s easier to spot across the screen. [71-desktop-discard-reverse-tab.png](/tmp/claude-0/personas-build/r3/lee/shots/71-desktop-discard-reverse-tab.png) · [49-desktop-account-escape-restores-focus.png](/tmp/claude-0/personas-build/r3/lee/shots/49-desktop-account-escape-restores-focus.png)
- **Small touch target.** In the phone’s saved draft, the description resize grip is about 10 px across visually and took a precise drag. Let the field grow with its contents or offer a 44 px **Expand description** control. [89-phone-description-resize-grip.png](/tmp/claude-0/personas-build/r3/lee/shots/89-phone-description-resize-grip.png)
- **Required labels and errors.** The controls had names in Chromium’s accessibility tree. The urgency choices and confirmation checkbox lacked a required state there. Mark both as required and associate the urgency error with the radio group itself. On the phone, a blank-looking title showed **5 / 80** alongside **Add a project title**. For that case, say **Enter a project title. Spaces alone don’t count.** [87-desktop-missing-urgency-focus.png](/tmp/claude-0/personas-build/r3/lee/shots/87-desktop-missing-urgency-focus.png) · [88-desktop-unchecked-post-error-and-focus.png](/tmp/claude-0/personas-build/r3/lee/shots/88-desktop-unchecked-post-error-and-focus.png) · [22-phone-space-only-values-rejected.png](/tmp/claude-0/personas-build/r3/lee/shots/22-phone-space-only-values-rejected.png)

## D. Works

- I completed the foster-family scheduling project on the phone with **Soon** selected. Editing from the preview preserved my answers, and posting opened the private chat and put my card on the public list. [14-phone-foster-card-on-public-list.png](/tmp/claude-0/personas-build/r3/lee/shots/14-phone-foster-card-on-public-list.png)
- Empty fields, spaces-only text, a 99-character title, a 2,159-character description, missing urgency, and an unticked confirmation each blocked the relevant action.
- I completed the desktop flow by keyboard, including opening and closing Account, keeping and discarding a draft, and signing out and back in. While signed out, I could still see the posted card and its public details. [75-desktop-draft-discarded-with-enter.png](/tmp/claude-0/personas-build/r3/lee/shots/75-desktop-draft-discarded-with-enter.png) · [65-desktop-public-card-visible-signed-out.png](/tmp/claude-0/personas-build/r3/lee/shots/65-desktop-public-card-visible-signed-out.png)

## E. If I could change only three things

1. Label the final action **Post card publicly** and put **Edit project details** beside the confirmation.
2. Shorten the phone introduction and show the same sequence as desktop.
3. Keep keyboard focus inside the discard confirmation until it closes.

## F. Scores

- **Looks — 8/10.** The cards and headings were easy to scan, though the amber notice dominated the phone form.
- **Clarity — 7/10.** I found my way through, but **Intake** and **Discovery** made me stop to work out what stage I was in.
- **Safety about what becomes public — 9/10.** Seeing the exact card before posting and checking it again while signed out gave me confidence about what a visitor could see.

2