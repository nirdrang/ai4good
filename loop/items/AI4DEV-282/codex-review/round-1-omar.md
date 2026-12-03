I'm running the Playwright script for Omar's desktop profile, validation, and logo upload scenarios now; I'll review the results and screenshots as soon as it finishes.
Checking the logo upload control and profile save flow now; I'll review the output as soon as the script completes.
Running the desktop checks for the four projects, profile editing, unsaved-change prompts, and sign-out/sign-in flow now; I'll review the output and screenshots once it completes.
Running the exhaustive desktop checks (Account menu, sign-out/sign-in, dirty-form edge cases, logo errors without an existing logo, and keyboard navigation); I'll review the full results once it finishes.
Finishing the remaining desktop Account, dirty-form, and keyboard checks now; I'll review the full output once it completes.
Running all four scenarios at phone size (390×844 with touch) and capturing screenshots; I'll review the layout checks and images once the run finishes.
Re-running the phone touch and layout tests across all four scenarios now; I'll inspect the screenshots and results as soon as it finishes.
Running the complete phone walkthrough across all four scenarios now; I'll review the remaining output and screenshots as soon as it completes.
Verifying the remaining phone and desktop edge cases now; I'll review the final output and screenshot once it completes.
I went through the four pages on my laptop first (1280×900) and then checked them on my phone (390×844), paying close attention to what becomes public and what stays private for our charity.

### 1. Works

- **First sign-in organisation profile (`first-sign-in`, desktop and phone)**
  - Typing into **Organisation name**, **What your organisation does**, **Country**, and **Website** updates the character count (out of 600) and, on desktop, updates the **How it looks on a project card** preview live as I type, including my charity's initials when no logo is set.
  - The yellow **What is public** notice clearly tells me which organisation fields appear beside every project and confirms that my own name and email stay private, and the field hint reminds me not to name the people we help.
  - Submitting with missing or invalid details (empty name, empty or whitespace-only description, no country, malformed or `javascript:`/`ftp://` web address, or text over 120 / 600 characters) blocks saving, shows a red summary box at the top with the exact count of problems, and highlights each field in red. Clicking each item in the error summary jumps straight to that field, and pressing **Enter** in a text field submits the form and triggers the same checks.
  - Adding a valid website without `https://` (such as `refugeelegal.org.uk`) is accepted and saved as a working `https://` link that opens in a new tab (`target="_blank"`). Leaving Website empty also works.
  - Clicking or tapping **Choose a logo** (or pressing **Space** or **Enter** on it with the keyboard) opens the file picker. Uploading a valid PNG shows the logo in the form and the desktop preview card, switches the button to **Replace the logo**, and adds a **Remove** button that cleanly goes back to initials.
  - Uploading a non-picture file (`.txt`, `.pdf`, `.svg`) or a PNG over 2 MB (I tried a 6.0 MB file) rejects the file with a clear explanation of why it was refused and whether my previous logo or initials remain. Saving afterwards still works and, if a rejected file was the last one I picked, the confirmation banner on **Your projects** reminds me that the logo I chose last was not added.
  - Clicking **Save and continue** briefly shows **Saving…** while disabling inputs, then takes me to **Your projects** with a green confirmation banner, my updated organisation name, logo, description, country, and website, and my **Not vetted yet** status.

- **Your projects — empty, with four projects, and vetted (`home-empty`, `home-projects`, `home-vetted`, desktop and phone)**
  - On `home-empty`, the three numbered steps clearly explain what becomes public (title and description on a card) and what stays private (the AI Discovery chat). Clicking or tapping **Start your first project** opens the intake form placeholder, and both **Back to Your projects** and the phone header **< Back** button return me to **Your projects**.
  - On `home-projects` and `home-vetted`, it is immediately clear which project needs me now: **Volunteer scheduling** is at the top with **"The AI asked 3 questions that are waiting for your answer"** and a primary **Continue the Discovery chat** button.
  - Every other project card clearly explains its status and next step: **Food donation log** is marked **Draft · private** ("Nothing is public until you post it"), **Weekly meal counts report** is **Brief ready for review** (waiting on the ai4good team to email), and **Client case notes** is **Not a fit** (declined).
  - Clicking, tapping, or pressing **Enter**/**Space** on **Why it was declined and what to try next** expands and collapses the plain-English explanation of why a case-notes tool is too sensitive for a volunteer build and what smaller alternative could fit.
  - Every handoff button (**Continue the Discovery chat**, **View the public card** on both posted projects, **Continue the draft**, **Read the brief**, **Read the past Discovery chat**, and **Public projects** on desktop) opens its expected placeholder screen, and returning via **Back to Your projects**, the desktop **Your projects** tab, or the phone **< Back** button works reliably.
  - Clicking or tapping **Discard draft** opens an inline red confirmation box (**Keep the draft** / **Discard the draft**) and focuses **Keep the draft** first; pressing **Escape** or choosing **Keep the draft** cancels safely and returns focus to **Discard draft**. Confirming **Discard the draft** removes the draft card, shows **"Draft discarded. You can start a new project."**, and brings up the **Start a new project** button, which opens the intake form placeholder.
  - Vetting status is visible on both `home-projects` (**Not vetted yet**, explaining I can start projects now while ai4good emails to arrange a short call) and `home-vetted` (**founder-vetted**, explaining volunteers see `"founder-vetted"` on our cards). On phone, tapping **> Organisation profile** expands the full organisation details and the **Edit the profile** button.

- **Editing the organisation profile later and leaving without saving (`home-projects`, `home-vetted`, desktop and phone)**
  - Reaching **Edit the organisation profile** works both via **Edit the profile** on the organisation card and via **Account → Organisation profile** (even from the **Public projects** screen, where cancelling returns me to **Public projects**).
  - Changing the website (or clearing it completely) and clicking **Save changes** saves cleanly, returns to **Your projects**, shows **"Profile changes saved."**, and updates or removes the link on the card.
  - Clicking **Cancel** (or tapping **< Back** on phone) when nothing changed leaves immediately without nagging.
  - Clicking **Cancel** on desktop, or tapping **Cancel** or **< Back** on phone, after changing any field—or even only adding a logo—shows the inline **"Discard your changes? The profile stays as it was."** prompt (and on phone, tapping **< Back** at the top scrolls straight down to it). **Keep editing** and **Escape** keep my edits in place; **Discard changes** returns to **Your projects** and truly discards the unfinished edit.

- **Account dialog, sign out, sign in, and keyboard use (all four scenarios, desktop and phone)**
  - Clicking, tapping, or pressing **Enter** on **Account** opens the Account dialog showing my name, email, and organisation admin role. Tabbing stays neatly inside the dialog; clicking outside, clicking **Close**, or pressing **Escape** closes it and returns focus to **Account**.
  - Clicking **Sign out** takes me to the **You are signed out** screen, and both **Sign in** buttons (top right and inside the card) sign me back in to the right page (`Finish your organisation profile` on `first-sign-in`, `Your projects` on the others).
  - Tabbing through `first-sign-in` and `home-projects` follows a sensible order with visible focus rings, and there is no horizontal overflow or cramped tap target on phone.

### 2. Does not work

1. **No way to reach "Public projects" on phone**
   - **Pages:** `home-empty`, `home-projects`, `home-vetted`
   - **Size:** Phone (390×844, touch)
   - **Steps:** Open any of the three `Your projects` pages on phone, look across the header and scroll the page, then tap **Account** to check the menu.
   - **What happened:** On my laptop there is a **Public projects** tab in the top bar so I can check the public list myself. On the phone, **Public projects** disappears from the header and is not in the **Account** menu or anywhere else on the page—so on `home-empty` there is no way at all to see the public project list, and on `home-projects`/`home-vetted` I can only view a single project's public card.

2. **Signing out while editing or finishing the organisation profile discards unsaved text without warning**
   - **Pages:** `first-sign-in`, and **Edit the organisation profile** (opened from `home-empty`, `home-projects`, or `home-vetted`)
   - **Size:** Desktop (1280×900) and Phone (390×844)
   - **Steps:** Start filling in `Finish your organisation profile` (or open **Edit the profile** and change the organisation name or description), then open **Account** and click **Sign out** without saving, then click **Sign in**.
   - **What happened:** Unlike clicking **Cancel** or **< Back**—which asks **"Discard your changes?"**—clicking **Sign out** signs me out immediately with no warning. When I sign back in, everything I had typed is gone.

### 3. Usability hints

- **Make privacy status explicit on every project card and in the Account box:** As a legal-aid director, I really appreciated **"Draft · private"** and **"Do not name the people you help."** On the other three cards, though, I still had to pause and check what outsiders can see—especially on **Client case notes (Not a fit)**, which doesn't say whether that declined card is still public or hidden from volunteers. A short privacy label on each card (for instance, what is public vs. private) and a quiet **"Private — not shown to volunteers"** note beside my name and email inside the **Account** dialog would give me much more confidence.
- **Explain what vetting actually changes before the call happens:** On **Not vetted yet**, the card says I can start projects now and that ai4good will email to arrange a short call, but it doesn't say what vetting does once completed (that volunteers will see a **"founder-vetted"** badge, or whether unvetted projects can already be matched with volunteers while waiting). One sentence explaining what vetting unlocks would clear that up.
- **Keep a card preview (or summary of what happens next) reachable on phone:** On my laptop, seeing **How it looks on a project card** and **What happens next** beside the profile form was reassuring before I clicked **Save and continue**. On phone, both disappear completely; even a small collapsed **"Preview how volunteers see this"** toggle on mobile would help before publishing our charity details.
- **Remove duplicate vetting text on phone:** When I tap **> Organisation profile** on phone (`home-empty` and `home-projects`), the vetting message appears twice in the same box—once above the toggle (*"You can start a project now. The ai4good team will email you to arrange a short vetting call."*) and again right underneath inside the expanded section (*"You can start projects and use Discovery now. The ai4good team will email you to arrange a short call to vet your organisation."*). Showing it once is cleaner.
- **Small wording and preview polish:**
  - If I type something invalid into **Website** (like `not a website`), the desktop card preview still shows it underlined as if it were a link. Hiding or un-underlining invalid addresses in the preview would feel more accurate.
  - If I sign out before finishing my profile on `first-sign-in`, the signed-out screen still says *"Sign in again to see your organisation's projects"* rather than *"finish your organisation profile."*

2 interactions do not work.
