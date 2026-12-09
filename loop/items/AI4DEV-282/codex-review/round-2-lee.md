# Review as Lee (keyboard and accessibility check), round 2

I used all four addresses at phone size (390 by 844, touch) and desktop size (1280 by 900). I made one full keyboard-only pass at desktop and a second keyboard pass on the phone menus, the profile panel and the edit form. For each dialog and menu, I checked two things: whether it was still visible, and where focus was.

## 1. Works

- First sign-in, desktop and phone: the page opens with the name already filled in. The order is clear: name, what you do, country, website, logo, then Save. Tab order follows that visual order, with no traps.
- Saving with empty fields (desktop, keyboard; phone, tap): an error summary appears at the top, "There are 3 problems to fix". Focus moves to the summary, and I can see it with a blue ring. Each field shows its own red message and is marked invalid.
- Each line in the error summary moves focus to its field (desktop with Enter, phone with tap). On the phone, the field label and hint stay in view above the field.
- Wrong values: a 130-character name gives "Shorten the name to 120 characters or fewer. It has 130." The website "not a website" and "http://" give "Enter a web address such as harborkitchen.org.uk, or leave it empty." Both messages tell me how to fix the problem. The summary count drops as I fix the fields.
- Logo with the keyboard: "Choose a logo" gets a visible focus ring, and Enter opens the file picker.
- Logo of 3 MB: "Choose an image of 2 MB or less. This one is 3.0 MB. It was not added, so your initials show." Focus moves to this message.
- Logo as a text file, a PDF, and a fake .png: each gives a clear message ("not one" / "not a picture that can be opened"), and the logo is not added.
- A good PNG logo: the logo shows, the status says "Logo added.", and the button changes to "Replace the logo" with a "Remove" next to it. Remove works. It says "Logo removed." and focus goes back to the logo button.
- Save and continue: the button changes to "Saving…" and the form is locked, so I cannot submit twice. Then "Your projects" opens with the message "Your organisation profile is saved…". Focus is on the "Your projects" heading.
- Vetted status: "Not vetted yet" has a plain explanation (I can start projects now, and the team will email to arrange a call). The vetted page says the team vetted us on a call and that volunteers see "founder-vetted" on our cards.
- Four projects page, desktop: each card has a status tag, a date, one sentence on what is happening, and the right next button: "Continue the Discovery chat" (3 questions waiting), "Continue the draft" / "Discard draft", "Read the brief", and for the declined one, "Why it was declined and what to try next" and "Read the past Discovery chat". It is easy to see that the chat with 3 waiting questions needs me now.
- "Why it was declined…" opens and closes with Enter, Space and tap. It gives a reason and a suggestion of what could fit.
- Every placeholder button (Discovery chat, public card x2, draft, brief, past chat, Start your first project, Start a new project, Public projects): focus lands on the new page's heading. "Back to Your projects" returns me to the list, and focus goes back to the exact button I came from. This is excellent.
- Discard draft (desktop keyboard, phone tap): an inline confirmation opens, and focus goes to the safe choice, "Keep the draft". Escape and "Keep the draft" both close it, and focus returns to "Discard draft". "Discard the draft" removes the card. A status message says "Draft discarded. You can start a new project.", and a "Start a new project" button appears.
- Account menu (desktop and phone): it opens as a dialog, and focus goes to its first item. Tab stays inside the dialog (it cycles). Escape and Close both close it, and focus returns to "Account". On the phone, it also holds "Public projects".
- Top navigation on desktop: "Your projects" and "Public projects" work, and the current page is marked.
- Editing the website later (desktop keyboard, phone tap): "Edit the profile", change the website, "Save changes". The message is "Profile changes saved.", and the new address shows in the profile. It is still there after I sign out and sign in again.
- Changing my mind halfway: when I press Cancel with unsaved changes, it asks "Discard your changes?" and focus goes to "Keep editing". Escape and "Keep editing" return focus to Cancel. "Discard changes" returns to Your projects with the old values. If I open Account while I have unsaved changes, it offers "Discard changes and sign out" or "Keep editing", so nothing gets lost by surprise.
- Sign out (desktop keyboard, phone tap): "You are signed out" opens, and focus is on the heading. "Sign in" brings me back to Your projects.
- Touch targets: every button and link I measured is at least 44 px tall.
- No sideways scrolling on any page at either size. There were no errors in the browser console.

## 2. Does not work

None. Every interaction I tried did what I expected at both sizes.

## 3. Usability hints

- Desktop, Account menu: if I close it by clicking outside (on the dark backdrop), focus goes to the page body and not back to "Account", which is where Escape and Close put it. Please make all the ways of closing put focus in the same place.
- Phone, Your projects: the "Organisation profile" panel starts closed and closes again after each save. To check my new website, or to read what "founder-vetted" means, I have to open it again. On the vetted page, the explanation is hidden inside the panel, and only the badge shows. Show the one-line vetting explanation outside the panel, as the not-vetted page does.
- After "Save changes" or "Discard changes", focus goes to the "Your projects" heading, but after the placeholder pages, focus returns to the button I used. Returning focus to "Edit the profile" (or keeping the heading, with the status message read out) would be consistent either way. This is not a blocker.
- The inline "Discard the draft?" confirmation closes without a word if I Tab out of it. That is acceptable, but a screen reader user may not notice that it is gone.
- The website link in the profile opens in a new tab with no warning. Add "(opens in a new tab)" or an icon with that text.
- The first-sign-in page, the edit page and the signed-out page have an empty "Main" navigation landmark. A screen reader announces it, but it has nothing inside. Hide it when it is empty.
- "founder-vetted" is a strange word for a charity. Founder of what? Something like "Vetted by ai4good" would be clearer.
- The declined card suggests "a simple form that books first appointments" but has no button to start that project. The current draft also blocks new projects, which the page explains. A "Start a project like this" button after the draft is cleared would help.
- On the phone, the "How it looks on a project card" preview from the desktop sidebar is missing on the first sign-in page. That is fine to cut, but I missed seeing my logo in context there.
- The 120-character limit for the name is only checked on save. A live counter like the one under "What your organisation does" would show the limit before I hit it.

ALL WORKS
