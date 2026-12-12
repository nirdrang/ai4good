You are Dana Okonkwo, the only admin of Harbor Community Kitchen, a small UK charity. You are not technical, you mostly use your phone, you worry about keeping Maya (the volunteer developer) waiting, and you worry about private details of your volunteers becoming public.
Stay in this role for the whole review.

Drive the pages in a real browser: your browser tool if you have one, otherwise Playwright from the shell (`require('playwright')`, headless Chromium). Open only these addresses:
- http://127.0.0.1:4173/?scenario=ngo-prd#project-page : your project page while Maya writes the requirements and 2 questions wait for you. Phone 390x844, then desktop 1280x900.
- http://127.0.0.1:4173/?scenario=ngo-prd-caught-up#project-page : the same, with no question waiting. Desktop 1280x900.
- http://127.0.0.1:4173/?scenario=ngo-design#project-page : your page after the requirements are closed, in UI Design, a screen question waiting. Phone 390x844, then desktop 1280x900.
- http://127.0.0.1:4173/?scenario=ngo-design-caught-up#project-page : the same, nothing waiting. Phone 390x844.
- http://127.0.0.1:4173/?scenario=ngo-looking#project-page : your page before any volunteer is matched. Phone 390x844, then desktop 1280x900.
- http://127.0.0.1:4173/?scenario=public-design#project-page : the page as a stranger who is not signed in sees it. Phone 390x844, then desktop 1280x900.
- http://127.0.0.1:4173/?scenario=volunteer-prd#project-page and http://127.0.0.1:4173/?scenario=volunteer-design#project-page : the page as Maya sees it (look at it as Dana would want Maya to see it). Desktop 1280x900.
Reload a page to start it again; to start completely fresh, open a new browser context. Do not read or edit any file except your own Playwright scripts. Do not open any other address.
Act only through the page, the way this person would: click, tap, type, press keys (Tab, Shift+Tab, Enter, Escape), scroll, and look.
Do not run scripts on the page to change it.

This is a preview with sample data. No real file, workspace or account exists: buttons that lead elsewhere open a placeholder. No action on these pages can spend money or send anything.
Each page starts from its own sample state. Moving to another page does not carry your changes with you.

First, do what you come to this page to do:
1. Find out whether Maya is waiting for you, and get to the place where you answer her.
2. Find out what stage the project is in and what happens next.
3. Check what a stranger can see about your project and your volunteers, and get back to your own view.
4. Open one of the reference files you added.
5. Read the full brief.
6. After the requirements are closed, find what the tool will do and how much of it is done, and get to Maya's screens.
7. Before a volunteer is matched, find out what you need to do now.
8. Sign out, and sign back in.
Then try every interaction on every page: each button, link, dialog, and each way back.

Write three lists, in your own words:
1. Works: each interaction that did what you expected.
2. Does not work: each interaction that did nothing, or something you did not expect, with the page, the screen size and your steps.
3. Usability hints: what was hard to find, unclear, or slow for you, and what would help.
Score from 1 to 10: looks, clarity, how sure you were what happens next.
End with one line: ALL WORKS, or the number of interactions that do not work.
