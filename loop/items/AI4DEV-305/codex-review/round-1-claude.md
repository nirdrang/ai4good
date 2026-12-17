# Round 1: Dana Okonkwo (Harbor Community Kitchen) reviews her project page

I drove every listed page in headless Chromium with Playwright at the sizes named in the prompt. I tapped or clicked every button and link, closed each dialog with its own button, with Escape and with a tap outside it, and tabbed through the page and the dialogs. Scripts and screenshots are in /tmp/claude-lane-r1/. No page logged a console error.

## 1. Works

- Requirements page with questions waiting, phone: "Maya is waiting for 2 answers from you. Answer now" scrolls down to the "Answer Maya's 2 questions" button and puts focus on it.
- "Answer Maya's 2 questions" opens a box that says the PRD workspace opens here. "Back to the project page", Escape and a tap outside all close it, and focus goes back to the button I tapped. This works on phone and on desktop.
- "Open UI Design" while it is locked shows a line under the button: "UI Design is not open yet. It opens when Maya closes the PRD." The Locked badge and "We email you when it opens" also make this clear.
- "Where the project is" shows the stage clearly on every page: done, now, and not yet. The tag at the top ("Writing the requirements (PRD)", "Designing the screens", "Looking for a volunteer") matches it.
- "See what anyone sees" switches to a public preview with a blue banner. The banner says what is public. In the preview, my workspaces, the reminder and the file Open buttons are gone. "Back to your view" (in the banner, and the header Back button) brings my own view back and puts focus on "See what anyone sees". This works on all my pages, on phone and on desktop.
- The reference file "Open" buttons (rota PDF and sign-up sheet photo) open a box with the file name: "The file opens in a new tab. In this sample no real file opens." Back, Escape and a tap outside close it.
- "Read the full brief" opens the brief box on every page, including the stranger's page and Maya's pages. It closes the same way.
- Design page: "Review Maya's screens" opens the UI Design box. "Read the PRD" opens the closed PRD box. "What the tool will do" shows "0 of 5 must-haves done" and six items, each with Must have or Nice to have and Not started.
- Design page with nothing waiting (phone): no reminder at the top. The UI Design card says "No screen question waits for you now". "Review Maya's screens" still opens the box.
- Requirements page with nothing waiting (desktop): no reminder. The card says "No question waits for your answer now". "Open the PRD workspace" opens the box.
- Page before a volunteer is matched (phone and desktop): it says "Not matched yet", "No code yet", "Requirements (PRD): Not started. Starts when a volunteer accepts the project. ai4good matches a volunteer by hand and emails you." It also says my workspaces are private to me until then.
- Account opens a panel with my name, email and role. Close, Escape and a tap outside close it, and focus goes back to Account. Tab stays inside the panel.
- Sign out takes me to the public page, with a note "You are signed out..." and a Sign in button. Sign in opens a box. Cancel and Escape close it. "Sign in and come back" brings back my full view, with the reminder and workspaces, and focus on the project title.
- The stranger's page (phone and desktop) shows no workspaces, no reminder and no Open buttons on files. Sign in from there brings me into my own design view.
- Header buttons: Back (phone) and "Your projects" / "Public projects" (desktop) open placeholder boxes that close cleanly. When I am signed out, Back says "Public projects".
- Maya's two pages (desktop) show her own wording: "2 of your questions wait for Dana", "Only you can close the PRD", "You closed the PRD on 9 December". Her Account panel shows her details, not mine. Nothing private about me or the kitchen shows on her page.
- Keyboard: Tab order follows the page. Each focused button gets a clear blue ring. Enter opens it. Focus stays inside every box.

## 2. Does not work

1. Requirements page, desktop 1280x900. Steps: open the page and click "Maya is waiting for 2 answers from you. Answer now". Result: nothing I can see happens. The page does not move and nothing is highlighted. Focus moves to "Answer Maya's 2 questions", but a mouse click shows no ring, so it looks like a dead button.
2. Design page, phone 390x844. Steps: open the page and tap "Maya is waiting for your answer about 1 screen. Answer now". Result: the same as item 1. "Review Maya's screens" is already at the bottom of the screen, so the page does not scroll, and nothing shows that the tap did anything.
3. Design page, desktop 1280x900. Steps: the same as item 2. Result: the same. Nothing visible happens.
4. Design pages, my view against Maya's view (phone and desktop). Steps: read the UI Design card on my page, then open "Open UI Design" on Maya's design page. Result: my card says "Maya can start building a screen once you sign it off", and Maya's card says "once Dana signs it off". But Maya's UI Design box says she will "review each screen with the AI, ask Dana about it and sign it off". I cannot tell whether I sign the screens off or Maya does. I was surprised by this, because it decides whether Maya is waiting for me.

## 3. Usability hints

- Make "Answer now" always do something visible, even when the button is already on screen. For example, highlight the card briefly, or open the answer place directly. Right now, on a laptop, it feels broken.
- Before a volunteer is matched, the page never says it in one plain line. I had to work it out from "Not started" and "ai4good matches a volunteer by hand". A line like "Nothing for you to do now. We email you when a volunteer accepts." would help.
- The red warning "Add only files without real names or private details" appears, but there is no button to add, replace or remove a file. If I uploaded the wrong photo, I would not know how to take it down quickly. I worry about exactly that.
- The stranger's page shows Maya's full name and her GitHub name. I would like a small note that Maya agreed to show these, so I do not worry that we exposed her.
- The public page also shows the whole "What the tool will do" list. That is fine, but the line at the top only says my workspaces are private. It could say plainly that the list of what the tool will do is public.
- "2 of 6 screens are signed off" and "0 of 5 must-haves done" sit next to each other but count different things. One short line, such as "Building starts after screens are signed off", would stop me wondering why nothing has started.
- On the design page with nothing waiting, "Maya can start building a screen once you sign it off" sounds like I still need to act. Say what, if anything, I need to do.
- "Code on GitHub" is a real link to an outside address. Every other button in this preview opens a placeholder. After one early click that opened the GitHub address in a new tab, I blocked outside addresses, because the instructions limit me to these pages. I did not look at what GitHub showed. If the repository does not exist, I would land on an error page.
- On the phone, the browser's own back gesture leaves the page when a box is open, because the box is not a page of its own. I would expect back to close the box.
- The word "PRD" is used everywhere. "The list of what the tool must do" explains it once, but a non-technical admin would like the plain words first.

## Scores

- Looks: 8/10. Clean and calm, with clear cards and badges. It reads well on a phone.
- Clarity: 7/10. The stage, waiting and privacy text is good. Who signs off screens, and what to do before a match, are not clear.
- How sure I was what happens next: 7/10. The placeholder boxes always say where a button leads. "Answer now" sometimes seems to do nothing.

4 interactions do not work.
