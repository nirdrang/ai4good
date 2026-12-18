# Interrogate report (Opus lane): volunteer invitation screen build

Worktree: /tmp/interrogate/wt-opus (HEAD 37d5506). Shell already served on http://127.0.0.1:4310 (curl returned 200), so I used it.
Repro scripts (not committed): /tmp/interrogate/wt-opus/repro-opus/probe.mjs, probe2.mjs, probe3.mjs (Node + playwright-core, headless Chromium).

## Findings

### 1. (low) A keystroke in the middle of a full decline note deletes the user's last character and moves the caret to the end

Code: `src/components/volunteer-invitation/state.ts` event `note` stores `clipNote(event.note)`, and `model.ts` `clipNote` keeps the first 300 graphemes. The textarea in `DeclineDialog.tsx` has no `maxLength`. So when the note is at 300 characters and the volunteer types inside it, the new character is kept and the last character of the note is cut off. React then rewrites the value, so the caret jumps to the end.

Command:
```
cd /tmp/interrogate/wt-opus && node repro-opus/probe.mjs note
```
(The script fills the note with 150 "A" + 150 "B", puts the caret at position 5, and types "X".)

Output:
```
len 300 head AAAAAXAA tail BBBBB endsWithB true count 300 of 300 characters caret 300
```
Before the keystroke the note ended with 150 "B"s. After it, "X" is at position 5 and one "B" is gone from the end (149 left). The caret is at 300, not 6.

What the intent requires: the note is "at most 300 characters" (AT-007.38, review.md item 11). At the limit, the keystroke must be refused (as a native `maxLength` does) and the text the volunteer already wrote must stay. The caret must stay where the volunteer typed. Today the 300 cap holds, but the volunteer silently loses the end of their note, and that note is what gets recorded.

## Checks that passed (no finding)

1. `node repro-opus/probe.mjs layout` (390 px; every scenario, and with the decline, read-terms, accept-terms and account dialogs open): every row printed `"sw":390,"iw":390,"out":[]`. No sideways scroll and no control or label under 44 px.
2. `node repro-opus/probe.mjs double` (390 and 1280; double-click on Accept for the agreed-terms volunteer, on Agree and accept, and on Decline the project; Enter pressed twice on Accept). Each run recorded one answer:
   `signed dblclick calls ["{\"event\":\"consented\"}"]`, `first dblclick calls ["terms-agreed v3","consented"]`, `decline dblclick calls [one declined]`, `signed Enter x2 calls [one consented]`.
3. `node repro-opus/probe.mjs tab` (390 and 1280): Tab and Shift+Tab cycle inside the decline dialog with the radio group as one stop (`decline-dialog > radio:no-time > decline-note > decline-submit-button > decline-cancel-button > radio:no-time ...`; with "skills" chosen the stop is `radio:skills`). Escape returns focus to `consent-decline-button`. The reopened dialog keeps the reason (`reopen checked true`). Terms dialog Tab cycles checkbox, submit, cancel. Not now returns focus to `consent-accept-button`. A tap outside the read-only terms closes them, and focus goes to `terms-read-button`.
4. `node repro-opus/probe.mjs saving` (390 and 1280): during a decline save, Escape and a tap outside leave the dialog open, and accept, decline and submit are all disabled (`{"dialog":true,"acc":true,"dec":true,"sub":true}`). The result is one `declined` call with reason `other` and note `busy`. The declined panel shows the reason and the note. Focus goes to `project-title`.
5. `node repro-opus/probe2.mjs` (390 and 1280; first, expired, waiting and started): focus starts on `project-title`. The status chips match AT-007.33, .40, .41 and .44. Presence and absence of brief, accept, decline, file list, PRD workspace, project page, help, browse and locked files match those tests. Opening a reference file and pressing Back returns focus to that file's `reference-file-download` (`volunteer-rules`).
6. `node repro-opus/probe3.mjs` (390 and 1280): the account dialog focuses `account-close` when it opens. Escape and a tap outside close it, and focus returns to `account-button`. Submitting the terms unticked shows `terms-error` and moves focus to `terms-agree-checkbox`.
7. `bun run at:verify req-007 --tier loop`: AT-007.33 to AT-007.44 are all green. The 26 red ids are the expected AtPending items for other requirements. The command exits 1 because of them, and none of them is in this scope.

## Not counted as a finding
- review.md item 11 says Escape on the decline dialog "clears the choice". Its later round 10 rows (lines 59 and 86) and AT-007.39 say closing keeps the reason and note. The code keeps them, which matches the AT and the latest review round.
