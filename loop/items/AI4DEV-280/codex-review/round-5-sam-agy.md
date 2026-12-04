# Review by Sam Rivera (Volunteer Backend Developer)

I tested all six preview addresses at desktop size (1280 × 900, mouse and keyboard) and phone size (390 × 844, touch), starting with my own volunteer sign-up, GitHub sign-in, Finish later, keyboard-only password reset, and sign-out flows, and then trying every control and path across every screen.

## 1. Works

- **Finding out what linking GitHub means before committing (desktop & phone, `#auth/sign-up` and `#auth/finish`)**: Selecting **Volunteer developer** on **Create your account** immediately surfaces the note that GitHub is required, the link is permanent, and only my public profile is read and shown to nonprofits. On **Link your GitHub account**, the bulleted breakdown spells out the exact fields read (handle, top languages, repository count, contributions; nothing private) and repeats that the link cannot be undone before I click **Link GitHub**.
- **Full volunteer email-and-password sign-up (`?scenario=sign-up#auth/sign-up`, desktop & phone)**:
  - Role radio cards (**Nonprofit** / **Volunteer developer**) work by clicking/tapping anywhere on the card and via keyboard (`Tab`, `Space`, `ArrowUp`/`ArrowDown`). Selecting **Volunteer developer** reveals **Continue with GitHub**; switching back to **Nonprofit** hides it while keeping my typed email and password intact.
  - Submitting with no role, empty fields, malformed email, or a password under 8 characters shows clear inline errors (including the character count, e.g. "Use at least 8 characters. It has 7."). Clicking **Continue with Google** without choosing a role highlights the role picker and asks me to choose one.
  - **Show / Hide** password toggles work by click, tap, and keyboard (`Enter` and `Space`), update the label/state, keep the typed password intact, and never collide with long passwords on either viewport. Pressing `Enter` inside the password input submits the form rather than toggling **Show**.
  - Submitting **Create account** moves to **Check your email**, starts the 60-second resend timer, and queues the confirmation link in the preview box.
  - Opening the confirmation link takes me to **Link your GitHub account** (`#auth/finish`) with `Email confirmed: sam.rivera@gmail.com`.
  - **Read the Terms and Platform Promise** opens and closes cleanly via click, tap, `Enter`, and `Space`.
  - Clicking/tapping **Link GitHub** shows a brief loading state and transitions to **Review and finish** with `@samrivera`, top languages, public repositories, contributions, and the permanent-link reminder.
  - Checking the Terms checkbox works via the checkbox itself, clicking/tapping the label text, and keyboard `Space`. If I check it *before* linking GitHub, it stays checked after GitHub is linked. Clicking **Finish sign-up** without checking it shows a clear inline error; checking it and submitting completes sign-up and lands on **Your volunteer profile** (`#auth/home`).
  - Signing up with an email that already has an account (tested from `?scenario=sign-in` → **Create an account**) shows **Check your email** without revealing account existence, and the preview box notes that no link was sent (intended behaviour).
- **Direct sign-up with GitHub (`?scenario=sign-up#auth/sign-up`, desktop & phone)**: Selecting **Volunteer developer** and clicking/tapping **Continue with GitHub** skips email confirmation and goes straight to **Review and finish** with `@samrivera` already linked. Agreeing to the Terms and clicking **Finish sign-up** lands on **Your volunteer profile**. Browser Back from `#auth/finish` does not return to sign-up once the account exists (intended behaviour).
- **Signing up with Google (`?scenario=sign-up#auth/sign-up`, desktop)**: Choosing **Volunteer developer** → **Continue with Google** signs up Sam and goes to **Link your GitHub account**; choosing **Nonprofit** → **Continue with Google** signs up Dana and goes to **Set up your organisation**.
- **Check your email (`?scenario=check#auth/check-email` and from sign-up, desktop & phone)**:
  - **Resend the email** sends another link, shows confirmation text, disables the button with a live 60-second countdown, and automatically re-enables after 60 seconds so a second resend works.
  - **Use a different email** returns to **Create your account** with the chosen role and email pre-filled and a working **Back** button back to **Check your email**. Submitting a new email sends a fresh confirmation link for the new address, while opening the earlier confirmation link before changing still confirms the original address (intended behaviour).
  - The **Back** button and browser Back return to **Create your account** with my typed email preserved.
  - Trying to sign in before confirming email shows an inline alert ("Confirm your email before you sign in") with a **Send the confirmation link again** button that shares the 60-second cooldown and resends when available.
- **Finish sign-up as a nonprofit (`?scenario=finish-ngo#auth/finish`, desktop & phone)**:
  - **Organisation name**, **Your full name** (pre-filled with Dana Okonkwo and editable), and **Your role at the organisation** validate empty and whitespace-only values cleanly, and pressing `Enter` in a text field submits the form.
  - Typing an organisation name dynamically updates both consent checkboxes in real time and wraps cleanly without horizontal overflow on phone even for long names.
  - **Read the full Terms and Platform Promise** toggles via click, tap, `Enter`, and `Space`.
  - Both checkboxes work via click, tap on label text, and keyboard `Space`, and validate individually when unchecked.
  - **Finish sign-up** lands on **Your account is ready** (`#auth/home`), and creating a second nonprofit with the same organisation name is allowed (intended behaviour).
  - **Finish later** signs out to **Sign in** with Dana's email pre-filled and a banner explaining how to continue; signing back in with email+password or Google resumes at **Set up your organisation** with the typed organisation name preserved.
- **Leaving sign-up halfway with Finish later and coming back (`?scenario=finish-volunteer#auth/finish` and after OAuth sign-ups, desktop & phone)**:
  - Clicking/tapping **Finish later** signs me out to **Sign in**, pre-fills `sam.rivera@gmail.com` (for email sign-up), and displays a tailored banner telling me how to sign back in (email+password, Google, or GitHub depending on how I started) to continue where I left off.
  - Returning with email and password resumes at **Link your GitHub account** (or **Review and finish** if I already linked GitHub before leaving, and even preserves whether I had already checked the Terms box).
  - Returning with **Sign in with GitHub** while unlinked links `@samrivera` and lands on **Review and finish**.
  - Resetting my password mid-onboarding and signing in with the new password still returns me to **Link your GitHub account** instead of skipping onboarding.
- **Signing in later (`?scenario=sign-in#auth/sign-in`, desktop & phone)**:
  - Trying a malformed email (`sam.rivera@` or `notanemail`) blocks submission and shows a clear error banner ("Check the email address: Enter an email like name@example.org.").
  - Empty submissions, wrong passwords, and unknown emails show clear, non-enumerating errors.
  - Email and password sign-in (including uppercase/padded whitespace like `  SAM.RIVERA@GMAIL.COM  `) signs in to **Your volunteer profile**; **Show / Hide** works by click, tap, and keyboard.
  - **Sign in with GitHub** signs directly into **Your volunteer profile** (`@samrivera`); **Sign in with Google** signs into Dana's nonprofit view (**Your projects**).
  - **Forgot password?** carries my typed email over to **Reset your password**; **Create an account** navigates to **Create your account**; **Back** buttons and browser Back move cleanly between **Sign in**, **Create an account**, and **Reset your password**.
  - Keyboard Tab order goes Google → GitHub → Email → Password → Show → Forgot password? → Sign in → Create an account (and puts Email/Password first after **Finish later**, matching the visual order).
- **Resetting password using only the keyboard (`?scenario=forgot#auth/forgot`, desktop & phone)**:
  - Empty and malformed emails show clear inline errors; unknown emails show the same **Check your email** confirmation screen while the preview box notes no link was sent.
  - Typing `sam.rivera@gmail.com` and pressing `Enter` sends the reset link, starts the 60-second cooldown on **Send another reset link** (which shares the timer if I press **Back** and resubmit the same address, and re-enables after 60 seconds), and queues **Open the reset link** in the preview box.
  - Tabbing to **Open the reset link** and pressing `Enter` opens **Choose a new password** (`#auth/reset`), where browser Back stays on the page (intended behaviour).
  - Empty and short (< 8 characters) passwords show clear errors; **Show / Hide** works with `Space` and `Enter`; typing a valid new password and pressing `Enter` (or tabbing to **Save new password**) saves it and returns to **Sign in** with "Password changed. Enter your new password below.", my email pre-filled, and keyboard focus placed directly in the **Password** field.
  - My old password (`Rivera-2026`) no longer works, and the new password signs me straight in via `Enter`.
- **Signing out and verifying sign-out (`#auth/home` → `#auth/sign-in`, desktop & phone)**:
  - Clicking/tapping **Sign out** returns to **Sign in** with the "You are signed out." notice.
  - Pressing browser Back and reloading the page both keep me on **Sign in**—I am genuinely signed out.
- **Navigation and responsive layout (desktop 1280 × 900 & phone 390 × 844)**:
  - All links and buttons between **Create your account** (including the phone top-right **Sign in** link), **Sign in**, **Forgot password**, **Check your email**, and the **Back** buttons work cleanly at both sizes with zero horizontal overflow and no console or page errors.

## 2. Does not work

None—every button, link, input, checkbox, radio, Show/Hide toggle, disclosure, Back button, browser Back transition, and page-to-page flow behaved as expected at both desktop (1280 × 900) and phone (390 × 844, touch) sizes.

## 3. Usability hints

- **Spell out the exact GitHub scope earlier, before I commit**: Selecting **Volunteer developer** on **Create your account** says "We read only your public profile", which is reassuring, but I don't see the exact fields (handle, top languages, repo count, contributions—and no private/write access) until the later **Link your GitHub account** screen. Listing those exact read-only fields (or a small expandable note) right above **Continue with GitHub** on sign-up—and clarifying on **Sign in** that clicking **Sign in with GitHub** without an existing account will start creating a volunteer account and link GitHub—would make me much more comfortable clicking it on the first try.
- **Make keyboard focus clearly visible on checkboxes**: When I `Tab` onto the Terms checkbox on **Link your GitHub account** / **Review and finish** (and both checkboxes on **Set up your organisation**), the focus ring is just a faint 1px grey outline around the small 20 × 20 box—far harder to spot than the bold dark focus ring around the full card on the **Nonprofit** / **Volunteer developer** radio buttons or the **Read the Terms and Platform Promise** summary. Applying a prominent focus ring to the whole checkbox card (`focus-within`) would make keyboard navigation much easier to follow.
- **Clarify the two-step state before linking GitHub**: On **Link your GitHub account**, the Terms checkbox is already clickable before GitHub is linked (and remembers my checkmark after linking), but the **Finish sign-up** button doesn't exist yet until GitHub is linked. Showing a disabled **Finish sign-up** button (or a short helper line like "Link GitHub above to unlock Finish sign-up") would make the remaining steps obvious upfront.
- **Keep the GitHub permanent-link caption in one consistent spot on Sign in**: Normally on **Sign in**, the caption *"For volunteers who have not linked GitHub yet, signing in with GitHub links it to your account for good."* sits *under* the **Sign in with GitHub** button. After clicking **Finish later** from an email-confirmed account (where the email/password form moves to the top), that caption sits *between* **Sign in with Google** and **Sign in with GitHub**, right beneath Google. Keeping it consistently anchored directly beneath (or directly above) **Sign in with GitHub** in both layouts would read more cleanly.
- **Extra Tabs on Sign in (intended behaviour note)**: Because `Tab` goes Email → Password → Show → Forgot password? → Sign in, tabbing from Password to the submit button takes three presses instead of one (though pressing `Enter` directly in Password works great). Mentioning this only as a minor keyboard ergonomics note since I know the order is deliberate.
- **Reject whitespace-only passwords**: Eight spaces (`"        "`) currently passes the "At least 8 characters" check on sign-up and sign-in. Allowing spaces inside passphrases is good, but rejecting passwords made *only* of spaces would prevent accidental empty-looking passwords.
- **Initial focus on single-field screens**: On screens like **Reset your password** and **Choose a new password**, initial focus starts on the heading so I have to press `Tab` once before typing. Focusing the single text field (or keeping heading focus for screen readers while allowing quick focus) would save a keystroke for desktop keyboard users.

ALL WORKS
