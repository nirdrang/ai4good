# Interrogate, Claude lane: item 636 (NGO trial screen design)

Head reviewed: dfced592 on claude/project-thread-mquesu. Worktree: /home/user/ai4good/.claude/worktrees/item-636-adv-claude (left clean; no stage, commit or push).
Probe scripts: /tmp/advc/probe/p1.js, p3.js, p4.js. Boards served from /tmp/advc/serve (port 4473) and an instrumented copy in /tmp/advc/serve2 (port 4474, one line added: `window.__c = this` after `this.state = s`, so a script can read the board's state). Both servers are stopped.

## Findings

### 1. Decision id d129 is already used on main; the branch does not merge cleanly

Command:
```
git fetch -q origin main; git merge-base origin/main HEAD; git rev-parse origin/main
git show origin/main:loop/state/decisions.jsonl | grep '"id": "d129"' | cut -c1-160
git log --oneline -1 origin/main -S'"id": "d129"' -- loop/state/decisions.jsonl
git merge-tree --write-tree origin/main HEAD
```
Output:
```
76783678c174066985a17509c3fb5275c45a05b2   (merge base)
0a254c9909806b8f47088f1bc99effb4ac7c2e34   (origin/main)
{"id": "d129", "date": "2026-12-31", "title": "The project page of a declined request says that the project is not going ahead", ...
ac0c2c0e fix(project-page): stop a declined project from saying that the chat runs (#847)
Auto-merging .taskmaster/docs/prd-mvp.md
Auto-merging design/ui-ux-instructions.md
Auto-merging loop/state/decisions.jsonl
CONFLICT (content): Merge conflict in loop/state/decisions.jsonl
```
main also cites that other d129 in `design/ui-ux-instructions.md` line 294 and in AT-010.27 and AT-010.28.
Required: each decision id is unique. The branch's decision needs the next free id (d130), and every "d129" the branch adds must change with it: the PRD paragraph heading "NGO trial (d129)" in loop/out/pure-s5-req-021-026.md (then reassemble), AT-026.43 to .47 and the coverage row, ui-ux-instructions row 30, loop/decomp/req-026.md D8, review.md and the decisions.jsonl line. No repository check catches duplicate decision ids: `grep -rln decisions.jsonl --include=*.ts --include=*.ps1 --include=*.yml` outside parked/ found nothing.

### 2. Sending the app back silently deletes the NGO's recorded "This works for us" statement

Command: `node /tmp/advc/probe/p3.js` (open TrialWorked, report Reminder emails, pick "No, we can't use it until this is fixed", send; read board state before and after).
Output:
```
before: {"stage":"ngo_trial","worked":"Today 13:40","reports":[]}
after send-back: {"stage":"building","worked":"","reports":["n11:sent"]}
```
Cause: `sendReport` in Main.dc.html line 293 sets `worked: ''` on the send-back path.
Required: the PRD paragraph says "This works for us" "records the NGO's statement with its time for the volunteer and platform admins", and the only removal AT-026.45 names is Undo while the stage is ngo_trial. No acceptance test covers what happens to the statement on send-back, and screen build will copy this logic. Either keep the statement on record (marked as before the send-back), or state the reset in the PRD and in AT-026.44 or .45 so screen wiring tests it.

### 3. After "It works now", the home page still says the check of that fix was not sent, and sending it overrides "works now" without warning

Command: `node /tmp/advc/probe/p1.js`, probe B (TrialReports: "Still not working" on the sign-up report, type text, go home by the menu, press "It works now" on the same report, then Continue and send the draft).
Output:
```
follow draft strip: You did not send your check of the fix for Shift sign-up form.
r1 status: Fixed · you said it works now
follow draft strip still shown: 1 You did not send your check of the fix for Shift sign-up form.
after sending the check:
   Shift sign-up form | Just now | Saturday is still greyed out. | Sent to Priya · not looked at yet
   ...
   Shift sign-up form | Mon 09:12 | I could not pick Saturday. | Fixed, but you said it still does not work · see your newer report
```
Required: the NGO has already checked the fix ("you said it works now", flash "Priya sees that shift sign-up form works now"), so the strip's claim that the check was not sent is false, and Continue sends a second, opposite answer about the same fix that replaces "works now" with no question and no Undo. AT-026.44 and .46 say nothing about a draft check of a fix the NGO then marks as working. Drop the draft when the NGO says "It works now" (or ask which answer stands), and name the rule in AT-026.44.

### 4. The PRD paragraph contradicts REQ-026's closed list of what reaches the NGO from the build, and REQ-015's anchor rule

Command:
```
grep -o "Two things from the build reach the NGO through the coordinator screens: [^.]*\.[^.]*\." .taskmaster/docs/requirements/req-026.md
grep -o "The NGO sees each of its reports with its state: [^.]*\." .taskmaster/docs/requirements/req-026.md
grep -o "names one built part, or \"something else\"" .taskmaster/docs/requirements/req-026.md
grep -o "Anchors are PM-tree requirement items only[^.]*\." .taskmaster/docs/prd-mvp.md
```
Output:
```
Two things from the build reach the NGO through the coordinator screens: the number of parts and steps done for each requirement, which the coordinator records on the PM-tree item when a step ends, so the PM tree stays the source; and a thread the volunteer invites the NGO into, told in plain words. Dev item ids, relations, comments, and agent logs never reach the NGO.
The NGO sees each of its reports with its state: sent, being fixed, fixed and waiting for the NGO's check, or not changed, with the volunteer's reason.
names one built part, or "something else"
Anchors are PM-tree requirement items only — dev-tree items are never NGO-facing anchors.
```
Required: the same REQ-026 section now says only two things reach the NGO from the build (a count per requirement, and an invited thread), and then that the NGO sees per-report fix states and the volunteer's reason, and each part's state (built, being fixed, back with the volunteer) on "Your app so far". A part sits below a requirement ("the requests the NGO made, split into parts and steps", AT-026.41), so a report that names a part is an NGO-facing anchor below the PM-tree requirement, which REQ-015 forbids. Also REQ-015 says the volunteer's reply to a requirement-anchored NGO comment "returns to the thread"; here the volunteer's reason shows on the report card instead. The new paragraph should extend the closed list (a third thing: the trial reports and their states, with the source of the "being fixed" and "fixed" states named), and say how a part-anchored report relates to REQ-015's anchor rule.

### 5. AT-026.47 fixes the sample's part count in the acceptance text

Command: `grep -o "the parts built are counted against the six parts" .taskmaster/docs/acceptance/at-req-026.md; grep -o "split into parts and steps[^)]*)" .taskmaster/docs/acceptance/at-req-026.md`
Output:
```
the parts built are counted against the six parts
split into parts and steps, changed only when the NGO adds or removes a request)
```
Required: "six" is the Harbor Kitchen sample (Main.dc.html `{{ doneCount }} of 6`, a literal). A project has as many parts as its requests split into, and AT-026.41 says the total changes when the NGO adds or removes a request. The test should read "against all the project's parts", and the board's literal 6 should be the parts count.

## No finding

- Fix-ready link works: `node /tmp/advc/probe/p4.js` printed `fix-ready: 1 fix is ready to try again #rep-r1`, `main scrollTop before 0`, `after 436`, first report `Shift sign-up form`. No page errors.
- Send-back from TrialWorked: flash `Sent. Your app went back to Priya to fix.`; no page errors in p1.js or p3.js.
- No earlier PRD text reverted: `git diff origin/main...HEAD -- .taskmaster/docs/prd-mvp.md` adds 2 lines and removes none.

## Repository checks run

```
bun run at:check 026
  at:check req-026 — 47 P0 in the acceptance file, 47 registered in the suite
  RESULT: 47 P0 ids in bijection
bun run at:verify 026 --tier loop --expect
  first run: Module not found ".../node_modules/vitest/vitest.mjs" (the worktree had no node_modules)
  after a temporary symlink to /home/user/ai4good/node_modules (removed afterwards):
  47 P0: 0 green, 47 red, 0 missing
  EXPECTED: the run matches tests/at/expected/req-026.json exactly (0 declared green, 47 declared red)
pwsh -NoProfile -File loop/assemble-pure.ps1 -Check
  VERIFY OK  29 REQ headings · 0 decision refs · 0 banned words · 0 FFFD · 63 RM refs all in roadmap
  CHECK OK  assembly reproduces prd-mvp.md exactly
pwsh -NoProfile -File loop/decomp/check-tree.ps1
  req-026  OK    47 P0 in bijection; GRAPH OK; RESULT: 3 FAILURE(S) (req-001, req-004, req-007, which already fail on main)
```
