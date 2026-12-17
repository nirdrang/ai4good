Found three reproducible bugs at `37d5506`. All twelve invitation cases passed in `bun run at:verify req-007 --tier loop --expect`. The repros ran against this worktree’s fixture shell on port 4311 because port 4310 was serving another checkout. The worktree remains at the reviewed commit.

### 1. Tab leaves the dialog while an answer is saving

```sh
node .volunteer-invitation-review.hjvYtW/saving-focus.mjs
```

The run exited 1. Both the terms and decline dialogs lost focus on Tab and Shift+Tab at 390 px and 1280 px.

```text
390px terms saving Tab: {"active":"SPAN","focusInside":false}
390px terms saving Shift+Tab: {"active":"DIV","focusInside":false}
Focus escaped on 8 keyboard checks. Expected: 0.
```

AT-007.43 requires `focusInside:true` on all eight checks while the dialog remains open and its controls are disabled. Escape correctly kept the dialogs open. [Full output](/tmp/interrogate/wt-codex/.volunteer-invitation-review.hjvYtW/36-saving-focus.output)

### 2. Closing read-only terms jumps the invitation down on a phone

```sh
node .volunteer-invitation-review.hjvYtW/touch-and-scroll.mjs
```

The run exited 1.

```text
terms-read-button backdrop tap: {"before":250,"opened":250,"after":604,"focus":"terms-read-button"}
terms-read-button Escape at scroll 250: {"after":604,"focus":"terms-read-button"}
Dialog dismissals that changed the invitation scroll: 2. Expected: 0.
```

The opener is already visible in the sticky bar. Dismissing the terms should return focus to it with the invitation still at `scrollTop:250`. Both dismissal methods moved the brief 354 px past the volunteer’s reading position. [Full output](/tmp/interrogate/wt-codex/.volunteer-invitation-review.hjvYtW/43-touch-and-scroll-confirmed.output)

### 3. Typing at the start of a full decline note deletes its last character

```sh
node .volunteer-invitation-review.hjvYtW/decline-note.mjs
```

The run exited 1.

```text
At the limit, pressed Control+Home then typed X.
Before: AAA…KEEP!! (300)
After:  XAA…AKEEP! (300)
Counter: 300 of 300 characters
Reopened note unchanged from edit: true
Recorded note ends with: AKEEP!
Expected original ending: KEEP!!
```

At the 300-character limit, typing into an empty selection should preserve the existing draft. The saved note should still end with `KEEP!!`. The canvas code also clips the whole note after each edit. [Full output](/tmp/interrogate/wt-codex/.volunteer-invitation-review.hjvYtW/38-decline-note.output)

[Complete command transcript with outputs and exit statuses](/tmp/interrogate/wt-codex/.volunteer-invitation-review.hjvYtW/commands.log)