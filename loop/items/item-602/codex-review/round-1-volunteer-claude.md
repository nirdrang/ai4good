# Persona review: Tom Becker, backend developer in Berlin, wants to volunteer a few hours a week

Driven with headless Chromium (Playwright) at 390 x 844, then one look at 1280 x 900. Site: http://127.0.0.1:4382/ on the local stack. No page errors or console errors were seen. I stopped on the sign-up page and did not create an account.

## What I came to find out

1. What ai4good is, from the first page alone: clear. "Software for nonprofits, built by volunteer developers." Three steps: the nonprofit describes its need in a planning chat, a volunteer builds the app, the app belongs to the nonprofit. As a developer, I understand that I build apps for nonprofits "with AI tools".
2. What I would build, for whom, who owns it: partly clear. Whom: a nonprofit. Who owns it: "The code is open source, and your organisation owns it." What I build: only "the app". The page does not say what kind of apps, how big, what stack, or how much time a project takes.
3. What is promised and what is not: one clear sentence. "Volunteers give their time, so we can't promise a finish date." That is a promise to the nonprofit. Nothing tells me, the volunteer, what I get or what is expected of me (hours, deadlines, can I drop a project).
4. Sign-up as a volunteer: the page knows. "Volunteer developer" is already selected and highlighted. It asks for GitHub ("GitHub is required for volunteers, and the link is permanent. We read only your public profile and show it to nonprofits."), then offers GitHub, Google, or email plus a password of at least 8 characters.
5. Sign in with an existing account: easy. "Sign in" at the top right and "Already have an account? Sign in" at the bottom. Both open "Welcome back." with Google, GitHub, and email sign-in, plus "Forgot password?".

## 1. Works

- First page loads fast and reads well on the phone and on the laptop. The desktop layout is a centred column, also fine.
- "Sign up as a volunteer developer" opens the sign-up page with Volunteer developer already selected.
- "Sign up as a nonprofit" opens the sign-up page with Nonprofit selected. It shows a nonprofit privacy note and no GitHub button. That makes sense.
- "Sign in" at the top opens the sign-in page.
- "Sign in" at the bottom ("Already have an account?") opens the same sign-in page.
- Browser Back from each of these pages returns to the first page. Forward goes to the sign-up page again, still with volunteer selected.
- "Sign in" in the sign-up page header opens sign-in, and Back returns to the volunteer sign-up page.
- On the sign-in page, "Create an account" opens sign-up with no role chosen yet. That is fair.
- Keyboard: Tab goes Sign in (top), nonprofit sign-up, volunteer sign-up, Sign in (bottom), in reading order. Enter on a focused link follows it.
- Clicking the "How it works" step cards does nothing, which is what I expected because they are not presented as buttons.

## 2. Does not work

- The "ai4good" name at the top left is not a link. On the sign-up page (http://127.0.0.1:4382/sign-in?step=sign-up&as=volunteer) I clicked it to go home and nothing happened. I had to use the browser Back button. On the first page that is harmless, but on any other page I expect the logo to take me home.

## 3. Usability hints

- "What would I build?" is my main question, and the first page does not answer it. One or two example projects (for example "a volunteer sign-up form for a food bank") and a rough size ("most projects take N to M weeks of a few hours each") would tell me this is not a vague project.
- Nothing speaks to the volunteer after the headline. The three steps are written to the nonprofit ("your organisation"). A short "For volunteers" line would help: what is expected of me, whether I can choose projects, whether I can stop, and what I get (the repository on my GitHub? credit in the README? a reference?). My worry is unpaid work that goes nowhere, and the page does not address it.
- "with AI tools": which ones? Am I expected to pay for them, or bring my own Claude Code subscription? I did not trust this phrase until it is explained.
- "AI helps turn your answers into a clear plan": I like that there is a plan, but I would want to see what a plan looks like before I commit.
- "GitHub is required for volunteers, and the link is permanent." The word "permanent" made me hesitate. Permanent how? Can I unlink it or delete my account? Say what it means in a few words.
- The volunteer sign-up page says GitHub is required, but it still offers "Continue with Google" and email plus password. I did not know which one to choose. If GitHub is required, put it alone first, or say that Google or email will ask me to link GitHub later.
- "We read only your public profile and show it to nonprofits": good and clear. I trust that sentence.
- "ai4good is run as a nonprofit": who runs it? A name, an "About" page, or a link to the source code on GitHub would make me trust it more. As a developer I would look for the repository first and there is no link to it.
- The first page has no footer: no About, no contact, no privacy page, no imprint. For a site based on volunteering, and with a Berlin visitor used to an Impressum, this lowers trust.
- On the sign-in page the hint "For volunteers who have not linked GitHub yet, signing in with GitHub links it to your account for good" is a second "for good" warning that I did not fully understand.

1 interaction does not work.
