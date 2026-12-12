# Round 3 review: Dana Okonkwo, Harbor Community Kitchen (Claude lane)

I drove every listed page in headless Chromium with Playwright, at the sizes the prompt names. Every request that did not go to 127.0.0.1 was blocked. I acted only by clicking, tapping, typing keys and scrolling. Scripts and screenshots are in /tmp/claude-lane-r3/.

## 1. Works

- Requirements page, waiting (phone 390 and desktop 1280): the orange line "Maya is waiting for 2 answers from you. Answer now" is near the top. Tapping it scrolls to the Requirements card and puts the keyboard focus on "Answer Maya's 2 questions".
- "Answer Maya's 2 questions" opens a "The PRD workspace" panel that explains where it leads. "Back to the project page" and Escape both close it.
- Design page, waiting (phone and desktop): "Maya is waiting for your answer about 1 screen. Answer now" scrolls to and focuses "Review Maya's screens". That button opens the UI Design placeholder panel, and the panel closes cleanly.
- Requirements page, nothing waiting (desktop): no orange line. The card says "No question waits for your answer now" and offers "Open the PRD workspace", which opens its placeholder panel.
- Design page, nothing waiting (phone): no orange line. The card says "No screen question waits for you now". "Review Maya's screens" still opens the panel.
- "Where the project is" shows done, now and not-yet steps clearly on every page. The step that is happening now is blue and numbered.
- "See what anyone sees" (every signed-in page, both sizes) switches to the public view. It hides Your workspaces, the reminder and the file Open buttons, and shows a blue strip that says what is public. The "Back to your view" button stays in view while I scroll, on phone and desktop. On phone the header Back button also becomes "Back to your view". All three ways return me to my own view, with the focus back on "See what anyone sees".
- The public preview matches the stranger's page (public-design) exactly.
- Stranger page (public-design, phone and desktop): shows no workspaces and no Open buttons on files. "Back" or "Public projects" opens a placeholder panel. "Sign in" opens a panel. "Cancel" closes it with the focus back on Sign in, and "Sign in and come back" returns as Dana, with the reminder showing.
- Reference files: each "Open" (2 files, every signed-in page, both sizes) opens a panel with the file name. The panel says no real file opens in this sample. "Back to the project page" closes it.
- "Read the full brief" opens a placeholder panel on every page, and it closes cleanly.
- "Read the PRD" (design pages, Dana's view and Maya's view) opens a "The closed PRD" panel that says nobody can change it.
- "Open UI Design" while it is locked (requirements pages) shows a clear orange note "UI Design is not open yet. It opens when Maya closes the PRD." In Maya's view it says "when you close the PRD".
- "What the tool will do" after the requirements are closed: the heading says "1 of 5 must-haves done", and each item shows Must have or Nice to have and its status.
- Before a volunteer is matched (ngo-looking, phone and desktop): Volunteer says "Not matched yet", Code says "No code yet". Requirements is "Not started" and says ai4good matches a volunteer by hand and emails me. There are no buttons I could press by mistake.
- Account (every signed-in page): the panel shows my name, email and role, with Sign out and Close. Escape closes it and puts the focus back on Account. Tab stays inside the panel.
- Sign out: the page becomes the public page with "You are signed out…" and a Sign in button. Sign in, then "Sign in and come back", brings back my full view on the same project.
- "Code on GitHub (opens in a new tab)" opens a new tab, as its label says. I blocked the outside address, so the page itself did not load.
- Header buttons "Back", "Your projects", "Public projects" and "Your work" (Maya) each open a placeholder panel, and each panel closes cleanly.
- Every panel: Escape closes it, Tab stays inside it, and closing it puts the focus back on the button that opened it. Clicking outside the panel also closes it.
- Keyboard: Tab goes through the page in reading order, and every button and link is reachable.
- Maya's views (volunteer-prd, volunteer-design, desktop): her page tells her that her questions wait for Dana, that only she can close the PRD, and that she signs off each screen after Dana reviews it. It shows none of my private details. I am happy with how she sees it.
- No errors in the browser console on any page.

## 2. Does not work

1. Phone Back gesture or browser Back while in "See what anyone sees" (Requirements page, phone 390; same on every page). Steps: open the page, tap "See what anyone sees", then press the browser Back button. Expected: return to my own view. Actual: the browser leaves the project page and goes to the page I was on before (in my test, a different project page). Opening the preview does not add a step to the browser history.
2. Browser Back while a panel is open (Requirements page, phone 390, with "Read the full brief" open; the same mechanism applies to every panel). Steps: tap "Read the full brief", then press the browser Back button. Expected: the panel closes. Actual: the browser leaves the project page.

## 3. Usability hints

- Some statuses do not match. On the design page "Building" says "not yet" and "Maya can start building a screen once it is signed off", but "What the tool will do" shows one must-have Done and one In progress. I could not tell whether building has started. Please make these agree, or say that building a screen can start while other screens are still being designed.
- "Done", "In progress" and "Not started" are all small grey text, so I could not see progress at a glance. A green tick or a coloured label for Done would help. The orange "Must have" also looks like a warning.
- The page says "Add only files without real names or private details", but there is no way to add a file on this page. Either add a button or say where I add files.
- On the stranger's page, Maya's full name and GitHub name are public. I worry about volunteers' private details. One line that says Maya chose to show her name would reassure me.
- Before a volunteer is matched, nothing tells me in plain words that I have nothing to do now. A sentence like "Nothing to do now. We email you when a volunteer accepts", plus how long matching usually takes, would stop me worrying.
- The locked "Open UI Design" button has a dashed border and looks broken or disabled. The note it shows is helpful, but "Locked" with no button might be clearer.
- "PRD" is jargon. The card explains it, but the badge at the top ("Writing the requirements (PRD)") and the steps use it before the explanation.
- The privacy line at the top ("Everything here is public except…") is small grey text. Since privacy matters most to me, the public and private split could be more visible. The "Private" note under Your workspaces is good.
- On desktop, the reminder banner, the page title and the Answer button are spread out. On phone they are well placed.

## Scores

- Looks: 8/10
- Clarity: 8/10
- How sure I was what happens next: 8/10

2 interactions do not work.
