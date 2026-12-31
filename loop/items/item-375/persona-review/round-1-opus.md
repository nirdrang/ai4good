# Round 1 review: Maya, volunteer coordinator, Harbor Community Kitchen

Tested in headless Chromium with Playwright, phone 390 by 844 with touch. The usual state and the "someone else moved credit" state were also tested on desktop, 1280 by 900. All 11 sample states were opened. No page errors appeared.

## My nine jobs

1. **How much is left:** done. $180.00 is not yet given. Volunteer scheduling has $5.00 and Weekly meal counts report has $0.00.
2. **Give $12.50:** done. Volunteer scheduling went to $17.50 and donated credit to $167.50. The page showed both numbers before I pressed.
3. **Take $4 back:** done. $13.50 and $171.50.
4. **Take back everything:** done with the "All" button. The project went to $0.00.
5. **Give too much:** understood. I typed 181 and it said in red "You have $180.00 of donated credit. Enter that or less." Nothing moved.
6. **Food donation log:** understood. It is a draft, and I must post it first.
7. **$10 more for meal counts when nothing is left:** done. The page sent me to Volunteer scheduling, I moved $10 back, and a button took me back to meal counts. It went from $20.00 to $30.00.
8. **What credit is for:** it pays for planning chat replies after the free ones each day, and a project needs some before ai4good can invite a volunteer. I cannot take it out as money.
9. **Connection drops:** partly. When my move had gone through, the page found that out by itself and moved it once. In the longer drop it said it could not confirm, and pressing the same button again moved it once. If I did anything other than press the same button, I got a surprise. See "Does not work", 1 and 2.

## 1. Works

**Settings**
- Account opens Settings. The page's own Back and Escape close it.
- Each project row opens that project. The page's own Back, the browser's Back and Escape all return me to Settings.
- Organisation profile opens, and its Back goes to my home page. Sign out shows "You are signed out", and Sign in brings me home.
- Credit that did not load: "Try again" loaded it.
- No posted project: it says to post a request first. No credit yet: it says only ai4good adds it.

**Giving and taking back**
- Add and Move back switch the form. Switching clears the amount, so I cannot reuse a number by mistake.
- $5, $10, $25 and "All" fill in the amount. The "after" numbers and the button ("Add $12.50") follow what I type.
- Empty, 0, -5, letters, 12,50 and 12.505 are refused when I press the button, with a message, and nothing moves. "$5" and ".5" are accepted.
- A double tap, or Enter three times, moves the credit once. The form ignores typing and buttons while it is moving.
- A project with $0.00 says it has nothing to move back.
- "Move back from Volunteer scheduling" and "Add credit to Weekly meal counts report" both go to the right page.

**When something goes wrong**
- First move fails: it says it was not added and my amounts are unchanged. Pressing again worked, once.
- Someone else moved credit (phone and desktop): it says $12.50 was not added and I now have $8.00. "All $8.00" then worked.
- Reply holding credit: it says $0.60 is held and $4.40 can move back. "All $4.40" worked, and the $0.60 stayed.
- Reply starts holding after I opened the page: my $5.00 was refused with the reason, then "All $4.40" worked.

**Leaving while credit moves**
- Settings says "Adding credit to Volunteer scheduling…", greys out the projects, then shows the result. I also left for my home page and for the organisation profile. The credit moved once and the result was in Settings when I came back.
- If the move fails or cannot be confirmed while I am away, Settings says so.

**Keyboard (phone and desktop)**
- Tab, Shift+Tab, Enter, Space and Escape work. The focus outline is clear, and Escape returns me to the row or button I came from.

## 2. Does not work

1. **After "We could not confirm", the button does something different from what it says.** This is the one that worries me. State: credit=offline, phone. Start each time: Volunteer scheduling, type 12.50, press Add, wait for the red message. Then:
   - Press Move back, type 4, press "Move back $4.00". It **added $12.50** instead. I was trying to take money back and it gave more.
   - Or change the amount to 6 and press "Add $6.00". It **added $12.50**, not $6.00.
   - Or press Back, open Weekly meal counts report, type 7, press "Add $7.00". It **added $12.50 to Volunteer scheduling**. Meal counts stayed at $0.00.
   
   In each case the green message tells the truth, and my own amount stays in the box. Pressing a second time did what I asked in the first two; I did not press again in the third.
2. **The "could not confirm" warning disappears while it is still not settled.** State: credit=offline, phone. After the red message, press Back. Settings shows $180.00 and $5.00 with no warning, and the project page has none when I open it again. The warning also goes if I change the amount or press Move back. I would believe nothing had moved. Closing Settings to my home page and opening it again did settle it: "$12.50 added".
3. **The browser's Back button on Settings leaves ai4good.** Phone and desktop. Open Account, press the browser's Back. I expected my home page and got the blank page from before I opened ai4good. From a project page, the first Back is right and the second one leaves.
4. **The browser's Forward button does nothing.** Open a project, press the browser's Back to Settings, then Forward. I stay on Settings.

## 3. Usability hints

1. **After an unconfirmed move,** keep the warning in Settings and on the project page until it is settled. Give me one clear button, such as "Check the $12.50 move", and do not let me start another move until then.
2. **"Try again" sounds like paying twice.** "It will move only once" helps, but I had to trust it. "Press Add $12.50 again. If it already moved, it will not move a second time" would be clearer.
3. **The "All $165.00" button is too small on my phone.** The words run over its edge when there are four buttons in the row (credit=none-donated, Volunteer scheduling, Move back).
4. **The credit is hard to find.** Nothing on my home page mentions credit. I would not guess that it is under Account. A line such as "$180.00 of credit to give" there would help.
5. **After giving, the green message does not say what I have left.** After taking back, it does. Please do the same for both.
6. **Too much money:** "Enter that or less" is clear, but the button still looks ready and only says "Add credit". Greying it out would reassure me.
7. **For 12.505 or 12,50** there is no message until I press the button. Showing it while I type, as for too much, would be quicker.
8. **"Food donation log is a draft"** tells me to post it but has no link to it. I must go back home to find it.
9. **Client case notes is not mentioned in the credit list.** It is on my home page, so I wondered where it went. One line saying a declined project cannot have credit would answer that.
10. **"Credit pays for planning chat replies after the free ones each day"** does not say how many are free or what a reply costs. I cannot tell whether $5 is a little or a lot.
11. **Moving $10 between projects takes two moves and two pages.** The links guide me well, but I must type the 10 twice.

4 interactions do not work.
