# Aisha Bello: review of the invitation screen (round 11)

I tested all ten pages, at phone size (390 x 844) and desktop size (1280 x 900). I used clicks, taps on labels, and the keyboard (Tab, Shift+Tab, Enter, Space, Escape, arrow keys). No page showed an error in the browser console.

## 1. Works

- First-project invitation (phone and desktop). The top tells me the project (Volunteer shift scheduling) and the organisation (Harbor Community Kitchen, London, vetted by ai4good). It tells me the date to answer by (17 December 2026). The brief says what they need: volunteers sign up for evening shifts from a phone, and the coordinator sees who is coming.
- What I can see now and what comes later is clear. Before I accept, I see only this page. After I accept, I see the coordinator's name. When the project starts, I get 2 reference files and the messages. The "If you accept" box says there is no deadline, I am not paid, and the code is public.
- "Accept the project" on the first-project page opens "Before your first project". It shows the 6 terms, a checkbox, "Agree and accept" and "Not now".
- If I press "Agree and accept" without ticking the box, I get a red message: "Tick the box to agree before you accept." Nothing is sent. This is good for me, because I am afraid of mistakes.
- When I tick the box (by tapping the box or the sentence), "Agree and accept" shows "Accepting…" and then the page changes to "Accepted · writing the requirements (PRD)". The page gives three steps: Done, Now (write the PRD with Dana Okonkwo in the PRD workspace), and Later. So I know I have something to do now.
- After I accept, the two reference files appear with "Open" buttons. Each opens the file viewer placeholder. "Back to the project" brings me back to the same place on the page, with focus on the same "Open" button.
- "Open the PRD workspace", "Open the project page" and "Contact the ai4good team" each open their placeholder. "Back to the project" returns me to the accepted page, and the page stays accepted.
- I pressed "Agree and accept" twice fast (double-click). It accepted once, with no error.
- "Not now", Escape, and the dialog's own buttons all close the accept dialog. Focus goes back to "Accept the project". Tab stays inside the dialog: checkbox, then "Agree and accept", then "Not now", then back to the checkbox.
- "Decline" opens "Decline this project?". It says clearly that the kitchen never sees my reason and that I cannot undo a decline.
- If I press "Decline the project" with no reason, I get "Choose a reason to decline." If I choose "Something else" with no words, I get a message asking for a few words, and the field label changes to "needed".
- The "Anything to add?" field stops at 300 characters, and the counter says "300 of 300 characters".
- Arrow keys move between the reasons, Space chooses one, and tapping the reason text also chooses it.
- When I decline with my real reason ("Something else" and a note about my borrowed laptop), the page shows "Declined". It repeats my reason and my note and says: "Only the ai4good team sees your reason and note; the kitchen never does." This answers who sees my reason.
- I declined with a ready-made reason, using only the keyboard (Tab, Space, Tab, Tab, Enter). It worked.
- I pressed "Decline the project" twice fast. It declined once.
- "Keep the invitation", Escape, and a tap outside the dialog all close the decline dialog. Focus goes back to "Decline".
- On the Declined page, "See other public projects" and "Contact the ai4good team" open their placeholders. "Back to the invitation" returns to the Declined page.
- On every page, "Read the volunteer terms" opens the terms. "Close", Escape and Enter on Close all close them, and focus returns to the link.
  - On the terms-already-agreed pages, the terms say "You agreed to these terms on 4 December 2026".
  - On the terms-changed pages, the terms show what changed in version 3.
- Terms already agreed (phone and desktop). The text beside the buttons says I agreed on 4 December 2026, "so accepting takes one step". "Accept the project" accepted right away, with no new terms. The Done step repeats the date I agreed.
- Terms changed (phone and desktop). "Accept the project" opens "The volunteer terms changed". It says what changed and why: point 5 now covers photos and files, and it is marked "Changed". I must tick the box again. Without the tick, it does not accept. With the tick, it accepts, and the Done step says I agreed to version 3.
- Invitation not answered in time (phone and desktop). It clearly says "This invitation has ended". I did not answer by 8 December, and the project went to another volunteer. Missing the date does not count against me, and I can tell the team if I was away. "See other public projects" and "Contact the ai4good team" each open their placeholder, with a way back.
- Accepted project that has not started (phone and desktop). It says I have nothing to do now, that I pay nothing, and that they email me when the project starts (after the kitchen pays the AI costs). "Open the project page" and "Contact the ai4good team" open their placeholders, with a way back.
- The top bar works on all pages. "ai4good", "My projects" and "Public projects" open their placeholders, and the back button returns me to the page with focus on the button I used. The page keeps its state: an accepted project is still accepted when I come back.
- The account button ("PR") opens an Account panel with "Sign out" and "Close". "Close" and Escape close it. "Sign out" shows "You are signed out", and "Sign in" brings me back to the invitation.
- The phone layout has no sideways scrolling. The Accept and Decline buttons stay at the bottom while I read. On desktop, the buttons sit in a column on the right.

## 2. Does not work

Nothing. Every button, link, field, checkbox, radio button, dialog and keyboard path did what I expected on all ten pages.

## 3. Usability hints

- Phone, all invitation pages: the fixed bar at the bottom (Decline, Accept, a 4-line note and the terms link) covers about a quarter of my small screen all the time. I read the brief through a smaller window. On a small phone this would be worse. A shorter bar would help, for example only the two buttons, with the note shown once, near "If you accept".
- The button order changes between phone and desktop. On phone, "Decline" is on the left, before "Accept". On desktop, "Accept" is on top and "Decline" is under it. I use both devices, and my thumb remembers the place. I worry I tap the wrong one. The same order on both would help.
- The "If you accept" box (no deadline, not paid, public code) is the thing I care about most before I say yes. But it is at the very bottom of the phone page, after the whole brief. On desktop, it is below the buttons in the right column, so I must scroll. Please put it near the buttons, or before the brief.
- Terms already agreed: one tap on "Accept the project" accepts at once, with no "are you sure". The note says "accepting takes one step", but I am afraid of tapping by mistake while I scroll on my phone. A short confirm, or a few seconds to undo, would make me calmer.
- Accepted, not started: I want to know when I can start, but the page gives no date and no rough time ("we email you when it starts"). The first-project page says "In the pilot, ai4good pays the AI costs, so the project starts as soon as you accept". This page says "After the pilot, a project starts when the kitchen pays". I was not sure which rule is for me. One sentence like "This project started after the pilot, so it waits for the kitchen to pay" would help.
- Accept dialog on phone: the list of terms scrolls inside a small box above the checkbox, and the last line is cut off. I did not see at first that there was more to read. A small sign that it scrolls would help.
- When each page opens, the project title has a blue box around it. It looks like something is selected or wrong. For a nervous first-time user, this is confusing.
- The Account panel opens with focus on "Sign out". If I press Enter by habit, I sign out. Focus on "Close" would be safer.
- If I close the decline dialog with Escape and open it again, my old reason and text are still there. That is fine, but I did not expect it after I said "Keep the invitation".
- The words are mostly short and clear, and the hard words are explained (PRD, MIT license, completion credit, project AI key). Two sentences were long for me: "Until you accept, nothing is shared with you beyond this page" and "You agree to these terms once, before you see any project details beyond the brief". "Beyond" made me read them twice. Simpler: "Before you accept, you see only this page."

ALL WORKS
