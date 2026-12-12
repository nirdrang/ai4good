# Usability review: volunteer invitation screen, played as Aisha (junior developer, Lagos, laptop and keyboard)

I opened all six invitation pages at phone size (390x844) and desktop size (1280x900), using mouse and keyboard only (Tab, Shift+Tab, Enter, Space, Escape, Page Down, End). The scripts and screenshots are in /tmp/persona/lane-claude.

## 1. Works

- First invitation, both sizes: the top of the page tells me the project (Volunteer shift scheduling), the organisation (Harbor Community Kitchen, London) and the answer date (by 17 December 2026, in bold). It also tells me that nothing more is shared with me until I accept.
- The brief is easy to read in short cards: what the kitchen needs, the main priority, the data, who looks after the tool, how they will know it works, and one open question.
- The grey dashed box tells me what stays secret until I accept: the coordinator's name, 2 reference files and the project messages.
- "Read the volunteer terms" opens the terms in a dialog. Close, Escape and a click outside all close it, and focus goes back to the link.
- First invitation, "Accept the project": a dialog opens with all six terms and a checkbox. If I press "Agree and accept" without ticking, I get the message "Tick the box to agree before you accept." and focus moves to the checkbox. When I tick it and accept, the button says "Accepting…" and then the page shows "You accepted this project" with Done / Now / Later steps. This works with the mouse and with the keyboard alone (Tab to the checkbox, Space, Tab, Enter) at both sizes.
- "Not now", Escape and a click outside close the accept dialog without accepting. Focus goes back to "Accept the project".
- Focus stays inside every dialog: Tab and Shift+Tab go round the dialog's own controls only.
- Signed page: "Accept the project" accepts in one step, as the text above the button says. It shows "Accepting…" and then the accepted view. Mouse and keyboard both work.
- Changed-terms page: "Accept the project" opens "The volunteer terms changed". A yellow box says what changed, and point 5 has a "Changed" badge. Tick, then "Agree and accept", works. Afterwards the Done line says "you agreed to version 3 of the volunteer terms". "Read the volunteer terms" also shows the change.
- Decline, on the first, signed and changed pages: the dialog says in bold "You cannot undo a decline" and "The kitchen never sees it." If I press "Decline the project" with no reason, I get "Choose a reason to decline." If I choose "Something else", the note box becomes required and its label changes. The arrow keys move between the reasons. The counter stops at 300 characters. After I decline, the page shows my reason and my note and says again that only the ai4good team sees them.
- "Keep the invitation", Escape and a click outside close the decline dialog without declining.
- Accepted pages (waiting and started): I find the coordinator (Dana Okonkwo, the kitchen's volunteer coordinator) and where to start ("Now: write the requirements document… in the PRD workspace", with an "Open the PRD workspace" button on the started page). The reference files are listed with an Open button each, and the text says how to step back ("Need to step back? Tell the ai4good team" plus "Contact the ai4good team").
- On the waiting page, the brief says the 2 reference files open when the project starts. On the started page, both files open their placeholder.
- Expired page: it says clearly that I did not answer by 8 December, that the project went to another volunteer, and that this does not count against me. "See other public projects" and "Contact the ai4good team" both open their placeholder.
- Header: the ai4good logo, "My projects" and "Public projects" open their placeholders. Each placeholder has a "Back to …" button that brings me back with my answer kept (for example, still "You declined this project").
- Account button: it opens the Account dialog. Close and Escape work, and focus goes back to the PR button. "Sign out" shows "You are signed out", and "Sign in" brings me back to the invitation.
- After every big change (accept, decline, back from a placeholder), focus goes to the page title or the right button, so keyboard use does not get lost.
- Page Down and End scroll the whole page at phone size, and the last box ("If you accept") is not hidden under the bottom bar.

## 2. Does not work

1. The browser Back button (on any page, both sizes). Steps: open the first invitation, press "My projects" (or "Public projects", "Help", "Open the project page"), then press the browser Back button. I expected to go back to the invitation. Instead, Back leaves the whole site, because the placeholder never changed the address. On a phone, Back is the first thing I press. Only the in-page "Back to the invitation" / "Back to the project" button works.

## 3. Usability hints

- Signed page: one click on "Accept the project" commits me at once, and the kitchen is told. I worry about tapping by mistake, and on the phone the sentence "accepting takes one step" sits below the button, so I may read it after I tap. A short "Are you sure?" step would help me, or at least the sentence above the button.
- Phone: the bottom bar with Decline, Accept, the long sentence and the terms link takes about a quarter of the screen on every scroll, so I see only a small part of the brief at a time. A shorter sentence or a smaller bar would help.
- Phone: Decline is on the left and Accept on the right. On desktop Accept is first and Decline second. The keyboard order follows the screen, but the change of order between sizes confused me for a moment.
- On load, the page title "Volunteer shift scheduling" has a big blue box around it. It looks like a text field I must fill in. A softer focus style on the title would help.
- Money is not clear. The first invitation says "In the pilot, ai4good pays the AI costs, so the project starts as soon as you accept." The waiting page says "After the pilot, a project starts when the kitchen pays for its AI costs". I do not know whether we are in the pilot, or why my accepted project is waiting. One sentence on the waiting page that says why this project has not started would help.
- "Still to decide · medium": I do not understand what "medium" means (medium importance? medium difficulty?). Say it in words.
- The decline dialog remembers my half-filled reason and note after I press "Keep the invitation" or Escape. That is kind, but when I reopen it, it looks as if I already chose. A fresh form, or a note that it kept my draft, would be clearer.
- The deadline is only in the paragraph at the top. On the phone, once I scroll, the answer date is gone. Putting "Answer by 17 December" in the bottom bar or the badge would help me.
- The terms dialog on the first invitation is called "Before your first project". The link is called "Read the volunteer terms". Using the same name for both would tell me they are the same text.
- Stepping back after I accept is only "Contact the ai4good team", which opens Help. I would like to know what to write or what happens next (for example "Tell us you need to step back"), so I am not afraid of breaking a promise.
- The placeholder buttons say "Back to the project" on the accepted pages and "Back to the invitation" on the others. Both bring me to this same screen, so one name would be less confusing.
- The account shows "Priya Raman", not me. I understand this is sample data, but I checked twice that I was on the right account.
- "Accepting…" takes about a second, and during it the keyboard focus jumps to the page body. The result arrives fine, but I was not sure for a moment whether my key press had worked.

1 interaction does not work.
