# Review by Dana Okonkwo (Harbor Community Kitchen)

I tested every screen on my phone (390 × 844, touch) and on a desktop computer (1280 × 900): creating our charity's account with email and with Google, stopping halfway and coming back, signing in with a wrong password and then the right one, resetting a forgotten password, signing out, finding out who can see the kitchen's private information, and trying every button, link, field, checkbox, Show/Hide toggle, Back button, browser Back, and keyboard shortcut across all six preview pages.

---

## 1. Works

### Creating an account (`/?scenario=sign-up#auth/sign-up`)
- **Choosing Nonprofit or Volunteer developer**: Tapping or clicking anywhere on either box selects it cleanly, and keyboard navigation (`Tab`, `Space`, and arrow keys) moves between them. Picking **Nonprofit** reveals the privacy note about who sees our information and suggests using a work email; picking **Volunteer developer** reveals the GitHub notice and the **Continue with GitHub** button.
- **Role reminder before continuing**: Tapping **Continue with Google** or **Create account** before choosing Nonprofit or Volunteer developer shows a clear message (*"Choose nonprofit or volunteer developer to continue."*).
- **Email and password checks**: Leaving fields blank, typing an incomplete address (shows *"Enter an email like name@example.org."*), or typing fewer than 8 characters (shows *"Use at least 8 characters. It has 7."*) stops submission with clear inline messages.
- **Show / Hide password**: Tapping, clicking, or pressing `Space` or `Enter` on **Show** reveals the password so I can check for typos and switches the button to **Hide** without accidentally submitting the form; tapping **Hide** masks it again.
- **Creating an account with email**: Pressing **Create account** or hitting `Enter` in the Email or Password box creates the account and takes me to **Check your email**. Trying to sign up again with an email that already has an account also shows **Check your email** (and the preview box explains no email was sent), as intended.
- **Continue with Google / Continue with GitHub**: As a Nonprofit, **Continue with Google** brings me straight to **Set up your organisation** with `dana@harborkitchen.org` confirmed and my full name (`Dana Okonkwo`) already filled in. As a Volunteer developer, **Continue with Google** goes to **Link your GitHub account**, and **Continue with GitHub** links `@samrivera` and goes straight to **Review and finish**.
- **Sign in link & browser Back**: The **Sign in** link (top right on phone, inline on desktop) opens the Sign in page, and browser Back returns to Create your account.

### Checking your email (`/?scenario=check#auth/check-email`)
- **Opening the confirmation link**: Tapping **Open the confirmation link** in the preview box confirms `dana@harborkitchen.org` and moves straight into **Set up your organisation**. After opening it, browser Back stays on the setup screen as intended.
- **Resend the email & 60-second timer**: Tapping **Resend the email** sends a new link, displays a confirmation note (*"We sent another link. It can take a minute to arrive; check your spam folder too."*), disables the button with a live countdown from 60 seconds, and re-enables it after a minute so it can be tapped again.
- **Use a different email**: Opens Create your account with my role and email prefilled plus a **Back** button that returns to Check your email. Entering a new email (`director@harborkitchen.org`) sends a new confirmation link to that address. Even after tapping **Use a different email**, the earlier confirmation link still works if I open it, as intended.
- **Back button (when reached from sign-up)**: Returns to Create your account with my email address still filled in.

### Setting up the organisation (`/?scenario=finish-ngo#auth/finish`)
- **Organisation, name, and role fields**: Empty or spaces-only entries are caught on **Finish sign-up** (or when pressing `Enter` inside a field), and each error clears as soon as I type. Typing **Harbor Community Kitchen** updates both agreement boxes below so I can see our charity's exact name in what I am agreeing to.
- **Safety reset if the organisation name changes**: If I tick the agreement boxes and then change the organisation name, both boxes untick themselves and a notice explains *"You changed the organisation name, so tick both boxes again for..."* so I never accidentally agree under the wrong name.
- **Reading the full Terms and Platform Promise**: Tapping, clicking, or pressing `Enter` / `Space` on **Read the full Terms and Platform Promise** expands all five numbered points cleanly without clearing what I typed or submitting the form, and tapping again collapses it. Point 4 clearly states who can see our private data (*"visible only to you, your assigned volunteer, and the ai4good team"*).
- **Both agreement checkboxes**: Each box can be checked or unchecked by tapping the square, tapping anywhere on the card text, or pressing `Space`. Both boxes are required before **Finish sign-up** goes through.
- **Finishing sign-up**: Takes me to **Your account is ready**, confirming my name (`Dana Okonkwo`), role (`Director`), charity name (`Harbor Community Kitchen`), and that the authority statement was recorded. Creating a second account with the same charity name also goes through as intended.
- **Finish later & coming back**: Tapping **Finish later** signs me out safely to **Sign in** with a reassuring green banner telling me my email is confirmed and reminding me whether to sign in with Google or with email and password to pick up where I left off. When I sign back in, I land right back on **Set up your organisation** — and even the organisation name and role I had already typed are still waiting for me.

### Finishing sign-up as a volunteer (`/?scenario=finish-volunteer#auth/finish`)
- **Link GitHub**: Tapping **Link GitHub** links `@samrivera`, shows the public GitHub summary (top languages, public repositories, contributions, and the permanent-link note), updates the page to **Review and finish**, and reveals **Finish sign-up**. If I tick the Terms box before linking GitHub, it stays ticked afterward.
- **Read the Terms and Platform Promise & Terms checkbox**: Expands and collapses cleanly; the Terms checkbox can be toggled by tap, click, or `Space`, and is required before **Finish sign-up** completes and opens **Your volunteer profile**.
- **Finish later**: Returns to **Sign in**. Signing back in with Sam's email and password (`sam.rivera@gmail.com` / `Rivera-2026`) returns to **Link your GitHub account**; signing back in with **Sign in with GitHub** links GitHub and takes me straight to **Review and finish**.

### Signing in & signing out (`/?scenario=sign-in#auth/sign-in` and signed-in home)
- **Wrong password, unknown email, and missing fields**: Submitting blank or half-filled email/password asks me to *"Enter your email and password."* Submitting a wrong password (`WrongPass123`) or unknown email shows a neutral message (*"That email and password do not match. Try again, or reset your password."*), keeps my email filled in, clears the wrong password, and puts the cursor back in the Password box so I can try again immediately.
- **Correct email and password**: Works with `dana@harborkitchen.org` / `Harbor-2026` (even with capital letters or accidental spaces around the email) and `sam.rivera@gmail.com` / `Rivera-2026`, via **Sign in** or pressing `Enter`.
- **Trying to sign in before confirming email**: Shows a clear notice (*"Confirm your email before you sign in. Open the link we sent to dana@harborkitchen.org."*) with a working **Send the confirmation link again** button that respects the 60-second cooldown and takes me to Check your email.
- **Sign in with Google & Sign in with GitHub**: Signs in Dana to **Your projects** and Sam to **Your volunteer profile** (and also lets an account created with email sign in with Google for the same email).
- **Show / Hide & Tab order**: **Show** / **Hide** works cleanly; pressing `Tab` moves in the intended order: Email → Password → Show → Forgot password? → Sign in → Create an account.
- **Links & Back navigation**: **Forgot password?** opens the reset page and carries over the email I already typed; **Create an account** opens Sign up; browser Back and the **Back** button (when coming from sign-up) return cleanly.
- **Sign out**: Tapping **Sign out** from **Your account is ready**, **Your projects**, or **Your volunteer profile** signs me out to **Sign in**, and pressing browser Back does not let anyone step back into the signed-in page.

### Resetting a forgotten password (`/?scenario=forgot#auth/forgot`)
- **Email checks & sending the reset link**: Rejects blank or malformed emails with clear messages; accepts a valid email via **Send reset link** or `Enter` and moves to **Check your email**. Unknown emails show the same neutral Check your email screen so no one can probe which emails have accounts. Even if I originally signed up with Google, requesting a reset link lets me set a backup password and sign back in without getting locked out.
- **Back & Back to sign in**: **Back to sign in** (on both the request page and the Check your email page) returns to **Sign in**. The top **Back** button on Check your email returns to the request page with my email kept, and submitting again within a minute respects the existing 60-second timer instead of resetting it.
- **Choosing a new password**: Opening the reset link from the preview box takes me to **Choose a new password** (where browser Back stays put as intended). It blocks blank or under-8-character passwords, supports **Show** / **Hide**, and saves on **Save new password** or `Enter`.
- **Confirming the change**: Redirects to **Sign in** with `dana@harborkitchen.org` prefilled and a green banner (*"Password changed. Enter your new password below."*). The old password (`Harbor-2026`) is refused, and the new password signs me straight in.

---

## 2. Does not work

None — every interaction across all six pages worked as expected on both phone (390 × 844) and desktop (1280 × 900).

---

## 3. Usability hints

1. **The charity authority checkbox uses alarming financial and technical wording ("fund non-refundable model-fuel purchases", "no SLA")**:
   - *What felt unclear:* Right above the checkboxes, the summary promises *"ai4good connects you with volunteers and pays for AI"* and the sign-up page says *"free software"*. Then the first checkbox asks me to attest that I have authority *"to bind it, to fund non-refundable model-fuel purchases, and to accept services that carry no SLA."* As a non-technical charity director, I don't know what "model-fuel" or "SLA" mean, and seeing "non-refundable purchases" made me pause and worry I was signing our kitchen up to spend money our board hasn't approved. In the expanded Terms, *"AI compute"*, *"MIT-licensed"*, *"repository"*, and *"codebases"* are also quite technical.
   - *What would help:* Explain in one plain sentence whether a nonprofit ever has to buy "model-fuel" (for example, if optional extra AI usage is ever paid for later) and spell out *"no SLA"* in plain English — the Terms already say *"no warranty and no delivery guarantee"*, which I understood immediately.

2. **Who can see the kitchen's private information is much harder to find on a phone than on desktop**:
   - *What was hard to find:* On a desktop screen, the dark green panel on the left tells me immediately on every page: *"Your organisation's private information is seen only by you, your volunteer and the ai4good team."* On my phone, that green panel disappears. On **Create your account**, the privacy note only appears *after* I tap **Nonprofit**; on **Sign in**, **Check your email**, and **Set up your organisation**, it is nowhere visible unless I expand **Read the full Terms and Platform Promise** and read down to point 4.
   - *What would help:* Show that one-line privacy reassurance near the top of the phone sign-up screen before I have to choose a role, and include it in the visible **"What you agree to"** bullet list on **Set up your organisation** so phone users don't have to hunt for it.

3. **Worry about getting locked out because the account cannot be shared**:
   - *What felt unclear:* **Set up your organisation** strongly stresses *"One account per organisation, and it is yours... Do not share your sign-in with colleagues."* For a small charity, my first thought is: what happens to our project if I lose my work email, go on leave, or hand the director role to someone else next year?
   - *What would help:* Add a short reassuring line right underneath explaining how a charity can transfer or recover its account through the ai4good team if the named person changes.

4. **Trying to sign up again with an existing email could leave someone waiting for an email that never comes**:
   - *What felt unclear:* I understand why **Check your email** looks the same when an email already has an account, so strangers cannot check who uses the site. In real life (without the design preview box), if I forgot I already made an account months ago, I might sit checking my inbox and spam folder waiting for a link that isn't coming.
   - *What would help:* Add a gentle hint on **Check your email** such as *"No email after a few minutes? You may already have an account — try signing in or resetting your password."* (with a small link to **Sign in**).

5. **"Finish later" is far down the page on a phone**:
   - *What was slow to reach:* On **Set up your organisation**, once I open the full Terms to read them carefully on my phone, the page becomes quite tall and **Finish later** sits all the way at the very bottom. Since there is no Back button on that screen, a charity director who wants to pause and check with their board before ticking the legal boxes has to scroll all the way past the checkboxes and **Finish sign-up** to find the way out.
   - *What would help:* Keep **Finish later** at the bottom, or also place a small **Finish later** link in the top header bar on phone (where **Sign in** sits on the sign-up screen).

6. **Brief unlabelled pause when tapping "Finish later" and "Sign out"**:
   - *What felt slow/unclear:* Primary buttons clearly show *"Creating your account…"*, *"Signing in…"*, *"Finishing…"*, and *"Saving…"*, so I know right away my tap worked. When I tap **Finish later** or **Sign out**, the buttons dim for a moment without changing their label, which briefly made me wonder on my phone whether the tap had gone through.
   - *What would help:* Change the label to *"Signing out…"* during that short pause so it feels just as responsive as the other buttons.

7. **Small layout mix-up under Google/GitHub after tapping "Finish later"**:
   - *What was slightly confusing:* On the regular **Sign in** screen, the note *"For volunteers who have not linked GitHub yet, signing in with GitHub links it to your account for good."* sits underneath **Sign in with GitHub**. After tapping **Finish later** from **Set up your organisation** (email sign-up), the email fields move to the top and that volunteer note appears *above* **Sign in with GitHub** (right under **Sign in with Google**), which briefly looked like a note about Google.
   - *What would help:* Keep that helper note consistently below **Sign in with GitHub** in both layouts.

8. **A small nudge to check passwords on a phone keyboard**:
   - *What would help:* Having a single password field (without a second "confirm password" box) is fast, and the **Show** button worked great when I remembered to tap it. Adding a tiny hint like *"Use Show to double-check your password"* on **Create your account** and **Choose a new password** would help phone users avoid locking themselves out with a typo.

ALL WORKS
