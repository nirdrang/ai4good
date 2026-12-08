# Opus lane: review of the Project intake screen changes (f66ae51..e5534bb)

Worktree: /tmp/claude-0/interrogate-256/wt-opus (detached at e5534bb, nothing staged or committed).
Shell: `bun run design:astra:build`, served from design/astra/dist with a background `python3 -m http.server 4393 --bind 127.0.0.1`.
Repro scripts: /tmp/claude-0/interrogate-256/wt-opus/.probe-opus/*.cjs, run from the worktree root with `node .probe-opus/<name>.cjs`.
(The `.probe/` folder in the worktree was there before this run. It is not mine, and I did not use it.)

## Findings

### 1. The "Saved ✓" mark comes back beside the title after the user only picks an urgency (intent item 4)

Command: `node .probe-opus/saved.cjs` (desktop 1280x900, scenario intake-empty: type a title, wait for the save, then click the "soon" urgency)

Output:
```
after typing title, Saved mark beside: [ 'title-count' ]
right after picking urgency: [] status: Saving…
after urgency save finished: [ 'title-count' ] status: Draft saved · private to your admins
```
Required: after the urgency-only save, no `field-saved` mark shows, because the user did not just type in the title.
Cause: `IntakeForm` keeps `lastField` until another text field changes. Picking an urgency calls `edit({ urgency })`, which starts a new save. `savedBy("title")` is true again when that save ends (src/components/project-intake/IntakeForm.tsx, `savedBy`).

### 2. The public list opens scrolled past its heading when the user's own card is long (intent item 5)

Command: `node .probe-opus/list.cjs` (scenario intake-posted: make the description 2,000 characters through "Edit the public card", then open the chat and press "View your public card"). Also `node .probe-opus/lower.cjs`, which posts a new project with a 900-character description and presses "See it on the public list".

Output:
```
390 sample card: {"scrollTop":0,...,"headingInView":true,...}
390 2000-char card: {"scrollTop":162,"viewTop":69,...,"headingTop":-73,"headingBottom":-43,"headingInView":false,"focused":"H3:Volunteer scheduling","focusTop":151.875,...}
1280 sample card: {"scrollTop":0,...,"headingInView":true,...}
1280 2000-char card: {"scrollTop":38,"viewTop":69,...,"headingTop":63,"headingBottom":93,"headingInView":false,...}
new card first, description 200 chars: {"scrollTop":0,"headingInView":true,"focused":"Second project"}
new card first, description 900 chars: {"scrollTop":46,"headingInView":false,"focused":"Second project"}
```
Required: the list opens at its top (scrollTop 0, heading "Projects looking for help" in view), and focus goes to the own card's title. Before the scroll, the own card's title was already in view.
Cause: `card.scrollIntoView({ block: "nearest" })` in IntakeScreen.tsx scrolls the whole `<article>`. When the article does not fit below the heading, "nearest" moves it up and the heading goes out of view. A 900-character description is enough on a phone, and the form accepts 2,000.
The case "a card lower in the list scrolls just enough to be seen" works: the older own card scrolled 119 px, and its title is in view at 488 px.

### 3. Back and the planning chat stay open while a save or a delete runs, and the result then pulls the user back to Your projects (intent item 2)

Command: `node .probe-opus/race.cjs` (phone 390x844, scenario intake-posted)

Output:
```
back button disabled while saving: false
user is now on: Planning chat · Volunteer scheduling
2 s later, without any input, user is on: Your projects | notice: Saved. The public card for “Renamed card” is updated.
during delete, user opened: Planning chat · Renamed card
2 s later: Your projects | notice: Project deleted. Its public card and planning chat are gone.
```
Required: while `card-edit-save` or `project-delete-yes` is running, the user cannot leave the edit view. The intake post does this already: the header back and the navigation are disabled while `posting`. Without this, the user can open the planning chat of a project that is being deleted, and the user is then moved to another screen with no input.
Cause: `CardEdit` keeps `busy` in local state. The header back (`intake-back`) and the desktop navigation are disabled only when `state.posting` is true. The `card-saved` and `project-deleted` reducers set `view: "home"` whatever the current view is.

## Unclear point (not counted as a finding)

- The phone's bold notice line "The title, description and urgency will be public" wraps onto two lines at 390 px: `node .probe-opus/size.cjs` printed `notice line: {"height":44,"lineHeight":"22px","weight":"700"}`. If "one bold line" means one sentence, this is correct, and the AT-003.19 test checks only that the notice starts with that sentence. If it means one line on the screen, this is a finding.

## Checks that passed

- `node .probe-opus/edit.cjs`: the edit view loads the title, description and urgency (`"Volunteer scheduling"`, `"soon"`). A hint shows for an email address, a phone number, a street address, a name and a health detail. Save is disabled for the email address, the phone number and the street address, and stays enabled for the name and the health detail. The time range "09.00 - 11.30" gives no hint. A clean save shows `Saved. The public card for “Shift sign-up for the kitchen” is updated.`, and the public list shows the new title first.
- `node .probe-opus/del.cjs`: the confirmation shows with focus on `project-delete-no`. Escape and "Keep the project" both close it and keep the edit view. "Delete the project" shows `Project deleted. Its public card and planning chat are gone.`, leaves 0 project cards, and the public list shows only the two other cards. Note: after Escape or Keep, focus goes to BODY. The intent does not ask for a focus target here, but AT-003.21 asks the draft discard to return focus to its button.
- `node .probe-opus/size.cjs` (390x844): no control is under 44 px, and `documentElement.scrollWidth` is 390 with no element past the right edge. I checked the edit view with an 80-character unbroken title and the hints, the delete confirmation, Your projects with the notice, and the form with all three folds open and the Saved mark showing.
- `node .probe-opus/desk.cjs` (1280x900): the notice has the full text and 0 folds, and the side panel lists 3 steps.
- Wording: a grep of the user-facing strings in src/components/project-intake and design/astra/src/IntakeShell.tsx / intake-fixture-port.ts found no "Intake" or "Discovery" left. AT-003.24 and AT-003.25 in at-req-003.md still say the state "Intake" and "the Discovery chat". That is acceptance text, not screen text.
- `bun run at:verify req-003 --tier loop --expect`: 19 P0, 18 green, 1 red (AT-003.18, the capability "publish.flow" is pending). The line `EXPECTED: the run matches .../tests/at/expected/req-003.json exactly (18 declared green, 1 declared red)` printed. AT-003.28 is green.

## Commands run

1. `cat brief2.txt; git status; git log` — HEAD detached at e5534bb, `.probe/` untracked.
2. `git diff --stat f66ae51..e5534bb` and the diffs of the changed files — read.
3. `bun run design:astra:build` — `✓ built in 4.95s`.
4. `python3 -m http.server 4393 --bind 127.0.0.1` (background) — serves index.html.
5. `node .probe-opus/saved.cjs` — finding 1.
6. `node .probe-opus/list.cjs` — finding 2. (The first try timed out because `goto` to the same URL did not reload the page. I changed it to `page.reload()`.)
7. `node .probe-opus/lower.cjs` — finding 2 (900 characters) and the lower card check that passed. (The first try timed out because one back press goes to the chat. I added a second back press.)
8. `node .probe-opus/edit.cjs` — passed, output above.
9. `node .probe-opus/del.cjs` — passed, output above.
10. `node .probe-opus/race.cjs` — finding 3.
11. `node .probe-opus/size.cjs` — passed, plus the unclear notice-line point.
12. `node .probe-opus/desk.cjs` — passed.
13. `grep` for "Intake" / "Discovery" in the user-facing strings — none left on the screens.
14. `bun run at:verify req-003 --tier loop --expect` — matches the manifest. 18 green, 1 red as declared.
