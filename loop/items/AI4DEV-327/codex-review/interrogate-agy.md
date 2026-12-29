## Findings

### 1. Stopping a ready-for-review thread (`Who is coming page`) is a dead end with no `Confirm stop` button
- **Affected files:** [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L336-L340), [Phone.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Phone.dc.html#L335-L339), [DeskReview.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/DeskReview.dc.html)
- **Exact command:**
  ```bash
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/probe_wave3.js
  # and phone repro:
  node -e 'const { chromium } = require("/opt/node-tools/node_modules/playwright"); (async () => { const browser = await chromium.launch({ headless: true }); const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); await page.goto("http://127.0.0.1:48731/Phone.dc.html", { waitUntil: "networkidle" }); await page.waitForTimeout(250); await page.locator("[data-testid=\"chat-input\"]").fill("stop Who is coming page"); await page.locator("[data-testid=\"chat-send\"]").click(); await page.waitForTimeout(200); console.log("Phone h1:", await page.locator("h1").first().innerText()); console.log("Phone header buttons:", await page.locator("[data-testid=\"thread-header\"] button").allInnerTexts()); console.log("Phone thread-stop count:", await page.locator("[data-testid=\"thread-stop\"]").count()); await browser.close(); })();'
  ```
- **Output printed:**
  ```text
  === W3-1: Stop on Ready-for-review thread t3 (missing Confirm stop button!) ===
    In DeskReview after typing "stop":
      AI reply: [
    'Press Confirm stop at the top to stop this thread, or Cancel to keep it.'
  ]
      thread-stop button count: 0
      thread-cancel button count: 1
      All header buttons: [ 'Invite Maya (NGO)', 'Approve and merge', 'Cancel' ]
    From Project chat "stop Who is coming page":
      Navigated to h1: Who is coming page
      Header buttons: [ 'Invite Maya (NGO)', 'Approve and merge', 'Cancel' ] thread-stop count: 0
      Chat AI said: [
    'I opened Who is coming page. Press Confirm stop to stop it; I never stop a thread without that.'
  ]
  Phone h1: Who is coming page
  Phone header buttons: [ 'Invite Maya (NGO)', 'Approve and merge', 'Cancel' ]
  Phone thread-stop count: 0
  ```
- **Output the intent requires:** Under AT-026.35 and AT-026.42 ([at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L67-L74)), asking to stop a thread opens the thread and shows the `Confirm stop` button (`thread-stop`) alongside `Cancel` (`thread-cancel`) — or, if a review thread cannot be stopped, the reply must say so rather than setting `confirmStop` and telling the volunteer to press a `Confirm stop` button that is hidden by `canControl: live(tid) && raw !== 'review' && isDev`.

---

### 2. NGO Credits page (`credits-used-by`) leaks per-dev-item credit burn and dev-item statuses, contradicting REQ-034, d82, REQ-026, and AT-026.02
- **Affected files:** [Phone.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Phone.dc.html#L872-L874), [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L873-L874), [at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L12), [req-034.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-034.md#L4-L12), [at-req-034.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-034.md#L47)
- **Exact command:**
  ```bash
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/test_boards.js
  ```
- **Output printed:**
  ```text
  [Probe A - NGO Phone Credits (via NgoHome)]
    used-by: What used the credits | Planning chats with you | Finished | Who is coming page | Being checked | Shift sign-up form | Waiting on Priya | Google sign-in | Done | Reminder emails | Being built | Shift roles | Waiting on you | Hours export | Being built
  ```
- **Output the intent requires:** REQ-034 ([req-034.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-034.md#L4-L12)), decision `d82` ([decisions.jsonl](file:///home/user/reviews/327-int/agy/loop/state/decisions.jsonl)), and AT-034.13 ([at-req-034.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-034.md#L47)) require that NGO burn aggregation is strictly **per PM-tree requirement** and NGO-facing categories, never finer (`Shift sign-up form` / `D-4` and `Shift roles` / `D-5` are two dev-tree items under one PM requirement `R-1 Volunteers sign up for shifts`). Likewise, REQ-026 ([req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-026.md#L7)) and AT-026.02 ([at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L12)) allow only two dev-derived exceptions on NGO surfaces (parts/steps counts on PM-tree items, and threads the NGO was invited into). On the NGO Credits page, "What used the credits" must aggregate by PM requirement (and NGO categories), not by uninvited dev-tree items and their dev-item statuses.

---

### 3. Accepting an NGO suggestion under a no-message rule records acceptance only in private chat, contradicting REQ-025, AT-025.10, REQ-026, and d121
- **Affected files:** [at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L71), [req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-026.md#L17), [req-025.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-025.md#L6), [at-req-025.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-025.md#L10-L11), [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L884)
- **Exact command:**
  ```bash
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/probe_wave2.js
  ```
- **Output printed:**
  ```text
  === W2-1: "Never remind Maya" rule over-blocking ===
    Accept recorded in t2 discussion under "Never remind Maya": false
    Accept chat message: [
    'You accepted S-1 Could the reminder also go by WhatsApp on the PM board.',
    'You accepted S-1 Could the reminder also go by WhatsApp. It is now a requirement on the PM board in your name. Your rule in Memory says not to message Maya, so I kept your acceptance here in the project chat and told her nothing. It may need a paid service: I bring you the price before anything paid starts. I file its build items on the dev board at the next board check and start the first one under your push.'
  ]
  ```
- **Output the intent requires:** REQ-025 ([req-025.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-025.md#L6)), AT-025.10 ([at-req-025.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-025.md#L11)), REQ-026 ([req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-026.md#L17)), and `d121` all require that acceptance be recorded **in the project discussion** (the NGO-visible thread) AND the linked PM requirement be created before work starts; AT-025.10 explicitly rules that `"a volunteer acceptance OUTSIDE the project thread"` keeps the addition out of scope. AT-026.39 and the boards instead allow accepting into scope and starting work while keeping the acceptance solely in the volunteer's private coordinator chat (`k: 'ai'`, filtered out of `ngoFeed`).

---

### 4. Volunteer Credits boards omit the pilot credit statement required by AT-026.38, and `How.dc.html` contradicts d117 and d67
- **Affected files:** [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L476), [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L869), [DeskCredits.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/DeskCredits.dc.html), [PhoneCredits.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/PhoneCredits.dc.html), [How.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/How.dc.html#L49-L82), [at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L70)
- **Exact commands:**
  ```bash
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/test_boards.js
  grep -nE "prepaid credits|who pays in the pilot|Red: almost empty" design/canvas/coordinator/project/How.dc.html design/canvas/coordinator/project/Main.dc.html
  ```
- **Output printed:**
  ```text
  [Probe A - Volunteer Desktop Credits]
    gauge: Credits: plenty left | At this pace it lasts about 3 more weeks. The push can keep going. Your coordinator warns early if this turns yellow. | Green: plenty, work goes on | Yellow: getting low, the NGO is told early | Red: almost empty, work stops until more credits are added
    mentions ai4good gives: false

  [Probe A - Volunteer Phone Credits]
    gauge: Credits: plenty left | At this pace it lasts about 3 more weeks. The push can keep going. Your coordinator warns early if this turns yellow. | Green: plenty, work goes on | Yellow: getting low, the NGO is told early | Red: almost empty, work stops until more credits are added
    mentions ai4good gives: false

  design/canvas/coordinator/project/How.dc.html:49:<li>The NGO's prepaid credits pay for the AI. People see a bar, not dollar figures.</li>
  design/canvas/coordinator/project/How.dc.html:50:<li>Green: plenty, the push keeps going. Yellow: getting low, the coordinator tells the NGO early. Red: almost empty, the push stops until the NGO tops up.</li>
  design/canvas/coordinator/project/How.dc.html:82:<p style="margin: 0; font-size: 13px; color: #64748b">Mock for review. Sample data only. Not decided: the runtime, who pays in the pilot, and the open decisions in the proactive dev coordinator topic.</p>
  design/canvas/coordinator/project/Main.dc.html:476:<span style="display: inline-flex; gap: 6px; align-items: center"><span style="width: 12px; height: 12px; border-radius: 3px; background: #dc2626"></span><span>Red: almost empty, work stops until {{ fuel.whoTops }}</span></span>
  ```
- **Output the intent requires:**
  - AT-026.38 says `"When any participant opens it ... in the pilot the words say that ai4good gives the credits"`; `DeskCredits.dc.html` and `PhoneCredits.dc.html` (volunteer views) omit that statement completely (`mentions ai4good gives: false`), showing it only to the NGO.
  - `How.dc.html` says `"The NGO's prepaid credits pay for the AI"` and `"Not decided: ... who pays in the pilot"`, contradicting decision `d117` (2026-12-18: ai4good grants the pilot credits).
  - Both `Main.dc.html` (`pctFree <= 15`, `"Red: almost empty, work stops"`) and `How.dc.html` (`"Red: almost empty, the push stops"`) state that work stops when credits are "almost empty", contradicting decision `d67` (`20% NGO warning, 5% volunteer warning, 0% state flips to blocking ... No fuzzy pre-0% zone`).

---

### 5. Memory rule `"Never remind Maya"` over-blocks non-reminder actions (inviting Maya, posting new questions, and accepting suggestions)
- **Affected files:** [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L590), [Phone.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Phone.dc.html#L589), [at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L68-L69)
- **Exact command:**
  ```bash
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/probe_wave2.js
  ```
- **Output printed:**
  ```text
  === W2-1: "Never remind Maya" rule over-blocking ===
    Invite blocked by "Never remind Maya": true [
    'Your rule in Memory says not to message Maya, so I did not invite her. Press Invite Maya again to make one exception.',
    'Ask Maya (NGO) instead'
  ]
    Post question blocked by "Never remind Maya": true [
    'Your rule in Memory says not to message Maya, so I did not post it. Press Post to Maya again to make one exception.',
    'Post to Maya'
  ]
    Accept recorded in t2 discussion under "Never remind Maya": false
  ```
- **Output the intent requires:** AT-026.37 specifies that `a "never remind" rule stops a reminder until the volunteer makes an exception`, distinct from AT-026.36's `"When a Memory rule forbids messages to the NGO"`. Because `noRemind` merges `remind|reminders?` with `messages?|contact|write|text|send|email|ask|tell`, a `"Never remind Maya"` rule falsely blocks inviting Maya, posting a new question to Maya, and posting an acceptance to her discussion while claiming the rule forbids messaging Maya.

---

### 6. Paused-thread answer changes and stale `typed-check` confirmations report active work on paused threads
- **Affected files:** [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L680-L685), [Phone.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Phone.dc.html#L679-L684), [at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L65-L67)
- **Exact commands:**
  ```bash
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/test_boards.js
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/probe_wave3.js
  ```
- **Output printed:**
  ```text
  [Probe E - AT-026.33 typed-check edge cases in t1]
    Status after 1st confirm: Dev board D-4 · under PM requirement R-1 Volunteers sign up for shifts | Shift sign-up form | Goal: A volunteer picks open shifts and signs up in under a minute. | 2 of 4 steps | Paused | Invite Maya (NGO) | Resume | Stop
    2nd typed-check text: Change your answer from "Warn, then let the volunteer choose" to "Block the second sign-up"?
    After 2nd confirm last lines: [
    'actually block',
    'Priya',
    'Changed decision: Block the second sign-up',
    'Thread (AI)',
    'Thanks. I rework this step to your new answer.', ...
  ]

  === W3-2: Stale typed-check when state already changed ===
    t2 paused while note typed-check open -> typed-check count: 1
    After confirming note on paused t2: [
    'Paused',
    'I added this to the current step. It shows in the pull request you review.'
  ]
    Chat pause typed-check before head-push: 1
    Chat pause typed-check AFTER head-push already paused it: 1
  ```
- **Output the intent requires:** Under AT-026.33 and AT-026.35, when a thread is manually paused, recording or changing an answer or typing into it must state that the thread stays paused and nothing starts until resumed, and a pending `typed-check` whose precondition no longer holds (paused `t2`, or an already-paused push in Project chat) should clear rather than remain confirmable.

---

### 7. Board behaviors missing from AT-026.31–AT-026.42, and PM board `R-1` fails to reflect stopped threads
- **Affected files:** [at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L63-L74), [review.md](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/review.md#L52-L67), [Main.dc.html](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/project/Main.dc.html#L879)
- **Exact commands:**
  ```bash
  python3 -c 'import re; at=open(".taskmaster/docs/acceptance/at-req-026.md").read(); g=at[at.index("## G."):at.index("## Coverage map")]; at_ids=set(re.findall(r"`([a-z][a-z0-9-]+)`", g)); m=set(re.findall(r"data-testid=\"([^\"]+)\"", open("design/canvas/coordinator/project/Main.dc.html").read())); print("Board testids absent from AT G:", sorted(m - at_ids))'
  node /root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/probe_wave3.js
  ```
- **Output printed:**
  ```text
  Board testids absent from AT G: ['board-card', 'board-push', 'card-questions', 'chat-about-clear', 'chat-action', 'chat-input', 'chat-memory-link', 'chat-send', 'chat-thread-card', 'decision-card', 'memory-handoff', 'nav-{{ n.key }}', 'ngo-answer', 'ngo-open-thread', 'pane-switch', 'plan-item', 'push-open-dev', 'push-open-pm', 'push-row', 'show-history', 'steer-input', 'steer-send', 'switch-chat', 'thread-brief', 'thread-checklist', 'thread-chip', 'thread-header', 'thread-invite', 'thread-nav', 'thread-origin', 'thread-output', 'thread-outputs', 'thread-pause', 'thread-people', 'thread-report-link', 'thread-to-chat', 'use-answer']

  === W3-3: PM board R-1 after stopping t1 and t4 ===
    PM board R-1 after stopping both t1 and t4: R-1 | Volunteers sign up for shifts | 3 dev items: sign-up form, shift roles, shift swap (not started) | 3 of 11 steps · 27% | Dev items: D-4, D-5, D-7
    PM board R-2 after stopping t2: R-2 | Reminders before a shift | 1 dev item, stopped by Priya | 2 of 5 steps · 40% | Dev items: D-6
  ```
- **Output the intent requires:**
  - Every behavior shown on the boards must have a matching acceptance test in AT-026.31–AT-026.42. The following interactive behaviors implemented on the boards (and claimed in `review.md`) are absent from AT-026.31–42:
    1. PM board cards naming their dev items and opening/highlighting them on the Dev board (`review.md` decision 13, `DeskPm.dc.html`).
    2. PM board showing `stopped` or `paused` when its thread is stopped or paused (`review.md` decision 15 cites `AT-026.34`, but `AT-026.34` never mentions the PM board — and `R-1` on `DeskPm.dc.html` is hardcoded so stopping both `t1` and `t4` leaves `R-1` unchanged).
    3. Volunteer pressing `Use answer and resume the thread` (`ngo-answer` / `use-answer`) after the NGO answers.
    4. Positive `Invite Maya (NGO)` flow (`thread-invite` -> `thread-people`, making the thread visible to the NGO in plain words and routing NGO replies into suggestions for the volunteer).
    5. Refusing future-time commands/musings (`review.md` decision 27), refusing two instructions in one message, and thread steer box refusing push/boards/Memory commands and pointing to Project chat (`review.md` decision 28 cites `AT-026.42`, which omits both).

---

### 8. `design/canvas/coordinator/review.md` contains three unreplaced template placeholders
- **Affected file:** [review.md](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/review.md#L4), [review.md](file:///home/user/reviews/327-int/agy/design/canvas/coordinator/review.md#L116-L120)
- **Exact command:**
  ```bash
  grep -nE 'VERSION|GEMINIROUND|COMPLETION' design/canvas/coordinator/review.md
  ```
- **Output printed:**
  ```text
  4:Canvas: https://claude.ai/artifact/MMzfyMadS3XcJAnhoyE9m4, version VERSION.
  116:GEMINIROUND
  120:COMPLETION
  ```
- **Output the intent requires:** Finished review record with the actual canvas version, Gemini review round results, and completion decision filled in (no template tokens).

---

### 9. `loop/decomp/req-026.md` still states `30 P0` in its header/Done contract, and REQ-026 / AT-026.03 still state "exactly two PM-projection consumers"
- **Affected files:** [req-026.md](file:///home/user/reviews/327-int/agy/loop/decomp/req-026.md#L6-L9), [req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/requirements/req-026.md#L7), [at-req-026.md](file:///home/user/reviews/327-int/agy/.taskmaster/docs/acceptance/at-req-026.md#L15)
- **Exact command:**
  ```bash
  grep -n '30 P0\|Total 42' loop/decomp/req-026.md
  ```
- **Output printed:**
  ```text
  6:sources: requirements/req-026.md · acceptance/at-req-026.md (30 P0) · architecture-notes#req-026
  9:All 30 P0 of AT-REQ-026 green at integration tier + the wiring leaf's wired re-run green + founder attestation; the panel's wired re-run rides the W4 status-panel screens, flagged.
  57:D1: 01,06 / 07 (3) · D2: 02,03 / 23,28 / 04,05 / 24 (7) · D3: 27 / 08,09 / 26 (4) · D4: 10,11,12 / 13,25 / 14,15 / 29,30 (9) · D5: 16,17 / 18,19 (4) · D6: 20,21 / 22 (3) · D7: 31-42 (12). Total 42 = suite's 42 P0; each id in exactly one leaf.
  ```
- **Output the intent requires:** `loop/decomp/req-026.md` lines 6 and 9 should say `42 P0` to match the 42 P0 acceptance tests in `at-req-026.md` and line 57. Additionally, `req-026.md` line 7 and `AT-026.03` still claim the NGO has `"exactly two PM-projection consumers — the status panel and the read-only project assistant (REQ-033) — and the panel is the only structured-tree surface"`, right beside the new coordinator screens clause that introduces the NGO `Project progress` structured board (`NgoProgress`) and NGO coordinator chat (`NgoChat`) separate from REQ-033.

*(Pre-existing base issue, one line: `pwsh -File loop/decomp/check-tree.ps1` reports the known base failures on `req-001`, `req-004`, and `req-007`; `req-026` itself passes with `42 P0 in bijection`.)*

---

## Commands Run and Outputs

1. `git status && git diff --stat origin/main...HEAD`
   - Clean working tree, 119 files changed (`7003 insertions(+), 17 deletions(-)`).
2. `bun run at:check 026`
   - `at:check req-026 — 42 P0 in the acceptance file, 42 registered in the suite` / `RESULT: 42 P0 ids in bijection` (exit 0).
3. `pwsh -File loop/assemble-pure.ps1 -Check && pwsh -File loop/decomp/check-tree.ps1`
   - `VERIFY OK 29 REQ headings · 0 decision refs · 0 banned words · 0 FFFD · 63 RM refs all in roadmap`
   - `CHECK OK assembly reproduces prd-mvp.md exactly`
   - `req-026 OK 42 P0 in bijection`, `GRAPH OK topological order exists (29 nodes)`, `RESULT: 3 FAILURE(S)` (the pre-existing `req-001`, `req-004`, `req-007`).
4. `bun run at:verify 026 --tier loop --expect`
   - `42 P0: 0 green, 42 red, 0 missing`
   - `EXPECTED: the run matches /home/user/reviews/327-int/agy/tests/at/expected/req-026.json exactly (0 declared green, 42 declared red)` (exit 0).
5. `python3` word-level diff over `loop/out/pure-s3-req-001-006.md`, `loop/out/pure-s4-req-007-012.md`, `loop/out/pure-s5-req-021-026.md`, `.taskmaster/docs/prd-mvp.md`, `.taskmaster/docs/requirements/req-026.md`, plus line-diff check on `prd-mvp.md` and isolate parity check across all 29 `.taskmaster/docs/requirements/req-*.md` files:
   - Only lines 486, 496, 503, 510 (all inside REQ-026) changed in `prd-mvp.md`; all 29 isolates match `prd-mvp.md` byte-for-byte.
6. `python3` `data-testid` comparison between `at-req-026.md` Section G, `Main.dc.html`, and `Phone.dc.html`:
   - `AT section G testids: 76` (all board handles present in `Phone.dc.html`; `menu` and `menu-badge` are phone-only; 38 board testids absent from Section G).
7. Board server + Playwright Wave 1 ([test_boards.js](file:///root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/test_boards.js)) on `http://127.0.0.1:48731`:
   - All 19 boards in `canvas.json` loaded with `errors=0`.
   - Proved Finding 2 (NGO Credits dev-item leak), Finding 4 (Volunteer Credits missing pilot wording), Finding 6 (`Probe E` paused answer change claiming `"Thanks. I rework this step to your new answer."`), and observed `Phone.dc.html?scenario=push` header pill showing `"Paused · 1 running"` while its card says `"Push off"`.
8. Playwright Wave 2 ([probe_wave2.js](file:///root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/probe_wave2.js)):
   - Proved Findings 3 and 5 (`"Never remind Maya"` blocking invite, post, and discussion acceptance), verified `AT-026.34` search/folding/Overview, `AT-026.38` scroll restoration, `AT-026.36` draft persistence, `AT-026.37` hold-start rule filtering, `AT-026.42` review thread checks, Phone sticky `step-badges` geometry (no overlap), and NGO invited thread dev-id sweep (clean).
9. Playwright Wave 3 ([probe_wave3.js](file:///root/.gemini/antigravity-cli/brain/34a26a56-6cc1-4d1c-b3a6-a46bd6fe93a9/scratch/probe_wave3.js)) + Phone one-liner repro:
   - Proved Finding 1 (`DeskReview`, `Main`, and `Phone` dead-end `Confirm stop` on `t3`), Finding 6 (`W3-2` stale `typed-check`), Finding 7 (`W3-3` PM board `R-1` unchanged after stopping `t1` and `t4`), and verified `t4` stop/restart, typing `"yes"` to confirm `pend.inChat`, NGO post-answer chat responses, editing a Memory rule to hold-start, and Phone Credits scroll restore.
10. `grep -nE 'VERSION|GEMINIROUND|COMPLETION' design/canvas/coordinator/review.md && grep -n '30 P0\|Total 42' loop/decomp/req-026.md && grep -nE "prepaid credits|who pays in the pilot|Red: almost empty" design/canvas/coordinator/project/How.dc.html design/canvas/coordinator/project/Main.dc.html`
    - Proved Findings 4, 8, and 9.
11. `git status --short`
    - Empty output (working tree clean; no files modified, staged, or committed).