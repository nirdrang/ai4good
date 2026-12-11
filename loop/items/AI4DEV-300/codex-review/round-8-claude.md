# Aisha Bello – review of the invitation screens (round 8)

I tested all ten pages, at phone size (390 x 844) and desktop size (1280 x 900). I used the mouse, the keyboard (Tab, Shift+Tab, Enter, Space, arrow keys, Escape), scrolling and screenshots. My scripts and screenshots are in /tmp/personas-vi/aisha-r8. No page showed a script error.

## 1. Works

- **My first-project invitation (phone and desktop):** At the top I can see the project name "Volunteer shift scheduling", the organisation "Harbor Community Kitchen, London", and "Vetted by ai4good". "The brief" tells me what they need built: a phone sign-up for evening shifts, to replace the paper rota and the WhatsApp group.
- **The date to answer:** "accept or decline by 17 December 2026" is in bold, near the top.
- **What accepting commits me to:** The "If you accept" box says I work at my own pace, there is no deadline, I am not paid, the code is public (MIT), and ai4good pays the AI costs. The short text beside the Accept button says the kitchen is told at once, and that I can step back later.
- **What I see now and what comes later:** The lock box says that after I accept I also see 2 reference files, the coordinator's name, and the project messages. The text near the top says nothing else is shared before I accept. After I accepted, the two files and the coordinator's name (Dana Okonkwo) appeared, so the promise was true.
- **"Read the volunteer terms":** It opens a sheet with 6 numbered points and the version and date. The sheet closes with Close, with Escape, and with a tap outside it. Focus stays inside the sheet, and when it closes, focus goes back to the link.
- **Accept on my first project:** It opens "Before your first project" with the terms and a checkbox.
  - If I press "Agree and accept" without ticking the box, a red message tells me to tick it, and the box gets a red border. The message goes away when I tick the box.
  - I can tick the box by tapping the box, by tapping its words, or with Space. I can untick it the same way.
  - "Not now" and Escape close the dialog, and focus goes back to "Accept the project".
  - Tab and Shift+Tab stay inside the dialog and go round in a loop.
  - "Agree and accept" works with a click and with Enter.
- **After I accept:** The page changes to "Accepted · writing the requirements (PRD)". It shows three steps: Done, Now (write the PRD with Dana in the PRD workspace), and Later. This tells me clearly that I have one thing to do now.
- **The buttons after I accept:** "Open the PRD workspace", "Open the project page", "Contact the ai4good team", and both file "Open" buttons open a placeholder with "Back to the project". Back returns to my accepted page, and the page is still accepted. They work with a mouse and with the Enter key.
- **Decline (phone and desktop):** It opens "Decline this project?". The dialog tells me at once that only the ai4good team sees my reason, that the kitchen never sees it, and that I cannot undo a decline.
  - If I press "Decline the project" with no reason, I see "Choose a reason to decline."
  - If I choose "Something else", the note field becomes required and its label says so. If I submit it empty, I get a red message and focus goes to the note field.
  - The counter counts up to 300 characters ("107 of 300 characters"), and I cannot type more than 300.
  - The arrow keys move between the radio buttons. Space chooses one.
  - "Keep the invitation" and Escape close the dialog without declining, and focus goes back to "Decline".
- **After I decline:** The page shows "You declined this project", my reason and my note in quotes, and again "Only the ai4good team sees your reason and note; the kitchen never does". "See other public projects", "Contact the ai4good team" and "My projects" each open a placeholder. Their "Back to the invitation" returns me to the declined page.
- **A full decline with the keyboard only works:** Tab to a reason, Space, arrow down, Tab to the note, type, Tab, Enter.
- **Terms already agreed (phone and desktop):** The text beside Accept says "You agreed to the volunteer terms on 4 December 2026, so accepting takes one step". Accept shows "Accepting…" and locks the buttons for a moment, then the accepted page appears without asking me again. The Done step repeats the date I agreed. "Read the volunteer terms" here says "You agreed to these terms on 4 December 2026".
- **Terms changed (phone and desktop):** The text beside Accept warns me that the terms changed. Accept opens "The volunteer terms changed". A box explains what is new in version 3: point 5 now covers the photos and files. Point 5 has a "Changed" tag. I had to tick the box again. The Done step says "you agreed to version 3". The dialog scrolls on the phone, so I could read all 6 points.
- **Invitation ended (phone and desktop):** It says I did not answer by 8 December 2026, that the project went to another volunteer, and that missing the date "does not count against you". It tells me I can mark interest in other projects or tell the team if I was away. Both buttons open a placeholder, and Back returns to this page.
- **Accepted, waiting to start (phone and desktop):** It says plainly "You have nothing to do until then; we tell you when it starts". The "Now: nothing to do yet" step says the same. "Open the project page" and "Contact the ai4good team" open a placeholder, and Back returns to this page.
- **The header on every page:** "My projects" and "Public projects" open a placeholder with a Back button. Back keeps the state the page was in. The "PR" circle opens an Account dialog, which closes with Close or Escape. "Sign out" shows "You are signed out", and "Sign in" brings me back to the invitation.
- **Back buttons:** On every placeholder, focus returns to the button I pressed.
- **On the phone, the Decline and Accept buttons stay at the bottom of the screen.** I never had to scroll back up to answer. On desktop, the buttons are in the right column, next to the brief.

## 2. Does not work

Nothing. Every button, link, field, checkbox, radio button, dialog and keyboard path I tried did what I expected, on all ten pages.

## 3. Usability hints

- **The waiting page confused me about money.** The invitation says "ai4good pays the AI costs during the pilot". The waiting page says the project "starts when its AI costs are paid for". Who must pay, and is it something I must do? Please write who pays, for example "when the kitchen's sponsor pays", and that I do not pay anything.
- **The waiting page gives no start date.** I worry I will miss the moment. Please give an estimate ("usually within 2 weeks"). Also say how you will tell me (email? a notification?).
- **On every page, the project title has a big blue box around it** when the page opens. I thought it was a text field I could edit, or that something was wrong. If it must get focus, please make the outline less strong.
- **On the phone, the bottom bar uses about a quarter of the screen.** It holds the two buttons, three lines of text and the terms link. That leaves little room to read the brief. A shorter text there, with the details in the dialog, would help on my small phone.
- **The "Something else" note label is long:** "Tell us in a few words (needed for 'Something else')". "Your reason (required)" is shorter and easier for me.
- **Closing by tapping outside is not the same everywhere.** Tapping outside closes the terms sheet, but not the Accept dialog or the Decline dialog. I understand that this protects what I typed, but at first I thought the screen was stuck. A small "×" in the corner of each dialog would help.
- **Not now and Keep the invitation clear my choices.** If I tick the box and then press "Not now", the tick is gone when I open Accept again. If I choose a reason and then press "Keep the invitation", the reason and note are gone. This is small, but annoying if I typed a long note.
- **Two dialogs have different names for the same terms.** On my first project, the Accept dialog is called "Before your first project", but the link is called "Volunteer terms". Using one name would help a second-language reader know it is the same text.
- **The first-project dialog says "before you see any project details beyond the brief".** That is a long sentence. "You see the files and the coordinator's name after you accept" is easier.
- **"PRD" is used on the badge before it is explained.** The badge says "Accepted · writing the requirements (PRD)". Inside the steps it is explained as "the requirements document (the PRD)". This is good, but a bootcamp person like me may still not know what is in a PRD. A one-line "what is a PRD" would calm me.
- **The account circle shows "PR" and the name Priya Raman,** not my name. I understand this is sample data.
- **The ended invitation says "tell the team" if I was away,** but it does not say whether they can give the project back to me. One sentence on what usually happens would reduce my worry.
- **The reference-file placeholder does not show the file name.** The real viewer will, I expect.

ALL WORKS
