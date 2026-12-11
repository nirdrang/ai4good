# Aisha Bello: review of the invitation screen (round 3)

I am Aisha, a junior developer in Lagos, and this is my first invitation. I used the phone pages (390 x 844) and the desktop pages (1280 x 900) in headless Chromium through Playwright. My scripts and screenshots are in /tmp/personas-vi/aisha-r3/.

What I came to do:
1. The project is "Volunteer shift scheduling" for Harbor Community Kitchen in London. It is vetted by ai4good. They need a simple phone-friendly way for about 60 volunteers to sign up for evening meal shifts, without an account, and for the coordinator to see who is coming. Today they use a paper rota and a WhatsApp group.
2. I must answer by 17 December 2026. If I accept, I build the first version with the ai4good AI tools, at my own pace, with no deadline. The code is public under the MIT license, I am not paid, and ai4good pays the AI costs. I agree to the volunteer terms once. The kitchen is told at once.
3. Before I accept, I see only the brief and "About the project". After I accept, I also see the 2 reference files, the coordinator's name (Dana Okonkwo), the project page, the PRD workspace and the messages. The project AI key comes later, with the build.
4. After I accept, a green box says what is done, what to do now (write the requirements document, the PRD, with Dana in the PRD workspace) and what comes later. It also says what to do if I need to step back.
5. Decline: the kitchen never sees my reason or my note. Only the ai4good team sees them. I cannot undo a decline.
6. Terms already agreed: one tap accepts, and no question comes. The page says why: I agreed on 18 November. Terms changed: I must agree again, and the dialog tells me exactly what changed (point 5 now covers the photos and files an NGO uploads). It also marks point 5 as "Changed".
7. Invitation ended: I did not answer by 8 December, so the project went to another volunteer. Missing the date does not count against me. I can look at other public projects or contact the team.

## 1. Works

- First-project invitation (Main, Desktop): the title, the organisation, the place, "Vetted by ai4good", the answer date and the brief are all at the top and easy to read.
- "Read the volunteer terms" opens the six terms with the version and date. Close, Escape and Enter on Close shut it, and the focus goes back to the link.
- "Accept the project" opens "Before your first project" with the terms and a checkbox.
- "Agree and accept" without the tick shows "Tick the box to agree before you accept." and nothing is sent. Good, I cannot agree by mistake.
- Tick the box (tap on the text or press Space), then "Agree and accept": the button shows "Accepting…", every other button is locked, and after about a second the page shows "You accepted this project" with Done, Now and Later steps.
- "Not now" closes the accept dialog and nothing happens. When I open it again, the box is not ticked again.
- Escape closes the accept dialog and the decline dialog. The focus goes back to the button I used.
- After I accept: "Open the PRD workspace", "Open the project page", "Contact the ai4good team" and both reference-file "Open" buttons each open a placeholder, and "Back to the project" brings me back to my accepted page.
- The top bar ("My projects", "Public projects") opens the placeholders, and "Back to the project" or "Back to the invitation" returns me with my state kept.
- The "PR" account button opens an Account sheet. Close, Escape and a tap outside close it.
- Sign out shows "You are signed out". Sign in brings me back, and my accepted state is still there.
- "Decline" opens "Decline this project?" with four reasons and an optional note.
- "Decline the project" with no reason shows "Choose a reason to decline."
- "Something else" changes the note label to "needed" and, if empty, shows a clear red message.
- The note counter counts up ("94 of 300 characters") and stops at 300.
- "Keep the invitation" closes the dialog. When I open it again, the form is empty.
- A real decline ("Something else" with my note, or "I do not have time right now" without a note) shows "You declined this project" with my reason and my note, and says only the ai4good team sees them.
- "See other public projects" after a decline opens the placeholder, and "Back to the invitation" returns to my declined page.
- Reloading the page starts the invitation again.
- Terms already agreed (PhoneSigned, DesktopSigned): one tap on Accept, then the "You accepted" box says "You agreed to the volunteer terms on 18 November." The terms dialog there also says when I agreed.
- Terms changed (PhoneChanged, DesktopChanged): the orange box "What changed since you agreed on 18 November" and the "Changed" tag on point 5 make the change very easy to find. Without the tick it stops me, and with the tick it accepts.
- Invitation ended (PhoneExpired, DesktopExpired): the message is kind and clear. "See other public projects" and "Contact the ai4good team" open their placeholders, and Back returns.
- Keyboard: Tab reaches every button in a good order. Enter and Space press buttons. Arrow keys move between the decline reasons. Space ticks the checkbox. Tab stays inside each open dialog, and Shift+Tab goes backwards inside it. Enter in the note makes a new line and does not send the form by mistake.
- Desktop layout: the Accept and Decline buttons sit beside the brief. Nothing is cut off.
- Phone layout: Decline and Accept stay at the bottom of the screen while I scroll, and the whole brief scrolls under them.

## 2. Does not work

1. Volunteer terms sheet, tap outside (Main phone and Desktop; the same on every page with the link). Steps: tap "Read the volunteer terms", then tap the dark area above the sheet (phone) or beside the box (desktop). Nothing happens and the sheet stays open. On the Account sheet ("PR"), the same tap closes it, so I expected the terms to close too. This sheet has only a Close button and nothing to lose. (Close and Escape work.)

## 3. Usability hints

- "PRD" appears in the badge "Accepted · PRD in progress" before any explanation. The green box explains it a few lines lower. Spell it out in the badge, or explain it there.
- The account button says "PR" and the sheet shows "Priya Raman", not my name. I know it is sample data, but for a moment I worried that I was in someone else's account.
- On the agreed-terms pages, one tap on "Accept the project" commits me at once, with no "are you sure". The text under the button says so, but for a nervous first-timer a short confirm step, or a clearer sentence on the button itself ("Accept now: the kitchen is told"), would help.
- "Accepting commits you to the project" sounds heavy next to "there is no deadline". Say in one short sentence what "commits" means. For example: "you agree to start the PRD with the kitchen; you can still step back by telling the team."
- This sentence was hard for me: "2 reference files from the kitchen open after you accept, with the coordinator's name and the project page messages." Simpler: "After you accept, you also see: 2 files from the kitchen, the coordinator's name, and the project messages."
- Dates: "You marked interest on 3 December" and "agreed on 18 November" have no year, but "17 December 2026" has one. Please use one style.
- After a decline with no note, the page still says "Only the ai4good team sees your reason and note". That is a small thing, but I looked for a note I did not write.
- On the phone, the bottom bar (two buttons, two lines of text and the terms link) takes almost a quarter of the screen. The brief space is small. The text could move into the dialog, or the bar could be shorter.
- On the ended invitation, "Contact the ai4good team" does not say why I would contact them. A hint like "Ask about this project or about new ones" would help me feel it is fine to write.
- Both reference-file "Open" buttons are read as just "Open". A screen reader user cannot tell which file each one opens.
- The decline dialog and the accept dialog do not close when I tap outside. That is good, because my choice is kept, but it is different from the Account sheet. A short "Cancel" in the same place on every sheet would make this feel the same everywhere.

1 interaction does not work.
