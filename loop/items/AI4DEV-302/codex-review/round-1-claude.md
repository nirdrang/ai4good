# Persona review, round 1: Dana Okonkwo, admin of Harbor Community Kitchen

I checked all ten pages in headless Chromium at the stated sizes (phone 390x844, desktop 1280x900). I used the mouse, Tab, Shift+Tab, Enter, Space, Escape and the page keys. I took screenshots for each step. They are in /home/user/pp/review/round-1/claude/.

## 1. Works

- **Stage (all signed-in pages).** I can see the stage at once. The blue tag at the top says "Writing the requirements", "Designing the screens" or "Looking for a volunteer". "Where the project is" ticks off steps 1 to 6 and says "now" or "not yet" for each one. I could see what comes next (UI Design, then Building).
- **Is Maya waiting? (Main, Desktop).** The Requirements box says "Maya asked you 2 questions that wait for your answer". "Open the PRD workspace" is the big dark button, so I knew where to tap. It opened a card that says this is where I answer her. "Back to the project page" brought me back.
- **When I can see the screens (Main, Desktop, PhoneDesign, DesktopDesign).** While Maya writes the PRD, UI Design says "Locked. Opens when Maya closes the PRD." On the UI Design pages it says "Now", tells me 2 of 6 screens are signed off and Maya asked about 1, and "Open UI Design" opens the UI Design card.
- **"Read the PRD" (PhoneDesign, DesktopDesign)** opens the closed PRD card. It explains that nobody can change it now.
- **"Read your brief" (Main, Desktop, both UI Design pages, both Open pages)** opens the brief card.
- **"Open" on both reference files (every signed-in page, Maya's pages too)** opens the card that says the file opens in a new tab.
- **Signed-out view (PhonePublic, DesktopPublic, and Main or Desktop after I signed out).** A stranger does not see my workspaces, the brief, my email or the "Open" buttons on the files. A blue note says "You are signed out. This is the public page that anyone can see." The files section says "Anyone can see the file names. Only the kitchen, its volunteer and ai4good can open them." That reassured me.
- **Volunteer and code (all pages).** The top card shows "Maya Chen · GitHub mayachen-dev" and a "Code on GitHub" link that says it opens in a new tab. On my first run it did open a new tab to GitHub. Before a match (PhoneOpen, DesktopOpen) it says "Not matched yet" and "No code yet", and it tells me ai4good matches a volunteer by hand and will email me.
- **Account menu (every signed-in page).** It shows my name, email and role, with "Sign out" and "Close". Close, Escape and a tap outside all close it, and focus goes back to the Account button.
- **Sign out, then sign in (Main, Desktop).** After Sign out, the header changes to "Public project" with a "Sign in" button, and my workspaces disappear. When I tapped Sign in and then "Back to the project page", I was signed in again and my workspaces came back.
- **Back to my projects.** "Back" on the phone and "Your projects" on the desktop open the Your projects card. "Public projects" (desktop, and phone Back when signed out) opens the public list card. On Maya's pages, "Back" or "Your work" opens her own home card.
- **Keyboard.** Tab goes through the buttons in reading order, and Shift+Tab goes back. Enter and Space open every card. Inside a card, Tab stays on the card's buttons. Escape closes the card and puts me back on the button I came from. I could see the focus ring clearly.
- **Maya's view (PhoneVolunteer, DesktopVolunteer).** It speaks to her: "2 of your questions wait for Dana. Only you can close the PRD". Her Account menu shows her details, not mine.

## 2. Does not work

1. **Main (phone), Locked "Open UI Design":** I tapped it, then tabbed to it and pressed Enter. Nothing happened, with no message. It still looks like a button and I can tab to it.
2. **Desktop, Locked "Open UI Design":** same as 1.
3. **PhoneVolunteer, Locked "Open UI Design":** same as 1.
4. **DesktopVolunteer, Locked "Open UI Design":** same as 1.
5. **PhonePublic, "Sign in" then "Back to the project page":** the card says "Back signs you in again as before". I pressed Back and I was still signed out, with the same public page. The card promised something that did not happen.
6. **DesktopPublic, "Sign in" then "Back to the project page":** same as 5.
7. **Every page, scrolling with keys:** right after the page opens, End, Page Down, Space and the down arrow do not move the page. They only work after I click somewhere in the page first. On the public pages this matters most, because after "Code on GitHub" nothing else can take focus, so a keyboard user cannot get down to the files.

Wrong text I noticed (I did not count these as interactions):
- **PhoneDesign and DesktopDesign:** "Maya closed the PRD on 9 December 2026", but the step list says "Maya Chen accepted on 10 December". She cannot close it before she accepted. This made me doubt the dates.
- **PhoneOpen and DesktopOpen** (no volunteer yet): the page still names Maya. It says "the brief that Maya works from", "Only Dana at the kitchen, Maya the volunteer and ai4good see this part" and "Only Dana, Maya and ai4good can open these files". Who is Maya, if nobody has been matched?
- **PhoneOpen and DesktopOpen:** UI Design says "Opens after the PRD is closed". The other pages say "Opens when Maya closes the PRD". Both mean the same thing, but the different wording made me stop and compare them.

## 3. Usability hints

- **"Public page · anyone can read it" sits right above my private workspaces.** On my own signed-in page this frightened me at first, until I read the small "Private" line. Please say which part is public, for example "Top card and project steps are public, your workspaces are private". Or give me a "See what strangers see" button, so I do not have to sign out to check.
- **The public page shows "added by Dana" and the file descriptions.** Strangers can read that the photo is "the sheet on the kitchen wall where volunteers write their names". The names are covered, but I would like to choose whether a description is public, or at least be told plainly that it is.
- **How long has Maya been waiting?** "2 questions that wait for your answer" does not say when she asked. A date ("asked 2 days ago") and a red dot or a number on the button would tell me how urgent it is. It would also help to see the same thing in "Your projects" and in an email.
- **When will I see the screens?** "Opens when Maya closes the PRD" gives no idea of time. A rough hint (for example "5 of 9 topics left") or "we will email you when it opens" would calm me.
- **Words I did not know:** "PRD", "canvas", "pilot" ("Comes after the pilot", "The pilot ends when every screen is signed off"). Please say "requirements" and explain "pilot" once.
- **Locked button:** grey it out fully and take it out of the Tab order. Or, when I tap it, tell me "Opens when Maya closes the requirements".
- **Phone header:** "Harbor Community Kitch..." is cut off, and "Back" does not say where it goes. "My projects" would be clearer than "Back".
- **Maya's page has no "Read your brief" button**, even though my page says Maya works from that brief. If she can read it somewhere else, say where.
- **Dates:** "accepted on 10 December" and "closed on 9 December 2026" use different styles, and one of them is wrong (see above).
- On the phone, the dark "Open the PRD workspace" button is easy to find. "Read your brief" and the files are a long scroll down, and that is fine because I need them less often.

Scores: looks 8/10, clear 7/10, sure what happens next 6/10.

7 interactions do not work.
