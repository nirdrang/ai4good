# Adversarial review: NGO trial screen build (Claude lane)

Worktree: /home/user/ai4good/.claude/worktrees/item-637-adv-claude (detached at 01905986). Repro scripts are in `.adv-repro/` there. Server: `bun run design:astra -- --port 4377` (it was stopped at the end). Playwright: chromium headless, viewport 390 by 844, touch, mobile.

## Findings

### 1. Undo of "works now" on one fix silently overwrites a typed, unsent check of another fix (medium)

`Reports.tsx` `undo()` sets `follow: kept ?? c.follow`. When the follow slot holds a typed check for a different fix, that check is replaced with no question and cannot be recovered. This breaks the AT-026.44 rule that Discard asks first when text is typed. Sample data has only one fixed report, so the sample was given a second one for the run: one line in `design/astra/src/ngo-trial/sample.ts`, `report("r9", "google", "Google sign-in loops back.", "Mon 09:20", { kind: "fixed" })`. The line was reverted afterwards (`git status` shows only `.adv-repro/`).

Command: `cd .adv-repro && bun e-follow.mjs` (scenario B). The steps: Still not working on r1, type "r1 typed check", go to Progress and back, press "works now" on r1, Still not working on r9, type "r9 typed check", go to Progress and back, press Undo on r1, then Continue.
```
B1 strip: You did not send your check of the fix for Google sign-in.
B2 after Undo on r1, strip: You did not send your check of the fix for Shift sign-up form.
B3 continue text: "r1 typed check"
```
Required: the typed check of the Google sign-in fix survives. At the least, it is not dropped without the discard question.

### 2. "Still not working" on a second fix silently drops a typed, unsent check of the first fix (medium; the canvas does the same)

`Reports.tsx` `again()` reuses `c.follow` only when `about === report.id`. Otherwise it replaces the follow draft with an empty one. Same sample change as finding 1. Command: `bun e-follow.mjs` (scenario A).
```
A1 strip: You did not send your check of the fix for Shift sign-up form.
A2 discard ask shown: 0 | form about: About the fix for your report of Mon 09:20: “Google sign-in loops back.” | text: ""
A3 after discarding the empty r9 form, strip: (no follow strip)
```
The text "Saturday still cannot be picked, long explanation" is gone with no question. Required: typed text is never thrown away without the discard question (AT-026.44, "Discard ... asks first when something is typed"). Note: the canvas `again` handler (Main.dc.html line 223) has the same logic, so this matches the design but contradicts the acceptance text.

### 3. The "works now" thank-you message lowercases the part name (low)

`Reports.tsx` `ok()` writes `name.toLowerCase()`, so proper nouns break. Same sample change, `bun e-follow.mjs` (scenario C):
```
C flash: Thanks. Priya sees that google sign-in works now.
```
Required: "Google sign-in works now", which is the button's own wording (`{name} works now`).

### 4. While the report form is open, the menu's "Questions and updates" does not leave the form, and the home questions stay under it (low; differs from the canvas)

The canvas puts the form on its own page (`page: 'report'`), and `goHome` leaves it with the draft kept. In the build, the form replaces only the trial card inside NgoHome. The route is already ngoHome, so the nav does nothing. Command: `bun d-navhome.mjs`.
```
after menu > Questions and updates: form 1 draft strip 0 card 0
after progress -> home: form 0 draft strip 1 card 1
strip discard asks: 1
```
`bun c-nav.mjs` lists, with the form open, the coordinator's `ngo-option|Something else`, `ngo-send` and the other question buttons below the trial form. So two "Something else" choices are on screen at once. Required by the canvas: "Questions and updates" returns home and shows the draft strip, and the form shows alone.

## Checks that found nothing
- `bun a-scroll.mjs`: after Send (keep trying) and Send the app back, from the "trial" start, the target is in view: `trial-reports {"top":136,...,"visible":true}` and `trial-building-card {"top":108,...,"visible":true}`.
- `bun b-flows.mjs`: keep trying from the "reports" start leaves `trial-reports` visible. The follow form shows `trial-report-fixed-part` and `trial-report-about` and no part picker.
- `bun d-navhome.mjs`: the draft survives a move to Progress and back, and the strip's Discard asks when text is typed (`strip discard asks: 1`).
- `bun f-focus.mjs`: the "from you" link on Progress puts "Questions from Priya" at top 79, below a static header that ends at 52, with no trial, with trial, and with reports.
- `bun g-progress.mjs`: without `trial=` there are 0 trial test ids on home and on progress. building: "4 of 6" and the pretrial line. sentBack: "3 of 6", "Shift sign-up form went back to Priya to fix, so it is not counted as built", and the part reads "back with Priya to fix". reports: each part state is right. A send-back with "Something else" shows the note on the building card and on progress ("You sent the app back to Priya: “Whole app is in English only”"), the stage "Back with Priya to fix · Now", the fixed report reads "check it when Priya sends the app back", and no Try or works-now buttons show.
- `bun run typecheck`: "typecheck OK: all four projects clean", exit 0.
- No `PAGEERROR` lines in any run.
- at:verify was not run, as the brief said.
