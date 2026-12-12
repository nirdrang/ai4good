# Mutation proof: the project page screen tests now fail when the screen breaks

Two adversarial reviews (`codex.md`, `opus.md` in this folder) broke the project page and the nine screen tests (AT-010.24 to AT-010.32) stayed green. The tests now check those behaviours. This file shows that each break now fails its test.

## How to rerun

`python3 loop/items/AI4DEV-305/interrogate/mutate.py <name>` applies one break to the source, runs the named test with `mutation-run.sh` (vitest directly, `AT_TIER=loop`), prints the failure, and restores the file. The full output goes to `/tmp/<name>.log`. Every break below is an exact text replacement listed in `mutate.py`.

On the clean tree, `mutation-run.sh "AT-010"` gives `Tests 9 passed (9)`.

## Results

Every break below made its test fail (exit 1).

| # | Break (what the mutation does) | File | Test run | First failing line |
|---|---|---|---|---|
| 1a | Repo link and "Vetted by ai4good" only for participants | Identity.tsx | AT-010.24 | `ngo-prd: every other section reads the same as for a visitor: expected 'Writing the requirements (PRD) Volunt…' to be 'Writing the requirements (PRD) Volunt…'` |
| 1b | Status chip empty for outsiders | Identity.tsx | AT-010.24 | `ngo-prd: every other section reads the same as for a visitor: expected 'Writing the requirements (PRD) Volunt…' to be 'Volunteer shift scheduling HC Harbor …'` |
| 1c | Extra text only in the preview | ProjectPageScreen.tsx | AT-010.29 | `phone ngo-prd preview: exactly what a visitor sees: expected 'Private preview-only message Writing …' to be 'Writing the requirements (PRD) Public…'` |
| 1d | `publicProjection` sets `repoUrl: null` (preview only) | model.ts | AT-010.29 | `phone ngo-prd preview: exactly what a visitor sees: expected 'Writing the requirements (PRD) Public…' to be 'Writing the requirements (PRD) Public…'` |
| 2 | Outsiders in UI Design get an Open button with no test id | Sections.tsx | AT-010.24, AT-010.31 | `public-design: no control of any kind opens a file: expected 2 to be +0` and `public-design: controls in the files section: expected 2 to be +0` |
| 3 | Locked UI Design also opens a new tab | Workspaces.tsx | AT-010.26 | `ngo-prd: no new tab or window opens: expected 1 to be +0` |
| 4 | The volunteer's UI Design button opens the closed PRD | model.ts | AT-010.26 | `volunteer opens UI Design: expected 'The closed PRD\n\nThis opens the clos…' to contain 'UI Design'` |
| 5a | Step marks lose their state classes and content | Sections.tsx | AT-010.28 | `ngo-looking: matched mark shows its number: expected '' to be '3'` |
| 5b | State words get `aria-hidden` (still in the DOM text) | Sections.tsx | AT-010.28 | `ngo-looking: a screen reader hears posted, done: expected '- listitem: Request posted The public…' to contain ', done'` |
| 5c | The done mark looks the same as the now mark | Sections.tsx | AT-010.28 | `ngo-looking: each state has its own mark rgb(37, 99, 235) rgb(37, 99, 235) \| rgb(37, 99, 235) rgb(37, 99, 235) \| … expected 2 to be 3` |
| 6a | A strip 96 px wider than a phone screen | ProjectPageScreen.tsx | AT-010.32 | `phone ngo-prd: the page is as wide as the screen: expected 486 to be 390` |
| 6b | The panel's private note does not wrap | Workspaces.tsx | AT-010.32 | `phone ngo-prd: the page is as wide as the screen: expected 462 to be 390` |
| 7 | File size removed from the metadata line | model.ts | AT-010.31 | `ngo-design: rota shows 240 KB: expected 'Current shift rota (sample).pdf\nPDF …' to contain '240 KB'` |
| 8a | Account dialog Close is 32 px high | Dialogs.tsx | AT-010.32 | `phone Account dialog: button account-close is 44 px high: expected 32 to be greater than or equal to 44` |
| 8b | Placeholder Back is 32 px high | Dialogs.tsx | AT-010.32 | `phone placeholder dialog: button placeholder-back is 44 px high: expected 32 to be greater than or equal to 44` |
| 9a | Progress counts in-progress must-haves as done | model.ts | AT-010.30 | `ngo-design: progress: expected '2 of 5 must-haves done' to be '1 of 5 must-haves done'` |
| 9b | Status labels swapped (in progress shows "Done", done shows "Not started") | model.ts | AT-010.30 | `ngo-design: status: expected 'Volunteers see the open shifts for th…' to contain 'Done'` |
| 10 | Files open for another NGO's admin and an unassigned volunteer | design/astra/src/project-page-fixture-port.ts | AT-010.24 | `other-ngo-design: no file-open-rota: expected 1 to be +0` |

Break 10 is in the sample-data port, not the screen. The screen does not know who the viewer is. It shows what the port gives it, so the "who sees what" rule for these two viewers lives in the port until screen wiring.

A first version of 5c (remove only the done classes) stayed green. That was correct: the three marks still looked different from each other. The break above makes two states look the same, which is what the rule forbids.

## What changed in the tests

- AT-010.24: the whole `main` text of every scenario, without the private parts (panel, waiting control, file Open buttons, scope note with its "See what anyone sees" button, NGO file advice), equals the visitor's page at the same stage. Each outsider's `main` text equals the visitor's page word for word. Every button and link in the files section is counted. Two new outsider scenarios: another NGO's admin (`other-ngo-design`) and an unassigned volunteer (`unassigned-volunteer-design`).
- AT-010.26: pressing locked UI Design opens no new page in the browser context. The volunteer's UI Design and Read the PRD buttons open their own placeholders.
- AT-010.28: each step's state words are in its accessibility snapshot; each mark's colours are the same within a state and different between states; done marks show a tick, others their number.
- AT-010.29: the preview `main` text equals the visitor's page at the same stage and screen size, for all seven participant scenarios at 390 and 1280 px.
- AT-010.30: the sample has one done, one in-progress and three not-started must-haves; each label and "1 of 5 must-haves done" are checked.
- AT-010.31: file size ("240 KB", "1.1 MB"); controls in the files section.
- AT-010.32: `scrollWidth` equals the screen width and `window.scrollTo(1000, 0)` leaves `scrollX` at 0, for all 14 scenarios at 390 and 1280 px; the 44 px check also runs with the Account dialog, a file placeholder and the sign-in placeholder open.
- The screen host gained three read-only commands: `aria` (accessibility snapshot of a locator), `scrollPage` (scroll the window, return `scrollX`, `scrollY`, `scrollWidth`) and `popups` (pages opened in the context after the first).
