Usability review of the ai4good sign-in screens, played as Dana Okonkwo, director of Harbor Community Kitchen. I tested each address at phone size (390 x 844, touch) and at desktop size (1280 x 900). The scripts and screenshots are in /tmp/claude-0/-home-user/65ea0594-e68a-5614-a5b6-693dc1564540/scratchpad/personas/r5-claude-dana (screenshots in its `shots/` folder).

## Works
- **Create your account, both sizes:** I tapped "Create account" with nothing filled in. I got three clear messages: choose nonprofit or volunteer, enter your email, choose a password.
- **Password length:** a short password gave "Use at least 8 characters. It has 5." That tells me exactly what is wrong.
- **Nonprofit choice:** picking "Nonprofit" showed "Who sees your information". It says the kitchen's private information is seen only by me, our volunteer and the ai4good team. That answered my sixth question straight away.
- **Volunteer choice:** picking "Volunteer developer" showed the GitHub warning and a "Continue with GitHub" button. Picking "Nonprofit" again hid them.
- **Keyboard on the role choice:** Space picks a role, and the arrow keys move between "Nonprofit" and "Volunteer developer".
- **Show and Hide:** "Show" reveals my password and "Hide" hides it again, on sign-up, sign-in and "Choose a new password".
- **Creating the account:** "Create account" (by tap, or Enter in the password box) shows "Creating your account…" and then "Check your email" with my address on it.
- **Check your email:**
  - "Resend the email" is greyed out and shows a countdown. After a minute it worked again and said "We sent another link… check your spam folder too."
  - The header "Back" button and browser Back both took me to "Create your account", with my email still filled in.
  - "Use a different email" took me back to sign-up with my email ready to change.
  - I changed to director@harborkitchen.org and created the account. The new link confirmed that address.
- **Confirmation link:** "Open the confirmation link" said "Email confirmed" and opened "Set up your organisation". Browser Back stayed there, as intended.
- **Set up your organisation:**
  - My full name was already filled in.
  - "Finish sign-up" with empty fields marked every missing item in red and gave a clear message for each.
  - "Read the full Terms and Platform Promise" opens the five terms and closes again on a second tap.
  - Once I typed the kitchen's name, both tick boxes said "For Harbor Community Kitchen" instead of "your organisation". That was reassuring.
  - Both tick boxes work by tapping the box, tapping the words, or pressing Space. Tapping again unticks them.
  - "Finish sign-up" gave "Your account is ready", and its record shows that I agreed for the kitchen as Director.
- **Google:**
  - "Continue with Google" with no role picked asked me to choose one first.
  - With "Nonprofit" picked, it signed me in as dana@harborkitchen.org and went to "Set up your organisation". Browser Back stayed there.
  - "Finish later" took me to "Sign in" with the message "Your email is confirmed… sign in with Google and you continue where you left off."
  - "Sign in with Google" brought me back to the same step. The organisation name I had typed was still there, and I finished.
- **Finish later with email and password:** I signed in with my password and came back to the setup step. My name and the tick I had given were kept.
- **Sign in:**
  - Empty "Sign in" said "Enter your email and password."
  - A wrong password said "That email and password do not match. Try again, or reset your password." The page kept my email.
  - The right password, by button or by Enter, took me to "Your projects". Browser Back did not sign me out.
  - Tab goes Email, Password, Show, "Forgot password?", Sign in, then "Create an account".
- **Moving between pages:** "Sign in" in the header, "Create an account", "Forgot password?", "Back to sign in" and the header "Back" buttons all went where I expected.
- **Reset your password:**
  - An empty email gave "Enter your email address."
  - "Send reset link" (button or Enter) showed "Check your email" with the address I typed. I could spot my own typo (".og") there.
  - "Send another reset link" waited one minute and then worked.
  - "Open the reset link" opened "Choose a new password".
  - Empty gave "Choose a password". Reusing my old one gave "Choose a password different from your current one".
  - "Save new password" took me to "Sign in" with my email filled in and the message "Password changed".
  - The old password Harbor-2026 was refused and the new one let me in.
- **Signing up again with an email that already has an account:** it showed "Check your email" like a normal sign-up, and the preview box said no link was sent (intended).
- **Sign out:** shows "You are signed out." Browser Back after that stayed on the sign-in page.
- **Volunteer page (tried for completeness):**
  - "Link GitHub" showed Sam's public GitHub details.
  - "Finish sign-up" without the tick asked me to agree.
  - With the tick, it opened "Your volunteer profile".
  - "Finish later" followed by "Sign in with GitHub" came back to the review step.
  - Sam's email and password sign-in worked.
- **Desktop size:** everything above behaved the same. The green left panel repeats who sees the private information.

## Does not work
1. **Home page, phone size (the same happened at desktop size):**
   - Steps: open the sign-in address, tap "Create an account", pick Nonprofit, and enter dana@harborkitchen.org with any password. Tap "Create account", then the header "Back", then "Continue with Google".
   - I land on "Your projects", already signed in as Dana. But the grey preview box from the step before is still showing. It says "This email already has an account… no confirmation link was sent… Sign in or reset the password instead."
   - I am already signed in, so this note confused me. It made me think something had gone wrong with my account.

## Usability hints
- **What I agree to on behalf of the charity is hard to understand:**
  - "To fund non-refundable model-fuel purchases" and "services that carry no SLA" mean nothing to me.
  - I cannot tell what I would be paying for, how much, or when. I would not tick a box that says "non-refundable" without knowing that.
  - Plain words (what "model fuel" is, that "SLA" means no promise of uptime or support) and a line on what this costs would help.
- **The full Terms are hidden behind a small "Read the full Terms and Platform Promise" link.** Nowhere does it say what the "Platform Promise" is. A view I can save or print for my board would help.
- **"One account per organisation… Do not share your sign-in with colleagues" worries me.**
  - What happens if I leave, or if I am ill? Nothing says how a second person at the kitchen gets access, or how the account is handed over.
  - A line on that would reduce my fear of being locked out.
- **My Google account and the password box:** after I signed up with Google, I tried my password on the sign-in page. All I got was "That email and password do not match". Saying "This account uses Google, use Sign in with Google" would stop me thinking I was locked out.
- **"Choose a new password" has only one box.** On a phone I could easily mistype. "Show" helps, but a second "type it again" box, or showing the password by default on phones, would make me feel safer.
- **Who sees the private information is easy to find while signing up:** it appears after picking Nonprofit, in the desktop side panel, and in term 4. But after I sign in, "Your projects" and the "Account ready" page say nothing about it. I had to go back to the sign-up page to check again. A short line or link there would help.
- **The sign-in page changes its order:**
  - Normally Google and GitHub come first.
  - After "Finish later" from an email sign-up, the email form comes first and Google is lower down.
  - Keeping one order would make it easier to find my way.
- **"Forgot password?" does not carry over the email I had typed on the sign-in page,** so on a phone I have to type it again.
- **After the one-minute wait, the "You can send another link in…" line just disappears.** A word like "You can send another link now" would tell me the button works again.
- **Volunteer page (not my path):** after "Link GitHub", browser Back took me out of the site to an empty page, not to the earlier step. A phone user might think the app closed.
- **Creating the account again with the same email within the minute:** it says "We sent a confirmation link" again, but the countdown carries on and no new link appears. Saying "We already sent a link a moment ago" would be more honest.

1 interaction does not work.