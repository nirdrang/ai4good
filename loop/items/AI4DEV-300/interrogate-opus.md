# Adversarial review of the volunteer invitation screen design (Opus lane)

Scope: the diff from 2dd2e1e to HEAD 0b29246 in /home/user/ai4good/.claude/worktrees/AI4DEV-300-interrogate-opus. I made no change to the worktree. All repro scripts and copies are under /tmp/opus300/:
- `scripts/` holds the Playwright probes probe1.js to probe4.js.
- `serve/` holds the boards plus support.js, served on port 8731. The server is now stopped.
- `base/` and `head/` are `git archive` extracts, with node_modules symlinked so that the suites can run.

I found four problems and one gap. Finding 1 is the only one that blocks screen build.

## Finding 1 (high): the accepted state starts the project at consent, which contradicts REQ-007, REQ-005.5, REQ-036 and AT-007.14/15

AT-007.34 and AT-007.40 make a consented match show "Accepted · writing the requirements (PRD)". They also have `prd-workspace-open` open the PRD workspace, and the board's consent text says "the project has started". AT-007.15 (P0, same suite) says that a consented but unfunded match fires no kickoff. AT-036.01 says the developer enters PRD only after kickoff. The new section H header says "The pilot has no funding step: accepting starts the project", but no PRD text says this. The PRD still says consent leads to `matched_pending_fuel` and that kickoff happens on funding. Both tests are P0 in one suite, so screen wiring cannot turn both green. The d111 "open" field and review.md's "Known gaps" do mention the conflict, but the tests ship as written.

Row 17 of design/ui-ux-instructions.md lists a state "consented-awaiting-funding", and no board shows it. The canvas has no "funding" text at all.

Commands and output:
```
$ grep -n "funding step\|accepting starts the project" .taskmaster/docs/acceptance/at-req-007.md .taskmaster/docs/prd-mvp.md
at-req-007.md:63: ... The pilot has no funding step: accepting starts the pr...   (no hit in prd-mvp.md)
$ grep -nE "AT-007\.15" .taskmaster/docs/acceptance/at-req-007.md
32: AT-007.15 (P0) — Given a consented but unfunded match ... Then no kickoff side effect has fired ... kickoff fires only on funding.
$ grep -n "AT-036.01" .taskmaster/docs/acceptance/at-req-036.md
24: AT-036.01 (P0) Given kickoff and approved Discovery, when the developer enters PRD ...
$ sed -n 18,19p .taskmaster/docs/requirements/req-005.5.md
`open` → `matched_pending_fuel` on volunteer consent ... `matched_pending_fuel` → `in_progress` on funding (≥ $50): kickoff fires.
$ NODE_PATH=/opt/node22/lib/node_modules node /tmp/opus300/scripts/probe1.js   (PhoneSigned board, after Accept)
status: Accepted · writing the requirements (PRD)
consent-confirmed text: ... Harbor Community Kitchen has been told that you are their volunteer, and the project has started. ... Now: write the requirements document (the PRD) with Dana Okonkwo ... Open the PRD workspace ...
$ grep -c -i fund design/canvas/volunteer-invitation/project/Main.dc.html
0
$ sed -n 362p design/ui-ux-instructions.md | grep -o "| disclaimer unsigned[^|]*|"
| disclaimer unsigned / already-signed / changed / consented-awaiting-funding / consented (pilot) / declined / expired |
```
The intent requires one of two fixes. One option is a founder ruling that the pilot funds at consent, written into REQ-007 and REQ-005.5, with AT-007.14/15 and AT-036.01 adjusted. The other is a consented-awaiting-funding board, with AT-007.34 and AT-007.40 asserting it in place of the PRD workspace. As it stands, the boards and AT-007.40 depend on a product rule that the PRD contradicts.

## Finding 2 (medium): the screen wiring leaf needs the decline log, the match log and an expiry job, but the manifest does not block it on them

In loop/decomp/req-007.md, the D6.L3 leaf verifies AT-007.38 and AT-007.41 but is blocked only by L2 and D3.L2:
- AT-007.38 needs the `declined` log event. The test itself says AT-007.16 owns that event, and AT-007.16 is in leaf D3.L3.
- AT-007.41 needs the `expired` log event. AT-007.17 owns the event list, and AT-007.17 is in leaf D4.L1.
- AT-007.40 needs the PRD workspace after consent, which needs kickoff (D3.L3).

The 7-day answer-by expiry is a new timer, and no leaf builds it. D6.L3 says "connect the invitation, accept, and decline". D3.L3 covers only the unfunded expiry through REQ-005.5. So the controller could start D6.L3 before its tests can pass. `check-tree` does not catch this, because it checks only the mapping from ids to leaves.
```
$ grep -n "L3 Screen wiring" loop/decomp/req-007.md
48:  - L3 Screen wiring: connect the invitation, accept, and decline to edge functions · verify: AT-007.33,...,43 [d111] · blocked-by: L2, D3.L2
$ grep -noE "\[cross: AT-007\.1[67][^]]*\]" .taskmaster/docs/acceptance/at-req-007.md
70:[cross: AT-007.16 owns the log event]
73:[cross: AT-007.17 owns the log event list]
$ grep -niE "answer-by|invitation.{0,30}expir|expir.{0,30}invitation" loop/decomp/req-007.md loop/decomp/req-005.5.md
(no output)
```
The intent requires D6.L3 to be blocked by D3.L3 and D4.L1, and some leaf to build the answer-by expiry. That leaf can be D6.L3 itself, if its text says so.

## Finding 3 (low): the review record still has three placeholders

```
$ grep -nE "CANVAS_VERSION|ROUNDS_TABLE|COMPLETION_CALL" design/canvas/volunteer-invitation/review.md
4:Canvas: https://claude.ai/artifact/WfBYBWYPcoc1P6YVmv4zLB, version CANVAS_VERSION.
47:ROUNDS_TABLE
87:COMPLETION_CALL
```
The intent requires a filled-in record. design/canvas/org-home/review.md, for example, has "version 15", and it has the review rounds and the completion call. If the lead fills these in after this review on purpose, they still need to be filled in before the pull request.

## Finding 4 (low): AT-007.43 says "every control is at least 44 px high", but the board's checkbox and radio buttons are smaller

The checkbox and the radio buttons are 22 px and 20 px high. Their labels, which are the actual tap targets, are 70 px and 46 px. A test that measures `input` elements as the text says fails against the board.
```
$ NODE_PATH=/opt/node22/lib/node_modules node /tmp/opus300/scripts/probe4.js
checkbox 22 label terms-agree 70
radios [ 20, 20, 20, 20 ] labels [ 46, 46, 46, 46 ]
```
The intent requires the test to say "every control's tap target (for a checkbox or radio button, its label)". Otherwise the board must make the inputs 44 px high.

## Finding 5 (low, coverage gap): some board behavior has no test in AT-007.33 to AT-007.43

I compared every test id on the board with the test ids that the acceptance file names. Every id the tests name exists on the board. These behaviors on the board have no test:
- Signing out and signing back in, through `account-sign-out`, `signed-out` and `sign-in-button`.
- The header navigation buttons, `nav-my-projects` and `nav-public-projects`.
- The declined view's buttons. AT-007.41 checks `browse-public-button` and `help-open` only for the expired view, and AT-007.38 checks only the reason and the note.
- The step-back line, `consent-step-back`.
- A tap outside a decision dialog leaves the dialog open. The probe printed "agree: after tap outside dialog present true". AT-007.43 does not say this.
- Focus moves to the page heading when the page loads. The probe printed "focus on load: project-title".
```
$ for t in <board ids>; do grep -c "\`$t\`" at-req-007.md; done  → NOT IN AT: account-button account-close account-sign-out consent-step-back declined-note declined-reason invitation-intro nav-my-projects nav-public-projects next-step placeholder-back placeholder-page sign-in-button signed-out terms-agree terms-points
reverse check: every `id` named in AT-007.33..43 exists on the board (only lifecycle words such as invited/consented were unmatched).
```
The intent is that a behavior screen build must keep has a test. At minimum, that means the declined view's buttons and the rule that a tap outside does not close a decision dialog.

A related point from the PRD: on line 871, prd-mvp.md says the first-match disclaimer "carries the volunteer IP attestation". The board's six `terms-point` items do not include an IP attestation. review.md calls the terms text a sample (RM-1), so I list this only as a note.

## Checks that passed (commands I ran, with their output)

- `bun run at:check req-007` printed "41 P0 in the acceptance file, 41 registered in the suite / RESULT: 41 P0 ids in bijection". It exited with 0.
- `bun run at:verify req-007 --tier loop --expect`, run in /tmp/opus300/head with node_modules linked, printed "41 P0: 0 green, 41 red, 0 missing / EXPECTED: the run matches tests/at/expected/req-007.json exactly". The manifest declares 41 red tests at both the loop tier and the integration tier.
- `pwsh -File loop/decomp/check-tree.ps1` printed "req-007 OK 41 P0 in bijection" and "RESULT: 1 FAILURE(S)". The failure is "req-004 FAIL suiteP0=68 mapped=70 missing=[75] extra=[12 13 15]". The same req-004 failure appears at base 2dd2e1e, so this change did not cause it.
- `pwsh -File loop/assemble-pure.ps1 -Check` printed "VERIFY OK 29 REQ headings ... CHECK OK assembly reproduces prd-mvp.md exactly". `git diff 2dd2e1e -- .taskmaster/docs/prd-mvp.md` changes only the two intended lines: the ToS line in section 2 and gate (a) of REQ-007. The same gate (a) edit is in requirements/req-007.md and in the pure section files. The assembly reverted nothing.
- `bun run at:selftest`: 1 test fails, harness/local-stack "evidence line ... head". The same test fails in the base extract, because an archive extract has no git head. This is not caused by the change.
- `python3` JSON parse of decisions.jsonl, screens.json and canvas.json: all three parse.
- The board drive (probe1.js to probe3.js, headless Chromium, phone 390 x 844 and desktop 1280 x 900) agrees with these tests:
  - AT-007.34: `terms-error` appears and focus moves to the checkbox.
  - AT-007.35: Escape and "Not now" return focus to `consent-accept-button`, and the checkbox is unticked when the dialog opens again.
  - AT-007.37: point 5 (sample-data) is the only point marked "Changed", and the change note names version 3.
  - AT-007.38: `decline-error` appears; "Something else" with an empty or blank note shows `decline-note-error`; the note is limited to 300 characters with the count "300 of 300 characters".
  - AT-007.39: focus returns to Decline, and the reason and note are cleared when the dialog opens again.
  - AT-007.40: the files are labelled "Open <file name>", Dana's name does not appear before Accept, and the Accept and Decline buttons are gone after Accept.
  - AT-007.41: the expired view has no brief and no Accept or Decline button.
  - AT-007.42: the read-only terms have no checkbox, and a tap outside closes them with focus back on `terms-read-button`.
  - AT-007.43: Tab and Shift+Tab stay inside the terms, decline and account dialogs; Escape closes each one; every control is disabled while a decline is saving; no page scrolls sideways at 390 px, including a declined view with a 300-character note that has no spaces.
  - The boards threw no page errors.
