# Review of ai4good Auth Preview — Sam Rivera

I tested all six preview addresses in headless Chromium at desktop size (`1280 × 900`, mouse + keyboard) and phone size (`390 × 844`, touch). As a backend developer who relies heavily on the keyboard and is cautious about permanent GitHub OAuth links, I walked through my main volunteer flows first and then tried every button, link, input, radio, checkbox, disclosure, Show/Hide toggle, Back button, browser Back, and transition across pages.

---

## 1. Works

### Sign up (`?scenario=sign-up#auth/sign-up`) — desktop & phone
- **Finding out what linking GitHub means before committing**: Selecting **Volunteer developer** immediately reveals the callout explaining that GitHub is required, the link is permanent, and only my public profile is read and shown to nonprofits, alongside **Continue with GitHub**. Later on **Link your GitHub account**, the exact fields read are listed (handle, top languages, repository count, contributions; nothing private) and permanence is repeated before the **Link GitHub** button.
- **Role radio group (`Nonprofit` / `Volunteer developer`)**: Clicking or tapping either card (or using keyboard `Tab`, `Space`, `ArrowDown`/`ArrowUp`) selects the role, toggles the volunteer GitHub callout and **Continue with GitHub** button cleanly, and keeps any email/password already typed.
- **Validation on empty or bad inputs**: Submitting **Create account** or clicking **Continue with Google** with no role selected flags the radio group with an error and moves focus to it. Empty email, malformed email (`bad-email`), empty password, and passwords under 8 characters (`short12`) all show clear inline errors and move focus to the invalid field.
- **Show / Hide password toggle**: Clicking, tapping, or pressing `Enter`/`Space` while focused on **Show** switches the password field between hidden and plain text and updates the button between **Show** and **Hide** without accidentally submitting the form.
- **Email + password sign-up flow**: Submitting `sam.rivera@gmail.com` with an 8+ character password transitions cleanly through a disabled `Creating your account…` loading state to **Check your email**.
- **Duplicate / existing email sign-up**: Navigating to sign-up from `?scenario=sign-in#auth/sign-in` and submitting an existing email (`sam.rivera@gmail.com`) still shows **Check your email** (no account enumeration), while the preview box notes no confirmation link was sent.
- **Direct sign-up with GitHub**: Picking **Volunteer developer** and activating **Continue with GitHub** skips email confirmation and goes straight to **Review and finish** (`#auth/finish`) with `@samrivera` already linked and my public stats (`TypeScript, Python, SQL`, `23` public repos, `412` contributions) shown.
- **Continue with Google**: Selecting **Nonprofit** + **Continue with Google** goes to **Set up your organisation**; selecting **Volunteer developer** + **Continue with Google** goes to **Link your GitHub account** (`Signed in with Google as sam.rivera@gmail.com`).
- **Sign in link & browser Back**: Clicking **Sign in** (in the intro sentence on desktop, top-right header on phone) goes to `#auth/sign-in`; browser Back returns cleanly to `#auth/sign-up`.

### Check your email (`?scenario=check#auth/check-email` and from sign-up) — desktop & phone
- **Resend the email & 1-minute cooldown**: Clicking or tapping **Resend the email** sends another link, shows the status message, disables the button with a 60-second countdown, and re-enables it after 60 seconds so another resend works. The 1-minute cooldown is shared with **Send the confirmation link again** on the sign-in screen.
- **Use a different email & earlier link persistence**: Clicking or tapping **Use a different email** returns to `#auth/sign-up` with the previously chosen role and email pre-filled; submitting a new email updates the check-email screen and preview box, while opening the earlier confirmation link from the preview box still works.
- **In-page `Back` button & browser Back**: When arriving at **Check your email** from sign-up, the in-page **Back** button and browser Back both return to `#auth/sign-up`.
- **Open the confirmation link (preview box)**: Clicking, tapping, or pressing `Enter` on **Open the confirmation link** confirms the address and takes me to `#auth/finish`. Browser Back afterwards stays on `#auth/finish` as intended.

### Finish sign-up as volunteer (`?scenario=finish-volunteer#auth/finish`) — desktop & phone
- **Read the Terms and Platform Promise**: Clicking, tapping, or pressing `Enter`/`Space` on the `<summary>` expands and collapses all five terms cleanly.
- **Agreement checkbox**: Clicking the box or its label text, tapping on phone, or pressing `Space` toggles the checkbox. Checking it (or expanding the terms) before clicking **Link GitHub** preserves that state after GitHub links.
- **Link GitHub**: Clicking or tapping **Link GitHub** links `@samrivera`, shows the public profile summary card, and reveals the **Finish sign-up** button.
- **Finish sign-up validation & completion**: Submitting **Finish sign-up** with the checkbox unchecked shows an inline error and moves focus to the checkbox. Checking the box and submitting takes me to **Your volunteer profile** (`#auth/home`, `Sign-up complete`, `Sam Rivera · @samrivera (sam.rivera@gmail.com)`).
- **Finish later & resuming**: Clicking or tapping **Finish later** (both before and after linking GitHub, and after Google or GitHub sign-up) signs me out to `#auth/sign-in` with my email pre-filled and a tailored banner telling me how to continue (email & password, Google, or GitHub). Signing back in with email and password resumes **Link your GitHub account** (or **Review and finish** if GitHub was already linked); signing back in with **Sign in with GitHub** links GitHub and lands on **Review and finish**.

### Finish sign-up as nonprofit (`?scenario=finish-ngo#auth/finish`) — desktop & phone
- **Organisation fields & dynamic checkbox wording**: **Organisation name**, **Your full name** (pre-filled with `Dana Okonkwo`), and **Your role at the organisation** all accept input and reject empty or whitespace-only values (including if `Your full name` is cleared). Typing an organisation name updates both checkboxes dynamically (`For Harbor Kitchen: ...` and `... for Harbor Kitchen`).
- **Read the full Terms and Platform Promise & checkboxes**: The disclosure expands/collapses cleanly; both checkboxes toggle via click, tap, or keyboard `Space` and show individual errors if left unchecked.
- **Finish later & resuming**: Clicking **Finish later** goes to `#auth/sign-in`; signing back in as `dana@harborkitchen.org` / `Harbor-2026` resumes **Set up your organisation** and even keeps the typed organisation name intact.
- **Finish sign-up & Sign out**: Completing all fields and checkboxes reaches **Your account is ready** (`#auth/home`), and **Sign out** returns cleanly to `#auth/sign-in`.

### Sign in (`?scenario=sign-in#auth/sign-in`) — desktop & phone
- **Sign in with GitHub & Sign in with Google**: **Sign in with GitHub** signs in as Sam (`Your volunteer profile`); **Sign in with Google** signs in as Dana (`Your projects`).
- **Email + password sign-in & validation**: Empty submit prompts to enter email and password; malformed email (`not-an-email`) shows `Check the email address: Enter an email like name@example.org.` and focuses the email field; leading/trailing spaces around a valid email are trimmed cleanly; wrong password and unknown email both return the unified mismatch alert and focus the password field; valid credentials (`sam.rivera@gmail.com` / `Rivera-2026`) sign in to **Your volunteer profile** via click, tap, or pressing `Enter`.
- **Unconfirmed email handling**: Attempting to sign in with an unconfirmed account displays an alert with a working **Send the confirmation link again** button that resends the link, routes to **Check your email**, and activates the shared 60-second cooldown.
- **Show / Hide password toggle**: Works via click, tap, and keyboard without submitting the form.
- **Forgot password? & Create an account**: **Forgot password?** navigates to `#auth/forgot` and carries over any email already typed into Sign in. **Create an account** navigates to `#auth/sign-up`. Both support browser Back and the in-page **Back** button.
- **Sign out & verifying signed-out state**: Clicking or tapping **Sign out** on `#auth/home` returns to `#auth/sign-in` with a `You are signed out.` status banner. Pressing browser Back (and Forward) afterwards keeps me on `#auth/sign-in`—I am genuinely signed out.

### Reset a forgotten password (`?scenario=forgot#auth/forgot`) — desktop (keyboard-only) & phone
- **Keyboard-only full reset flow**: Starting from `#auth/forgot`, I was able to complete the entire reset using only `Tab`, typing, and `Enter`—typing `sam.rivera@gmail.com`, pressing `Enter` to send the link, tabbing to **Open the reset link** and pressing `Enter`, tabbing into **New password**, typing a new password, pressing `Enter` to save, and then signing in with the new password from the keyboard.
- **Email validation & unknown email privacy**: Empty and malformed (`bad@`) emails show inline errors and keep focus on the email input. Unknown emails (`unknown.person@example.com`) still transition to **Check your email**, with the preview box explaining no link was sent.
- **Back buttons & Back to sign in**: In-page **Back** (on `#auth/forgot-sent`, and on `#auth/forgot` when entered from Sign in), **Back to sign in**, and browser Back all navigate as expected.
- **Send another reset link & 1-minute cooldown**: Starts disabled with a 60-second countdown, re-enables after 60 seconds, resends when clicked, and restarts the cooldown.
- **Choose a new password (`#auth/reset`)**: Browser Back stays on `#auth/reset` as intended. **Show / Hide** works via click, tap, and keyboard. Passwords under 8 characters are rejected with an inline error. Saving a valid new password returns to `#auth/sign-in` with the email pre-filled, `Password changed. Enter your new password below.` shown, and keyboard focus placed directly in the **Password** field. Verified that the old password (`Rivera-2026`) is rejected and the new password signs in.
- **Layout & stability**: Zero console errors, zero uncaught page errors, and zero horizontal overflow on all six pages and their error states at both `1280 × 900` and `390 × 844`.

---

## 2. Does not work

None—every interaction I tried across all six pages at both desktop (`1280 × 900`) and phone (`390 × 844`) sizes worked as expected.

---

## 3. Usability hints

1. **Stronger keyboard focus ring on checkboxes and secondary buttons**: When I tabbed through **Link your GitHub account** (`?scenario=finish-volunteer#auth/finish`) on desktop, the agreement checkbox only showed a very faint 1px grey-blue ring that was hard to tell apart from its resting border (whereas `<summary>` got a crisp dark outline and text inputs got a clearer ring). A higher-contrast 2px focus ring with a slight offset on checkboxes, radio buttons, and text-style buttons (**Finish later**, **Use a different email**, **Forgot password?**, **Create an account**, **Sign in**) would make keyboard navigation much easier to follow at a glance.
2. **Show the exact public GitHub fields *before* `Continue with GitHub` on Sign up**: Selecting **Volunteer developer** on **Create your account** does tell me GitHub is required, permanent, and public-profile-only—which I appreciated—but the exact breakdown of what you read (*handle, top languages, repository count and contributions. Nothing private*) only shows up on the later **Link your GitHub account** page if I sign up with email or Google. Because I am wary of irreversible GitHub access, listing those exact fields (or adding an expandable "What we read from GitHub" line and confirming read-only public scope) right above **Continue with GitHub** would make me much more comfortable choosing direct GitHub sign-up on the first screen.
3. **Focus the Password field automatically after `Finish later` on email sign-ups**: After a password reset, landing on **Sign in** with my email pre-filled and focus already inside **Password** was great for keyboard speed. After clicking **Finish later** on an email+password sign-up, the email is also pre-filled on **Sign in**, but focus lands on the `Sign in` heading (`h1`) instead—moving focus straight into **Password** there too would save several Tabs when I come back to finish.
4. **Visual order vs. Tab order for `Forgot password?` on Sign in**: Visually, **Forgot password?** sits above the Password box (on the same row as the `Password` label), while in Tab order it comes *after* the Password input and **Show** button (`Email → Password → Show → Forgot password? → Sign in`). As a keyboard user I actually like tabbing straight from `Email` to `Password` without getting interrupted by `Forgot password?`, so I wouldn't put it between Email and Password—instead, placing **Forgot password?** visually right *below* the Password field would make the visual order and Tab order match.
5. **Reject all-whitespace passwords**: On **Create your account**, entering eight spaces (`        `) as a password passed validation and moved to **Check your email**. Keeping spaces allowed inside passphrases is good, but rejecting a password made *only* of whitespace would guard against accidental blank passwords.
6. **Exit option on `Choose a new password`**: I understand that once a reset link is opened, browser Back is intentionally blocked. Still, if I opened a reset link by mistake and decided not to change my password, having a subtle **Cancel** or **Back to sign in** button (the way **Finish later** provides an exit on `#auth/finish`) would feel less trapping.
7. **Clear stale confirmation preview after switching to GitHub sign-in**: If I start signing up with email as a volunteer, skip confirming the email, go to **Sign in**, and sign in with GitHub instead, I land on **Review and finish** with GitHub linked—yet the preview box still shows the old waiting confirmation link for my email (clicking it safely leaves me on **Review and finish**). Dismissing or updating that pending confirmation state once GitHub signs me in would keep things tidy.

ALL WORKS
