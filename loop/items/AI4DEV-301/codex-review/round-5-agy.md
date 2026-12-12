Waiting for the Playwright test script to finish before continuing.
Waiting for the profile tests script to finish.
Waiting for the PhoneProfile test script to finish.
Waiting for the DesktopProfile test script to finish.
Waiting for the deep details test script to finish.
Waiting for the edge cases test script to finish.
Waiting for the layout, scrolling, and keyboard audit script to finish.

Waiting for the final verification script to finish.

I went through all ten pages as myself — checking in from my phone between other things and on my laptop when I have time to focus — doing the things I actually come here for, then clicking, typing, making mistakes, and tabbing through every control on every screen.

### 1. Works

- **Seeing an invitation before committing (`Main.dc.html`, `Desktop.dc.html`)**: Right at the top of `Your work`, I can see the invitation status, project name (`Volunteer shift scheduling`), NGO (`Harbor Community Kitchen · Food security`), short summary, tags (`Web forms`, `Calendars`, `Email reminders`), match date, and deadline (`17 December 2026 (6 days left)`), plus a clear note that I only accept or decline on the invitation page.
- **Answering an invitation (`Main.dc.html`, `Desktop.dc.html`)**: `Read and answer the invitation` opens the `Invitation and consent` placeholder. `Act as if I accepted` returns to `Your work` with a confirmation banner and switches the card to my active project with the PRD workspace open; `Act as if I declined` returns to `No project yet` with a confirmation banner; `Back to Your work` leaves the invitation waiting.
- **No-project guidance (`PhoneNew.dc.html`, `DesktopNew.dc.html`)**: Clearly explains that ai4good matches volunteers by hand, that the invitation will appear here and be emailed to `maya.chen@example.org`, and `Check your profile` takes me straight to editing my profile.
- **Checking NGO answers and opening the PRD workspace (`PhonePrd.dc.html`, `DesktopPrd.dc.html`)**: The `2 unread answers` badge and `Questions to the NGO` summary immediately show 2 unread answers, 1 question still waiting since 9 December (with the exact question text), and `2 of 3 answered`. Clicking `Read the answers in the PRD workspace` opens the PRD placeholder and clears the unread badge on return (`No unread answers · 1 question still waiting for the NGO`).
- **Knowing when UI Design unlocks and opening it (`PhonePrd.dc.html`, `DesktopPrd.dc.html`, `PhoneDesign.dc.html`, `DesktopDesign.dc.html`)**: While writing the PRD, `Open UI Design` is locked (`Opens when you close the PRD.`) and ignores clicks and `Enter`. Once the PRD is closed (either via `Act as if I closed the PRD` or on `PhoneDesign.dc.html` / `DesktopDesign.dc.html`), `Open UI Design` unlocks and opens the `UI Design` placeholder, and `Read the PRD` opens the read-only PRD placeholder.
- **Opening the public project page and finding the code (`PhonePrd.dc.html`, `DesktopPrd.dc.html`, `PhoneDesign.dc.html`, `DesktopDesign.dc.html`, and post-accept `Main.dc.html` / `Desktop.dc.html`)**: `Code on GitHub` sits right under the project title and points to `https://github.com/ai4good-projects/harbor-volunteer-scheduling` in a new tab (`target="_blank"`, `rel="noopener"`). `Project page` opens the placeholder and `Back to Your work` returns cleanly.
- **Updating my profile and verifying changes stuck (`PhoneProfile.dc.html`, `DesktopProfile.dc.html`, plus via `Edit your profile` / `Your profile`)**: Adding `Python` (via `Add` button or pressing `Enter`), changing hours to `8`, checking `Housing` (by checkbox, label click, or `Space`), and clicking `Save profile` returns to `Your work` with `"Your profile is saved."` and updates the profile card (`Python`, `Food security, Housing, Education`, `8 hours a week`). Re-opening the profile form keeps all saved values. Clearing `About you` or unchecking all causes (`None picked`) also saves cleanly.
- **Profile validation and mistake handling (`PhoneProfile.dc.html`, `DesktopProfile.dc.html`)**:
  - Removing skills via click, `Enter`, or `Space` works and returns focus to the skill input.
  - Trying to save with 0 skills shows an error summary (`Fix 1 problem before you save: Skills: Add at least one skill.`) and inline error.
  - Empty skill + `Add` shows `"Type a skill first, then press Add."`; duplicates (including different casing like `typescript`) are rejected with `"You already have TypeScript."`; skills over 40 characters are rejected with the exact count (`Keep each skill to 40 characters. This one has 45.`).
  - Typing a skill without pressing `Add` and clicking `Save profile` still saves it (and still validates it if it is over 40 characters).
  - Invalid hours (empty, `0`, `-5`, `41`, `999`, `3.5`, or letters) are blocked with `"Enter a whole number of hours from 1 to 40."`; `1` and `40` save cleanly; `Enter` in the hours field submits the form.
  - Error summary items are clickable buttons that jump focus straight to the failing field.
  - `About you` shows a live character counter and caps input at 500 characters.
  - `Cancel` with no changes (or after reverting a change back to its original value) leaves immediately without nagging. With unsaved changes, clicking `Cancel`, `Your work`, `ai4good`, or `Account -> Your work / Sign out` opens `Discard your profile changes?` and scrolls it into view; `Keep editing`, `Discard changes`, and `Escape` (when focus is in the form/prompt) all work, and clicking `Save profile` saves and dismisses it. Clicking `Your profile` when already on the profile page does not nag.
- **Account menu, navigation, and sign out / sign back in (all 10 pages)**: `ai4good` logo, desktop `Your work` / `Your profile` nav, phone `Your work` back button, and GitHub profile links (`github.com/mayachen-dev`) all work. The `Account` dialog traps `Tab`/`Shift+Tab` focus, shows my name, email, and GitHub handle, closes via `Close`, `Escape`, or clicking outside (restoring focus to `Account`), and `Sign out` -> `You are signed out` -> `Sign in` works by mouse and keyboard from every page (including placeholders and profile) while preserving my current project/invitation state.
- **Keyboard focus and scrolling (all 10 pages)**: Visible blue focus rings appear on every focusable control in logical top-to-bottom order, page headings receive focus on view switches, and all phone/profile pages scroll cleanly down to the bottom buttons.

### 2. Does not work

1. **Opening the PRD via `Open the PRD workspace` (and even closing the PRD) does not clear unread NGO answers (`PhonePrd.dc.html`, `DesktopPrd.dc.html`)**:
   - *Steps*: Open `PhonePrd.dc.html` or `DesktopPrd.dc.html` -> click `Open the PRD workspace` -> click `Back to Your work` (or click `Act as if I closed the PRD`).
   - *What happened*: Even though `Open the PRD workspace` takes me to the exact same PRD workspace where answers are read, returning to `Your work` still shows `2 unread answers` and the `Read the answers in the PRD workspace` button. Worse, if I click `Act as if I closed the PRD`, my home advances to `2 · UI Design (now)` while still flashing `2 unread answers`, showing `1 question still waiting for the NGO`, and displaying both `Read the answers in the PRD workspace` and `Read the PRD` together — only clicking `Read the answers in the PRD workspace` separately clears the badge.
2. **`Escape` does not dismiss `Discard your profile changes?` after clicking outside the form (`PhoneProfile.dc.html`, `DesktopProfile.dc.html`)**:
   - *Steps*: Open `PhoneProfile.dc.html` or `DesktopProfile.dc.html` -> change `Hours a week you can give` from `6` to `9` -> click `Cancel` so the inline `Discard your profile changes?` prompt appears -> click empty space in the top header bar -> press `Escape`.
   - *What happened*: Because the prompt is inline with no backdrop and focus moved to the page body, neither clicking outside nor pressing `Escape` dismisses it (`Escape` only works if focus stays inside the form or prompt).
3. **Saving a long unbroken string in `About you` breaks the desktop `Your work` layout (`DesktopProfile.dc.html`)**:
   - *Steps*: Open `DesktopProfile.dc.html` -> enter a 120-character string with no spaces or hyphens into `About you (optional)` (well within the 500-character limit) -> click `Save profile`.
   - *What happened*: Back on `Your work`, the right-hand profile sidebar expands to `1188px` wide and overflows past the right edge of the `1280px` screen (`1344px` total width), breaking the two-column layout. On `PhoneProfile.dc.html` the same text wraps cleanly.

### 3. Usability hints

- **Post-accept wording says "keep writing" before I have started (`Main.dc.html`, `Desktop.dc.html`)**: Right after I accept a new invitation, the project card says `"Next: keep writing the PRD with the AI."` Saying `"start writing the PRD"` when no work has happened yet would feel much more accurate.
- **No visible "opens in a new tab" cue on external GitHub links (all 10 pages)**: The `(opens a new tab)` text on `Code on GitHub` and `github.com/mayachen-dev` is screen-reader-only; sighted users don't see an external-link icon or note telling them it will open a new tab.
- **Pressing `Enter` in an empty `Add a skill` input is silent (`PhoneProfile.dc.html`, `DesktopProfile.dc.html`)**: Clicking `Add` when the input is empty shows `"Type a skill first, then press Add."`, whereas pressing `Enter` in the empty input gives no feedback at all. Matching the button's hint would make keyboard use feel consistent.
- **Small tap targets on phone (`Main.dc.html`, `PhoneNew.dc.html`, `PhonePrd.dc.html`, `PhoneDesign.dc.html`, `PhoneProfile.dc.html`)**: On a 390px phone screen, the `ai4good` header button is only `20px` tall, the `mayachen-dev` link on `PhoneProfile.dc.html` is `17px` tall, and the skill `Remove` buttons are `36x36px` — bumping those closer to `44px` would make them easier to tap one-handed.
- **Slightly misaligned `Add` button on phone (`PhoneProfile.dc.html`)**: On `PhoneProfile.dc.html`, the `Add` button sticks out `11px` past the right edge of the rest of the form inputs (`right: 366px` vs `355px` for the heading and textarea), crowding the right border of the card.
- **No skill-count cap feedback or guidance (`PhoneProfile.dc.html`, `DesktopProfile.dc.html`)**: I was able to add 29 skills with no limit; if ai4good only matches well on a concise list of skills, a gentle hint (or cap) would help keep my profile focused.
- **Inline discard confirmation feels easy to miss compared to a modal (`PhoneProfile.dc.html`, `DesktopProfile.dc.html`)**: When I click `Cancel` at the bottom of a long phone form, jumping up to an inline banner at the top works, but making it a true modal (or placing it near the action / dimming the background) would make it immediately clear that my navigation was paused and let clicking outside or pressing `Escape` always behave like the `Account` dialog.

3 interactions do not work
