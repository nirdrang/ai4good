# Round 2 user review: Dana Okonkwo, Harbor Community Kitchen (Claude lane)

I drove every listed page in headless Chromium with Playwright. Each page was tried at the sizes the prompt names. Requests to any address other than 127.0.0.1 were blocked. Scripts and screenshots are in /tmp/claude-lane-r2/.

## 1. Works

- Is Maya waiting for me (requirements page, phone and desktop): the orange line "Maya is waiting for 2 answers from you. Answer now" is the first thing under the stage label. When I tap it, the page scrolls to "Answer Maya's 2 questions" (on the phone) and puts a blue ring on that button. When I tap the button, a placeholder for "The PRD workspace" opens with "Back to the project page".
- Is Maya waiting for me (screen design page, phone and desktop): "Maya is waiting for your answer about 1 screen. Answer now" takes me to "Review Maya's screens". That button opens the UI Design placeholder, and the placeholder takes me back.
- Nothing waiting (requirements and screen design pages): the orange line is gone. The card says "No question waits for your answer now" (or "No screen question waits for you now"). "Open the PRD workspace" and "Review Maya's screens" still open their placeholders.
- Stage and what happens next: "Where the project is" has six steps with ticks, a numbered blue "now" step, and grey "not yet" steps. The stage label at the top changes with the stage: "Writing the requirements (PRD)", "Designing the screens", "Looking for a volunteer".
- The locked "Open UI Design" button (requirements page, phone and desktop): it shows a dashed outline. When I tap it, a line appears beside it: "UI Design is not open yet. It opens when Maya closes the PRD." No placeholder opens, which is what I expected.
- "See what anyone sees" (every signed-in page, both sizes): a blue band opens with "Public preview: this is what anyone sees". My workspaces, the reminder to answer and the file Open buttons are gone. File names and descriptions stay, as the text says. "Back to your view" in the band takes me back, and so does the header "Back" button on the phone.
- The stranger's page (public-design, phone and desktop): it shows the brief, the steps, what the tool will do, and the file names, with no Open buttons. It shows no workspaces and no reminder. The "Sign in" button opens a sign-in placeholder. "Cancel" closes it and I stay signed out. "Sign in and come back" brings me back to my own view, with Maya's question still waiting.
- Opening a reference file (every Dana page, both sizes): "Open" next to "Current shift rota (sample).pdf" and "Sign-up sheet photo.jpg" opens a box that says the file opens in a new tab and that no real file opens in this sample. "Back to the project page" closes the box.
- "Read the full brief" (every page, signed in or not): it opens "The brief" placeholder, which says that anyone can read it. The way back works.
- What the tool will do after the requirements close (screen design pages): I see "0 of 5 must-haves done", five must-haves and one nice-to-have, each marked "Not started". The UI Design card says "2 of 6 screens are signed off". "Review Maya's screens" opens the screens placeholder. "Read the PRD" opens "The closed PRD".
- Before a volunteer is matched (ngo-looking, phone and desktop): the Volunteer field says "Not matched yet". The Code field says no code exists yet. The PRD card says "Starts when a volunteer accepts the project. ai4good matches a volunteer by hand and emails you." The workspaces say "Only you see this part until a volunteer is matched." No buttons lead anywhere that is not open yet.
- Sign out and sign back in (requirements page, phone and desktop; Maya's page on desktop): Account opens my name, my email and "Admin, Harbor Community Kitchen", with "Sign out" and "Close". "Sign out" shows the public page with "You are signed out ... Sign in to see your workspaces." Signing in again brings back my workspaces and the reminder. On Maya's page the same steps bring back "Maya Chen, volunteer".
- Header navigation: "Back" (phone) and "Your projects" / "Public projects" (desktop) open placeholders. On Maya's page, "Your work" does the same. Each one has "Back to the project page".
- "Code on GitHub" says "(opens in a new tab)" and opens a new tab. GitHub itself was blocked in this test.
- Keyboard: every box closes with Escape, and focus goes back to the button I pressed. Tab stays inside an open box. Tab moves through the page in reading order.
- Maya's view (volunteer-prd and volunteer-design, desktop): it speaks to Maya as "you" and to me as "Dana". It says "2 of your questions wait for Dana" and "Only you can close the PRD". It does not show my private reminder. Her buttons ("Open the PRD workspace", "Open UI Design", "Read the PRD", the files, Account) all open the right placeholders.

## 2. Does not work

Nothing failed. Every button, link and box did what it said, and every way back returned me to the page.

## 3. Usability hints

- Every placeholder says "It is designed on its own." As Dana, I did not understand this sentence. "This screen is not built yet" would be clearer for me.
- The volunteer's full name and GitHub name are on the public page. The top line says that everything except the workspaces is public, but it does not say that Maya's name is part of what strangers see. A short line such as "Your volunteer's name is public" would calm my worry about private details.
- On the "Looking for a volunteer" page, nothing says plainly that I have nothing to do now. The text "ai4good matches a volunteer by hand and emails you" leaves me unsure. A line such as "Nothing to do now. We email you when a volunteer accepts" would answer task 7 directly.
- The "Reference files" card says "Add only files without real names or private details", but there is no button to add a file. I looked for one.
- On the screen design page, "2 of 6 screens are signed off" and "Maya can start building a screen once it is signed off" sit next to "Building, not yet" and every item "Not started". This made me wonder whether Maya was stuck or waiting for me. Saying that building has not started yet, or why, would help.
- Answering Maya takes two taps: the orange line scrolls me to the button, and then I tap the button. The orange line could open the answer place directly. On desktop the button is already on screen, so the first tap only moves a blue ring, which is easy to miss.
- In the public preview on the phone, the header still says "Back", but it takes me back to my own view, not to my projects. It works, but the same word does two different things.
- When I tap outside a box, the box closes, but the keyboard focus goes to the top of the page instead of back to the button I pressed. Escape and the "Back to the project page" button return focus correctly.
- Escape does not leave the public preview. I had to find "Back to your view".
- On Maya's own page, the Building step says "Maya can start building ..." in the third person, while the rest of her page says "you".
- "PRD" appears everywhere. The first card explains it once ("the list of what the tool must do"), but the stage label and the steps use only the short form.

## Scores

- Looks: 8/10. The page is clean and calm, and the colour shows at once what waits for me. On the phone the page is long.
- Clarity: 8/10. Most labels are plain English. "PRD" and "designed on its own" are the weak points.
- How sure I was what happens next: 8/10. The steps and the locked card are clear. The "not matched yet" page and the "signed off but not started" state leave some doubt.

ALL WORKS
