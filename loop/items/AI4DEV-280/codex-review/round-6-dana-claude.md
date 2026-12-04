I got everything I came to do done, at phone size (390 x 844, touch) and at desktop size (1280 x 900). Nothing failed. My scripts and screenshots are in /tmp/claude-0/-home-user/65ea0594-e68a-5614-a5b6-693dc1564540/scratchpad/personas/r6-claude-dana (t1.js to t19.js, lib.js, and the .png files).

## 1. Works

**Create an account (sign-up page)**
- I pressed "Create account" with nothing filled in. It told me what was missing: choose nonprofit or volunteer, enter your email, choose a password.
- I typed a bad email (dana@harborkitchen) and a short password. I got "Enter an email like name@example.org" and "Use at least 8 characters. It has 5." Both are clear.
- Tapping the Nonprofit card selected it. A "Who sees your information" note then appeared: only me, my volunteer and the ai4good team see the kitchen's private information.
- With the keyboard, Space picked a card and the arrow keys moved between Nonprofit and Volunteer.
- "Show" showed my password and became "Hide". "Hide" hid it again. Space and Enter on that button worked the same way.
- "Create account" showed "Creating your account…" and turned off the other buttons. It then took me to "Check your email" for dana@harborkitchen.org. Pressing Enter in the password field did the same thing.
- "Continue with Google" without picking Nonprofit asked me to choose first. After I chose Nonprofit, it signed me in as dana@harborkitchen.org and took me to "Set up your organisation".
- The "Sign in" link at the top (and "Already have an account? Sign in" on desktop) took me to sign in.

**Check your email**
- "Back" took me to the sign-up page with my email and password still filled in.
- "Resend the email" was greyed out with a countdown at first. After a minute it worked and said "We sent another link… check your spam folder too", then started a new one-minute wait.
- "Use a different email" took me back to the form with my email filled in. I changed it to director@harborkitchen.org, and the new "Check your email" page showed the new address.
- Browser Back and Forward moved between the form and this page as expected.
- "Open the confirmation link" in the preview box confirmed my email and took me to "Set up your organisation". Browser Back did not take me back to the earlier step, which is what I was told to expect.
- Signing up again with an email that already has an account showed the normal "Check your email" page. The preview box said no link was sent.

**Set up your organisation (nonprofit)**
- "Finish sign-up" with empty boxes showed a message for each missing field and each unticked box.
- "Read the full Terms and Platform Promise" opened the five full terms. Tapping it again closed them.
- Tapping the text beside each checkbox ticked it, and tapping again unticked it. Space ticked it from the keyboard.
- When I typed "Harbor Community Kitchen", both agreement sentences changed from "your organisation" to my organisation's name. That made it clear what I was signing for.
- "Finish sign-up" showed "Your account is ready". It recorded Dana Okonkwo, Director, for Harbor Community Kitchen. Browser Back stayed on that page.
- "Finish later" after Google sign-up took me to sign in. The page said I could sign in with Google and continue where I left off.
- "Sign in with Google" brought me back to set-up with "Harbor Community Kitchen" still typed in. I finished from there.
- "Finish later" on the finish-ngo page, then signing in with email and password, also brought me back to set-up.

**Sign in**
- "Sign in" with empty boxes said "Enter your email and password."
- A wrong password said "That email and password do not match. Try again, or reset your password." It cleared the password box.
- The right password (by tapping the button or pressing Enter) took me to "Your projects", signed in as Dana Okonkwo · Harbor Community Kitchen.
- "Sign in with Google" signed me in as Dana.
- "Sign in with GitHub" signed in as Sam, as the preview box says it will.
- Tab went Email, Password, Show, "Forgot password?", Sign in, then "Create an account".
- "Show" and "Hide" worked, and so did "Forgot password?".
- "Create an account" took me to sign-up, and both "Back" and browser Back returned me to sign in.

**Reset a forgotten password**
- "Send reset link" with no email asked for one. With my email, it showed "Check your email" with a countdown before I could send another.
- On the "Check your email" page, "Back", "Back to sign in" and "Remembered it? Back to sign in" all went where they said.
- "Open the reset link" took me to "Choose a new password". Browser Back stayed there, as expected.
- Saving a 5-character password was refused. Saving my old password Harbor-2026 was refused with "Choose a password different from your current one."
- "Show" worked on the new password.
- After saving Kitchen-Tide-9, the sign-in page said "Password changed", with my email filled in. The old password was refused and the new one let me in.
- I also reset a password for an account I had made with Google, then signed in with that password. It took me to set-up. So I am not locked out if Google stops working.

**Sign out**
- "Sign out" took me to sign in with "You are signed out." Browser Back did not bring me back into the account.

**Who can see the kitchen's private information**
- Only me, my assigned volunteer and the ai4good team. I found this in three places:
  - the note under the Nonprofit card on the phone
  - the green panel on desktop
  - point 4 of the full terms

**Volunteer page** (I tried it so I had tested every page)
- "Link GitHub" linked @samrivera and showed the profile.
- "Finish sign-up" without the agreement box asked me to agree. With it ticked, it finished.
- "Finish later" took me to sign in.

## 2. Does not work

I found nothing that did nothing or did something wrong, on any page, at either size.

## 3. Usability hints

1. **The authority sentence is hard for a charity director to understand.** It says "to fund non-refundable model-fuel purchases, and to accept services that carry no SLA". I don't know what "model-fuel" or "SLA" mean, and this is the exact sentence that binds the kitchen. Please say it plainly, for example "pay for AI time, which we cannot refund" and "no guarantee of when or if work is delivered".
2. **The full terms are folded away above the "I have read and agree" box.** I could tick the box without ever opening them. On a phone the "Read the full Terms…" line looks like a heading, not like something I can tap. Opening it by default, or marking it as a button, would help.
3. **Who sees our information is not on the set-up page itself.** On the phone it shows only on the sign-up page after I tap Nonprofit, then disappears. On set-up I had to open the full terms to find it again. Please repeat that one line next to "What you agree to".
4. **The wrong-password message is confusing for a Google account.** I made my account with Google and then tried email and password. It said "do not match… reset your password". I would have liked "This account uses Google. Sign in with Google, or set a password."
5. **The reset page wording doesn't fit a Google account.** It says "Your old password stops working once you save", but a Google account never had a password.
6. **Sending a second reset link too soon is misleading.** If I go back and press "Send reset link" again within a minute, the page still says "we sent it a link". In fact the countdown shows I have to wait. "We already sent a link a moment ago" would be more honest.
7. **"Finish later" gives no warning.** I worried I would lose what I had typed. It kept the organisation name, but a short note like "We saved what you entered" would calm me.
8. **Two "Back" buttons in some places.** After "Back to sign in" or "Use a different email", the page has both a "Back" button and a "Sign in" link at the top. I wasn't sure which one to use.
9. **The text about GitHub on the sign-in page.** "Signing in with GitHub links it to your account for good" sits under the GitHub button. It made me nervous as a nonprofit that a wrong tap would change my account forever. It could say it is for volunteers only.

ALL WORKS