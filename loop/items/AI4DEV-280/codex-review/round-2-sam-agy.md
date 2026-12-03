# Review by Sam Rivera (volunteer backend developer)

I went through all six preview scenarios at both desktop size (1280 x 900, keyboard-first with mouse checks) and phone size (390 x 844, touch). Here is what I found.

## 1. Works

- **Create your account (`/?scenario=sign-up#auth/sign-up`, desktop & phone):**
  - Selecting **Volunteer developer** (click, tap, or keyboard `Tab` + `Space` / arrow keys when starting from the keyboard) reveals the notice that GitHub is required and permanent, and shows **Continue with GitHub** above **Continue with Google**.
  - Selecting **Nonprofit** hides **Continue with GitHub**, shows the privacy note ("Who sees your information"), and adds a work-email hint under the email field.
  - Clicking **Continue with Google** or **Create account** before choosing a role blocks submission and shows `"Choose nonprofit or volunteer developer to continue."`
  - Empty, malformed (`bad-email@`), and short passwords (`< 8` characters, including the exact character count like `"Use at least 8 characters. It has 7."`) show clear inline errors.
  - **Show / Hide** password toggle works via click, tap, and keyboard `Space` / `Enter` without accidentally submitting the form.
  - Submitting with **Volunteer developer** + email + password (click, tap, or `Enter`) takes me to **Check your email**.
  - Signing up directly with **Continue with GitHub** creates the account, links `@samrivera`, and lands on **Review and finish** (`#auth/finish`) ready to accept the Terms and finish.
  - Signing up with **Continue with Google** as a volunteer takes me to **Link your GitHub account** (`#auth/finish`); as a nonprofit it takes me to **Set up your organisation** (`#auth/finish`).
  - Attempting to sign up with an already-registered email (tested via Sign in -> Create an account -> `sam.rivera@gmail.com`) still goes to **Check your email** without leaking account existence, and the preview panel notes no confirmation email was sent.
  - The **Sign in** button (inline on desktop, top-right header on phone) switches cleanly to `#auth/sign-in`, and both `< Back` (when coming from Sign in or Use a different email) and browser Back return cleanly.

- **Check your email (`/?scenario=check#auth/check-email`, desktop & phone):**
  - **Resend the email** sends again, disables the button as `Sent again` for the cooldown window, and shows `"We sent another link. It can take a minute to arrive; check your spam folder too."`
  - **Use a different email** returns to `#auth/sign-up` with the role and email pre-filled and a `< Back` button to return to **Check your email**; as intended, the previously sent confirmation link in the preview box still works if opened.
  - When reached from **Create your account**, both the page's `< Back` button and browser Back return to `#auth/sign-up` with role, email, and password preserved.
  - **Open the confirmation link** advances to `#auth/finish` (for either volunteer or nonprofit), and browser Back stays on `#auth/finish` as intended.

- **Finish sign-up as a volunteer (`/?scenario=finish-volunteer#auth/finish`, desktop & phone):**
  - Before I commit to linking GitHub, the page clearly explains what is read ("your handle, top languages, repository count and contributions. Nothing private"), why it is shown, and that the link is permanent.
  - **Read the Terms and Platform Promise** opens and closes with click, tap, and keyboard `Enter` / `Space`.
  - The agreement checkbox works by clicking the box, clicking the label text, tapping, or pressing `Space`, and if I tick it before linking GitHub it stays ticked after linking.
  - **Link GitHub** links `@samrivera`, displays the public profile summary (top languages, repo count, contributions, permanence note), updates the heading to **Review and finish**, and reveals **Finish sign-up**.
  - Clicking **Finish sign-up** without the Terms checkbox ticked shows `"Agree to the Terms and the Platform Promise to finish."`
  - Ticking the checkbox and activating **Finish sign-up** completes sign-up and lands on **Your volunteer profile** (`#auth/home`) showing `@samrivera (sam.rivera@gmail.com)` and **Sign out**.
  - **Finish later** (both before and after linking GitHub, and after Google or GitHub sign-up) returns me to **Sign in** with a green banner telling me how to resume; signing back in with email and password—or with **Sign in with GitHub** / **Sign in with Google**—picks up right where I left off (including remembering whether GitHub was already linked).
  - Browser Back stays on `#auth/finish` as intended.

- **Finish sign-up as a nonprofit (`/?scenario=finish-ngo#auth/finish`, desktop & phone):**
  - Typing an organisation name dynamically updates both checkbox statements from `"your organisation"` to the typed organisation name.
  - Empty or whitespace-only values for **Organisation name**, **Your full name** (when cleared), or **Your role at the organisation**, as well as either unchecked attestation/Terms box, produce clear inline validation errors.
  - **Read the full Terms and Platform Promise** toggles open/closed with click, tap, and keyboard `Enter` / `Space`.
  - Both checkboxes work via box click, label click, tap, and keyboard `Space`.
  - **Finish sign-up** (click, tap, or `Enter` from the form fields) reaches **Your account is ready** (`#auth/home`) with **Sign out** working cleanly.
  - **Finish later** goes to **Sign in**, and signing back in as `dana@harborkitchen.org` / `Harbor-2026` returns to **Set up your organisation** with the typed organisation name preserved.
  - Browser Back stays on `#auth/finish` as intended.

- **Sign in (`/?scenario=sign-in#auth/sign-in`, desktop & phone):**
  - **Sign in with GitHub** signs straight in as Sam Rivera (`@samrivera`).
  - **Sign in with Google** signs straight in as Dana Okonkwo.
  - Signing in with `sam.rivera@gmail.com` / `Rivera-2026` (including with uppercase letters and surrounding whitespace) and `dana@harborkitchen.org` / `Harbor-2026` works cleanly.
  - Malformed email (`sam.rivera@`) shows `"Check the email address: Enter an email like name@example.org."` without losing my input.
  - Wrong password clears the password field, puts focus back in **Password**, and shows `"That email and password do not match. Try again, or reset your password."`
  - Trying to sign in with an unconfirmed account blocks sign-in with `"Confirm your email before you sign in."` and a working **Send the confirmation link again** button.
  - **Show / Hide** password toggle works via click, tap, and keyboard `Space` / `Enter`.
  - Keyboard tab order puts **Forgot password?** after **Password** and **Show**, so `Email` -> `Tab` -> `Password` works without tripping over the forgot-password link.
  - **Forgot password?** navigates to `#auth/forgot` and carries over the email I already typed; **Create an account** navigates to `#auth/sign-up`; `< Back` and browser Back return cleanly.
  - **Sign out** from `#auth/home` lands on `#auth/sign-in` with `"You are signed out."`, and both browser Back and Forward stay on `#auth/sign-in`—I am genuinely signed out.

- **Reset a forgotten password (`/?scenario=forgot#auth/forgot`, desktop & phone):**
  - The entire flow works using **only the keyboard**: `Tab` to Email -> type `sam.rivera@gmail.com` -> `Enter` -> `Tab` to **Open the reset link** -> `Enter` -> type new password -> `Enter`.
  - Empty and malformed emails show clear inline errors; an unknown email (`nobody@example.com`) still shows the generic **Check your email** screen without sending a reset link (good anti-enumeration behaviour).
  - **Send another reset link** disables to `Sent again` and confirms another link was sent.
  - `< Back` on **Check your email** (clickable/tappable, and reachable via `Shift+Tab` from the focused heading) returns to `#auth/forgot` with the email preserved; **Back to sign in** and browser Back work as expected.
  - On **Choose a new password** (`#auth/reset`), empty and `< 8`-character passwords show inline errors, **Show / Hide** works via click/tap/keyboard, and browser Back stays on `#auth/reset` as intended.
  - Saving the new password sends me to **Sign in** with my email pre-filled, focus already in the **Password** field, and `"Password changed. Enter your new password below."` The old password (`Rivera-2026`) stops working, the new password signs me in, and the reset link is no longer offered.

## 2. Does not work

1. **Switching account type with arrow keys after clicking a radio option (`/?scenario=sign-up#auth/sign-up`, desktop 1280 x 900):**
   - **Steps:** Open `http://127.0.0.1:4390/?scenario=sign-up#auth/sign-up` at desktop size (1280 x 900). Click **Nonprofit** (either the card text or the radio circle), then press `ArrowDown` to switch to **Volunteer developer** (or click **Volunteer developer** and press `ArrowUp`).
   - **What happens:** The dark focus outline moves to **Volunteer developer**, but **Nonprofit** stays checked—the Nonprofit privacy note stays visible and **Continue with GitHub** does not appear. Pressing `ArrowDown` a second time wraps focus back to **Nonprofit** (still unchanged); only pressing `Space` or pressing `ArrowDown` a third time actually selects **Volunteer developer**. (By contrast, if I navigate into the radio group purely with `Tab` and never click first, the first `ArrowDown` immediately switches the selection as expected.)

## 3. Usability hints

- **Show the exact GitHub data scope before "Continue with GitHub" on Sign up:** On **Create your account**, selecting **Volunteer developer** warns that GitHub is permanent and says *"We read only your public profile and show it to nonprofits,"* which is helpful, but it doesn't spell out the exact fields until you go down the email-signup path and reach **Link your GitHub account** (*"your handle, top languages, repository count and contributions. Nothing private."*). Because I'm wary of an irreversible GitHub link, clicking **Continue with GitHub** directly on Sign up feels like a leap of faith—showing that one-line field list (or a quick "What we read" disclosure) right above **Continue with GitHub** would let me feel safe using the fast path.
- **Keep the GitHub permanence note in a consistent spot on Sign in:** On the normal **Sign in** page, *"For volunteers, signing in with GitHub links it to your account for good."* sits **below** the **Sign in with GitHub** button. After clicking **Finish later** from an email sign-up, the page moves the OAuth buttons under `"or"` and puts that note **above** **Sign in with GitHub** (right under **Sign in with Google**), so at a quick glance it almost looks like a caption for Google. Putting it consistently below **Sign in with GitHub** (or visually grouped with the GitHub button) would avoid any confusion.
- **Adjust the "Finish later" banner copy when signing up with GitHub or Google:** If I sign up with **Continue with GitHub** (or **Continue with Google**) and click **Finish later**, the banner on **Sign in** says *"Your email is confirmed. When you are ready, sign in with GitHub and you continue where you left off."* Since I never went through an email confirmation step, saying *"Your account is created"* or *"Your GitHub account is linked"* would match what actually happened.
- **Show when Resend will be available again:** After clicking **Resend the email** or **Send another reset link**, the button turns into a disabled `Sent again` with text saying *"It can take a minute to arrive; check your spam folder too."* Telling me *"You can send another in 60s"* (or a countdown on the button) would make it clear the button isn't permanently stuck.
- **Clarify where "Finish sign-up" is before linking GitHub on `finish-volunteer`:** On **Link your GitHub account**, the Terms disclosure and agreement checkbox are already shown below **Link GitHub**, but there is no **Finish sign-up** button yet (it only appears after linking GitHub). Showing a disabled **Finish sign-up** button with a short hint (*"Link GitHub above to finish"*)—or revealing the Terms section only after linking—would make the two-step progression immediately obvious.
- **Make `< Back` easier to notice for keyboard users after form submission:** On **Check your email** (after Sign up or Forgot password), focus intentionally moves to the `Check your email` heading so `Tab` goes straight to the primary buttons, which means `< Back` is only reachable via `Shift+Tab`. That's workable once you know it, though a brief hint or putting `< Back` in a predictable landmark helps keyboard-only users who want to fix a typo.

1
