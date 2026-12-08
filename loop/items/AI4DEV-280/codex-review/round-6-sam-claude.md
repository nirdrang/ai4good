Sam's review of the sign-up and sign-in preview

I am Sam Rivera, a volunteer backend developer. I tested in headless Chromium at phone size (390 x 844, touch) and at desktop size (1280 x 900). Most of my steps used the keyboard: Tab, Shift+Tab, Enter, Space, the arrow keys, Ctrl+A, and browser Back and Forward. On the phone I tapped. I opened only the six addresses I was given.

My scripts and screenshots are in /tmp/claude-0/-home-user/65ea0594-e68a-5614-a5b6-693dc1564540/scratchpad/personas/r6-claude-sam. The harness is /tmp/claude-0/-home-user/65ea0594-e68a-5614-a5b6-693dc1564540/scratchpad/personas/r6-claude-sam/h.js. The desktop step files are s*.js and the phone step files are p*.js.

## 1. Works

**Create an account (sign-up page), desktop and phone**
- Clicking or tapping anywhere on a role card (the title, the description or the circle) selects it. With the keyboard, Tab reaches the role group. The arrow keys move the choice, and Space and Enter keep it. The focus ring is easy to see.
- When I pick "Volunteer developer", a GitHub note appears: "GitHub is required for volunteers, and the link is permanent. We read only your public profile". A "Continue with GitHub" button also appears. This told me what linking means before I committed.
- If I press "Create account" with nothing filled in, I get three clear errors: choose a role, enter an email, choose a password. Focus jumps to the first problem.
- If I type a malformed email (sam.rivera@gmail) and a short password, I get "Enter an email like name@example.org." and "Use at least 8 characters. It has 5." Good messages.
- Show and Hide on the password work by click, by tap and from the keyboard. The button's label switches between "Show password" and "Hide password".
- Enter in the password field submits the form. I land on "Check your email" for sam.rivera@gmail.com, and the heading has focus.
- The "Sign in" link (in the page text on desktop, in the header on phone) opens sign-in. Back from there returns to sign-up.
- Signing up with an email that already has an account shows "Check your email", and the preview box says no link was sent. That is as intended.

**Check your email page (from sign-up and from the check-email address)**
- "Resend the email" is greyed out with a seconds countdown. After 61 seconds it works: "Sending…", then "We sent another link…", and the countdown starts again. Sending again within the minute does not reset the timer.
- The page Back button returns to the sign-up form with my email and password still filled in. Browser Back and Forward move between the two pages correctly.
- "Use a different email" opens the form with my details filled in and a Back button. That Back returns to "Check your email" with the timer still running.
- I opened the first confirmation link while I was in the middle of changing the email, and it still confirmed sam.rivera@gmail.com. That is as intended.
- I changed the email to sam@riveradev.io and submitted. The new address was shown, the preview box now offered that address's mail instead, and a new 60-second timer started.
- "Open the confirmation link" in the preview box confirms the email and signs me in. I land on "Link your GitHub account".
- When I tried to sign in before confirming, I got "Confirm your email before you sign in", with a button to send the link again and the same timer.

**Finish as a volunteer, link GitHub (finish-volunteer page and after confirming)**
- The GitHub card explains exactly what is read (handle, top languages, number of repositories, contributions), says "Nothing private", and says the link cannot be undone.
- "Read the Terms and Platform Promise" expands with Enter, click or tap, and shows five clear points.
- "Link GitHub" shows @samrivera, TypeScript/Python/SQL, 23 repositories and 412 contributions, under "Review and finish".
- If I press "Finish sign-up" without the box ticked, I get "Agree to the Terms…", and focus moves to the box. Space ticks it, Tab goes to "Finish sign-up", and Enter finishes. Tapping the label text also toggles the box.
- I land on "Sign-up complete – Your volunteer profile", signed in as Sam Rivera · @samrivera. Browser Back stays on that page.
- Once the account exists, browser Back cannot take me to an earlier step. That is as intended.

**Sign up with GitHub directly (fresh page, desktop and phone)**
- Volunteer, then "Continue with GitHub", goes straight to "Review and finish" with "Signed in with GitHub as @samrivera". After ticking the box and pressing Finish, I am done.
- "Continue with Google" as a volunteer signs me in as sam.rivera@gmail.com and asks me to link GitHub next. That is as intended.

**Sign in (sign-in page)**
- Tab order is Google, GitHub, Email, Password, Show, "Forgot password?", Sign in, "Create an account". Email to Sign in is in the stated order.
- A malformed email (sam.rivera@@gmail.com, or "sam rivera@gmail.com" on the phone) gives "Check the email address: Enter an email like name@example.org." The field is marked and has focus.
- A wrong password gives "That email and password do not match…". The password field is cleared and has focus, and the email stays.
- Pressing "Sign in" with both fields empty gives "Enter your email and password."
- Email and password works (Rivera-2026), and so does "Sign in with GitHub". Both land on my volunteer profile. "Sign in with Google" signs in as Dana, as the preview says.
- "Forgot password?" and "Create an account" open their pages, and Back returns to sign-in.

**Finish later, and coming back**
- "Finish later" on the GitHub step (before linking) takes me to sign-in with "Your email is confirmed. When you are ready, sign in with your email and password…". My email is filled in, and the email form moves to the top. Signing in with my password puts me back on "Link your GitHub account".
- "Finish later" after linking, or after a GitHub sign-up, also works. Signing in again, with GitHub or with my password, returns me to "Review and finish" with GitHub still linked.
- For a Google sign-up, "Finish later" says to sign in with Google, and that resumes correctly.
- I signed in with GitHub while an email sign-up was waiting for confirmation, and finished there. The old confirmation link then just kept me signed in, and the password I signed up with also worked. Everything ended up as one account, no duplicates.

**Reset password using only the keyboard (forgot page)**
- Tab reaches Email. Enter with an empty field gives "Enter your email address."; a bad email gives the format hint.
- A correct email and Enter lead to "Check your email… The link works once." The timer runs, and "Send another reset link" works after 60 seconds.
- Tab reaches "Open the reset link" in the preview box, and Enter opens "Choose a new password" for sam.rivera@gmail.com.
- On the new-password page, an empty save gives "Choose a password.", a short one gives "…It has 3.", Space on Show reveals it, and Enter saves.
- After saving I land on sign-in with "Password changed. Enter your new password below." The email is filled in and the password field has focus.
- The old password is now refused and the new one (Rivera-2027!) works.
- An unknown email (nobody@example.org) gets the same neutral "If an account uses…" text, and the preview box says no link was sent.
- The page Back button on the "sent" page returns to the form with the email kept.
- On "Choose a new password", browser Back stays on the page. That is as intended.

**Sign out**
- "Sign out" goes to sign-in with "You are signed out." The email and password fields are empty, and browser Back does not bring my profile back.

**Finish as a nonprofit (finish-ngo page, tried for completeness)**
- Empty submit shows four clear errors, and focus moves to the organisation name.
- The terms expand. The agreement text picks up the organisation name as I type it.
- With both boxes ticked, Finish shows "Your account is ready", recording Dana Okonkwo, Director, Harbor Community Kitchen.
- If I type a name, press "Finish later" and sign in with Harbor-2026, the draft is still there.

**Phone layout**
- The green side panel is hidden on the phone, nothing scrolls sideways (page width equals screen width, 390 px), buttons are large, and the preview box sits under the form.

## 2. Does not work

Nothing. Every button, link, field, checkbox, Show/Hide control and Back button did what I expected at both sizes.

## 3. Usability hints

- **"Permanent" GitHub link.** "You cannot unlink GitHub from this account later" is the thing that would make me stop. I would like a "What exactly do you access?" link that lists the GitHub permissions requested, and says whether I can revoke the app from my GitHub settings. "Permanent" on ai4good's side is not the same as "you can never revoke the token", and today I can't tell which one is meant.
- **No confirmation step on "Link GitHub".** One click links GitHub for good (in the preview there is no simulated GitHub consent screen in between). For something that can't be undone, an "Are you sure? This is @samrivera" step, or a preview of the GitHub consent screen, would reassure me. The same applies to "Sign in with GitHub", which also links for good.
- **Order on the GitHub step.** "Link GitHub" comes before the Terms in both the Tab order and the visual order. I link something permanent before I have even seen the terms. Putting the Terms and the tick box first, or at least the Terms summary, would feel safer.
- **Wording after a GitHub-only sign-up.** "Finish later" says "Your email is confirmed", but I never confirmed an email myself; GitHub did. Also, signing in with email and password on that account just says "do not match", because no password exists. A hint like "If you signed up with GitHub, sign in with GitHub" next to the error would save a reset round-trip.
- **Where the GitHub note sits.** On sign-in, "For volunteers who have not linked GitHub yet, signing in with GitHub links it…" sits between the Google and GitHub buttons. It reads like it belongs to Google. It would be clearer directly under the GitHub button.
- **Back-button loop.** If I press "Back to sign in" and then the page's Back button, I land on "Reset your password" again. It feels like a loop. On a page reached by "Back to sign in", I would expect no Back button.
- **Email not carried over to "Forgot password?".** I had already typed my email on sign-in, but the reset page starts empty. Carrying it over would save a step.
- **Empty sign-in submit.** Focus stays on the Sign in button instead of moving to the Email field, unlike every other form here.
- **No way out of "Choose a new password".** This page has no "Back to sign in" or cancel. If I change my mind, only closing the tab works.
- **Timer wording.** On the check-email page the timer says "You can send another link in 60 seconds" even when I just came back to it. Wording like "Resend available in 0:58" is easier to scan.

ALL WORKS