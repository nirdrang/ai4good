I went through all the screens as myself — Maya, volunteer coordinator at Harbor Community Kitchen — mostly on my phone and then on my computer, checking every button, link, box, and menu I could find.

---

### 1. Works

- **Understanding the chat (`first-reply`, phone & desktop):** The opening line (*"Answer 6 short questions. Your answers become a brief a volunteer can build from."*) and the AI's first message make it clear what the chat is for, and my earlier request is shown at the top so I know it read what I sent.
- **Answering with a suggestion, in my own words, or keeping a question open (`first-reply`, phone & desktop):**
  - Tapping a suggested option (like *Less coordination time*) fills it in cleanly and sends it when I press **Send**, updating the progress bar and adding it to the brief.
  - Tapping **Write my own** opens a space for my own words (on my phone it moves me to the message box; on desktop it opens a text box right under the button) and saves exactly what I wrote.
  - Tapping **I'm not sure yet. Keep it open.** marks that topic as open in my brief (*1 kept open*) without inventing an answer, and clearly tells me there is no charge.
  - On desktop, I can also pick answers for more than one question in the same turn, add an optional note at the bottom, and send them together.
- **One question at a time (`first-reply`, desktop):** Clicking **One question at a time** narrows the chat down to a single question with **Next question** and **Previous question** buttons, and **Show questions together** brings them all back.
- **Checking free replies, paid fuel, and daily limits (`first-reply`, `mid-interview`, `mid-interview-paid`, `daily-empty`, phone & desktop):**
  - Opening **Account** → **Reply limits · 10 free today** (on `first-reply`) or tapping **Reply limits** above the message box (on the other screens) clearly explains how many free replies I have left today, how much fuel is left, and that keeping a question open, reading files, editing the brief, and finishing are always free.
  - On `mid-interview-paid`, the bar switches to **$1.60 fuel left · paid reply** and the button changes to **Send paid reply**; sending a normal answer deducts $0.25 ($1.35 left). If I choose **I'm not sure yet. Keep it open.**, the warning changes to **no charge**, the button changes back to **Send**, and it spends $0.00.
  - Clicking **Buy fuel** opens the **Project fuel** page, blocks amounts under the $50 minimum until both a valid amount and the acknowledgement box are completed, adds the sample fuel to the balance, and **Return to your project** takes me right back to the chat with the updated balance.
  - On `daily-empty`, normal answers stay in the box as a draft with **Send** disabled so nothing is lost or charged, while **I'm not sure yet. Keep it open.** and editing **Your brief** still work for free.
- **Jumping to questions and past answers (`first-reply`, `mid-interview`, phone & desktop):** Opening **Questions** (phone) or using the **Questions** list on the right (desktop), tapping **Answer** takes me to that open question, **View** jumps straight back to and highlights my earlier answer in the chat, and **Back to chat** closes the phone panel.
- **Viewing and editing the brief (`first-reply`, `mid-interview`, `daily-empty`, `finish-open`, phone & desktop):**
  - Opening **Your brief** (phone) or **Open your live brief** (desktop) shows everything written so far and reassures me *"Edits are free."*
  - Clicking **Edit** on request sections (*The need*, *Who uses it...*) or unanswered topics lets me type my own words and **Save** or **Cancel** right there, updating the revision number and progress count without using a free reply or paid fuel.
  - Clicking **Edit** on a topic I already answered in the chat (*Main priority*, *Who books shifts*, *Success measure*) reopens that question in the chat as *Changing your earlier answer*, where picking a new option (or **Write my own**) and pressing **Save change** (or **Send** on phone) updates the brief for free and marks any affected follow-up question as *Needs review*; **Cancel** backs out cleanly.
- **Adding, checking, and removing files (`first-reply`, `mid-interview`, phone & desktop):**
  - Both **Add a file** and the paperclip button open the upload screen with a clear reminder to use sample or redacted data (not real people's records).
  - Trying to upload a spreadsheet (`.csv` or `.xlsx`) is rejected with a clear red message asking for a PDF or picture.
  - Uploading a PDF or picture shows reading progress, then **Ready · 4 facts**; tapping the file opens a viewer showing the exact facts the AI took from it, a **Close** button, and **Remove this file** with a confirmation step (**Remove** / **Keep the file**).
  - At 3 of 3 files, **Add a file** and the paperclip disable with a note explaining how to remove a file to free a slot. **Cancel adding this file** and **Back to chat** both close the upload screen cleanly.
- **Reviewing, handling open questions, finishing, and previewing for volunteers (`finish-open`, phone & desktop):**
  - **2 questions are still open · see them ↓** and **Go to Finish chat** (phone) scroll to the right spots.
  - **Use the suggestion** adds the suggestion to the brief and shows an **Undo** banner that puts it back if I change my mind; **Answer in the chat** returns me to the chat focused on that exact question.
  - Removing the AI's **Cause** tag (**food security ×**) removes it cleanly.
  - On `first-reply` → **Review**, **Finish chat** properly stays disabled until the required topics (*Main priority*, *Maintenance owner*, *Information handled*) are answered.
  - On `finish-open`, **Finish chat** stays disabled until all required checkboxes are ticked (and disables again if I untick one); clicking it confirms the brief for free and shows **Your brief is saved**.
  - Clicking **Find a volunteer** shows a full **What volunteers will see** preview — including listing my two open questions as *"Still to decide. The volunteer will ask you."* — before anything goes live. **Not yet** backs out without publishing; **Publish brief** marks the project **Published · volunteers can see it**.
  - **See your brief** shows the saved or published brief with **Back to project status**, and editing any section cleanly reopens the brief at the next revision so I confirm it again before volunteers rely on it.
  - **Back to the chat** returns to the chat (and after finishing, locks the chat and file upload so nothing more is charged).
- **Checking my account, signing out, theme, and navigation (all pages, phone & desktop):**
  - Both the **Account** button and the desktop **DO** button show who is signed in (*Dana Okonkwo (sample account)*, *dana@harborkitchen.org*, *Harbor Community Kitchen · Admin*), a **Reply limits** button, **Close**, and **Sign out**.
  - **Sign out** logs me out to the **Sign in** screen (where **Show** reveals the password and **Sign in with Google** works).
  - The dark/light theme button switches cleanly, the **ai4good** logo goes to the Dashboard, **Astra · fixture mock** opens the review tools screen, and the phone menu (**Open navigation** / **Close navigation**) and desktop sidebar links (**Dashboard**, **My projects**, **Project fuel**, **Intake**, **Discovery**, **Discovery review**, **Volunteer match**, **Project build**, **Design review**) all navigate between pages.

---

### 2. Does not work

1. **Opening `3 Volunteer match` from the menu after clicking `Publish brief` loses the published state and contradicts the publishing rules**
   - *Page:* `finish-open` (`#discovery-review`), both phone (390×844) and desktop (1440×900).
   - *Steps:* Tick all three boxes in **Finish chat** → click **Finish chat** → click **Find a volunteer** → click **Publish brief** (the page now says *"Your project is published"* and *"Published · volunteers can see it"*). Then open the navigation menu (hamburger menu on phone, left sidebar on desktop) and click **3 Volunteer match**.
   - *What happened:* Instead of showing my project as published, the **Volunteer match** page acts as if I have not submitted it yet: it only says **Scope confirmed**, asks me to tick a new box about the MIT licence and click **Send for review**, and tells me *"A person reviews your project before it becomes public"* — directly contradicting the **Find a volunteer** panel, which just told me volunteers could see it straight away once I pressed **Publish brief**.

2. **Open questions are shown as my NGO's answers on the `3 Volunteer match` page**
   - *Page:* `finish-open` (`#discovery-review`) → menu → **3 Volunteer match** (`#publish`), phone (390×844) and desktop (1440×900).
   - *Steps:* Confirm the brief on `finish-open` while leaving the 2 open questions (*Booking rules* and *Success measure*) open → click **3 Volunteer match** in the menu and read the project summary shown on that page.
   - *What happened:* Instead of marking those two topics as *"Still to decide"* (as **What volunteers will see** did), the summary prints the AI's helper notes right next to the headings as if they were my answers:
     - `Success measure: You can use this target to check whether the first version helps.`
     - `Booking rules: The tool needs limits once volunteers book themselves.`
     I would be very worried about a reviewer or volunteer thinking I wrote those sentences as our actual decisions.

---

### 3. Usability hints

- **Hard to check how many free replies I have left at the start (`first-reply`, phone & desktop):** On the opening chat screen, there is no free-reply count visible anywhere on the main screen — I only found *"10 free today"* after opening **Account**. Because I watch our small budget closely, I would feel much calmer seeing *"10 free replies left today"* (and a **Reply limits** link) right away instead of waiting until I am down to 3.
- **Paid replies don't show the expected cost right next to the button (`mid-interview-paid`, phone):** The button says **Send paid reply** and the bar says **$1.60 fuel left · paid reply**, but it doesn't say how much that reply will take until I tap **Reply limits** (*"$0.25 hold per reply. Only actual usage is charged"*). Saying roughly what one reply costs (for example *"up to $0.25, usually a few cents"*) right above **Send paid reply** would make me far less anxious about pressing it. Also, on **Project fuel**, the note at the bottom still says *"The initial $10 is a remaining sample balance"* even when the current fuel balance shown right above it is **$1.60**.
- **Opening the chat halfway through on a phone shows one question while the box is answering a different one (`mid-interview`, `mid-interview-paid`, `daily-empty`, phone):** When those pages open on my phone, the screen is scrolled to the bottom where *"What volunteer information will the tool keep?"* is partly cut off under the header, yet the message box right below says *Answering: Who will look after the tool?* (which is scrolled out of view above). If I start typing without noticing that small grey line, I will answer the wrong question. Opening scrolled cleanly to the top of the active question would help a lot.
- **Editing an answered topic from `Your brief` feels inconsistent on a phone (`mid-interview`, phone):** Clicking **Edit The need** lets me edit right inside **Your brief**, whereas clicking **Edit Main priority** closes **Your brief** and drops me back into the chat with a *Changing your earlier answer* card whose **Save change** and **Cancel** buttons are hidden below the screen. Tapping a new option lights up **Send** at the bottom — which does save the change for free, thankfully — but seeing **Send** light up made me worry I was about to spend a reply. Keeping **Save change** visible without scrolling, or editing all sections the same way, would be much clearer.
- **I can't upload our actual volunteer spreadsheet (`first-reply`, `mid-interview`, phone & desktop):** My request says we schedule volunteers on a spreadsheet, and the AI asks for a rota or sign-up sheet, but **Add a file** only accepts PDFs or pictures. Even a short tip like *"Take a screenshot or save your spreadsheet as a PDF (with real names removed)"* would save me from getting an error on my first try.
- **Technical and internal words that confuse a non-technical coordinator (all pages):** Phrases like **PRD**, **intake**, **Discovery**, **Discovery review**, **Revision 6**, **Data: Tier 1**, **MIT licence**, **Astra · fixture mock**, **Design workspace**, and **Design review** feel like inside-baseball developer language. Plain wording (like *"Planning chat"*, *"Version 6"*, *"Technical plan"*) and hiding developer/preview links from NGOs would make the site feel much friendlier and less intimidating.
- **Two Account buttons on desktop (`first-reply`, `finish-open`, desktop):** Having both a round **DO** button in the top-right bar and a separate **Account** button just below it that open the exact same popup looks redundant.
- **Small scroll hiccup after publishing (`finish-open`, phone):** After scrolling down to tap **Publish brief**, the page stays slightly scrolled down so the **Account** button at the top is sliced in half. Scrolling smoothly back to the top after publishing would make the confirmation feel complete.
- **Checkboxes look like radio circles (`finish-open`, phone & desktop):** The boxes in **Finish chat** say *"Tick the boxes above to finish"*, but they are drawn as circles, which made me think at first I could only pick one. Square checkboxes would match the wording.

2 interactions do not work.
