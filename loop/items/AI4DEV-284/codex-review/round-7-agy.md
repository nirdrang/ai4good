Hi, I’m Maya — I coordinate our 45 volunteers at Harbor Community Kitchen, mostly from my phone between shifts. I went through the planning chat and the review screens carefully, making sure I wouldn’t waste our NGO’s budget or accidentally share the wrong thing about our volunteers or the people we feed.

### 1. Works

- **Understanding the chat and what my answers become (chat at start, phone & desktop):** The opening note and first AI message clearly explain that I’m answering 6 short questions to build a brief for a volunteer developer, that I decide every answer, and that adding files is free.
- **Answering with a suggested choice (chat at start & halfway through, phone & desktop):** Tapping a suggested option puts it into the message box on my phone (or highlights it on desktop), enables **Send**, adds my answer to the brief, and moves the progress bar forward. Switching from one choice to another before sending updates my choice cleanly.
- **Answering in my own words (chat at start, phone & desktop):** Tapping **Write my own** focuses the typing box on my phone (and opens a writing box right inside the question card on desktop), lets me type in my own words, and saves my exact wording to the brief when I press **Send**.
- **Choosing multiple answers and adding a note on desktop (chat at start, desktop):** Selecting answers on both open questions, typing an optional note at the bottom, and pressing **Send** saved both topics together.
- **Switching between one question at a time and all questions together (chat at start, desktop):** **One question at a time**, **Next question**, **Previous question**, and **Show questions together** all worked smoothly.
- **Checking how many free replies are left and whether a reply costs money (all chat screens, phone & desktop):**
  - Opening **Account → Reply limits** (at the start) or tapping **Reply limits** above the typing box (halfway through and when empty) shows how many free replies remain today, how much fuel is left, when free replies reset (`00:00`), and what is always free.
  - Watching free replies count down from 3 → 2 → 1 → paid fuel worked cleanly, and switching to paid fuel clearly changed the button to **Send paid reply** and showed `$0.25 AI usage + $0.00 platform fee = $0.25 total` while lowering fuel from `$1.60` to `$1.35`.
  - When out of free replies and fuel (`0` free, `$0.00` fuel), **Send** stays disabled for paid answers so I can’t spend money by accident, while keeping a question open ("I'm not sure yet"), adding a file, and editing my brief still work for free.
  - Tapping **Buy fuel** inside **Reply limits** opens the **Fuel for your project** screen, and **Return to your project →** brings me back to the chat.
- **Using the Questions list (all chat screens, phone & desktop):** Opening **Questions** (or using the right-hand panel on desktop) shows every question’s status; **Answer** jumps straight to that question, **View** scrolls to my earlier reply, and **Back to chat** closes the phone sheet.
- **Viewing and editing the brief from the chat (all chat screens, phone & desktop):** Opening **Your brief** (phone) or **Open your live brief** (desktop) shows the current revision. **Edit The need** and **Edit Who uses it today** open an editing box with **Save** and **Cancel** for free. **Edit Main priority** (and other answered topics) opens a **Changing your earlier answer** card in the chat, lets me change it for free even on the paid or empty screens, flags related questions with **Needs review**, and can even reopen a finished chat via **Save change** / **Cancel**.
- **Adding, reading, and removing a file (all chat screens, phone & desktop):** Both **Add a file** and the paperclip button open the file picker; **Cancel adding this file** and **Back to chat** close it. Uploading a PDF or image shows reading progress until it is **Ready** with the facts the AI pulled out. Unsupported files (like a `.csv` spreadsheet) show a clear red message. After 3 files are added, both buttons disable with a note explaining the 3-file limit. Tapping a file opens its details, and **Remove this file** lets me choose **Keep the file** or **Remove** to free a slot.
- **Stopping once all 6 topics are answered (halfway through with paid fuel, phone):** Once all 6 topics are answered, the AI stops asking questions and highlights **Review** so I don’t keep spending fuel.
- **Reviewing the brief, fixing wording, and dealing with open questions (Review before finishing, phone & desktop):**
  - **2 questions are still open · see them ↓** (phone) scrolls down to the open questions, and **Go to Finish chat** (phone) jumps to the finish box.
  - **Edit**, **Save**, and **Cancel** on each brief section work for free, bump the revision number, and untick the review checkbox so I confirm the latest wording.
  - **Use the suggestion** adds the suggestion to the brief, updates the open-question count (removing the "questions remain open" checkbox once none are left), and **Undo** puts it right back as open.
  - **Answer in the chat** jumps straight back to that open question in the chat.
  - Tapping **×** on the `food security` cause label removes it and shows `No cause label.`
  - **Back to the chat** (at the top on phone, or in the right column on desktop) returns to the chat.
  - **Review** when required topics aren’t answered yet (from the start of the chat) keeps **Finish chat** disabled and tells me which three topics are needed first.
- **Finishing the chat and previewing what volunteers will see before publishing (Review before finishing, phone & desktop):**
  - **Finish chat** stays disabled until I tick all required boxes, then saves the brief.
  - **See your brief** scrolls to the saved brief.
  - **Find a volunteer** opens **What volunteers will see** without publishing yet; **Not yet** closes the preview safely; **Publish brief** publishes the project (`Published · volunteers can see it`).
- **Checking my account, signing out, theme, and menu links (all screens, phone & desktop):**
  - **Account** (and the **DO** circle on desktop) shows `Dana Okonkwo (sample account)`, `dana@harborkitchen.org`, `Harbor Community Kitchen · Admin`, **Reply limits**, **Sign out**, and **Close**.
  - **Sign out** takes me to the Sign in screen.
  - The moon/sun button switches cleanly between light and dark themes, **Skip to content** moves keyboard focus to the main content, the **ai4good** logo goes to the Dashboard, and the navigation links (phone menu and desktop sidebar) open their screens.

---

### 2. Does not work

1. **Saying "I'm not sure yet. Keep it open." leaves the exact same question card open in the chat**
   - *Pages:* Planning chat as it opens (phone 390×844 and desktop 1440×900).
   - *Steps:* Tap **I'm not sure yet. Keep it open.** on "What should improve first?" (or "Who should book volunteers into shifts?"), then tap **Send**.
   - *What happened:* The AI replies "That stays open in your brief. I will not invent an answer," and **Questions** marks it "Not sure — Stays open in your brief." Even so, the full question card stays right there in the chat with all its buttons active — and if I tap **I'm not sure yet. Keep it open.** and **Send** on it a second time, it sends again and skips another question while still leaving that card on screen.

2. **Halfway-through phone chats open showing one question while the typing box is aimed at a different question**
   - *Pages:* Planning chat halfway through with 3 free replies left, halfway through with paid fuel, and no free replies left today (phone 390×844).
   - *Steps:* Open any of the three halfway-through chats on the phone. The screen lands on the choices "Name and phone only" and "Name, phone and email" (with the question heading cut off at the top). Without scrolling up, type an answer for that question ("Just first name and phone number") into **Reply to ai4good AI** and tap **Send** (tested on the 3-free-replies screen).
   - *What happened:* Because the small grey line above the box quietly says `Answering: Who will look after the tool?` (a different card hidden higher up), my answer about volunteer personal information was saved under **Maintenance owner** instead of **Information handled**.

3. **Editing the brief after publishing quietly unpublishes the project without warning**
   - *Page:* Review before finishing (phone 390×844).
   - *Steps:* Tick the boxes, tap **Finish chat**, tap **Find a volunteer**, and tap **Publish brief** (the screen says "Your project is published", and earlier promised "You can still edit the brief until a volunteer starts work"). Since there are no **Edit** buttons on the published brief, tap **Back to the chat → Your brief → Edit The need**, change the wording, tap **Save**, then return to **Review**.
   - *What happened:* Saving the edit quietly removed the "Published · volunteers can see it" status and sent me all the way back to the unfinished **Review before you finish** screen, with no warning that editing would take my project down.

4. **Clicking "Find a volunteer" on the Volunteer match page bounces back to another "Find a volunteer" button**
   - *Page:* Volunteer match (opened from the left menu after finishing the chat on Review before finishing, desktop 1440×900).
   - *Steps:* Finish the chat on Review before finishing, click **3 Volunteer match** in the left menu, and then click the **Find a volunteer** button on that page.
   - *What happened:* Instead of opening the "What volunteers will see" preview so I can publish, it sent me back to **Discovery review** (`Your saved brief`), where I had to click a second **Find a volunteer** button to actually see the volunteer preview.

---

### 3. Usability hints

- **Show free replies left from the very beginning:** When the chat first opens, I couldn’t tell how many free replies I had left today until I tapped **Account** and spotted **Reply limits · 10 free today** inside. Showing a small reassuring line right away (not only once I’m down to 3 left) would stop me worrying about spending our budget.
- **Make file format limits clear before I try to upload a spreadsheet:** We keep our rota in a spreadsheet and the AI specifically asks for a rota or sign-up sheet, so getting an error when I picked a `.csv` file was frustrating. Saying "PDF or picture only — a screenshot of your spreadsheet works great" right on the **Your files** card would help.
- **Explain "hold" and remind me I can wait until midnight instead of paying $50:** On the paid-fuel screen, "$0.25 hold per reply", "The shown fuel already excludes the hold", and "Buy fuel — The minimum is $50" sounded alarming for a small kitchen budget. Plain wording for "hold" and a reminder next to **Buy fuel** ("Or wait until 00:00 for 10 more free replies") would make me feel much safer.
- **Keep question headings visible and stop the bottom bar covering Undo on my phone:** On my phone, the halfway-through chats open scrolled partway past the top of a question card so the question itself is cut off. Also, on **Review before you finish**, the sticky black **Go to Finish chat** button overlaps the bottom edge of the **Added to your brief … Undo** banner.
- **Put Edit buttons directly on the saved brief (or explain how to edit after finishing):** After finishing, the screen promises "You can still edit the brief until a volunteer starts work," yet all the **Edit** buttons vanish from the brief itself — I only found them by going **Back to the chat → Your brief**. Adding a clear **Edit brief** button (and a warning if editing unpublishes) would make this much clearer.
- **Simplify a few technical phrases and clean up minor rough edges:** Terms like `PRD step`, `Data: Tier 1`, `MIT licence`, and preview labels like `Astra · fixture mock` felt technical to me; plain English explanations would help. Also, desktop has two different buttons (**DO** and **Account**) right next to each other that open the exact same box, pressing **Enter** in the chat box adds a new line instead of sending, and on the review page **YOUR FILES** shows a blank space when no files are added (saying "No files added yet", like **CAUSE** does, would look finished).

4
