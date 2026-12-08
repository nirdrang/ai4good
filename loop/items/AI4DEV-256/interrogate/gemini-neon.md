I've started a Playwright probe batch testing draft save/discard/sign-out races and layout edge cases against the running dev server; waiting for it to finish.
Running the RadioGroup keyboard check now; waiting for its remaining output.
Running `bun run at:check req-003` and `bun run typecheck`; waiting for typecheck to finish.
### Findings

#### 1. Non-phone values (parenthesized ranges/times/dates/numbers, non-ISO dates, date+time pairs, and unspaced number ranges) falsely block posting as phone numbers
- **Location**: [model.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/model.ts#L84-L100)
- **Cause**: `contactsIn` captures candidate runs with `/\+?\(?\d[\d\s().-]{5,}\d/g`, which includes a leading `(`. Every exemption in `isPhone` is anchored at `^` without stripping `(`, so any parenthesized year range `(2019-2024)`, date `(2024-05-12)`, time range `(09.00-11.30)`, number range `(1000-2000)`, or plain 7–9 digit number `(1234567)` fails all exemptions. In addition, only `YYYY-MM-DD` is exempted as a date (`12-05-2024`, `12.05.2024`, `2024.05.12`, and `2024-05-12 10:30` are all flagged), unspaced number ranges other than 4-by-4 digits (`500-1000`, `100-5000`, `1000-15000`) are flagged, and spaced ranges of plain 7-digit numbers (`1234567 - 1234568`) are flagged.
- **Exact command (pure check)**:
  ```bash
  bun -e '
  import { fieldCheck } from "./src/components/project-intake/model.ts";
  for (const c of [
    "(2019-2024)", "(2024-05-12)", "(09.00-11.30)", "(1000-2000)", "(1234567)",
    "500-1000 meals per month", "100-5000 parcels", "1000-15000 meals",
    "12-05-2024", "12.05.2024", "2024.05.12", "2024-05-12 09.00", "2024-05-12 10:30",
    "Shift 1 09.00-11.30", "1234567 (2024)", "1234567 - 1234568"
  ]) console.log(JSON.stringify(c), "=>", JSON.stringify(fieldCheck(c)));
  '
  ```
- **Output printed** (from the `model.ts` probe run):
  ```text
  "(2019-2024)" => {"contacts":["a phone number"],"name":"","health":""}
  "(2024-05-12)" => {"contacts":["a phone number"],"name":"","health":""}
  "(09.00-11.30)" => {"contacts":["a phone number"],"name":"","health":""}
  "(1000-2000)" => {"contacts":["a phone number"],"name":"","health":""}
  "(1234567)" => {"contacts":["a phone number"],"name":"","health":""}
  "500-1000 meals per month" => {"contacts":["a phone number"],"name":"","health":""}
  "100-5000 parcels" => {"contacts":["a phone number"],"name":"","health":""}
  "1000-15000 meals" => {"contacts":["a phone number"],"name":"","health":""}
  "12-05-2024" => {"contacts":["a phone number"],"name":"","health":""}
  "12.05.2024" => {"contacts":["a phone number"],"name":"","health":""}
  "2024.05.12" => {"contacts":["a phone number"],"name":"","health":""}
  "2024-05-12 09.00" => {"contacts":["a phone number"],"name":"","health":""}
  "2024-05-12 10:30" => {"contacts":["a phone number"],"name":"","health":""}
  "Shift 1 09.00-11.30" => {"contacts":["a phone number"],"name":"","health":""}
  "1234567 (2024)" => {"contacts":["a phone number"],"name":"","health":""}
  "1234567 - 1234568" => {"contacts":["a phone number"],"name":"","health":""}
  ```
  And in Chromium against `http://127.0.0.1:4471/?scenario=intake-empty#project-intake` (`TEST E`, typing `"Annual report (2019-2024)"` and `"We served 500-1000 meals on 12-05-2024 during (09.00-11.30)."`):
  ```text
  TEST E (Non-phone false positives in UI): {
    titleHint: 'The title seems to hold a phone number. The title will be public, so please remove it.',
    descHint: 'The description seems to hold a phone number. The description will be public, so please remove it.',
    blockText: 'Remove a phone number before you postThe title and description seem to hold a phone number. Contact details and addresses never go on a public card.Edit the title and description',
    submitDisabled: true
  }
  ```
- **Output the intent requires**: Times, number ranges, year ranges, dates, and plain 7 to 9 digit numbers must not be flagged as phone numbers (`contacts: []`), and posting must remain enabled (`submitDisabled: false`, no `intake-personal-block`).

---

#### 2. Street addresses with uppercase unit letters (`12A Rose Way`, `12B Oak Close`), abbreviated `St.` (`12 St. Mary Way`), or curly apostrophes (`12 King’s Road`, `12 St Mary’s Way`) bypass the address block — and several trigger a false person's-name warning on the street words
- **Location**: [model.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/model.ts#L70-L82), [model.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/model.ts#L112-L121)
- **Cause**: The second regex in `addressPatterns` omits the `i` flag (to keep `Way|Court|Close|...` capitalized) while leaving the house-number suffix lowercase-only (`[a-z]?` instead of `[A-Za-z]?`), so `"12A Rose Street"` is blocked while `"12A Rose Way"`, `"12B Oak Close"`, and `"Flat 3, 12A Rose Court"` are not matched as addresses and are not stripped before `nameIn`, causing `"Rose Way"` / `"Oak Close"` / `"Rose Court"` to be reported as a person's name. Both address regexes also reject `.` (`12 St. Mary Way`) and smart/curly apostrophes `’` (`12 St Mary’s Way`, `12 King’s Road`, `12 O’Connor Street`).
- **Exact command**:
  ```bash
  bun -e '
  import { fieldCheck } from "./src/components/project-intake/model.ts";
  for (const s of [
    "12A Rose Way", "12B Oak Close", "12 St. Mary Way", "12 St. Mary Street",
    "12 King\u2019s Way", "12 King\u2019s Road", "12 O\u2019Connor Street",
    "12A St. John\u2019s Court", "12 St Mary\x27s Way", "12 St Mary\u2019s Way"
  ]) console.log(JSON.stringify(s), "=>", JSON.stringify(fieldCheck(s)));
  '
  ```
- **Output printed**:
  ```text
  "12A Rose Way" => {"contacts":[],"name":"Rose Way","health":""}
  "12B Oak Close" => {"contacts":[],"name":"Oak Close","health":""}
  "12 St. Mary Way" => {"contacts":[],"name":"Mary Way","health":""}
  "12 St. Mary Street" => {"contacts":[],"name":"","health":""}
  "12 King’s Way" => {"contacts":[],"name":"","health":""}
  "12 King’s Road" => {"contacts":[],"name":"","health":""}
  "12 O’Connor Street" => {"contacts":[],"name":"","health":""}
  "12A St. John’s Court" => {"contacts":[],"name":"","health":""}
  "12 St Mary's Way" => {"contacts":["a street address"],"name":"","health":""}
  "12 St Mary’s Way" => {"contacts":[],"name":"","health":""}
  ```
  And in Chromium against `http://127.0.0.1:4471/?scenario=intake-empty#project-intake` (`TEST D`, typing `"Volunteers meet at 12A Rose Way every evening."`):
  ```text
  TEST D (12A Rose Way in UI): {
    formHint: 'The description may hold a person’s name (“Rose Way”). If it is about someone you help, remove it.',
    blockCount: 0,
    warnText: 'Check the description: it may hold a person’s name (“Rose Way”). Remove it if it is about someone you help. If not, you can post.Edit the description',
    submitDisabled: false
  }
  ```
- **Output the intent requires**: Street addresses must block posting (`contacts: ["a street address"]`, `blockCount: 1`, `submitDisabled: true`), and address words must never count as a person's name (`name: ""`, no name warning).

---

#### 3. Discarding a draft while an autosave request is in flight resurrects the discarded draft
- **Location**: [use-intake.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/use-intake.ts#L317-L325), [use-intake.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/use-intake.ts#L344-L350), [intake-fixture-port.ts](file:///tmp/claude-0/interrogate-256/wt-neon/design/astra/src/intake-fixture-port.ts#L105-L115)
- **Cause**: `actions.discard()` clears `saveTimer` and calls `port.discardDraft()` (which clears `draft = null` immediately), but an already-dispatched `port.saveDraft(draft)` awaiting `delay.save` (300 ms in `test` pace, 800 ms in `demo` pace) finishes afterwards and overwrites `draft = { ...next }`.
- **Exact command** (`RACE 1`, with Vite running on `http://127.0.0.1:4471`):
  ```bash
  node -e '
  const { chromium } = require("playwright");
  (async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto("http://127.0.0.1:4471/?scenario=intake-empty#project-intake");
    await page.waitForSelector("[data-testid=projects-start-button]");
    await page.click("[data-testid=projects-start-button]");
    await page.fill("[data-testid=project-title-input]", "Ghost draft");
    await page.waitForTimeout(450);
    await page.click("[data-testid=intake-back]");
    await page.waitForSelector("[data-testid=project-draft-discard]");
    await page.click("[data-testid=project-draft-discard]");
    await page.click("[data-testid=project-draft-discard-yes]");
    await page.waitForSelector("[data-testid=project-draft-discarded]");
    await page.waitForTimeout(400);
    await page.click("[data-testid=account-button]");
    await page.click("[data-testid=sign-out]");
    await page.waitForSelector("[data-testid=sign-in-again]");
    await page.click("[data-testid=sign-in-again]");
    await page.waitForSelector("h2");
    const draftCardCount = await page.locator("[data-testid=project-draft-card]").count();
    const draftText = draftCardCount > 0 ? await page.locator("[data-testid=project-draft-card]").textContent() : null;
    console.log("RACE 1 (discard during in-flight save -> reload):", { draftCardCount, draftText: draftText?.slice(0, 80) });
    await browser.close();
  })();
  '
  ```
- **Output printed**:
  ```text
  RACE 1 (discard during in-flight save -> reload): {
    draftCardCount: 1,
    draftText: "Draft · privateSaved automaticallyGhost draftOnly your organisation's admins can"
  }
  ```
- **Output the intent requires**: After confirming `project-draft-discard-yes`, the draft must remain deleted (`draftCardCount: 0`, `projects-start-button` visible) even after reloading from `port.load()`.

---

#### 4. Signing out while a draft save is pending or in flight loses/resurrects the draft or silently signs out a subsequent sign-in
- **Location**: [use-intake.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/use-intake.ts#L309-L328), [use-intake.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/use-intake.ts#L377-L385), [intake-fixture-port.ts](file:///tmp/claude-0/interrogate-256/wt-neon/design/astra/src/intake-fixture-port.ts#L105-L110)
- **Cause**:
  1. `actions.signOut()` dispatches `{ type: "signed-out" }` synchronously (immediately showing `"Sign in"`) before awaiting `port.saveDraft(...)` and `port.signOut()`. Clicking `"Sign in"` before `saveDraft` finishes mounts a fresh signed-in `<IntakeScreen>` that loads `draft = null`, and then the old `signOut()` finishes and calls `port.signOut()`, setting `viewer = null` behind the active session so saves stay stuck on `"Saving…"` and posting silently fails (`RACE 2`).
  2. `savePending.current` flips to `false` as soon as `saveTimer` fires, not when `port.saveDraft` resolves. Signing out while `port.saveDraft` is already in flight calls `port.signOut()` immediately (`viewer = null`), causing the in-flight `saveDraft` to return `"signed-out"` and drop either a typed draft (`RACE 3`, despite the signed-out screen saying `"Your draft is saved. Sign in to continue it."`) or a blank-draft clear (`RACE 4`, resurrecting a cleared draft despite the signed-out screen saying `"Sign in to return to your projects."`).
- **Exact command** (`RACE 2`, `RACE 3`, `RACE 4`, with Vite running on `http://127.0.0.1:4471`):
  See the Playwright script run under Commands Executed (`Run remaining race & edge probes`).
- **Output printed**:
  ```text
  RACE 2 (quick sign-out then sign-in): {
    afterSignIn: { heading: 'Your projects', draftCount: 0, startCount: 1 },
    saveState: 'Saving…',
    postResult: {
      heading: 'Preview your public card',
      submitCount: 1,
      bannerCount: 0
    }
  }
  RACE 3 (sign-out during in-flight save): {
    signedOutMsg: 'Your draft is saved. Sign in to continue it.',
    draftCardCount: 0
  }
  RACE 4 (clear draft then sign-out during in-flight clear): {
    signedOutMsg: 'Sign in to return to your projects.',
    draftCardCount: 1
  }
  ```
- **Output the intent requires**:
  - `RACE 2`: Signing back in must preserve the saved draft (`draftCount: 1`) and stay signed in so autosave reaches `"Draft saved · private to your admins"` and posting succeeds (`bannerCount: 1`, Discovery view opens).
  - `RACE 3`: When the draft was typed and the signed-out screen confirms `"Your draft is saved"`, signing back in must show the saved draft (`draftCardCount: 1`).
  - `RACE 4`: When the title and description were cleared, no draft must remain (`draftCardCount: 0`) after signing back in.

---

### Commands Executed and Their Outputs

1. `git diff --stat origin/main...HEAD -- src design tests`
   - Exit 0; 23 files changed, 2995 insertions(+), 23 deletions(-).
2. `git diff origin/main...HEAD -- design/astra/src/styles.css design/astra/src/App.tsx design/astra/src/components.tsx`
   - Exit 0; showed route `"project-intake"` wiring to `<IntakeShell />` and `.intake-shell :is(h1, h2, h3, p) { all: revert-layer; }`.
3. `bunx vite --config design/astra/vite.config.ts --configLoader native --host 127.0.0.1 --port 4471` (background daemon, later stopped)
   - `VITE v7.3.2 ready in 393 ms` on `http://127.0.0.1:4471/`.
4. `bun -e` probing `fieldCheck` in [model.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/model.ts) across 60+ phone, time, date, range, email, address, name, and health inputs
   - Exit 0; proved Finding 1 and Finding 2 (see outputs above; valid phones like `+44 7700 900123`, `06.12.34.56.78`, `555-1234`, `(020) 7946 0123`, emails, plain 7–9 digit numbers without parens, `09.00 - 11.30`, `1000-2000`, `12 Rose Way`, `Maria Lopez`, `diabetes` behaved as expected).
5. `node -e 'const pw = require("playwright"); console.log("playwright ok:", typeof pw.chromium.launch);'`
   - Exit 0; `playwright ok: function`.
6. Playwright UI & layout probe batch (`T1` AccountDialog keyboard focus trap, `T2` Discard confirm focus trap, `T3` 390 px overflow & 44 px control height sweep across 10 views/states)
   - Exit 0; `docOverflow: false` (`docScrollW: 390`) and no non-radio/checkbox controls `< 44px` across all 10 phone states (`home-empty`, `form-errors`, `form-long-block-details`, `review-blocked`, `review-warn-ackerror`, `home-confirm-discard`, `discovery-posted`, `public-list-from-discovery`, `account-dialog`, `signed-out-screen`); `Escape` closed both dialogs and returned focus to `account-button` / `project-draft-discard`. (Observed in `T1`: after clicking dialog text `dana@harborkitchen.org`, focus stays on `<div role="dialog">` on `Shift+Tab`, while `Tab` moves to `sign-out` -> `account-close`.)
7. Playwright race & edge probe batch 1 (`RACE 1`–`RACE 4`, `T5`–`T7`)
   - Exit 1 at `RACE 2` because `project-draft-continue` never appeared after quick sign-out/sign-in (`TimeoutError`); `RACE 1` printed `{ draftCardCount: 1, draftText: "Draft · privateSaved automaticallyGhost draft..." }`.
8. Playwright race & edge probe batch 2 (`RACE 2` adjusted to inspect actual view, `RACE 3`, `RACE 4`, `T5` tall description + personal hint error box, `T6` urgency error box at 390×844, `T7` 80 ZWJ family emojis `👨‍👩‍👧‍👦`)
   - Exit 0; proved Finding 4 (`RACE 2`, `RACE 3`, `RACE 4` outputs above); `T5`: `{ vh: 844, errTop: 715, errBottom: 755, taH: 338 }`; `T6`: `{ vh: 844, r0Top: 447, errTop: 679, errBottom: 699 }`; `T7`: `{ countText: '80 / 80', onReview: 1 }`.
9. Playwright interaction probe batch 3 (`TEST A` Enter in title, `TEST B` RadioGroup label click + ArrowUp, `TEST C` Checkbox click while blocked, `TEST D` `12A Rose Way` in UI, `TEST E` non-phone false positives in UI, `TEST F` double-click submit, `TEST G` desktop 1280×900 signed-out flow, `TEST H` 80-char unbroken strings overflow check across 6 phone views)
   - Exit 0; proved Findings 1 & 2 in live UI (`TEST D`, `TEST E`); `TEST A`: `{ errCount: 1, onPreview: 1 }`; `TEST C`: `{ checkedWhileBlocked: 'false' }`; `TEST F`: `{ projectCount: 1 }`; `TEST G`: desktop signed-out flow clean; `TEST H`: `docScrollW: 390` and `mainScrollW: 390` on all 6 views.
10. `bun -e` probing street address edge cases (`12A Rose Way`, `12B Oak Close`, `12 St. Mary Way`, `12 King’s Road`, `12 O’Connor Street`, `12 St Mary’s Way`)
    - Exit 0; proved Finding 2 (exact output above).
11. Playwright RadioGroup keyboard check (initial run hit SPA hash no-op reload timeout; second run tested Tab + ArrowDown + ArrowUp + Space on a fresh page)
    - Second run exit 0; Tab focused `"urgent"`, 2nd ArrowDown selected `"flexible"`, ArrowUp selected `"soon"`, Space kept `"soon"`.
12. `bun run design:astra:check && bun run at:check`
    - Exit 2 (`tsc --project design/astra/tsconfig.json` succeeded; `at:check` requires a `req-0NN` argument).
13. `bun run at:check req-003 && bun run typecheck`
    - Exit 0; `RESULT: 18 P0 ids in bijection` and `typecheck OK: all four projects clean`.
14. `git status --short`
    - Exit 0; no output (worktree clean).
