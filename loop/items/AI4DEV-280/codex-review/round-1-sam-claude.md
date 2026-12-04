# Usability review: ai4good sign-in screens, played as Sam Rivera

I am Sam Rivera, a volunteer backend developer. I work on a desktop browser, mostly with the keyboard. I do not like to give GitHub access that I cannot undo. I used every address at desktop size (1280 x 900) and at phone size (390 x 844, touch), with headless Chromium driven from Playwright. My scripts and screenshots are in this folder.

## What I came to do

1. **Find out what linking GitHub means, then sign up with email and password, confirm, link GitHub, finish.** Done, at both sizes. When I picked "Volunteer developer", a grey box said "GitHub is required for volunteers, and the link is permanent. We read only your public profile". The full explanation (handle, top languages, repository count, contributions, "You cannot unlink GitHub") shows only after I confirm my email.
2. **Sign up with GitHub directly, in a fresh page.** Done. "Continue with GitHub" took me straight to "Review and finish" with @samrivera linked. Then I ticked the agreement and finished.
3. **Sign in with GitHub, and with email and password, and try a malformed email.** Done. "sam.rivera@gmail" gave "Check the email address: Enter an email like name@example.org." A wrong password gave a clear message and cleared the password field.
4. **Leave with "Finish later" and come back.** Done. The sign-in page said I continue where I left off. That was true for email and password and for GitHub.
5. **Reset my password with only the keyboard.** Done: Tab to "Forgot password?", Enter, type the email, Enter, Tab to "Open the reset link", Enter, type the new password, Space and Enter on Show/Hide, Enter to save. The old password then failed and the new one worked.
6. **Sign out and check that I am signed out.** Done. "You are signed out." showed up. Browser Back did not show my profile again.

## 1. Works

Create your account (sign-up)
- Picking Nonprofit or Volunteer developer by click, tap, Space, and the arrow keys. Picking Volunteer shows the GitHub note and a "Continue with GitHub" button.
- "Create account" with nothing filled in: it asks me to pick a role and to enter an email and a password.
- A short password: "Use at least 8 characters. It has 5." The hint counts my characters, which is nice.
- Show/Hide password by click, tap, Enter and Space. The label changes to Hide and back.
- Enter in the password field sends the form.
- "Continue with GitHub" (volunteer) goes to "Review and finish" with my GitHub profile filled in.
- "Continue with Google" (volunteer) goes to "Link your GitHub account".
- The "Sign in" link (desktop text link, phone header link).

Check your email
- "Resend the email" changes to "Sent again" and says to check spam.
- "Use a different email" goes back to the form with my details kept.
- The in-page Back button and browser Back return to the form. Browser Forward returns to "Check your email".
- "Open the confirmation link" goes to the finish step and shows "Email confirmed".
- The same page from its own address (Dana's nonprofit sample) works the same way at phone size.

Finish as a volunteer (link GitHub)
- The box above "Link GitHub" explains what is read and that the link is permanent.
- "Link GitHub" shows @samrivera with languages, repositories and contributions.
- "Finish sign-up" without the tick: "Agree to the Terms and the Platform Promise to finish."
- "Read the Terms and Platform Promise" opens and closes with click, tap and Enter. It has a clear focus ring.
- The agreement checkbox, by click, tap, label click and Space.
- "Finish sign-up" goes to "Your volunteer profile".
- "Finish later" goes to sign-in with a "continue where you left off" message. Coming back by email and password or by GitHub puts me on the right step.
- Browser Back from the finish step after confirming stays on the finish step. It does not send me back into the email step.

Finish as a nonprofit (tried for completeness, phone)
- Empty "Finish sign-up" marks every missing field and both checkboxes with a clear message.
- Filling the organisation and role fields, opening the full terms, ticking both boxes, and finishing go to "Your account is ready".

Sign in
- "Sign in with GitHub" and "Sign in with Google" go to my profile.
- A malformed email shows an error. A wrong password shows an error and empties the field.
- Email and password with Enter or the button.
- Show/Hide password.
- "Forgot password?", "Create an account", and moving between these pages with the in-page buttons, browser Back and browser Forward.

Reset password (keyboard only)
- Empty email and malformed email show errors next to the field, and the focus stays in the field.
- "Send reset link", "Send another reset link" (changes to "Sent again"), "Back to sign in", the in-page Back button.
- "Open the reset link", a too-short new password ("It has 3."), Show/Hide by Space and Enter, and "Save new password".
- After saving: sign-in with my email filled in and "Password changed. Enter your new password below." The old password is refused and the new one works.

Sign out
- "Sign out" shows "You are signed out." on the sign-in page, at both sizes.
- Browser Back after signing out does not show my profile.

## 2. Does not work

1. **Create your account, desktop and phone: browser Back right after "Continue with GitHub" leaves ai4good.** Steps: open the sign-up address, pick Volunteer developer, press "Continue with GitHub", then press browser Back. I land on a blank page (the page before ai4good), not on "Create your account". In the email path, Back keeps me inside the site. I expected to get back to the form to change my mind.
2. **Create your account, desktop and phone: the same with "Continue with Google".** Steps: pick Volunteer developer, press "Continue with Google", press browser Back. Again I land on a blank page outside the site.
3. **Check your email, desktop: the old confirmation link still works after "Use a different email".** Steps: sign up as a volunteer with a typo, sam.rivera@gmial.com. On "Check your email", press "Use a different email", correct the address to sam.rivera@gmail.com, but do not send yet. The "Design preview only" box is still on the sign-up page. Press "Open the confirmation link". It confirms **sam.rivera@gmial.com**, the mistyped address, and continues sign-up with it. I expected the old link to stop working once I said the address was wrong.

## 3. Usability hints

- **Tell me everything about the GitHub link before I commit.** On "Create your account", the volunteer note only says the link is permanent and that you read my public profile. The full list (handle, top languages, repository count, contributions, "You cannot unlink GitHub") is shown only after I confirm my email. Put that list, or a "What does linking GitHub mean?" toggle, on the sign-up page next to "Continue with GitHub".
- **Ask once before a permanent link.** "Continue with GitHub" on sign-up, "Sign in with GitHub" on sign-in, and "Link GitHub" each link my account for good with one press. A short confirm step ("Link @samrivera to this account for good?") would make me trust it more.
- **The focus ring on the Nonprofit / Volunteer developer cards is very faint.** With the keyboard I could hardly see which card had focus. Only the circle border gets slightly darker. Other controls (the terms toggle, for example) have a clear black ring.
- **The sign-in tab order puts "Forgot password?" between Email and Password.** From the email field, Tab lands on the link, so I press Tab twice to reach my password. Place the link after the password field in the tab order.
- **Errors look different on each page.** On sign-in, a malformed email gives a red banner above the form, the field is not outlined, and focus stays on the button. On sign-up and reset, the error is under the field and the field is marked. The inline style is easier.
- **Focus jumps to the top of the page** after "Resend the email", "Send another reset link", "Link GitHub" and "Sign out". The next Tab still continues in the right place, but I lost the visible focus each time.
- **"Use a different email" puts focus on the heading, not on the email field,** and keeps the old address and the preview inbox on the form. Put the cursor in the email field, select its text, and hide the old preview mail.
- **After "Finish later", the sign-in page changes its layout.** The email form comes first and the Google and GitHub buttons move below "or". I had to look for the GitHub button. My email was not filled in the first time, but it was the second time.
- **The "Choose a new password" page has no way out.** It has no Back or Cancel, only Save.
- **"Sign out" takes about a second** before the sign-in page appears, with no sign that anything is happening.
- **After "Finish sign-up", browser Back can leave the site** (seen when I started from the volunteer finish address). That is acceptable after sign-up, but a short "You are signed in" page would be friendlier than a blank page.

3 interactions do not work.
