I am running an automated browser pass to inspect the scrolled views, menu, credits view, and discussion views across all three pages. Waiting for it to finish.
Waiting for the edge-case browser test run to finish.
Waiting for the final browser edge-case test run to finish.
I checked on our Harbor Kitchen app on my phone between shifts to see if Priya was waiting on me, how close the app is to being ready, what got done this week, how our credits look, and to chime in on the chat and reminder emails discussion. Everything I tapped responded properly.

### 1. Works

**Menu and moving between pages (on Questions and updates, Project chat, and Your app so far)**
- **Top-left menu button (`☰ 1`)**: Opens the side menu showing the red `1` badge when Priya has a question waiting for me. Tapping the button again, tapping outside the menu, or pressing Escape closes it cleanly.
- **Menu links (`Project chat`, `Questions and updates`, `Project progress`, and `Reminder emails` under Discussions you are in)**: Each one opens the right screen from any of the three pages.
- **Top-right `Credits` button**: Opens the Project credits page from any screen (including inside the Reminder emails discussion and even if the menu is open, which closes the menu automatically). Tapping `Credits` a second time, or tapping `← Back`, takes me right back to the exact screen I was on before.

**Questions and updates (`NgoHome`)**
- **Seeing if anyone is waiting on me**: Right at the top under `Questions from Priya · 1`, I immediately saw Priya's question about whether volunteers pick their own role (cook, driver, server) or if I assign it later, along with Priya's suggestion.
- **Picking an answer choice**: All four choice buttons highlight clearly when tapped. Choosing any of the first three enables `Send answer to Priya`. Choosing `Something else` changes the text box label from `Anything to add (optional)` to `Your answer, in your words` and keeps `Send answer to Priya` disabled until I actually type something (spaces alone do not let me send a blank answer).
- **Optional note box (`Anything to add (optional)`)**: Lets me add extra kitchen context, and pressing Enter sends my answer once I have picked a choice. It stays disabled if I type a note without picking one of the choices first.
- **`Ask the AI helper about this` button**: Opens `Project chat` with a little tag above the typing box (`About Priya’s question on choosing roles at sign-up`) and puts my cursor in the box so I can ask right away. When I asked which option is easier for older volunteers, the AI helper answered directly about Priya's role choices and her suggestion. When I went back to `Questions and updates`, the choice and note I had started were still there.
- **`Send answer to Priya` button**: Sends my answer and updates everything right away—the count changes to `Questions from Priya · 0`, the red `1` badge disappears from the menu button and inside the menu, `Project progress` updates to `0 from you` and `your answer is with Priya`, `Project credits` updates `Shift roles` from `Waiting on you` to `Waiting on Priya`, and the AI helper in `Project chat` stops saying Priya is waiting on me.
- **`Change my answer` and `Keep my old answer` buttons**: After sending, tapping `Change my answer` brings back the question with my previous choice and note (or my custom `Something else` text) filled in so I can edit and resend. Tapping `Keep my old answer` throws away any half-finished edits and puts my sent answer back safely.
- **`Open the discussion` button**: Opens the `Reminder emails` discussion that Priya invited me to.
- **`What changed this week`**: Scrolling down shows the plain-English summary of what finished, what is being checked or built, and that we have plenty of credits left (about 3 more weeks).

**Project chat (`NgoChat`)**
- **Typing and sending messages (`Ask about the project` + `Send` or Enter)**: `Send` stays greyed out when the box is empty or only has spaces. Once I type a question—like when the app will be ready, whether we are running out of credits, whether volunteers can swap shifts, or what Priya is waiting on—tapping `Send` or pressing Enter posts my message, clears the box, scrolls to the latest reply, and gives an AI helper reply that matches the rest of the app (and updates once I answer Priya).
- **Removing the question tag (`×`)**: When I come in from `Ask the AI helper about this`, tapping `×` on `About Priya’s question on choosing roles at sign-up` clears the tag cleanly so I can ask about something else.

**Your app so far (`NgoProgress`)**
- **Checking progress and what 100% means**: Clearly shows `40%` (`10 of 25 steps done`), explains that 100% is the 5 things I asked for split by Priya into 7 parts and 25 steps (set on Dec 10), shows the weekly pace (`4` steps Dec 8, `6` steps this week, `15 steps left`), and lists each of our 5 requests with its progress.
- **`1 from you` link (under `Waiting on answers`)**: Takes me straight to Priya's question on `Questions and updates`. Once I answer, it turns into plain `0 from you`.
- **`Answer Priya’s question` button (under `Volunteers sign up for shifts`)**: Also takes me straight to Priya's question, and disappears once I answer.
- **`Open the discussion` button (under `Reminders before a shift`)**: Opens the `Reminder emails` discussion.

**Reminder emails discussion (opened from any of the three pages)**
- **Reading progress and replying (`Reply in this discussion` + `Send` or Enter)**: Shows the 5 steps for reminder emails, what the AI was asked to do, and the thread with my earlier WhatsApp question. `Send` stays disabled when the box is empty or just spaces; typing a reply and tapping `Send` or pressing Enter adds my message to the thread, clears the box, and gets an acknowledgement that nothing changes until Priya decides with me.
- **`← Project chat` button**: Takes me to `Project chat`, keeping any messages I already sent during that visit.

**Project credits (opened from the top bar on any page)**
- **Checking if credits are running out**: Clearly shows the green bar (`Credits: plenty left`, about 3 more weeks at this pace), explains what green, yellow, and red mean, reassures me I will be told early if it turns yellow, and lists which parts used the credits so far.

### 2. Does not work

None—every button, link, field, menu item, and way between pages did what it was supposed to do.

### 3. Usability hints

- **The "waiting" numbers on Your app so far look like they do not add up after I answer Priya**: Once I send my answer about roles, the boxes still say `2 parts waiting`, while the line right underneath says `Waiting on answers: 0 from you, 1 from Priya`. Between shifts I worried for a second that I had missed a second question before realizing the second part is waiting on Priya to apply my answer (`your answer is with Priya`). Changing that line to say something like `0 from you, 2 with Priya (1 question, 1 answer to review)` would remove that moment of worry.
- **No direct way back from the Reminder emails discussion to where I came from**: When I open the `Reminder emails` discussion from `Questions and updates` or `Your app so far`, the only arrow button says `← Project chat`, which takes me to the chat instead of back to the screen I was just reading. A `← Back` button at the top—just like the one on `Project credits`—would feel much more natural on a phone.
- **Lots of scrolling in the Reminder emails discussion before seeing the latest replies**: On my phone screen, the summary box, the 5-step checklist, and the "What the AI was asked to do" box fill almost the whole screen, so I have to scroll past old updates from Dec 10 and Dec 11 to reach the newest replies. Also, the `Results` box sits underneath the `Reply in this discussion` box, where it is easy to miss. Making the top info collapsible or putting the newest messages closer to the top would make quick check-ins between shifts faster.
- **A couple of technical words crept in**: In `Project chat`, when I asked about shift swaps, the AI helper said `"It starts after the sign-up form is merged"`, and on `Your app so far`, `Sign in` says `"Verified and closed"`. Words like "merged" and "closed" feel like programmer talk—plain words like "finished" or "ready to use" (like on the home page) would be clearer for me.
- **Some questions in Project chat only got a generic "I shared this with Priya" reply**: When I asked how to export volunteer hours for our grant report or whether volunteers can sign in without a Google account, the AI helper just passed it to Priya instead of telling me what is already planned (like that hours export is still being built and Google sign-in is what is done so far). Even a one-line status answer before passing it to Priya would help.
- **Finding Progress and Chat from the home screen takes guessing the menu**: On `Questions and updates`, there is no visible button or tab to jump to `Your app so far` or `Project chat`, and `What changed this week` is pushed almost completely below the screen by Priya's question card. Simple bottom tabs for `Updates`, `Progress`, and `Chat`—or a quick `"40% done — see progress"` link near `Hi Maya`—would let me check how close the app is in one tap.
- **Small wording and display nits**:
  - At the top of every page, our project name gets cut off to `Harbor Kitchen · Volunteer schedu...`.
  - When I tap `Change my answer`, the heading still says `Questions from Priya · 0` right above the open question form, which feels slightly strange while I am editing.
  - On `Your app so far`, `Export hours for grant reports` says `0 of 3 steps · 0%` even though it is under `Requests in progress`, and `Requests not started · 0` takes up space even when nothing is in it—hiding empty sections and noting `"Just started"` on 0% in-progress items would read more cleanly.

ALL WORKS
