# Review by Dana Okonkwo (Harbor Community Kitchen)

I tested all six pages on my phone (390 × 844, tapping with touch) and on a desktop screen (1280 × 900, clicking and using the keyboard). I went through signing up for Harbor Community Kitchen with my email and password, trying Google sign-up and stopping halfway to finish later, signing in with a wrong password and then the right one, resetting a forgotten password and checking the old one stopped working, signing out, finding out who can see the kitchen's private information, and testing every button, link, field, checkbox, password toggle, Back button, and browser Back across all six pages.

## 1. Works

### Create your account (`sign-up`)
- Tapping and clicking **Nonprofit** selects it cleanly, shows the box explaining who sees our organisation's information, and adds the helpful hint under Email to use my own work email.
- Tapping and clicking **Volunteer developer** selects it cleanly, switches the info box to explain the permanent GitHub link, and reveals the **Continue with GitHub** button.
- Using the keyboard (**Tab**, **Space**, **ArrowDown**, **ArrowUp**) moves through the role options and form fields in a sensible order.
- Clicking **Create account** or **Continue with Google** before picking Nonprofit or Volunteer developer stops me and clearly tells me to choose one first.
- Leaving Email or Password blank, typing an invalid email, or typing fewer than 8 characters shows clear red messages right under each box (even telling me how many characters I typed so far).
- The **Show** / **Hide** button inside the Password box reveals and hides what I typed when tapped, clicked, or activated with **Enter** or **Space**, without accidentally submitting the form.
- Typing my email and password and tapping **Create account** (or pressing **Enter**) creates the pending account and takes me to **Check your email** (showing the right next-step message for both nonprofits and volunteers).
- **Continue with Google** (as Nonprofit) skips the email confirmation step and takes me straight to **Set up your organisation** as `dana@harborkitchen.org`. As a Volunteer developer, **Continue with Google** goes to **Link your GitHub account**, and **Continue with GitHub** goes to **Review and finish** with `@samrivera` already linked.
- The **Sign in** link (top right on phone, inline on desktop) takes me to **Sign in**, and both the **Back** button and browser Back bring me back to **Create your account**.
- Trying to sign up again with an email that already has an account moves to **Check your email** without revealing whether the address is registered (and sends no duplicate link).

### Check your email (`check`)
- Tapping **Resend the email** sends another link, disables the button as **Sent again**, shows a green note to check my spam folder, and re-enables **Resend the email** after one minute.
- Tapping **Use a different email** returns me to **Create your account** with my role and email already filled in (and a **Back** button to return to **Check your email**); entering a new email and password sends the confirmation link to the new address. Opening the earlier confirmation link before submitting a new email still works as intended.
- When I arrive here from **Create your account**, both the top-left **Back** button and browser Back return me to **Create your account** with my email and password still filled in.
- Opening the confirmation link (in the preview box) confirms my email and moves me to **Set up your organisation** (or **Link your GitHub account** for volunteers). Browser Back does not send me back to the earlier step once the account is confirmed, which matches the intended behaviour.

### Set up your organisation (`finish-ngo`)
- All three text boxes (**Organisation name**, **Your full name**, **Your role at the organisation**) work on phone and desktop, and **Your full name** is pre-filled when already known.
- Typing `Harbor Community Kitchen` into **Organisation name** updates both checkboxes live so they specifically name **Harbor Community Kitchen** instead of "your organisation" (and clearing the box switches them back).
- Tapping, clicking, or pressing **Enter** / **Space** on **Read the full Terms and Platform Promise** opens and closes all five points cleanly, including point 4 confirming that our private data is visible only to me, our assigned volunteer, and the ai4good team.
- Both agreement checkboxes toggle smoothly whether I tap the square itself, tap the text card, or press **Space** on the keyboard.
- Tapping **Finish sign-up** (or pressing **Enter** in a field) with anything missing highlights each missing field or unchecked box with a clear message.
- Filling everything in, ticking both boxes, and tapping **Finish sign-up** finishes creating the account and lands on **Your account is ready**, showing my name, role, organisation, and **Sign out** (and browser Back stays on the signed-in screen).
- Tapping **Finish later** signs me out and takes me to **Sign in** with a green message telling me how to pick up where I left off (matching Google sign-up or email+password sign-up, and even putting the email+password form on top when I signed up with email). Browser Back does not jump back into the setup page. When I sign back in later, it returns me straight to **Set up your organisation** with what I had already typed (such as `Harbor Community Kitchen`) still filled in, and I can finish cleanly.

### Link your GitHub account (`finish-volunteer`)
- Opening and closing **Read the Terms and Platform Promise** works on tap, click, and keyboard, and shows the volunteer terms.
- The Terms checkbox toggles properly on tap, click, and **Space**, and works whether I tick it before or after tapping **Link GitHub**.
- Tapping **Link GitHub** links `@samrivera`, shows the public GitHub summary (languages, repositories, contributions), updates the heading to **Review and finish**, and reveals **Finish sign-up**.
- Tapping **Finish sign-up** without ticking the Terms checkbox shows a clear red reminder; ticking it and tapping **Finish sign-up** completes sign-up and opens **Your volunteer profile**.
- Tapping **Finish later** takes me to **Sign in** with a confirmation banner; signing back in with email and password brings me back to **Link your GitHub account** (or **Review and finish** if GitHub was already linked), and signing back in with GitHub links it and brings me to **Review and finish**.

### Sign in (`sign-in`)
- Trying to sign in with blank fields or a missing password shows **Enter your email and password.**
- Signing in with a wrong password (or an unknown email) shows **That email and password do not match. Try again, or reset your password.**, clears the password box, and keeps my email address so I do not have to retype it.
- Trying to sign in with an email I have not confirmed yet tells me to confirm my email first and gives me a **Send the confirmation link again** button that immediately resends the link and opens **Check your email**.
- Signing in with `dana@harborkitchen.org` and `Harbor-2026` (via the **Sign in** button or pressing **Enter**) opens **Your projects**, and signing in as `sam.rivera@gmail.com` / `Rivera-2026` opens **Your volunteer profile**.
- **Sign in with Google** signs straight into Dana's nonprofit account, and **Sign in with GitHub** signs straight into Sam's volunteer account.
- **Show** / **Hide** password works cleanly on tap, click, and keyboard.
- **Forgot password?** opens **Reset your password**, carries over the email I had already typed, and lets me return via either the top-left **Back** button or browser Back.
- **Create an account** opens **Create your account**, and both the top-left **Back** button and browser Back return to **Sign in**.
- **Sign out** (from both **Your account is ready** and **Your projects**) signs me out, lands on **Sign in** with **You are signed out.**, and pressing browser Back does not let me back into the signed-in screen.

### Reset your password (`forgot`)
- Submitting an empty or invalid email shows clear inline errors.
- Submitting an unknown email goes to **Check your email** with neutral wording ("If an account uses…") so it does not give away who has an account.
- Submitting `dana@harborkitchen.org` (via **Send reset link** or **Enter**) goes to **Check your email**, even if the account was originally created with Google, so I am not locked out.
- On **Check your email** (reset), **Send another reset link** disables to **Sent again** and shows the green confirmation note; **Back to sign in** goes to **Sign in**; and both the top-left **Back** button and browser Back return to **Reset your password** with my email still filled in.
- Opening the reset link opens **Choose a new password** (browser Back stays on this screen as intended).
- Leaving **New password** blank or entering fewer than 8 characters shows clear errors; **Show** / **Hide** works cleanly.
- Saving a valid new password (via **Save new password** or **Enter**) takes me to **Sign in** with my email pre-filled and a green banner (**Password changed. Enter your new password below.**). Signing in with the new password works, signing out and trying the old password (`Harbor-2026`) is properly rejected, and browser Back does not reopen the used reset link.

## 2. Does not work

None — every interaction I tried on both phone (390 × 844) and desktop (1280 × 900) worked as expected.

## 3. Usability hints

- **Worrying contradiction and jargon in the charity authority checkbox (`Set up your organisation`):** Everywhere else on the site it says software is **free** and that **ai4good pays for AI** ("funds AI compute"), yet the first checkbox asks me to attest that I have authority **"to bind it, to fund non-refundable model-fuel purchases, and to accept services that carry no SLA."** As a charity director who has to answer to our board, seeing "fund non-refundable model-fuel purchases" really gave me pause — I do not know what "model-fuel" means, and it sounds like I am agreeing to pay non-refundable charges when the bullet right above says ai4good pays for AI. Words like **SLA**, **MIT**, **AI compute**, and **closed or confidential codebases** also feel technical. Putting that checkbox in the same plain English as the bullets above it — and clarifying whether the charity ever has to pay anything — would make me far more comfortable ticking it on behalf of Harbor Community Kitchen.
- **Finding out who sees our private information is much harder on a phone:** On a desktop screen, the green panel on the left clearly tells me on every page that *"Your organisation's private information is seen only by you, your volunteer and the ai4good team."* On my phone, that whole panel disappears. Before I tap **Nonprofit** on the sign-up page, nothing on the phone screen mentions privacy at all, and it is nowhere to be seen on Sign in, Check your email, or Reset password. Once I tap **Nonprofit** on Sign up it does appear, and it is also tucked inside point 4 of the collapsed **Read the full Terms and Platform Promise**. Putting a short privacy line in plain view on phone screens — especially before choosing a role — would reassure small charities right away.
- **No timer or wait-time note when resending a link:** After I tap **Resend the email** or **Send another reset link**, the button turns grey and says **Sent again**, and the green text says the email can take a minute to arrive, but it never tells me I have to wait a minute before I can press the button again. Showing something like *"You can resend again in 60 seconds"* would stop me from wondering whether the button broke.
- **Duplicate sign-up sounds like an email was sent when it was not:** If I forget I already registered `dana@harborkitchen.org` and try to sign up again, **Check your email** states *"We sent a confirmation link to dana@harborkitchen.org"*, even though in the real app no email is sent. By contrast, **Reset your password** carefully says *"If an account uses…"* Adding a small hint on **Check your email** such as *"No email after a few minutes? You may already have an account — try signing in"* (with a **Sign in** link) would keep non-technical users from waiting forever and thinking they are locked out.
- **No confirmation box on "Choose a new password" and no way out if opened by mistake:** Because I type on a small phone keyboard, having only a single **New password** box made me nervous about a typo locking me out (I had to remember to tap **Show** to double-check). Also, once I open a reset link, there is no **Cancel** or **Back to sign in** option if I suddenly remember my password or change my mind.
- **Helpful hint if someone tries email+password on a Google-only account:** When I signed up with Google, clicked **Finish later**, and later tried typing my email and password on **Sign in**, the error only said *"That email and password do not match. Try again, or reset your password."* Adding *"If you signed up with Google, use Sign in with Google"* would help people who forget which button they used.
- **"Use a different email" clears the password without warning:** Tapping **Use a different email** on **Check your email** sent me back to the full **Create your account** form with the password box empty, and did not mention that my earlier confirmation link still works if I change my mind. A short note explaining that I just need to re-enter a password (or tap **Back** to keep the first email) would make that smoother.
- **Long scroll to "Finish later" on phone, and a small layout shift on Sign in:** On **Set up your organisation** on my phone, opening the full Terms makes the page very tall, pushing **Finish later** far down; it would also be reassuring if the note at the top mentioned that anything I already typed will be saved when I come back (it did save `Harbor Community Kitchen`, which was a pleasant surprise!). Finally, on **Sign in**, the grey note about volunteers linking GitHub sits below **Sign in with GitHub** normally, but moves *above* it when coming from **Finish later** on an email account — keeping it in one consistent place would look tidier.

ALL WORKS
