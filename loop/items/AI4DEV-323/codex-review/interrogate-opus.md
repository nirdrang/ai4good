# Interrogation of the NGO credit screen design, commit 26cb4fea (Claude lane)

Seven findings, ordered by how much they matter. The two required checks pass. Nothing changed under `src/` or `supabase/`, and no earlier requirement or acceptance text was removed.

How it was run:
- Boards: a copy of the boards folder on port 4395, driven by Playwright. Some cases change only the sample numbers in `Main.dc.html`, in flight. These are marked "sample changed".
- Ledger: the real, unedited `20261219070000_pilot_fuel_credit.sql` on a scratch Postgres 16. The tables it refers to are small stand-ins (`stub.sql`). This is not the full Supabase stack.
- Scripts, all in `/tmp/interrogate-323/`: `probe.js`, `more.js`, `stub.sql`, `cases.sql`.

## Findings

### 1. High: after one paid reply, "All" on Move back is refused, and a project can never be emptied
The ledger counts millionths of a dollar. The boards and AT-007.50 allow whole cents only, and the boards round up. The probe uses the reply cost that AT-007.46 pins, 12,235 micros.

Database, `psql -f cases.sql`:
```
project after one reply:   9987765 | shown as $9.99
press "All $9.99":         ERROR: the project credit holds less than the amount to move back
                           DETAIL: insufficient-project-credit
move $9.98 instead:        7765 micros stay in the project
```
Board, `node probe.js`, case 09 (sample changed: project left = 998.7765 cents):
```
$9.99 | Up to $9.99 can go back to your donated credit | $5 | All $9.99
after pressing All and submitting, error: You can move back up to $9.99.
after 9.98: $0.01 | Up to $0.01 can go back | All $0.01 | credit-nothing-to-move: (absent)
```
Required: AT-007.49 says that "All" is what the project has left minus the held amount, that moving it succeeds, and that `credit-nothing-to-move` then replaces the form. With a real balance neither happens. No test uses a balance with part of a cent, and the sample data has only whole cents. The design needs a rule, such as: round down what can move, and treat less than one cent as nothing to move; or let "All" send the exact amount.

### 2. High: an NGO that was never given credit is told "All donated credit is with your projects"
Zero is where every NGO starts: `org_donation_credit_micros` returned `0` before the first grant. `noDonated` checks only `donated === 0`.

`node probe.js`, case 07 (sample changed: donated 0, project amounts 0):
```
no projects:   $0.00 not yet given to a project | All donated credit is with your projects. Only ai4good adds more.
               You can move unused credit from one project back here, then add it to another. | No project can hold credit yet. ...
projects at 0: Volunteer scheduling $0.00 left | Weekly meal counts report $0.00 left | All donated credit is with your projects. ...
```
Required: a true statement. The same false text shows after the projects have spent everything. AT-007.52 covers only "project A holds unused credit", so no test covers either case.

### 3. Medium: "Your amounts are unchanged. Try again." is wrong when the server refused because the amounts changed
AT-007.51 contradicts itself here. It says that a failed move states that the amounts are unchanged and that both are unchanged. It then says that a refusal because the amounts changed shows the current amounts. The boards have only the first message, and no board shows the second case.

`cases.sql`, stale page:
```
page shows 14980000; another session moves 14000000; this page adds 5000000:
ERROR: the donation credit holds less than the amount to move  DETAIL: insufficient-donation-credit
now 980000
```
`node probe.js`, case 15, the only failure text on the boards:
```
$10.00 was not added to Volunteer scheduling. Your amounts are unchanged. Try again.
```
Required: a separate message for this refusal, because the amounts did change and the same press fails again.

### 4. Medium: a lost response followed by "Try again" moves the credit twice
The existing function takes no request id. AT-007.48 covers a double press, but nothing covers a move that succeeded when its answer was lost. The board then says that nothing moved and asks for one more press.

`cases.sql`, the same $5 call sent twice:
```
5000000
10000000
```
Required by AT-007.48: "the credit moves once". The money can be moved back, so it is not lost. Deliverable D7 says the wiring uses "the existing ledger" and does not mention this. The wiring should read the amounts again before it says that nothing moved, or the move needs a request id.

### 5. Medium: the amount field does not look off while a move runs
`node probe.js`, case 03:
```
idle    add 1     quick 1     submit 1    amount 1  color rgb(15,23,42)  box white  cursor text
running add 0.55  quick 0.55  submit 0.6  amount 1  color rgb(15,23,42)  box white  cursor text  readOnly true
```
Required by AT-007.51: "the amount field ... locked and look off". It is locked, but it looks the same. Screen build cannot match the board and pass the test.

### 6. Low: three more places where the tests and the boards disagree
- **Focus when the form is replaced** (`probe.js`, case 05). Pressing Move back on the $0.00 project printed `This project has no credit to move back. | form field count 0 | focus credit-back-tab`. AT-007.53 says focus moves to the page heading when "the form is replaced". Leaving focus on the switch is probably right, so narrow the test to "replaced after a move".
- **The success message for a move back does not name the project** (case 04). It printed `$1.00 moved back to your donated credit.`, also in the Settings list. AT-007.48 says `credit-moved` names the amount and the project.
- **A quick amount equal to the donated credit** (case 10, sample changed: donated $25.00). It printed `$5 | $10 | All $25.00`. AT-007.48 leaves out only an amount that is "more than the donated credit", so read literally it expects $25 as well.

### 7. Low: the "Known gap" list in change order 023 is incomplete
`grep -n` on REQ-006 and its acceptance file:
```
req-006.md:5      Credit is fundable from `draft` onward
req-006.md:32     Only at completion or cancellation does leftover credit release to the general balance
at-req-006.md:16  AT-006.04 ... credit is fundable from `draft` onward
```
The new paragraph in the same requirement says that a draft cannot take credit, and that unused credit can move back at any time. It is limited to the pilot and matches the ledger function, so the behavior is right. Change order 023 names only the top-up sentence as a known gap. It should name these two as well.

## Smaller behavior with no test
- A draft with no posted project: the board hides `credit-draft-note` (case 08 printed `draft-note (absent)`). AT-007.47 and AT-007.52 do not cover that mix.
- A project below zero: the ledger accepted a spend that left `-52235` micros, and the board prints `$-0.05 left` (case 11, sample changed). I inserted that spend directly. I did not produce it through a real reply.

## What held
- Add $10: `$15.00 / $170.00 / Add $10.00`, then `$10.00 added to Volunteer scheduling.` A double click and a double Enter each moved it once. Back returned focus to the project's row.
- Refused amounts, Add and Move back: empty, `0`, `-5`, `abc`, `1.234` and too much each gave a reason, with focus on `credit-amount`. `$10`, `.50` and `1,000.00` were read as amounts. A too-big amount showed its reason while typing.
- Pressing the same direction kept the amount; the other direction cleared it.
- Held credit: `All $4.40`, then `$0.60` left and `Nothing can move back now. The $0.60 left is held until the reply is finished.`, with focus on the heading.
- No donated credit: the round trip through `credit-source-project` and `credit-next-project` worked, with $30.00 available.
- A failure kept the typed amount, and the next press worked. A failure that landed after leaving Settings showed on return.
- Preview limits, not findings: Tab leaves the board after the last control, and Escape does nothing. The browser's own Back is already recorded in `review.md`.

## Commands and output
| Command | Output |
| --- | --- |
| `bun run at:check req-007` | `RESULT: 50 P0 ids in bijection`, exit 0 |
| `bun run at:verify req-007 --tier loop --expect` | `50 P0: 22 green, 28 red, 0 missing`, `EXPECTED: the run matches ...`, exit 0 |
| `git diff --name-status origin/main...HEAD -- src supabase \| wc -l` | `0` |
| `git diff --numstat origin/main...HEAD -- .taskmaster loop/decomp loop/out design` | 0 lines removed, except 1 in `loop/decomp/req-007.md` (the coverage line, extended) |
| `md5sum` of the new paragraph in its three files | the same hash three times, `dcb28960...` |
| `diff -rq` of the served boards and the committed boards | only `canvas.json` and `support.js` differ by presence |
| `node probe.js`, 17 cases | quoted above; no page errors |
| `node more.js` | focus and direction results above |
| `psql -f stub.sql`, the real migration, `psql -f cases.sql` | quoted above |

Not run: the integration tier, `check-tree.ps1` and `assemble-pure.ps1`. The worktree is clean, and the scratch database and web server are stopped.
