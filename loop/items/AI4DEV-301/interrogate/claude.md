# Interrogate report: volunteer home screen design (Opus lane)

Worktree: /tmp/vh-int-opus at 9817898 (merge-base with origin/main is 8cb4fcd, so the two-dot and three-dot diffs are the same). Repro scripts are in /tmp/vh-int-opus-repro/. To run the vitest-based verify step, I linked node_modules from /home/user/ai4good for a short time. I removed the link afterwards, and the worktree is clean.

## Findings

### 1. The board says the NGO signs off the screens. REQ-036 says only the developer can sign off (contradiction with REQ-036)
Command: `cd /tmp/vh-int-opus-repro && NODE_PATH=$(npm root -g) node signoff.js` (DesktopDesign board: read `project-next`, then press `project-open-design`)
Output:
```
project-next: Next: design the screens in UI Design with the NGO. Your part in the pilot ends when the NGO signs off the screens.
UI Design placeholder: UI Design has its own canvas. You and the NGO sign off the screens there.
```
`grep -n "NGO cannot sign off" .taskmaster/docs/requirements/req-036.md` returns line 54: "... The NGO cannot sign off, and an older displayed revision cannot receive a new sign-off." `design/design-ui-contract.md:62` says: "Only the assigned developer can sign off the current screen revision."
Required: the UI Design step copy must say that the volunteer (the developer) signs off each screen. The two board strings also disagree with each other. review.md line 28 repeats "the pilot ends when the NGO signs off the screens". No acceptance test asserts `project-next`, so nothing would catch this copy in screen build.

### 2. After a click on text inside the Account dialog, Escape no longer closes it (AT-014.16 and review row 11)
Command: `cd /tmp/vh-int-opus-repro && NODE_PATH=$(npm root -g) node trap.js`
Output (the same on phone and desktop):
```
Main after clicking the email text, focus: BODY inside: false
Main after clicking text then Escape, dialog still open: true
Desktop after clicking the email text, focus: BODY inside: false
Desktop after clicking text then Escape, dialog still open: true
```
Required: AT-014.16 says "Escape ... close it and return focus to `account-button`". Cause: `account-dialog` has no `tabindex="-1"`, so a click on its text moves focus to the body, and the dialog's own `onKeyDown` never receives the Escape. The discard dialog has `tabindex="-1"`, and the same probe passes there (`profile.js`: "discard dialog after text click + Escape, still open: false"). This is the same class of defect that agy found for the discard dialog in round 5.

### 3. The acceptance tests do not cover ways in and facts that the PRD clause names
Commands:
```
grep -o "the ways into the PRD workspace, UI Design ([^)]*), the project page and the repository" .taskmaster/docs/requirements/req-014.md
grep -c -i "match date\|matched" .taskmaster/docs/acceptance/at-req-014.md            -> 0
grep -n -i "repositor\|project page\|project-page\|repo-link" .taskmaster/docs/acceptance/at-req-014.md
   -> only AT-014.03 (public sweep) and AT-014.13 ("public repositories" GitHub stat)
for id in <every data-testid in Main.dc.html>; grep "`$id`" at-req-014.md            -> NOT IN ANY AT:
   project-repo-link, project-page-link, project-unread-badge, profile-edit, header-home,
   project-next, profile-bio, account-unsaved-note, ... (plus the next-screen-* placeholders)
```
Required: the intent says the tests cover every behavior the boards show. The REQ-014 clause names the match date on the invitation card and the ways into the project page and the repository. No acceptance test asserts these. The board also has behaviors with no test:
- The unread badge opens the answers (review row 16).
- `profile-edit` is the main way into the editor from the home card. AT-014.14 starts at the open editor.
- The logo returns to the top of the page (row 23).
- The next-step copy (`project-next`) is untested, and finding 1 shows it is wrong.

### 4. The pending test title for AT-014.11 contradicts the acceptance text
Command: `grep -n "AT-014.11'" tests/at/suites/req-014/z-pending.test.ts`
Output: `20:atTest('AT-014.11', 'NGO question counts and the oldest waiting question, new answers clear after a visit', ...)`
Required: AT-014.11 and review row 15 say that a visit does not clear the new answers. Only reading them in the PRD workspace clears them ("opening the PRD workspace without reading them ... leaves the new-answer and waiting counts as they were"). The title shows the old rule, and screen build will start from this stub.

### 5. The review record names round-10 evidence that is not in the tree
Command: `ls loop/items/AI4DEV-301/codex-review/`. The listing stops at round 9: `round-9-agy-quota.txt`, `round-9-claude.md`, `round-9-codex.md`.
review.md line 108 reads `| 10 | 13 | ALL WORKS | CODEX10 | not run (quota) | None. |`, and line 95 says "Reports are in `loop/items/AI4DEV-301/codex-review/`".
Required: line 114 says "every lane ended ALL WORKS on the boards this stage keeps", but no round-10 report exists for canvas 13, which is the committed copy. The Codex cell holds a placeholder ("CODEX10"), not a verdict. agy never saw canvases 12 or 13 (line 110). The completion claim needs the round-10 reports committed, or a statement of what each lane really saw.

### 6. A spaced skill passes Add but fails Save (low)
Command: `cd /tmp/vh-int-opus-repro && NODE_PATH=$(npm root -g) node profile.js`. The input is "Go" + 45 spaces + "lang".
Output:
```
Add of spaced input -> chips: [...,"Go lang"] | note: none
Save of same spaced input -> error summary: Fix 1 problem before you save:
Skills: Keep each skill to 40 characters.
```
Required: one rule for the 40-character limit. `addSkillNow` and `withSkill` measure the text after collapsing whitespace. `saveProfile` measures `skillInput.trim()` without the collapse, so the same skill passes on Add and fails on Save.
Related, from the same run: when you type a duplicate ("react") and press Save, the profile saves with "Your profile is saved." and the typed text is dropped without a `profile-form-skill-note`. AT-014.14 says that a duplicate "is not added and `profile-form-skill-note` says so", but it does not say which path that covers.

## Checks with no finding
- No PRD reversion: `git diff --stat origin/main HEAD -- .taskmaster loop/out loop/state design/ui-ux-instructions.md design/astra` shows only the intended files: one added line each in prd-mvp.md, req-014.md and pure-s6, plus the acceptance file, screens.json and ui-ux-instructions. No other requirements file changed.
- REQ-007 profile fields (skills, causes from the existing set, hours a week, optional bio, GitHub stats) match the editor. Accept and decline stay on the invitation page. The answer-by date is 7 days after the match.
- REQ-036: Close PRD is the developer's action, and the board says "You close it in the PRD workspace". Apart from finding 1, I found no other conflict.

## Commands run and their output
- `pwsh -File loop/assemble-pure.ps1 -Check` printed `VERIFY OK 29 REQ headings ...` and `CHECK OK assembly reproduces prd-mvp.md exactly`.
- `bun run at:check req-014` printed `16 P0 ids in bijection`.
- `bun run at:verify req-014 --tier loop --expect` failed at first: `Module not found .../node_modules/vitest/vitest.mjs` (the worktree has no node_modules). After I linked node_modules: 16 red pending, and `EXPECTED: the run matches tests/at/expected/req-014.json exactly (0 declared green, 16 declared red)`.
- `pwsh -File loop/decomp/check-tree.ps1` printed the req-004 failure only (`suiteP0=68 mapped=70 missing=[75] extra=[12 13 15]`), which already fails on main. `GRAPH OK`.
- Playwright: `signoff.js`, `trap.js` and `profile.js`. Their output is shown in findings 1, 2 and 6.
- The grep and ls commands are shown in findings 3 to 5.
