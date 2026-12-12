# Persona review: Dana Okonkwo, Harbor Community Kitchen (round 4, Claude lane)

I drove all ten pages in headless Chromium at the named sizes (phone 390x844, desktop 1280x900). Every request outside 127.0.0.1:4390 was blocked at the browser-context level. Scripts and screenshots are in /home/user/pp/review/round-4/claude/.

## 1. Works

- Stage of my project (all pages): the coloured badge at the top ("Writing the requirements (PRD)", "Designing the screens" or "Looking for a volunteer") and the "Where the project is" list tell me where we are. The list also says what comes next (UI Design, then Building) and what starts each step.
- Is Maya waiting for me? (Main, Desktop): the amber "Maya is waiting for 2 answers from you" note is the first thing I see. Tapping it puts me on "Answer Maya's 2 questions". That button opens "The PRD workspace" placeholder, and its "Back to the project page" brings me back to the same button.
- When I can see Maya's screens (Main, Desktop): the UI Design card says "Locked. Opens when Maya closes the PRD. We email you when it opens." If I tap "Open UI Design" anyway, a short line says why it is not open yet. I like that it tells me why instead of doing nothing.
- Getting to the screens once open (PhoneDesign, DesktopDesign): UI Design is now at the top of my workspaces, marked "Waiting for you", with "2 of 6 screens are signed off". "Review Maya's screens" opens the UI Design placeholder, with a way back. "Read the PRD" opens the closed PRD placeholder, with a way back.
- What a stranger sees (PhonePublic, DesktopPublic, and "See what anyone sees" on every signed-in page): the stranger sees the card, the steps, the brief, the list of what the tool will do, and the file names. "Your workspaces" is gone, and the files have no Open buttons. The page shows no email and no PRD questions. A banner says what is public. "Back to your view" (and on the phone, the header Back, which turns into "Back to your view") brings me straight back.
- Who my volunteer is and where the code lives (all pages after matching): "Maya Chen · GitHub mayachen-dev" and "Code on GitHub (opens in a new tab)". The link tries to open a new tab, as the label says. Before matching (PhoneOpen, DesktopOpen), the page says "Not matched yet" and "No code yet", and it explains that ai4good matches a volunteer by hand and emails me.
- Opening a reference file (every signed-in page, both files): "Open" shows a small box with the file's name, "The file opens in a new tab", and "Back to the project page".
- Account menu (every signed-in page, Dana and Maya): it shows my name, email and role, with "Sign out" and "Close". Close, Escape and tapping outside all close it, and focus goes back to Account. Tab and Shift+Tab stay inside the menu.
- Signing out (every signed-in page): I land on the public page with a clear note: "You are signed out... Sign in to open the workspaces." The header changes to "Sign in".
- Signing in again: "Sign in" opens a box with "Sign in and come back". That puts me back on my own page, with my workspaces and the "Maya is waiting" note. Escape closes the box and leaves me signed out, which is what I expected.
- Back to my list of projects: the phone "Back" and the desktop "Your projects" open the "Your projects" placeholder, and its "Back to the project page" works. "Public projects" (desktop, and phone Back when signed out) works the same way.
- "Read the full brief" works on every page. Each pop-up box closes with Escape and puts focus back on the button I pressed.
- Maya's view (PhoneVolunteer, DesktopVolunteer): her wording fits her role ("Open the PRD workspace", "2 of your questions wait for Dana", "Only you can close the PRD", "Your work").
- Keyboard: Tab goes through every button in a sensible order, top to bottom, and Enter and Space work. After Sign out, focus goes to the project title, so I am not lost.

## 2. Does not work

Nothing. Every button, link and menu did what I expected, on all ten pages, by mouse and by keyboard.

## 3. Usability hints

- On the phone, the top-left button only says "Back". I could not tell whether it goes to my projects or to the last page I saw. On the desktop it says "Your projects". The phone could say "My projects" or "< Projects".
- On the "Designing the screens" pages, the UI Design card says "Waiting for you", but the amber "Maya is waiting for you" note at the top is gone. On the PRD page, that note was what told me I was holding Maya up. Show it here too ("Maya asked you about 1 screen").
- The locked "Open UI Design" button still looks like something I can press. The explanation it gives is good, but a greyed-out look, or no button at all until it opens, would save me a tap.
- The phone header cuts my kitchen name to "Harbor Community Kitch...".
- The public page shows Maya's GitHub username. I am fine with that, but I would like one line saying that Maya agreed to it, because I worry about people's details.
- The file descriptions are public. The warning ("add only files without real names or private details") is good. It should also appear where I add a file, not only here.
- Escape does not leave the "See what anyone sees" preview. It works everywhere else, so I tried it here too. The button is easy to find, so this is minor.
- The texts call her "Maya" in some places and "the volunteer" in others (for example, "when the volunteer closes the PRD" on my own page). On my page, "Maya" everywhere would feel warmer.
- The keyboard stops once on the whole project card ("Project page") before reaching the buttons. That stop does nothing and slowed me down a little.

Scores: looks 8/10, clarity 9/10, sure about what happens next 8/10.

ALL WORKS
