# Project intake review · sol

Reviewed `git diff f66ae51..e5534bb` at detached head `e5534bb`. The browser runs used the built sample-data shell on port 4391. Six findings reproduced. `bun run at:verify req-003 --tier loop --expect` matched the manifest with 18 green and one expected pending result. The edit and delete acceptance test, AT-003.28, was green.

[Full command and output log](/tmp/claude-0/interrogate-256/wt-sol/.intake-interrogate-sol-commands.md) · [Playwright repro](/tmp/claude-0/interrogate-256/wt-sol/.intake-interrogate-sol.cjs)

To rerun the browser commands, build the shell and start the server in the background from the worktree. Keep the server session open while running the repro in another terminal.

```sh
bun run design:astra:build
python3 -u -m http.server 4391 --bind 127.0.0.1 --directory design/astra/dist &
```

## 1. Deleting the newer project removes the older public card and hides both projects

Command

```sh
node .intake-interrogate-sol.cjs focus identity
```

Output

```json
{"check":"delete then post two cards with the same title","publicBeforeEdit":[{"id":"harbor-meal-rota-2","description":"New description for a separate rota."},{"id":"harbor-meal-rota-2","description":"Original description for the rota."}],"backButtons":2,"loadedForNewerProject":"Original description for the rota.","homeCardsAfterDelete":0,"publicCardsAfterDelete":["New description for a separate rota."]}
```

Required output

Both posted projects should have distinct identifiers. Opening the newer project should load `New description for a separate rota.` After deleting it, Your projects should still show one card. The public list should show only `Original description for the rota.` for that title.

The repro starts with a posted fixture, posts “Meal rota,” deletes the fixture, then posts a second “Meal rota” with a different description. The fixture gives both posts the same identifier after the deletion. [Fixture allocation and delete](/tmp/claude-0/interrogate-256/wt-sol/design/astra/src/intake-fixture-port.ts:124) · [Delete in Your projects](/tmp/claude-0/interrogate-256/wt-sol/src/components/project-intake/use-intake.ts:265)

## 2. Editing a public card can publish a phone number or street address

Command

```sh
node .intake-interrogate-sol.cjs contacts save confirm
```

Output

```json
{"check":"phone with non-breaking hyphen","description":"Please call (212) 555‑0198 for each shift.","hints":[],"saveDisabled":false,"publicDescription":"Please call (212) 555‑0198 for each shift."}
{"check":"lowercase street address","description":"Volunteers meet at 14 maple drive.","hints":[],"saveDisabled":false,"publicDescription":"Volunteers meet at 14 maple drive."}
```

Required output

Each case should show a hint naming the contact detail and report `saveDisabled: true`. The public card should keep its original description.

The same run blocked an email, the same phone number with an ASCII hyphen, and the same address with capital letters. The existing intake-form checker is also used by the new edit and fixture save paths. [Edit guard](/tmp/claude-0/interrogate-256/wt-sol/src/components/project-intake/CardEdit.tsx:61) · [Fixture guard](/tmp/claude-0/interrogate-256/wt-sol/design/astra/src/intake-fixture-port.ts:137)

## 3. The edit view accepts and then drops changes typed during a save

Command

```sh
node .intake-interrogate-sol.cjs contacts save confirm
```

Output

```json
{"check":"second edit accepted during save","saving":"true","typedWhileSaving":"Second revision","notice":"Saved. The public card for “First revision” is updated.","publicTitle":"First revision"}
```

Required output

While the first save is busy, the title field should either prevent the second edit or keep it available to save. If the field accepts `Second revision`, that text should stay available until it is saved or explicitly discarded.

[Save and editable fields](/tmp/claude-0/interrogate-256/wt-sol/src/components/project-intake/CardEdit.tsx:67)

## 4. A long first card scrolls the public-list heading offscreen

Command

```sh
node .intake-interrogate-sol.cjs focus identity
```

Output

```json
{"check":"long first card","scrollTop":162,"headingVisible":false,"body":{"top":69,"bottom":844,"height":775},"heading":{"top":-73,"bottom":-43,"height":30},"card":{"top":69,"bottom":1234,"height":1165},"focusedTitle":"Second parcel rota","focusedTitleBox":{"top":152,"bottom":176,"height":24},"firstTitle":"Second parcel rota"}
```

Required output

Opening the list from the posted banner should report `scrollTop: 0`, `headingVisible: true` and `focusedTitle: "Second parcel rota"`. The card title is already visible at the top of the list before any scrolling.

The repro posts a valid 1,806-character description at 390 × 844. The same run kept a short first card at the top and scrolled a lower card into view. [Public-list focus effect](/tmp/claude-0/interrogate-256/wt-sol/src/components/project-intake/IntakeScreen.tsx:177)

## 5. The phone notice wraps onto two lines at 390 px

Command

```sh
node .intake-interrogate-sol.cjs layout badge
```

Output

```json
{"check":"form at breakpoint","width":390,"publicLine":{"lines":2,"fontWeight":"700"},"phoneFolds":["What happens next?","What to leave out","What stays private?"],"steps":3,"sidePanel":0,"layout":{"viewport":390,"documentWidth":390,"bodyWidth":390,"bodyScrollWidth":390,"short":[]}}
```

Required output

At 390 px, `publicLine.lines` should be `1` and `fontWeight` should remain `700`. Both notice folds and the three-step fold should still be present.

[Phone notice](/tmp/claude-0/interrogate-256/wt-sol/src/components/project-intake/IntakeForm.tsx:177)

## 6. The Saved mark sits far from the counter and returns after an urgency-only save

Command

```sh
node .intake-interrogate-sol.cjs layout badge
```

Output

```json
{"check":"badge after typing title","focused":"project-title-input","badgeBeside":"title-count","counterGapPx":260}
{"check":"badge after changing only urgency","focused":"radio","badgeBeside":"title-count","counterGapPx":260}
{"check":"badge after typing description","focused":"problem-description-input","badgeBeside":"description-count","counterGapPx":237}
```

Required output

After typing, the mark should sit directly beside the corresponding counter. After changing only urgency, no text-field mark should appear, so `badgeBeside` should be `null`.

[Counter layout and last field](/tmp/claude-0/interrogate-256/wt-sol/src/components/project-intake/IntakeForm.tsx:103)

## Other verified behavior

The browser runs confirmed the three phone folds and three next steps, the laptop notice and side panel, the new request and planning chat wording, and the clean edit flow for title, description and urgency. Keep the project and Escape both kept the sample project. Confirming deletion removed the single sample project from both views. At 390 px, the measured touch targets in the form, preview, home, edit confirmation and signed-out list were at least 44 px high, and the measured containers fit the viewport. [Full command and output log](/tmp/claude-0/interrogate-256/wt-sol/.intake-interrogate-sol-commands.md)
