Found 2 correctness bugs in the volunteer invitation and consent screen build (`AI4DEV-303 (volunteer invitation screen build)`), both reproduced against the live fixture shell on `http://127.0.0.1:4310`.

---

## Findings

### 1. Focus drops out of `terms-dialog` and `decline-dialog` while saving, and `Tab`/`Shift+Tab` cycle onto `aria-hidden` elements behind the modal

- **Root cause:** When the volunteer presses `terms-submit-button` or `decline-submit-button`, all interactive controls inside the dialog become `disabled`, so the browser drops `document.activeElement` from the button to `<body>`. In [DialogFrame.tsx](file:///tmp/interrogate/wt-agy/src/components/volunteer-invitation/DialogFrame.tsx#L19-L45), nothing moves focus onto the dialog container when `props.locked` becomes `true`, and `keepTabInside` exits early when `tabStops` is empty. Subsequent `Tab`/`Shift+Tab` presses cycle across `<body>`, Radix's `aria-hidden="true"` focus guards, and the `aria-hidden="true"` background scroll container, allowing `PageDown` to scroll the page behind the open modal.
- **Exact command:**
  ```bash
  node repro-saving-dialog-focus-escape.mjs
  ```
  Repro file: [repro-saving-dialog-focus-escape.mjs](file:///tmp/interrogate/wt-agy/repro-saving-dialog-focus-escape.mjs)
- **Output printed (exit code 1):**
  ```text
  terms-dialog (phone): escaped=6/6 backgroundScroll=0->165
    after-submit: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-1: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-2: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-3: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-4: <DIV> testid=null aria-hidden=true inDialog=false
    Shift+Tab: <SPAN> testid=null aria-hidden=true inDialog=false
  terms-dialog (desktop): escaped=6/6 backgroundScroll=0->49
    after-submit: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-1: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-2: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-3: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-4: <DIV> testid=null aria-hidden=true inDialog=false
    Shift+Tab: <SPAN> testid=null aria-hidden=true inDialog=false
  decline-dialog (phone): escaped=6/6 backgroundScroll=0->141
    after-submit: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-1: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-2: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-3: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-4: <DIV> testid=null aria-hidden=true inDialog=false
    Shift+Tab: <SPAN> testid=null aria-hidden=true inDialog=false
  decline-dialog (desktop): escaped=6/6 backgroundScroll=0->93
    after-submit: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-1: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-2: <BODY> testid=null aria-hidden=null inDialog=false
    Tab-3: <SPAN> testid=null aria-hidden=true inDialog=false
    Tab-4: <DIV> testid=null aria-hidden=true inDialog=false
    Shift+Tab: <SPAN> testid=null aria-hidden=true inDialog=false
  ```
- **Output the intent requires:** Per [at-req-007.md](file:///tmp/interrogate/wt-agy/.taskmaster/docs/acceptance/at-req-007.md#L75) (AT-007.43) and [review.md](file:///tmp/interrogate/wt-agy/design/canvas/volunteer-invitation/review.md#L38), focus and `Tab`/`Shift+Tab` must stay inside any open dialog (`escaped=0/6`, `inDialog=true` at every step, `backgroundScroll=0->0`, exit code 0) including while an accept or decline answer is being saved.

---

### 2. Closing the read-only volunteer terms dialog on phone (390 px) jumps the page scroll down by 354 px every time

- **Root cause:** On phone (`390 x 844`), `terms-read-button` sits at the bottom of the sticky phone bar (`pb-3.5` = 14 px in [InvitationView.tsx](file:///tmp/interrogate/wt-agy/src/components/volunteer-invitation/InvitationView.tsx#L117)), inside the scroll container (`bodyRef`), so its bottom edge is `830` inside a frame ending at `844` (`14 px` from the bottom). When `terms-dialog` closes and returns focus to `terms-read-button`, `reveal()` in [InvitationScreen.tsx](file:///tmp/interrogate/wt-agy/src/components/volunteer-invitation/InvitationScreen.tsx#L21-L40) checks `box.bottom <= frame.bottom - MARGIN` with `MARGIN = 16` (`830 <= 828` is false) and adds `+354 px` to `body.scrollTop` on every close, displacing the volunteer's reading position in the brief even though the sticky button is already completely visible.
- **Exact command:**
  ```bash
  node repro-phone-read-terms-scroll-jump.mjs
  ```
  Repro file: [repro-phone-read-terms-scroll-jump.mjs](file:///tmp/interrogate/wt-agy/repro-phone-read-terms-scroll-jump.mjs)
- **Output printed (exit code 1):**
  ```text
  geometry: {"frameBottom":844,"buttonBottom":830,"distanceFromBottom":14}
  initial scrollTop: 0
  after close-button: scrollTop 0 -> 354 (delta 354), active=terms-read-button
  after Escape: scrollTop 354 -> 708 (delta 354), active=terms-read-button
  after tap-outside: scrollTop 708 -> 1062 (delta 354), active=terms-read-button
  ```
- **Output the intent requires:** Per [at-req-007.md](file:///tmp/interrogate/wt-agy/.taskmaster/docs/acceptance/at-req-007.md#L74) (AT-007.42) and the canvas specification ([Main.dc.html](file:///tmp/interrogate/wt-agy/design/canvas/volunteer-invitation/project/Main.dc.html#L338)), closing the read-only terms dialog via Close, Escape, or a tap outside returns focus to `terms-read-button` without scrolling the invitation away from where the volunteer was reading (`scrollTop 0 -> 0 (delta 0)` for all three close methods, exit code 0).

---

## Commands Run and Outputs

1. `git diff --stat origin/main...HEAD -- src/components/volunteer-invitation/ design/astra/src/volunteer-invitation-fixture-data.ts design/astra/src/volunteer-invitation-fixture-port.ts tests/at/suites/req-007/ tests/at/harness/screen.ts tests/at/harness/screen-host.mjs` — exit 0; `21 files changed, 3037 insertions(+), 16 deletions(-)`.
2. `git diff --stat origin/main...HEAD` — exit 0; `31 files changed, 3404 insertions(+), 66 deletions(-)`.
3. `ss -tlnp 2>/dev/null || netstat -tlnp 2>/dev/null || curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4310/ || true` — exit 0; printed `200` (fixture shell already served on port 4310).
4. `git diff origin/main...HEAD -- tests/at/harness/screen.ts tests/at/harness/screen-host.mjs` — exit 0; showed optional `at?: { x: number; y: number }` parameter added to `click`.
5. `bun run at:verify req-007 --tier loop --expect` — exit 0; `AT-007.33` through `AT-007.44` all `green` (`42 P0: 16 green, 26 red, 0 missing`, `EXPECTED: the run matches /tmp/interrogate/wt-agy/tests/at/expected/req-007.json exactly`).
6. Exploratory Playwright check (390 px horizontal overflow & 44 px tap targets across all 6 scenarios and `terms-dialog`, `decline-dialog`, `account-dialog`, `signed-out`) — exit 0; `docOverflow: false`, `scrollerOverflow: false`, `headerOverflow: false`, `small: []`, `clipped: []` across all 6 scenarios; dialogs `scrollWidth === clientWidth === 390`.
7. Exploratory Playwright check (decline dialog `Tab`/`Shift+Tab`/`ArrowDown` with no reason selected, saving-state focus trap, rapid double-click vs same-tick `.click()`, touch tap outside over header nav, phone scroll jump on closing dialogs, checkbox click target) — exit 1 (strict locator on `span` in test 6); confirmed radio group is 1 Tab stop, `ArrowDown` selects `skills`, `dblclick` records 1 consent, touch tap outside over `nav-my-projects` closes dialog without opening placeholder, and surfaced Findings 1 and 2.
8. Exploratory Playwright check (saving focus escape + `PageDown`, phone `terms-dialog` scroll to bottom above sticky footer, phone `decline-dialog` errors, label-text vs control clicks on checkbox/radios, placeholder scroll restoration and focus return on phone/desktop, sign-out/sign-in state, 300-grapheme emoji clipping, desktop 1280×900 layout across all 6 scenarios) — exit 0; confirmed sticky footer does not obscure the last terms point or version line, label/control clicks toggle cleanly, placeholder scroll and focus restore cleanly, grapheme clipping stops at 300, desktop scenarios fit with `docO: false`, `scO: false`, and confirmed Finding 1 (`Tab 4` focuses background `aria-hidden="true"` `DIV`).
9. Exploratory Playwright check (saving `Tab` + `PageDown` background scroll, `Tab` when focus is on `terms-dialog`, keyboard scroll in `terms-dialog`, read-only `terms-dialog` `Tab`/`Shift+Tab`, phone read-terms scroll jump from `scrollTop = 200 -> 554`) — exit 0; confirmed `scrollAfter: 52` behind locked modal and `200 -> 554` phone scroll jump.
10. Exploratory Playwright check (held `Enter` on `consent-accept-button` and `terms-submit-button`, touch double-tap on `consent-accept-button`) — exit 0; each recorded exactly one consent (`[{ event: 'consented' }]` / `[{ event: 'terms-agreed', version: 3 }, { event: 'consented' }]`).
11. `bun run at:check && bunx tsc --noEmit && bunx tsc -p design/astra/tsconfig.json --noEmit` — exit 2 (`at:check` requires requirement argument).
12. `bun run at:check req-007 && bunx tsc --noEmit && bunx tsc -p design/astra/tsconfig.json --noEmit` — exit 0; `RESULT: 42 P0 ids in bijection` and both TypeScript checks passed with no errors.
13. Exploratory Playwright check (390 px overflow/targets on `expired`, `placeholder-page`, `account-dialog`, `signed-out`, `declined` without note, and placeholder back text/focus on `expired` and `waiting`) — exit 0; all fit 390 px with 44 px+ targets, `declined-note` omitted when no note given.
14. `node repro-saving-dialog-focus-escape.mjs` (first run had `ReferenceError: step is not defined` inside `page.evaluate`, fixed and re-run) — exit 1; printed the Finding 1 output above.
15. `node repro-phone-read-terms-scroll-jump.mjs` — exit 1; printed the Finding 2 output above.
16. `git status -s` — exit 0; printed `?? repro-phone-read-terms-scroll-jump.mjs` and `?? repro-saving-dialog-focus-escape.mjs`.