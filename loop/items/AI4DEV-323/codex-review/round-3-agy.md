I'm running through Maya's core scenarios in Playwright now—waiting for the walkthrough script to finish so I can inspect the results and screenshots.
Waiting for the walkthrough script to finish (the preview simulates a short delay while moving credit).
Waiting for the settled-state verification script to complete across `Main`, `PhoneHeld`, `PhoneFails`, `PhoneProject`, and `PhoneNoDonated`.
Running input validation and edge-case checks across the pages now.
Waiting for the edge-case and navigation test script to finish.
Waiting for the keyboard, scrolling, and desktop tests to finish.
Running the deeper edge-case, focus, and overflow checks across all eight pages.
Hi! I went through all eight screens on my phone and on a computer to check our Harbor Community Kitchen credit and try every button, box, and key.

### What I checked first

1. **How much credit we have left to give, and how much each project has:** On Settings (`Main.dc.html` and `Desktop.dc.html`), Harbor Community Kitchen has **$180.00** of donated credit from ai4good that has not been given to a project yet (and **$0.00** of credit we bought). **Volunteer scheduling** has **$5.00** left, and **Weekly meal counts report** has **$0.00** left. (On `PhoneNoDonated.dc.html`, we have **$0.00** left to give, with **$165.00** in Volunteer scheduling and **$20.00** in Weekly meal counts report; on `PhoneNoProjects.dc.html`, we have **$180.00** left and no posted projects yet.)
2. **Giving Volunteer scheduling $12.50:** I opened Volunteer scheduling, typed `12.50`, checked the preview showing Volunteer scheduling would go to **$17.50** and donated credit to **$167.50**, and tapped **Add $12.50**. It updated right away and confirmed *"$12.50 added to Volunteer scheduling."*
3. **Taking $4 back:** I switched to **Move back**, typed `4`, checked the preview (**$13.50** left in the project, **$171.50** in donated credit), and tapped **Move back $4.00**. It moved the $4 right back to our donated pot.
4. **Taking back everything left:** I tapped **All $13.50** and then **Move back $13.50**. The project went down to **$0.00**, our donated credit went up to **$185.00**, and the screen told me *"This project has no credit to move back."* I also tried this on `PhoneHeld.dc.html` while a reply was being written: it showed **$0.60** held, let me tap **All $4.40** to take back everything else, and clearly explained that the last **$0.60** had to stay until the reply finishes.
5. **Trying to give more than we have:** I typed `200` when we only had **$180.00** left and tapped **Add credit**. It stopped me before anything moved, put a red border around the box, and said *"You have $180.00 of donated credit. Enter that or less."* That was very clear and reassuring.
6. **Why Food donation log cannot get credit and what I must do first:** Right under the project list on Settings, it says *"Food donation log is a draft. You can give it credit after you post it."* So I need to post it first before I can give it any credit.
7. **Giving Weekly meal counts report $10 more when no donated credit is left (`PhoneNoDonated.dc.html`):** I opened **Weekly meal counts report** (**$20.00** left). The **Add** screen told me I had no donated credit left and gave me a button: **Move back from Volunteer scheduling · up to $165.00**. I tapped that, moved **$10** back from Volunteer scheduling (down to **$155.00**, putting **$10.00** back in our donated pot), tapped **Back** to Settings, opened **Weekly meal counts report**, tapped **All $10.00**, and tapped **Add $10.00**. That brought it to **$30.00**.
8. **What credit is used for and whether we can get money out:** In my own words, credit pays for planning chat replies after we use up our free replies for the day, and a project also needs credit before ai4good can invite a volunteer to help. We cannot take it out as cash or real money—it only stays as credit in ai4good, though I can move unused credit back from a project into our donated pot whenever I need to.

---

### 1. Works

- **Viewing balances on Settings** (`Main.dc.html`, `PhoneNoDonated.dc.html`, `PhoneNoProjects.dc.html`, `Desktop.dc.html`): Shows our donated credit not yet given to a project, bought credit (**$0.00** until payments open), each posted project's remaining credit, and (on `PhoneHeld.dc.html` after going Back) the held **$0.60** right on the project row.
- **Opening each posted project from Settings** (`Main.dc.html`, `PhoneNoDonated.dc.html`, `Desktop.dc.html`): Tapping or pressing **Enter** on **Volunteer scheduling** or **Weekly meal counts report** opens that project's credit screen.
- **Back button on Project credit** (`Main.dc.html`, `PhoneProject.dc.html`, `PhoneNoDonated.dc.html`, `PhoneHeld.dc.html`, `PhoneFails.dc.html`, `Desktop.dc.html`, `DesktopProject.dc.html`): Always takes me back to Settings with the updated numbers. Even if I tap **Back** while a move is still saving, the move still finishes and the green confirmation (or red failure notice on `PhoneFails.dc.html`) shows up on Settings so I am not left guessing.
- **Back, Organisation profile, and Sign out on Settings** (all Settings pages, phone and desktop):
  - **Back** goes to the *"Your projects"* preview screen, and **Open Settings** brings me back with my updated balances kept.
  - **Organisation profile** goes to the placeholder profile screen, and **Open Settings** brings me back.
  - **Sign out** goes to *"You are signed out"*, and **Sign in again** brings me back to Settings.
- **Scrolling on the phone** (`Main.dc.html`, `PhoneNoDonated.dc.html`): I can scroll down to reach **Organisation profile** and **Sign out**.
- **Switching between Add and Move back** (all Project credit pages): Tapping or pressing **Enter**/**Space** switches cleanly, clears whatever I had typed in the other mode, and updates the helper text and buttons.
- **Typing amounts and checking mistakes** (all Project credit pages):
  - Works with plain numbers like `4`, `12.50`, `12.5`, `.50`, `0.01`, and even if I accidentally type a dollar sign like `$12.50` or extra spaces.
  - As soon as I enter a valid amount, it shows the preview (*"Volunteer scheduling after"* and *"Donated credit after"*) and puts the exact amount on the main button (**Add $12.50** / **Move back $4.00**), which really helped calm my nerves about making a mistake.
  - Catches empty input (*"Enter an amount."*), `0` (*"Enter an amount more than $0.00."*), negative numbers, letters, and three decimal places (*"Enter an amount in dollars and cents, for example 12.50."*), and amounts over the limit—and moves the cursor right back to the box so I can fix it. The red message clears as soon as I edit the number or tap a quick amount.
- **Quick amount buttons** (**$5**, **$10**, **$25**, and **All $...**): Fill the box, highlight the chosen amount, update the preview and main button, and adjust automatically when less than **$25** is left (for example showing **$5** and **All $10.00**, or just **All $3.00**).
- **Submitting with a tap/click or pressing Enter in the amount box**: Locks the controls briefly (*"Adding…"* / *"Moving back…"*) so I cannot accidentally send the move twice, updates both balances, clears the box, and shows a green confirmation message.
- **Empty states**:
  - When a project has **$0.00**, **Move back** says *"This project has no credit to move back."*
  - When no donated credit is left and another project has credit (`PhoneNoDonated.dc.html`), **Add** gives a working shortcut button (**Move back from Volunteer scheduling · up to $165.00** or **Move back from Weekly meal counts report · up to $20.00**) that jumps straight to that other project's **Move back** tab.
  - When no donated credit is left and no other project has credit either, **Add** explains *"You have no donated credit left to add. Only ai4good adds donated credit."*
  - When no project is posted yet (`PhoneNoProjects.dc.html`), Settings explains that posting a request turns it into a project here.
- **Held credit while a reply is being written** (`PhoneHeld.dc.html`): Lets me still **Add** credit, limits **Move back** to **$4.40** (stopping `$5.00` with *"You can move back up to $4.40."*), lets me take back **All $4.40**, and then explains the remaining **$0.60** is held until the reply finishes. If I add **$1.00** afterwards, **Move back** lets me take back up to **$1.00** while still protecting the **$0.60**.
- **Failed first move and retry** (`PhoneFails.dc.html`): Tested with both **Add** and **Move back**. The first try shows a clear red box (*"$12.50 was not added to Volunteer scheduling. Your amounts are unchanged. Try again."*), keeps my amount in the box and leaves my balances untouched, and tapping the button a second time succeeds.
- **Keyboard navigation on Project credit and sub-screens**: **Tab**, **Shift+Tab**, **Enter**, and **Space** reach every button and the amount box cleanly, with a clear blue outline on **Back**, **Add**, **Move back**, the amount box, the quick amount buttons, **Add credit** / **Move credit back**, **Move back from…**, **Organisation profile**, **Sign out**, **Open Settings**, and **Sign in again**.

---

### 2. Does not work

1. **Keyboard Tab highlight disappears on the project buttons in Settings (`Main.dc.html`, `PhoneNoDonated.dc.html`, `Desktop.dc.html`):**
   - **Steps:** Open `Main.dc.html`, `PhoneNoDonated.dc.html`, or `Desktop.dc.html`. Press **Tab** once (a clear blue box appears around **Back**). Press **Tab** a second time to move to **Volunteer scheduling**. Press **Tab** a third time to move to **Weekly meal counts report**.
   - **What happened:** When **Tab** lands on **Volunteer scheduling**, the blue highlight completely disappears—nothing on the page looks selected, so it looks like **Tab** did nothing (even though pressing **Enter** still opens Volunteer scheduling). When **Tab** moves to **Weekly meal counts report**, only a single thin blue line shows between the two rows instead of a blue box around the button. The same thing happens going backwards with **Shift+Tab**.

---

### 3. Usability hints

- **Put a short explanation of credit on the main Settings page too:** Right now, the note explaining what credit pays for, that it cannot be paid out as money, and that amounts are in US dollars only appears *inside* a project's credit screen. If I have no posted projects yet (`PhoneNoProjects.dc.html`), there is nowhere at all on the screen to learn what that **$180.00** is for or what currency it is in (especially since my email ends in `.org.uk`). Adding a brief line under **Organisation credit** on Settings would help a lot.
- **Give a way back to the project I wanted to top up after moving credit back (`PhoneNoDonated.dc.html`):** When I was on **Weekly meal counts report** and used the shortcut **Move back from Volunteer scheduling · up to $165.00**, I moved **$10** back and then got left on **Volunteer scheduling**. Tapping **Back** took me to Settings, so I had to find **Weekly meal counts report** again. A button right after moving credit back—like *"Return to Weekly meal counts report to add $10.00"*—would save steps and keep me from losing my place.
- **Reassure me on Settings that credit can be moved back:** Because I worry about giving away credit by mistake, seeing *"Unused credit can move back later."* and the *"after"* preview inside a project made me feel much safer. A quick note on Settings saying unused project credit can always be moved back would help before I even tap a project.
- **Make the draft project easier to act on:** The line *"Food donation log is a draft. You can give it credit after you post it."* clearly answers why it cannot get credit, but in the real app a link straight to that draft (or a hint on where to find drafts) would save me from hunting around for it.
- **Clean up the sticky header when scrolling Settings on a phone:** On `Main.dc.html` and `PhoneNoDonated.dc.html`, **Sign out** (and **Organisation profile** on `PhoneNoDonated.dc.html`) sits below the bottom of the screen, and when I scroll down, the text gets cut off right under the `< Back Settings` bar with no dividing line. A faint line under the top bar would make scrolling look tidier.

1 interaction does not work.
