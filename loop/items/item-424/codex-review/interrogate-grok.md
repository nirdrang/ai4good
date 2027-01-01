Grok adversarial review (grok-4.7, xhigh), commit 3f6a0cd4f93b62655a624e29fa0b5eb584c48a83. Its probe scripts: /mnt/project-files/item-424/grok-round-15/repros-adversary/

## Intent

UI Design is the step after the PRD closes. Priya (volunteer) and Maya (NGO) work on the same screens at the same time. Priya confirms a draft as a new version. Maya tries the screen, sends requests, answers questions, and says "Looks right". Priya's sign-off locks that version, creates or updates one development item, and starts the build. The boards in `design/canvas/ui-design` are the target. AT-036.19 through AT-036.31, the requirement, the contract, and those boards have to describe the same behavior.

## Findings

### 1. The changed-screen board does not tell Maya the change is in the plan

**Command:** `node /tmp/probe3.mjs`

**Output:**

```text
## NgoChanged screen
{
  "must": false,
  "nice": false,
  "inPlan": false,
  "look": "Priya made your change Is it right now? If yes, Priya can approve it and start building it. Looks right Ask for a change You can take it back until she approves. After that, you can still tell her about a problem.",
  "request": null,
  "criteriaToggle": 0
}
```

The same command's questions pass, and `node /tmp/probe2.mjs` on that board's Questions tab, print no "must have", "nice to have", or "in the plan". The request text is only "Add “I am bringing a friend” to the shift. A friend takes one of the places."

**Required by AT-036.24:** After the volunteer accepts, the NGO reads that the change is in the plan, and whether it is a must have or a nice to have.

The other path can say it. `node /tmp/probe4.mjs` on NgoQuestions, Screen tab, Shift details, then "Priya makes your change", prints:

```text
LOOK:
Priya made your change | Is it right now? | Priya added it to the plan as nice to have. | If yes, Priya can approve it and start building it. | Looks right | Ask for a change
```

NgoChanged is the board drawn for that moment, and its accepted request has no priority, so that sentence is absent on the screen and under Questions.

### 2. "It needs no screen" is two different buttons, and the link handle is missing while the links are on screen

**Command:** `node /tmp/probe3.mjs`

**Output:**

```text
## coverage before either skip
[
  { "tid": "design-coverage-removed", "parent": "design-coverage-removed",
    "text": "Coverage check You removed My shifts, so no screen covers this Find a shift still has a link to it. Shift details still has a link to it. ..." },
  { "tid": "design-coverage-skip", "parent": "design-coverage-removed", "text": "It needs no screen" },
  { "tid": "design-coverage", "parent": "design-coverage",
    "text": "Coverage check 1 PRD criterion has no screen “The coordinator cancels a shift, and its volunteers get an email.” Draft a screen for it It needs no screen" },
  { "tid": "design-coverage-skip", "parent": "design-coverage", "text": "It needs no screen" }
]

## after gap It needs no screen
[
  "design-coverage-removed :: Coverage check You removed My shifts, so no screen covers this Find a shift still has a link to it. Shift details still has a link to it. ..."
]

## after removed-screen It needs no screen
[
  "design-coverage-link :: Link check Find a shift has a link to My shifts, which you removed ...",
  "design-coverage-link :: Link check Shift details has a link to My shifts, which you removed ...",
  "design-coverage :: Coverage check 1 PRD criterion has no screen ... It needs no screen",
  "design-coverage-skip :: It needs no screen"
]
```

**Required by AT-036.19:** The coverage check names each criterion with no screen and offers It needs no screen (`design-coverage-skip`). The volunteer reads which screens still link to a removed screen on `design-coverage-link`, and still does after It needs no screen.

What the board does: right after My shifts is removed, `design-coverage-link` is absent and the link sentences sit on `design-coverage-removed`. Two controls share `design-coverage-skip` and the label "It needs no screen". The one inside `design-coverage` drops that card: the coordinator criterion, the skip confirmation, and Undo are gone, and `design-coverage-link` is still absent. The one inside `design-coverage-removed` is the control that reveals `design-coverage-link`.

### 3. Once the planning job has finished, the card no longer says the plan waits

**Command:** `node /tmp/probe2.mjs` and `node /tmp/probe3.mjs`

**Output:**

```text
## Plan card when job had finished
The build plan is ready Every screen is signed off, so the rest of the plan is written from the PRD and these screens. ...

## Plan card after job done then reopen
The build plan needs an update Find a shift is not signed off. The plan is written again after you sign off every screen.

## plan after done then add
The build plan needs an update Hours is not signed off. The plan is written again after you sign off every screen.

## timer after reopen
{
  "justAfterConfirm": "The build plan waits Find a shift is not signed off. The plan continues after you sign off every screen.",
  "afterTimer": "The build plan needs an update Find a shift is not signed off. The plan is written again after you sign off every screen."
}
```

The reopen and the added screen are clicks. The timer step clicks Retry, then calls the board's `confirmDraft` while that Retry timer is running.

**Required:** AT-036.30: when a screen is reopened, the card names it and says that the plan waits, and never that every screen is signed off. AT-036.19: a screen added after the last sign-off makes the build plan wait for it. REQ-036: when a screen is reopened, the job waits, and it runs again after the last sign-off.

The card does name Find a shift or Hours, and it does not say every screen is signed off. It says "The build plan needs an update". "The build plan waits" is on screen only while the job is still running. Retry's timer then marks the job done with no check that every screen is still signed off, and the card changes from "waits" to "needs an update".

### 4. After one approved screen is reopened, Maya's card still says every screen is approved

**Command:** `node /tmp/probe2.mjs`

**Output:**

```text
## NGO card after Find unsigned
{
  "before": "Every screen is approved ai4good is writing the rest of the build plan from them. You do not need to do anything now.",
  "after": "Every screen is approved ai4good is writing the rest of the build plan from them. You do not need to do anything now.",
  "prog": "3 of 4 checked · 1 screen needs you · 3 approved"
}
```

NgoDone starts with the planning job and every screen approved. The step then updates that board's own state so Find a shift is no longer approved (`signed` and `ok` cleared through the component). The progress line updates. The card does not.

**Required:** REQ-036: when a screen is reopened, the job waits. AT-036.23: the NGO's list says how many screens are checked. AT-036.30: reopening must not leave a card saying every screen is signed off. The progress line already says one screen needs Maya. The card still says every screen is approved and that she does not need to do anything.

## Commands

`test -f /tmp/probe2.mjs && wc -l /tmp/probe2.mjs; curl -sI http://127.0.0.1:4390/Main.dc.html | head -20`  
`327 /tmp/probe2.mjs`. Served `Main.dc.html` is HTTP 200, 167246 bytes, Last-Modified Thu, 31 Dec 2026 22:07:03 GMT.

`node /tmp/probe2.mjs`  
Questions on NgoChanged: no must, nice, or plan. After Retry and reopening Find a shift, the plan card says "needs an update". The NGO card stays "Every screen is approved" while progress says one screen needs her. A problem confirm left no `design-problem` on the screen. Removing My shifts shows two "It needs no screen" controls and no `design-coverage-link`. VolBoardWait's second sign-off asks "The project's board does not answer." No-credit preview draws no draft and leaves the words in the box. An unclear friend answer creates no request and asks again. Looks right with an unsent note shows that note. Accepting while a decline is unsent clears the box and adds "A volunteer can bring a friend, and the friend takes one more place." A question blocks only its own screen, and taking it back restores Looks right. Adding Hours before the job finishes says "The build plan waits". Targets under 44px are the preview-play buttons at 36px and a 22px checkbox. Forbidden-word scan of the NGO boards at their start finished with no hits. Escape changes "Close the large view" back to "Large view". Two steps timed out (`job timer finishes during reopen`, `remove signed and last unsigned starts plan`); both were rerun in probe3.

`node /tmp/probe3.mjs`  
NgoChanged look card has no plan line. After "Priya makes your change", the screen text matches "nice to have" and the Questions tab does not. Coverage results are finding 2. A confirmed problem reads "Maya's problem, changed in v3. She has not checked it yet" under Questions, and the screen panel has no problem card. Adding Hours after the job is done, and the Retry timer after reopen, are finding 3. Removing Find a shift, My shifts, and Sign in from VolReady after Shift details is signed off prints "Writing the build plan. Every screen is signed off...". An unsent "Keep my first message" is still in the Find a shift box after opening My shifts and coming back. The friend checkbox input is 22px inside a label 54px high.

`node /tmp/probe4.mjs`  
Look card: "Priya added it to the plan as nice to have."

`pwsh -File loop/assemble-pure.ps1 -Check`  
`VERIFY OK 29 REQ headings · 0 decision refs · 0 banned words · 0 FFFD · 63 RM refs all in roadmap` and `CHECK OK assembly reproduces prd-mvp.md exactly`. Exit 0.

`pwsh -File loop/decomp/check-tree.ps1`  
req-001, req-004, and req-007 fail with the same missing and extra ids as before this diff. req-010, req-026, and req-036 are OK (35, 47, and 31). `RESULT: 3 FAILURE(S)`.

`bun run at:check req-036`  
`RESULT: 31 P0 ids in bijection`.

`bun run at:verify req-036 --tier loop --expect`  
18 green, 13 red (AT-036.19 through AT-036.31 pending, "The UI Design screens are not built yet."), 0 missing. Matches `tests/at/expected/req-036.json`.

Decision and heading scan, including `git show 5da50d3aa8c07bf98690c4c87fdc95b70e811341:loop/state/decisions.jsonl`  
141 unique decision ids. The only id added since the base is d135. Missing d63 and d111 are already missing in the base. AT-036 has 31 headings. AT-026 has 47 headings. No duplicate heading ids.