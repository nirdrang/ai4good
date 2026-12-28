Hi, I'm Maya, volunteer coordinator and admin at Harbor Community Kitchen. I went through all the phone and computer screens as myself (using the Dana Okonkwo account) to check our ai4good credit and test every button and box.

### What I came to check and do
1. **How much credit we have:** On the normal Settings screens (`Main` and `Desktop`), Harbor Community Kitchen has **$180.00** of donated credit from ai4good that has not been given to a project yet (and **$0.00** bought). **Volunteer scheduling** has **$5.00 left**, and **Weekly meal counts report** has **$0.00 left**. On the screen where no donated credit is left (`PhoneNoDonated`), we have **$0.00** left to give, **$165.00** in Volunteer scheduling, and **$20.00** in Weekly meal counts report. On the screen with no posted projects (`PhoneNoProjects`), we have **$180.00** not yet given to any project.
2. **Giving Volunteer scheduling $12.50:** Easy and reassuring. Before I tapped **Add $12.50**, it showed me exactly what the new totals would be ($17.50 in the project and $167.50 left in donated credit), and then confirmed `$12.50 added to Volunteer scheduling.`
3. **Taking $4.00 back:** Switching to **Move back** and typing `4` showed the new totals ($13.50 in the project and $171.50 in donated credit) before I tapped **Move back $4.00**, and it went right back into our donated credit.
4. **Taking back everything left:** Tapping **All $13.50** filled in the full amount for me and moved it all back to donated credit ($185.00), leaving Volunteer scheduling at **$0.00** and saying `This project has no credit to move back.` That really put my mind at ease about not losing money by mistake.
5. **Trying to give more than we have:** When I typed `200` (or `180.01`, or `1,000`) while we had $180.00, it stopped me, highlighted the box in red, and said `You have $180.00 of donated credit. Enter that or less.` Nothing moved, and it was completely clear why.
6. **Why Food donation log cannot get credit:** Right under the project list in Settings it explains: `Food donation log is a draft. You can give it credit after you post it.` So I need to finish and post it first.
7. **Giving Weekly meal counts report $10 more when no donated credit is left (`PhoneNoDonated`):** Opening Weekly meal counts report first told me I had no donated credit left and needed to move unused credit back from another project first. So I went back to Settings, opened Volunteer scheduling ($165.00), moved **$10.00** back to donated credit (leaving $155.00), went back to Settings, opened Weekly meal counts report ($20.00), tapped **$10**, and tapped **Add $10.00**, bringing it up to **$30.00 left**.
8. **What credit is used for and whether we can get money out:** In my own words, credit pays for extra planning chat replies after we use up our free replies for the day, and a project also needs credit before ai4good can invite a volunteer to help. We **cannot** take it out as cash or real money — it only stays as credit for our projects on ai4good, though we can move unused credit back from one project to our donated pot and put it on another.

---

### 1. Works
- **Settings on phone (`Main`, `PhoneNoDonated`, `PhoneNoProjects`) and computer (`Desktop`):**
  - Scrolling down on the phone pages reaches the `Food donation log` draft note and the **Sign out** button cleanly. Everything on `Desktop` fits on screen without awkward scrolling.
  - **Back** opens the sample "Your projects" screen, and **Open Settings** brings me back to Settings.
  - **Organisation profile** opens the sample profile screen, and **Open Settings** brings me back to Settings.
  - **Sign out** opens the sample "You are signed out" screen, and **Sign in again** brings me back to Settings (and even remembers the balances I changed on that page).
  - Tapping or clicking **Volunteer scheduling** or **Weekly meal counts report** opens that project's credit screen, and tapping **Back** returns to Settings with the updated balances.
  - On `PhoneNoDonated`, Settings clearly explains that all donated credit is with projects and that I can move unused credit back from one project and add it to another; once I move credit back, that notice disappears.
  - On `PhoneNoProjects`, Settings clearly explains that no project can hold credit yet and that I need to post a request first.
- **Project credit (`PhoneProject`, `DesktopProject`, and projects opened from `Main`, `PhoneNoDonated`, `Desktop`):**
  - Switching between **Add** and **Move back** updates the heading, helper text, quick buttons, and submit button, and clears any old input or message.
  - Typing an amount (including formats like `12.50`, `4`, `.50`, `10.5`, `$10`, or spaces around the number) shows a clear before-and-after summary and puts the exact dollar amount on the submit button (`Add $12.50` / `Move back $4.00`).
  - Quick buttons **$5**, **$10**, and **$25** fill the box, highlight to show which one is chosen, and grey themselves out automatically when our remaining donated credit is lower than that amount (for example, **$25** greys out when only $10.00 is left, and all three grey out at $3.00).
  - On **Move back**, the **All $…** button fills in the exact maximum I can move back.
  - Submitting shows a short `Adding…` / `Moving back…` state, locks the buttons so an accidental double-tap or pressing Enter twice does not move credit twice, updates both balances, and shows a green confirmation banner. Even if I tap **Back** while a move is still finishing, Settings updates and shows the confirmation (or error).
  - Bad entries (leaving it blank, `0`, `0.00`, `-5`, letters like `abc`, three decimal places like `12.345`, `£10`, `12,50`, or more than is available in either direction) are all stopped with plain-English red messages and move the cursor right back to the amount box.
  - When a project reaches `$0.00` on **Move back**, it replaces the form with `This project has no credit to move back.` When donated credit reaches `$0.00` on **Add**, it replaces the form with a clear message telling me to move unused credit back from another project or wait for ai4good to add more.
- **Held credit while a reply is being written (`PhoneHeld`):**
  - Clearly displays `$0.60 is held for a reply that is being written now.` right under the `$5.00` balance.
  - Still lets me add credit normally, and automatically adjusts the moveable amount (e.g. `$4.40` out of `$5.00`, or `$14.40` after adding `$10`).
  - On **Move back**, caps the limit at `$4.40`, sets the button to **All $4.40**, blocks `5.00` and `4.41` with `You can move back up to $4.40.`, and after moving `$4.40` back leaves `$0.60` and says `Nothing can move back now. The $0.60 left is held until the reply is finished.`
  - Going **Back** to Settings and opening Volunteer scheduling again remembers the updated balance and the `$0.60` hold.
- **When a move fails (`PhoneFails`):**
  - The first move (whether **Add** or **Move back**) fails with a very reassuring red message: `The credit did not move. Your amounts are unchanged. Try again.`
  - Both balances stay completely untouched, and the number I typed stays in the box so I can just tap the button again without retyping.
  - Trying a second time goes through cleanly. Going **Back** while the failing move is still in flight still shows the red failure message on Settings so I know it did not go through.
- **Keyboard navigation (tested across all 8 pages):**
  - **Tab** and **Shift+Tab** move cleanly in order through every button and the amount box on every page, with a clear focus outline (including around the dollar input box).
  - **Enter** opens projects, opens placeholder screens, returns to Settings, switches **Add** / **Move back**, selects quick-amount buttons, and submits the amount from inside the text box. **Space** also activates buttons cleanly.
  - Focus moves neatly to the page heading when switching screens (or when the form disappears after moving everything back) and returns to the project row when going back to Settings.

### 2. Does not work
- None — every button, field, tab, quick-amount option, screen change, and keyboard action worked as I expected.

### 3. Usability hints
- **The draft note and Sign out are hidden below the fold on my phone (`Main`, `PhoneNoDonated`):** On `PhoneNoDonated` especially, `Food donation log is a draft…` is right at the very bottom edge of the phone screen until I scroll down. Showing draft projects as a greyed-out row inside the project box (or putting credit nearer the top of Settings) would make it much easier to spot without scrolling.
- **Moving credit between two projects takes quite a few taps when donated credit is $0.00 (`PhoneNoDonated`):** To move $10 from Volunteer scheduling to Weekly meal counts report, I had to go into one project, switch to Move back, type 10, wait, go Back to Settings, open the second project, and add $10. Adding **$5 / $10 / $25** quick buttons to the **Move back** tab (when a project has plenty of credit, like $165.00) or a quick link back to my projects from the "no donated credit left" message would make reshuffling faster on a phone.
- **Showing our combined total credit would calm my nerves (`Main`, `PhoneNoDonated`, `Desktop`):** Because I worry about accidentally losing part of our grant, I kept adding up the unallocated credit and project balances in my head (`$180 + $5 = $185`) to double-check nothing vanished. One small total line under Organisation credit would reassure me at a glance.
- **The Settings list does not show when a project's remaining credit is held (`PhoneHeld` -> Back):** After I moved `$4.40` back and returned to Settings, Volunteer scheduling simply said `$0.60 left`. A tiny note like `$0.60 left (held)` would save me tapping into it thinking I can move that last 60 cents elsewhere.
- **Dollar signs with a UK organisation email (`Main`, `Desktop`, project pages):** Our email is `dana@harborkitchen.org.uk`, so seeing `$` everywhere made me pause for a second — and typing `£10` gives an error asking for dollars and cents. Noting `US dollars` (or matching the currency) would avoid that small confusion.
- **The amount box stays editable during the brief `Adding…` / `Moving back…` moment (`PhoneProject`, `DesktopProject`, etc.):** All the buttons turn grey while a move is processing, which is great, but the number box itself still lets me type in it and then wipes whatever I typed once the move finishes. Locking the box for that brief moment too would stop me thinking I can still fix a typo mid-move.
- **Small wording touches:**
  - On `Desktop`, it still says `Tap a project to add credit or move it back.` — on a computer, `Click` or `Choose` would feel more natural.
  - On `PhoneNoProjects`, the heading says `Project credit` but the sentence says `Post a request first` — using the same word (or saying a posted request becomes a project) would be clearer for someone non-technical.
  - Adding a short line in Settings itself saying that unused project credit can always be moved back would reassure nervous admins before they even tap into a project.

ALL WORKS
