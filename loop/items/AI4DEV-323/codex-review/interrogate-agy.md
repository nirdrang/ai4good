### Findings

All four findings below are reproduced by [repro-323.mjs](file:///home/user/reviews/323-int/agy/repro-323.mjs) in this worktree against the served boards in `/mnt/project-files/ngo-credit-review/round-6/boards/` (verified identical to [design/canvas/ngo-credit/project/](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/)) and [.taskmaster/docs/acceptance/at-req-007.md](file:///home/user/reviews/323-int/agy/.taskmaster/docs/acceptance/at-req-007.md).

---

#### 1. Misplaced commas with leading zeros (`0,005`, `0,100`, `00,005`) are accepted as whole-dollar amounts and move credit (board contradicts AT-007.50)

In [Main.dc.html](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/Main.dc.html#L156), `cents(t)` uses `\d{1,3}(,\d{3})+`, which allows a leading `0` before a thousands-separator comma. As a result, a decimal-comma input with three fractional digits such as `0,005` or `0,100` (or `00,005`) is accepted as `$5.00` or `$100.00` and moves credit instead of being refused.

- **Exact command:**
  ```bash
  node repro-323.mjs
  ```
- **Output printed:**
  ```text
  --- Finding 1: leading-zero comma inputs accepted as dollars ---
  0,005 {"error":null,"moved":"$5.00 added to Volunteer scheduling.","left":"$10.00"}
  0,100 {"error":null,"moved":"$100.00 added to Volunteer scheduling.","left":"$105.00"}
  00,005 {"error":null,"moved":"$5.00 added to Volunteer scheduling.","left":"$10.00"}
  ```
- **Output the intent requires:**
  Per AT-007.50 ("a comma in the wrong place (`,005`, `12,50`) ... Then `credit-amount-error` states the reason in place of `credit-available`, ... focus is on `credit-amount`, and no credit moves"), each of `0,005`, `0,100`, and `00,005` must produce `"error": "Enter an amount in dollars and cents, for example 12.50."`, `"moved": null`, and `"left": "$5.00"`.

---

#### 2. Finishing a move that empties available credit steals focus from the Settings project row to the Settings heading and jumps scroll to top (board contradicts AT-007.48 and AT-007.53)

In [Main.dc.html](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/Main.dc.html#L192), `if (s.dir === 'add' ? s.donated === c : p.left - p.held === c) this.toHeading();` runs without checking `this.state.view === 'move'`. When the admin starts a move that uses all donated credit (`$180` on `PhoneProject.dc.html`) or all movable project credit (`All $4.40` on `PhoneHeld.dc.html`) and returns to Settings via `credit-back` while the move runs, Settings correctly focuses `credit-project` (`volunteer-scheduling`) — then 700 ms later the completion callback calls `this.toHeading()`, moving focus to `<h1>Settings</h1>` and resetting `scrollTop` to `0`.

- **Exact command:**
  ```bash
  node repro-323.mjs
  ```
- **Output printed:**
  ```text
  --- Finding 2: background emptying move steals focus & scrolls Settings ---
  PhoneProject beforeFinish: {"h1":"Settings","moving":"Adding credit to Volunteer scheduling…","active":"BUTTON:credit-project:volunteer-scheduling","scrollTop":109}
  PhoneProject afterFinish:  {"h1":"Settings","moved":"$180.00 added to Volunteer scheduling.","active":"H1::Settings","scrollTop":0}
  PhoneHeld beforeFinish:    {"moving":"Moving credit back from Volunteer scheduling…","active":"BUTTON:credit-project:volunteer-scheduling"}
  PhoneHeld afterFinish:     {"moved":"$4.40 moved back from Volunteer scheduling. You now have $184.40 of donated credit.","active":"H1::Settings"}
  ```
- **Output the intent requires:**
  Per AT-007.48 (`credit-back` returns to Settings with focus on that project's row), AT-007.49/AT-007.51 (moving credit while returning to Settings shows the result there), and AT-007.53 (focus moves to the heading when a page opens or when a move on the credit page replaces the form because nothing more can move), when the move completes while the admin is on Settings, `active` must remain `"BUTTON:credit-project:volunteer-scheduling"` and `scrollTop` must stay unchanged (`109`).

---

#### 3. Move-back quick amounts (`$5`, `$10`, `$25`, plus `All` above `$25.00`) are on the boards but uncovered by AT-007.48 and AT-007.49

In [Main.dc.html](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/Main.dc.html#L169-L170), Move back offers `$5`, `$10`, `$25` (below the project's movable credit) and always appends `All <amount>` even when more than `$25.00` can move back. In [.taskmaster/docs/acceptance/at-req-007.md](file:///home/user/reviews/323-int/agy/.taskmaster/docs/acceptance/at-req-007.md#L87-L88), AT-007.48 scopes the quick-amount rule to donated credit (`only those below the donated credit are offered, and "All" with the whole amount is offered when $25.00 or less is left`), and AT-007.49 mentions only the `"All"` button on `credit-back-tab`, without covering `$5`/`$10`/`$25` on Move back or offering `"All"` above `$25.00`.

- **Exact command:**
  ```bash
  node repro-323.mjs
  ```
- **Output printed:**
  ```text
  --- Finding 3: Move back quick amounts above $25 on PhoneNoDonated ---
  Move back quick buttons ($165.00 left): ["$5","$10","$25","All $165.00"]
  ```
- **Output the intent requires:**
  Every behavior on the boards must be covered by an acceptance test and match it. Either AT-007.48/AT-007.49 should explicitly specify Move back's quick amounts (`$5`, `$10`, `$25` below movable credit, plus `"All"` regardless of whether more than `$25.00` is left), or the board should match a single rule stated in the tests.

---

#### 4. The non-cash, US-dollars, and usage explanation on both pages (and the self-project empty-Add message) are on the boards and required by REQ-006, but no acceptance test covers them

Both Settings ([Main.dc.html](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/Main.dc.html#L54)) and the project credit page ([Main.dc.html](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/Main.dc.html#L132)) display: `"Credit pays for planning chat replies after the free ones each day. A project also needs credit before ai4good can invite a volunteer. It cannot be paid out as money. Amounts are in US dollars."` The new REQ-006 paragraph in [.taskmaster/docs/requirements/req-006.md](file:///home/user/reviews/323-int/agy/.taskmaster/docs/requirements/req-006.md#L36) also states `"Only ai4good adds donated credit, and it cannot be paid out as money."` In addition, when no donated credit is left and no other project holds credit but the current project does ([Main.dc.html](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/Main.dc.html#L233)), `credit-nothing-to-move` tells the admin `"You can move unused credit back from this project."` None of AT-007.47 through AT-007.53 test any of these behaviors.

- **Exact command:**
  ```bash
  node repro-323.mjs
  ```
- **Output printed:**
  ```text
  --- Finding 4: non-cash / currency / usage notice & self-project empty-Add guidance on boards vs AT-007.47..53 ---
  Settings notice: "Credit pays for planning chat replies after the free ones each day. A project also needs credit before ai4good can invite a volunteer. It cannot be paid out as money. Amounts are in US dollars."
  Project notice:  "Credit pays for planning chat replies after the free ones each day. A project also needs credit before ai4good can invite a volunteer. It cannot be paid out as money. Amounts are in US dollars."
  Self-project empty Add: "You have no donated credit left to add. You can move unused credit back from this project. Only ai4good adds more."
  AT-007.47..53 mentions: [{"phrase":"paid out","inAT47to53":false},{"phrase":"US dollars","inAT47to53":false},{"phrase":"free","inAT47to53":false},{"phrase":"volunteer","inAT47to53":false},{"phrase":"from this project","inAT47to53":false}]
  ```
- **Output the intent requires:**
  AT-007.47–AT-007.53 should assert the non-cash, US-dollars, free-replies, and volunteer-invitation notice on Settings and the project credit page, as well as the empty-Add message pointing the admin to move credit back from the current project when it holds unused credit and no other project does.

---

### Commands Run and Output

1. **Git head, status, and diff stat**
   - Command: `pwd && git rev-parse HEAD && git status --short && git diff --stat origin/main...HEAD`
   - Output: `/home/user/reviews/323-int/agy`, commit `6fa1b9a4dc0b1f77d1ea32347c49959b30d1f755`, clean status, 37 files changed, 1647 insertions(+), 1 deletion(-).

2. **Required acceptance checks**
   - Command: `bun run at:check req-007 && bun run at:verify req-007 --tier loop --expect`
   - Output:
     ```text
     at:check req-007 — 50 P0 in the acceptance file, 50 registered in the suite
     RESULT: 50 P0 ids in bijection
     at:verify req-007 --tier loop
     50 P0: 22 green, 28 red, 0 missing
     EXPECTED: the run matches /home/user/reviews/323-int/agy/tests/at/expected/req-007.json exactly (22 declared green, 28 declared red)
     ```

3. **Verify no `src/` or `supabase/` changes and no removed earlier requirement text**
   - Command: `git diff origin/main...HEAD -- src/ supabase/ && echo "NO_SRC_OR_SUPABASE_DIFF"`
   - Output: `NO_SRC_OR_SUPABASE_DIFF`
   - Command: `git diff origin/main...HEAD | grep -E '^(diff --git|---|\+\+\+|-)' | grep -v '^---'`
   - Output: Only one removed line in the entire diff, the Coverage check summary line in [loop/decomp/req-007.md](file:///home/user/reviews/323-int/agy/loop/decomp/req-007.md#L57). Zero earlier requirement text removed or altered.

4. **Verify REQ-006 paragraph equality across the three PRD files**
   - Command: Python check comparing the `"Pilot credit in Settings"` paragraph in [.taskmaster/docs/prd-mvp.md](file:///home/user/reviews/323-int/agy/.taskmaster/docs/prd-mvp.md#L303), [.taskmaster/docs/requirements/req-006.md](file:///home/user/reviews/323-int/agy/.taskmaster/docs/requirements/req-006.md#L36), and [loop/out/pure-s3-req-001-006.md](file:///home/user/reviews/323-int/agy/loop/out/pure-s3-req-001-006.md#L171).
   - Output: `ALL IDENTICAL: True`

5. **Compare repo boards with `/mnt/project-files/ngo-credit-review/round-6/boards/`**
   - Command: `ls -la /mnt/project-files/ngo-credit-review/round-6/boards/ && diff -ru --exclude=support.js design/canvas/ngo-credit/project/ /mnt/project-files/ngo-credit-review/round-6/boards/`
   - Output: `Only in design/canvas/ngo-credit/project/: canvas.json` (all 10 `.dc.html` boards are byte-for-byte identical).

6. **Tree and assembly checks (known pre-existing failures only)**
   - Command: `pwsh -File loop/decomp/check-tree.ps1; echo "---"; pwsh -File loop/assemble-pure.ps1 -Check`
   - Output: `check-tree.ps1` failed only on the known pre-existing items (`req-001 missing=[50]`, `req-004 missing=[75] extra=[12 13 15 80]`, `req-007 missing=[45 46]`, `GRAPH OK`); `assemble-pure.ps1 -Check` reported `VERIFY OK 29 REQ headings · 0 decision refs · 0 banned words · 0 FFFD · 63 RM refs all in roadmap` and only the two known older `CHECK DIFF` lines (`Discovery interface` and `Admin enforce-match`).

7. **JSON/JSONL & testid cross-checks**
   - Commands: Node check on [design/astra/screens.json](file:///home/user/reviews/323-int/agy/design/astra/screens.json), [loop/state/decisions.jsonl](file:///home/user/reviews/323-int/agy/loop/state/decisions.jsonl), and [tests/at/expected/req-007.json](file:///home/user/reviews/323-int/agy/tests/at/expected/req-007.json); Python cross-check of `data-testid`s, REQ-006 clauses, AT-007.47..53, and [canvas.json](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/project/canvas.json).
   - Output: Valid JSON/JSONL, no duplicate decision ids, `AT-007.47`–`AT-007.53` present in both `loop` (28 red) and `integration` (26 red) tiers of `tests/at/expected/req-007.json`, `canvas.json` boards and order match the 10 `.dc.html` files, every `data-testid` in AT-007.47–AT-007.53 exists in `Main.dc.html`, and REQ-006's non-cash clause (`paid out` / `money`) plus board disclosures (`US dollars`, `free`, `volunteer`) are absent from AT-007.47–AT-007.53.

8. **Headless Chrome / Playwright interactive probes on all 10 boards**
   - Smoke test of all 10 boards (`390×844` phone, `1280×900` desktop): no horizontal overflow (`overflowX: false`, `docOverflow: false`), minimum control height `44px`.
   - Validation & layout-shift probe on `PhoneProject.dc.html` and `PhoneHeld.dc.html`: `submitY` stayed constant (`532` on `PhoneProject`, `574` on `PhoneHeld`) across empty, `0`, `-5`, `abc`, `,005`, `12,50`, `1.234`, `200`, `$10`, `.50`, `1,000.00`; invalid submits focused `credit-amount`; `PhoneNoDonated` Move back (`$5`, `$10`, `$25`, `All $165.00`) fit within `390px` (`dlgScrollW: 390`).
   - Busy-state force-click probe (`+55ms` inside the 700 ms move window): `credit-amount` was `readOnly: true` and ignored typed keys, direction tabs and `credit-project` rows ignored clicks and had `opacity: 0.55` / `aria-disabled="true"`, quick amounts were `disabled: true`, double-click on `credit-move-submit` moved credit once (`$5.00 → $15.00`).
   - State-flow probes (`PhoneNoProjects`, `PhoneNoCredit`, `PhoneFails`, `PhoneChanged`, `PhoneNoDonated`, `PhoneHeld`, `Desktop`, `DesktopProject`, leave-Settings-while-moving, Enter retry, quick-amount thresholds `$25/$10/$5/$0.50/$0.00`): all matched their board logic, and uncovered Findings 1–4.
   - Keyboard & navigation probe: Tab/Shift+Tab reached all controls in reading order with `solid 3px rgb(37, 99, 235)` focus rings; Enter opened a project and submitted amounts; Tab leaving the dialog after the last button and browser Back leaving the standalone HTML board matched the preview limits already documented in [design/canvas/ngo-credit/review.md](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/review.md#L21) and [review.md](file:///home/user/reviews/323-int/agy/design/canvas/ngo-credit/review.md#L138).

9. **Consolidated repro script and final status**
   - Command: `node repro-323.mjs && git status --short`
   - Output: Produced the exact outputs quoted in Findings 1–4 above, and `?? repro-323.mjs` (no tracked files modified, nothing staged or committed).