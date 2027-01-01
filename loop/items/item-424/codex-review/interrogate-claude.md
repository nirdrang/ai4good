# Adversarial review, Claude lane

Reviewed 7c7d5c15 against 5d16a8d1. 14 findings: 1 to 8 are wrong behavior on the boards, 9 to 14 are smaller or are text and handle mismatches. The four repository checks pass, apart from the known check-tree failures.

How the boards ran: `support.js` is not committed beside these boards (the server gives 404), so the test routes it to the clone's own `design/screens/canvas/support.js`. The steps are in two Playwright scripts, `/tmp/intclaude/run1.mjs` and `/tmp/intclaude/run2.mjs` (shared helper `lib.mjs`). The "block" named in each finding is the heading it prints. They need the server: `python3 -m http.server 4394 --bind 127.0.0.1 --directory /tmp/int/claude/design/canvas/ui-design/project`. Output below is shortened.

## Findings

### 1. A reopened screen loses its open problem report, and nobody can act on it
Command: `node /tmp/intclaude/run1.mjs`, block 6. VolProblem: Start a v3 draft, send "Add the street address", confirm v3, then Questions, then Open Shift details.
Output:
```
Questions > Needs you: Maya reports a problem "We now give out shoe covers..."  [Open Shift details]
After that button, the screen panel holds only: design-sign-off-blocked
decline/draft buttons 0 0
After "Maya taps Looks right": design-ready ... warnings: only "My shifts has no way back to Find a shift"
```
Required (AT-036.28): "The volunteer starts a draft from it or closes it with a reason that the NGO reads." Both buttons are gone, and the sign-off card does not name the open report. Cause: `panel()` adds the problem cards only inside `if (s.signed)`.

### 2. Removing the last unsigned screen means that the planning package never starts
Command: run1.mjs, block 2. VolReady: sign off Shift details, Find a shift and My shifts, then remove Sign in and answer both coverage cards with It needs no screen.
Output:
```
find:signed details:signed mine:signed   "100% of the steps done: 3 of 3 drafted, 3 OK by Maya, 3 signed off"
planning-package count 0      (again 0 after the coverage cards, and 3.5 s later)
```
Required (REQ-036, AT-036.30): when every screen is signed off, the job runs and its card shows. Here all is at 100% with no card and no control that starts the job. Only `signOff()` starts it. No case covers a removal that completes the set.

### 3. With no credit, "Draft it on the screen" still draws a draft
Command: run1.mjs, block 1. VolNoCredit: My shifts, Maya answers, Draft it on the screen, Confirm.
Output:
```
design-draft :: Draft, not confirmed. Say how late a volunteer can cancel: Until 24 hours before...
preview-mark [ 'New' ]     after Confirm: version [ 'v2' ]
```
Required (AT-036.27): with no credit "no draft is drawn, from the list or from the screen". Control (run2.mjs, block 20): the same board refuses a typed change with "The project has no credit left". `act('draftanswer')` has no such check.

### 4. "Looks right" ignores a correction that is not sent
Command: `node /tmp/intclaude/run2.mjs`, block 3. NgoQuestions: answer Priya, press Send a correction, type "Wait, past weeks are needed too", press Looks right.
Output:
```
find:ready   unsent card 0   box: Wait, past weeks are needed too
control, unsent change: unsent card 1   find:review
```
Required (AT-036.23): "With text that is not sent, Looks right stops, shows every unsent text". Priya gets the OK while Maya's contradicting words sit in the box. The check reads only the `ask` and `ai` boxes, not `reply`.

### 5. After a change to a reopened screen, the build plan keeps parts written from the old versions
Command: run1.mjs, block 7. VolDone (job failed at part 3): reopen Find a shift, confirm v2, Looks right, sign off, open the list.
Output, first reading after sign-off:
```
Writing the build plan ... ✓ Requirements · done  ✓ Checks for each requirement · done  … The other build items · waiting
```
Required (AT-036.30): "The next last sign-off writes the plan again from the current versions." The two finished parts came from v1 and are not written again. `signOff()` keeps the old `job.at` when the job was not done.

### 6. The friend question records what Maya did not say
This is the recorded fix "It records what Maya chose". It holds for the chips but not for typed words.
Command: run1.mjs, blocks 5 and 5b. NgoFirst, Shift details: send "People bring a friend", then type a reply.
Output:
```
"Friends don't take a place"        -> request: "... A friend takes one of the places."
"The day is too small to read"      -> request: "... A friend takes one of the places."
```
Required: the first is the opposite of her answer. The second is another request, whose subject is lost from the request text. When the answer is not clear, the AI must ask again or keep her words.

### 7. The friend request takes back "Looks right" and never says so
Command: run1.mjs, blocks 4 and 4b. NgoFirst, Shift details: Looks right, then "People bring a friend", then the chip.
Output:
```
details:ready -> details:review
AI: "Should a friend take one of the places?"
AI: "I wrote your request and drew an example of it. Check both under the screen, then send it to Priya."
control, "Make the day bigger": "... Your “Looks right” is taken back until this is settled."
```
Required (AT-036.24): "Asking takes back "Looks right" and says so." The approval is cleared before `makeReq` reads it, so the sentence is never added.

### 8. With no credit, praise or a plain question becomes a change request and clears the approval
Command: run2.mjs, block 9. NgoNoCredit, Find a shift, already "Looks right".
Output:
```
NgoNoCredit | Looks good                   | find:ready -> find:review   1 request card
NgoNoCredit | When does the kitchen open?  | find:ready -> find:review   1 request card
NgoFirst    | (the same two texts)         | find:ready -> find:ready    0 request cards
```
Required (AT-036.24): a request is for a change that the NGO asks for. Lack of credit must hold back only the picture (AT-036.27).

### 9. AI test users say that every button works when a link is dead
Command: run1.mjs, block 8. VolList: remove My shifts, then change Find a shift and confirm v2.
Output:
```
AI test users: "They tapped through v2 and every button worked."
Tap "My shifts ›": "That screen was removed from the list, so this link goes nowhere."
```
Required (AT-036.22): the volunteer reads "which buttons did not work". The coverage check and the sign-off card know about this link, so the page contradicts itself.

### 10. Controls are smaller than the 44 pixels the case requires
Command: run1.mjs, block 13, and run2.mjs, block 19.
Output:
```
preview-part, inside a shift card (phone and desktop) 32
design-line-open ("Open" in the signed-off card)      32
"Clear the part"                                      36
design-composer-cancel                                36
```
Required (AT-036.31): "On both, every target is at least 44 pixels high." The checkbox (22) is not counted, because its label is 44 high.

### 11. The NGO's progress bar does not count three steps
Command: run1.mjs, block 12.
Output:
```
VolReady: 4 drawn, 1 "Looks right"                 volunteer bar 42%
NgoFirst: 4 drawn, 1 "Looks right"                 NGO bar 25%
NgoApproved: 4 drawn, 1 "Looks right", 1 signed    NGO bar 50% (three-step count: 7 of 12, 58%)
```
Required (REQ-036 Progress, AT-036.19): "three equal steps for each screen"; "Four drawn screens with one "Looks right" show 42%". Neither text limits this to the volunteer. Fix the bar, or write the exception into the case.

### 12. Two handles in the cases do not find one control
Command: run1.mjs, blocks 10 and 11.
Output:
```
VolDrafting list: design-credit-wait, design-credit-ask      (no design-ask-credit; no ask button on the waiting screen)
VolNoCredit:      design-ask-credit
Find a shift, ready: design-suggestions-open -> LI "3 suggestions are still open", BUTTON "See 3 persona suggestions"
```
Required: AT-036.27 names only `design-ask-credit` for asking the NGO to add credit. AT-036.26 uses `design-suggestions-open` for the warning, but it also names a scroll button, so a strict locator fails.

### 13. Behavior on the boards that no case covers
Command: run2.mjs, blocks 15, 17 and 18, and run1.mjs, block 7.
Output:
```
15  details:ready -> ask Maya a question -> take it back -> details:review, "Maya says v2 looks right" is needed again; no message says so
17  "fixed in v3" -> confirm an unrelated v4 -> "changed in v3. She has not checked it yet" (she had said yes to v3)
18  VolSigned, reopen, confirm v3, Remove: "Maya no longer sees it." Nothing says what happens to the running v2 build or its board item
7   all screens signed off: "add button 0", so the volunteer cannot add a screen, and nothing says why
```
Required: the cases must describe the boards. AT-036.24 takes the OK back for a change request, and no case does it for a question. AT-036.28 calls a problem fixed once the NGO has said yes to that version. REQ-036 lets the volunteer add screens and gives no end to that.

### 14. Text that disagrees with other text
a) "Written once" remains, though the review record says that it was fixed.
Command: `grep -rnoE ".{80}(writes|written|write) (the )?(planning )?(package )?once.{0,80}" .taskmaster/docs/requirements .taskmaster/docs/acceptance design/*.md loop/decomp/req-036.md loop/decomp/req-026.md`
Output:
```
requirements/req-036.md:23   one background job writes the planning package once
acceptance/at-req-036.md:32  (AT-036.06) one job writes the package once
design/ui-ux-instructions.md:3, loop/decomp/req-036.md:22 and :119   the same
```
Required: "once for each set of signed-off versions" (REQ-036 criteria), and AT-036.30 "writes the plan again". The board card also says "written once".

b) "Nice to have" skips the NGO's agreement that REQ-025 needs.
Command: run2.mjs, block 14, and `grep -o "or explicitly NGO-acknowledged as optional[^.]*" .taskmaster/docs/requirements/req-025.md`
Output:
```
Volunteer: "“Bring a friend” is now a requirement in the kitchen’s plan (nice to have)."
NGO board: "Priya made your change. Is it right now?"   (screen and Questions: no must-have or nice-to-have)
REQ-025: "or explicitly NGO-acknowledged as optional and non-blocking before completion"
```
Required: the NGO sees and acknowledges the optional choice, or REQ-025 is amended. Limit: the NGO board plays Priya's part with a preview button and does not carry her choice, so this shows a missing state, not a wrong one.

## Commands and results

| Command | Result |
| --- | --- |
| `pwsh -File loop/assemble-pure.ps1 -Check` | VERIFY OK, 29 headings; CHECK OK, reproduces prd-mvp.md exactly |
| `pwsh -File loop/decomp/check-tree.ps1` | 3 failures, req-001, req-004 and req-007, all known before this diff; req-010, 026 and 036 OK |
| `bun run at:check req-036` | 31 P0 ids in bijection |
| `bun run at:verify req-036 --tier loop --expect` | 18 green, 13 red, matches the manifest |
| `jq -r .id loop/state/decisions.jsonl \| sort \| uniq -d` | no duplicate decision id |
| Each `design-`, `preview-` and `planning-` handle in AT-036.19 to .31 searched in `Main.dc.html` | none missing |
| `git diff 5d16a8d1 HEAD -- .taskmaster/docs/prd-mvp.md`, removed lines read | only UI Design text removed; no earlier text reverted |
| `node /tmp/intclaude/run1.mjs`, blocks 1 to 13 | findings above. Block 3 timed out on a wrong step of mine and was run again in run2 |
| `node /tmp/intclaude/run2.mjs`, blocks 3, 9 and 14 to 20 | findings above. Block 16: a pressed "Sign off" stays pressed while a question is asked and answered; not reported, because no text forbids it |

I stopped the server on port 4394. The clone has no changes. I ran no integration tier, and I did not test the backend rules of AT-036.29, which the boards cannot show.
