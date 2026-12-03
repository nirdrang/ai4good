I went through every screen as Dana Okonkwo from Harbor Community Kitchen, mostly thinking about how I would do this on my phone between shifts at the kitchen, and also checking on a computer screen (1280 x 900) as well as phone size (390 x 844, with touch).

---

## 1. Works

### Create your account (`/?scenario=sign-up#auth/sign-up`)
- **Nonprofit and Volunteer developer choices**: Tapping or clicking either the whole box or the little circle selected it on both phone and computer. Switching between them updated the extra note underneath (showing "Who sees your information" for Nonprofit, and showing the permanent-GitHub note plus the "Continue with GitHub" button for Volunteer developer). Using the keyboard (`Tab`, `Space`, and arrow keys) worked to move between and select them.
- **Email and Password fields**: Typing worked cleanly, and leaving them blank or entering a bad email or a password under 8 characters showed clear red messages telling me what to fix (even telling me how many characters I had typed). Pressing `Enter` in the password box submitted the form.
- **Show / Hide password button**: Tapping, clicking, or pressing `Space` or `Enter` switched between hiding the password as dots and showing the letters, and changed the button label between "Show" and "Hide".
- **Create account button**: Without picking Nonprofit or Volunteer, it stopped me and asked me to choose one. With Nonprofit, my email (`dana@harborkitchen.org`), and an 8+ character password, it took me to "Check your email" on both phone and computer.
- **Continue with Google button**: Without picking a role first, it asked me to pick Nonprofit or Volunteer. With Nonprofit selected, it signed me in with Google as `dana@harborkitchen.org` and took me straight to "Set up your organisation" with my name already filled in. With Volunteer developer selected, it took me to "Link your GitHub account".
- **Continue with GitHub button (when Volunteer developer is selected)**: Took me straight to "Review and finish" with `@samrivera` already linked.
- **Sign in link** (top right on phone, inline on computer) and **browser Back**: Took me to the Sign in page, and browser Back returned me to "Create your account".

### Check your email (`/?scenario=check#auth/check-email`)
- **Open the confirmation link (preview inbox box)**: Confirmed `dana@harborkitchen.org` and took me to "Set up your organisation" on both phone and computer. Pressing browser Back afterwards kept me on the setup page rather than sending me back to a stale confirmation screen.
- **Resend the email button**: Showed a green message confirming another link was sent (with a helpful reminder to check spam) and disabled the button to "Sent again" so I would not keep tapping it by mistake.
- **Use a different email button**: Sent me back to "Create your account" with `dana@harborkitchen.org` filled in so I could fix a typo, and showed a **Back** button that returned me to "Check your email".
- **Back button** (shown when arriving from sign-up): Returned me to "Create your account" on both phone and computer.
- **Trying to sign in before confirming email**: Blocked sign-in with a clear message telling me to confirm my email first, and the **Send the confirmation link again** button inside that notice worked and brought me back to "Check your email" with a new link sent.

### Set up your organisation (`/?scenario=finish-ngo#auth/finish`)
- **Organisation name, Your full name, and Your role fields**: All accepted typing on phone and computer. As I typed "Harbor Community Kitchen", both legal checkboxes underneath updated live to name Harbor Community Kitchen specifically. Leaving required fields blank or only spaces showed clear red messages under each missing box.
- **Read the full Terms and Platform Promise**: Tapping, clicking, or pressing `Enter` or `Space` opened the full 5 numbered clauses (including clause 4 confirming who sees our charity's private data) and closed it again cleanly.
- **Both legal checkboxes** (authority statement and Terms agreement): Worked whether I tapped/clicked the square itself, tapped/clicked anywhere on the text next to it, or used `Tab` and `Space` on the keyboard.
- **Safety reset when changing organisation name**: If I ticked the boxes and then edited the organisation name, it automatically unticked both boxes and warned me to tick them again for the new organisation name. Editing my role did not untick them.
- **Finish sign-up button**: Stopped me if any field or either checkbox was missing. Once everything was filled in and both boxes were ticked, it took me to "Your account is ready", showing `Dana Okonkwo · Harbor Community Kitchen (dana@harborkitchen.org)` and confirming my authority statement was recorded.
- **Finish later button**: Signed me out to the Sign in page with a reassuring green banner saying my email is confirmed and I can sign back in the same way to pick up where I left off. When I came back and signed in with Google (for the Google sign-up) or with my email and password (for the email sign-up), it returned me right to "Set up your organisation" and even remembered "Harbor Community Kitchen" that I had already typed!

### Link your GitHub account — volunteer flow (`/?scenario=finish-volunteer#auth/finish`)
- **Link GitHub button**: Linked `@samrivera`, updated the heading to "Review and finish", displayed the public GitHub summary (languages, repositories, contributions, and the permanent-link note), and revealed the **Finish sign-up** button.
- **Read the Terms and Platform Promise**: Opened and closed cleanly on both sizes, showing the 5 volunteer clauses.
- **Agreement checkbox**: Worked by tapping/clicking the box, the label text, or using keyboard `Space`. Trying to finish without ticking it showed a clear error.
- **Finish sign-up button**: Completed sign-up and opened "Your volunteer profile" showing `Sam Rivera · @samrivera (sam.rivera@gmail.com)`.
- **Finish later button**: Returned to Sign in; signing back in with `sam.rivera@gmail.com` and `Rivera-2026` returned right back to "Link your GitHub account".

### Sign in (`/?scenario=sign-in#auth/sign-in`) and Sign out
- **Sign in with email and password**: Leaving fields blank asked me to enter my email and password. Entering a wrong password gave a clear red message ("That email and password do not match. Try again, or reset your password."), kept my email in place, cleared the wrong password, and put my cursor right back in the password box. Entering `dana@harborkitchen.org` with `Harbor-2026` (by clicking/tapping Sign in or pressing `Enter`) signed me in to "Your projects". Entering `sam.rivera@gmail.com` with `Rivera-2026` signed in to "Your volunteer profile".
- **Show / Hide password button**: Worked on phone, computer, and keyboard.
- **Sign in with Google button**: Signed me straight into "Your projects" as Dana Okonkwo.
- **Sign in with GitHub button**: Signed into "Your volunteer profile" as Sam Rivera (`@samrivera`).
- **Forgot password? button**: Opened "Reset your password", brought across the email I had already typed on Sign in, and showed a **Back** button that returned to Sign in.
- **Create an account button**: Opened "Create your account", and both the **Back** button and browser Back returned to Sign in.
- **Sign out button (on "Your account is ready", "Your projects", and "Your volunteer profile")**: Signed me out cleanly to the Sign in page with "You are signed out." Pressing browser Back afterwards did not let me back into the signed-in screen.

### Reset your password (`/?scenario=forgot#auth/forgot`, `#auth/forgot-sent`, `#auth/reset`)
- **Email validation on Reset your password**: Leaving the email blank or typing an invalid address showed clear red messages.
- **Back to sign in button (on Reset your password)**: Returned to Sign in, and browser Back returned to Reset your password.
- **Send reset link (with my real email `dana@harborkitchen.org`, by button or `Enter`)**: Took me to "Check your email" on both phone and computer.
- **Check your email — reset sent (`#auth/forgot-sent`) with a known email (phone and computer), and with an unknown email (phone only)**:
  - **Back button** returned to "Reset your password".
  - **Send another reset link button** confirmed another link was sent and changed to disabled "Sent again".
  - **Back to sign in button** returned to Sign in (and browser Back returned to the reset-sent screen).
  - **Open the reset link (preview box, known email)** opened "Choose a new password" for `dana@harborkitchen.org`.
- **Choose a new password (`#auth/reset`)**:
  - Blocked blank or under-8-character passwords with clear messages.
  - **Show / Hide password** worked on phone, computer, and keyboard.
  - **Save new password** (button or `Enter`) saved the new password and brought me back to Sign in with `dana@harborkitchen.org` already filled in and a green banner saying "Password changed. Enter your new password below."
  - Signing in with the new password worked, and after signing out I checked that my old password (`Harbor-2026`) no longer worked and was rejected.
  - Pressing browser Back after saving did not reopen the one-time reset screen; it went back to "Reset your password".

---

## 2. Does not work

All three broken interactions happen on the same screen at **desktop size (1280 x 900)** if I mistype my email (or enter an email that does not have an account) when resetting my password:

1. **`Back` button on "Check your email" (`#auth/forgot-sent`) — Desktop (1280 x 900)**
   - **Steps**: Open `http://127.0.0.1:4390/?scenario=forgot#auth/forgot` at 1280 x 900, type a mistyped or unknown email such as `dana@harborkitchn.org` or `nobody@example.org`, and click `Send reset link`.
   - **What happened**: On the next screen, the white "Design preview only" panel stretches across almost the entire right two-thirds of the page (even overlapping the edge of the green side panel) and completely hides the "Check your email" section underneath. Clicking `Back` does not work because the preview panel sits on top of it and blocks clicks, so I cannot go back to fix my mistyped email.

2. **`Send another reset link` button on "Check your email" (`#auth/forgot-sent`) — Desktop (1280 x 900)**
   - **Steps**: Same as above — open `http://127.0.0.1:4390/?scenario=forgot#auth/forgot` at 1280 x 900, type an unknown or mistyped email (e.g. `dana@harborkitchn.org`), and click `Send reset link`.
   - **What happened**: The middle column is crushed to a narrow strip underneath the expanded white "Design preview only" panel, and `Send another reset link` is hidden and blocked from being clicked.

3. **`Back to sign in` button on "Check your email" (`#auth/forgot-sent`) — Desktop (1280 x 900)**
   - **Steps**: Same as above — open `http://127.0.0.1:4390/?scenario=forgot#auth/forgot` at 1280 x 900, type an unknown or mistyped email (e.g. `dana@harborkitchn.org`), and click `Send reset link`.
   - **What happened**: Like the other two buttons on that screen, `Back to sign in` is completely covered and blocked by the expanded "Design preview only" panel, leaving no visible or clickable way off the page except using the browser's own Back button.

---

## 3. Usability hints

- **Hard to find who can see our charity's private information on my phone**: On a computer, the green side panel says clearly on every page that *"Your organisation's private information is seen only by you, your volunteer and the ai4good team."* Because that whole green panel disappears on my phone (390 x 844), I could not see that reassurance at all on the Sign in, Check your email, or Reset password pages, and on "Create your account" it only appeared after I tapped "Nonprofit". On "Set up your organisation", it was hidden inside the collapsed "Read the full Terms and Platform Promise" section (clause 4) instead of being one of the visible summary bullets under "What you agree to". Putting that plain-English privacy promise in the visible "What you agree to" bullets (and somewhere easy to see on mobile before signing up) would reassure a small charity director right away.
- **Confusing and alarming legal wording in the charity authority checkbox**: On "Set up your organisation", the summary right above says *"ai4good connects you with volunteers and pays for AI."* Then the very next checkbox asks me to attest that I have authority for Harbor Community Kitchen *"to bind it, to fund non-refundable model-fuel purchases, and to accept services that carry no SLA."* As someone who is not technical and is careful about what I sign for a charity, I did not know what "model-fuel" or "SLA" meant, and "fund non-refundable model-fuel purchases" sounded like I might be committing our charity to spend non-refundable money right after being told ai4good pays for AI. Explaining in plain words whether Harbor Community Kitchen could ever be billed, and replacing "SLA" with plain language like "no guaranteed timeline or warranty" (matching the expanded terms), would make me feel much safer ticking that box.
- **Cramped button text on desktop when trying to sign in before confirming email**: On `/?scenario=sign-up#auth/sign-up` at desktop size (1280 x 900), if I sign up with email, go to Sign in before confirming, and try to sign in, the **Send the confirmation link again** button still works, but its text spills out past both the left and right edges of the button border because the preview panel squeezes the middle column. Allowing the button text to wrap onto two lines would fix that.
- **No loading feedback on `Finish later` and `Sign out`**: Unlike `Create account`, `Sign in`, and `Send reset link` (which immediately say *"Creating your account…"*, *"Signing in…"*, etc.), `Finish later` and `Sign out` pause for roughly half a second with no visual change before moving to the Sign in page. Adding a quick *"Signing out…"* or *"Saving…"* state would stop me from wondering if my tap registered on my phone.
- **Helpful hint if someone forgets they signed up with Google**: When I signed up with Google, tapped `Finish later`, and later tried typing my email and a password on Sign in, the error only said *"That email and password do not match. Try again, or reset your password."* Mentioning *"If you signed up with Google, try Sign in with Google above"* would help non-technical users avoid getting stuck trying to reset a password they never set.
- **No warning when reusing the exact same password during a reset**: On "Choose a new password", saving my old password (`Harbor-2026`) was accepted with "Password changed." A small warning if someone enters the password they already have (or an optional note reminding them to pick a different one) would be helpful if they are resetting for security.
- **Losing the Nonprofit selection when tapping "Use a different email" from the direct Check your email link**: Starting on `/?scenario=check#auth/check-email` (which says "you then set up your organisation") and tapping `Use a different email` returned me to "Create your account" with my email kept, but neither "Nonprofit" nor "Volunteer developer" selected (and the old preview confirmation notice still sitting at the bottom). Keeping "Nonprofit" selected there, the way the full sign-up flow already does, would save an extra step.
- **Long blank gap before the preview inbox box on phone**: On my phone, the "Design preview only" box on "Check your email" (both sign-up and password reset) sits far below the buttons past a big stretch of empty white space, so I had to scroll down to realize the confirmation/reset button was there. Putting it closer underneath the buttons on small screens would make the preview easier to follow.

3
