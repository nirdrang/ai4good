# NGO trial design review for item 636 (NGO trial screen)

Reviewed 975ee4ff392ced3ef53a417313eae45f9eb12b67 against origin/main at 76783678c174066985a17509c3fb5275c45a05b2 in the supplied detached worktree. Chromium ran the copied boards at 390 × 844. The numbers below refer to the command transcript. The browser commands use the server in run 20a. The transcript includes the source of both probes.

## 1. A saved report can send the app back twice and replace the original note

Run 44, `node .review636/verify.cjs`. On TrialReports, leave a blocking report as a draft. Send a blocking follow-up on the fixed part. Continue the first draft and send again. Main.dc.html lines 259 and 285–295 let the draft bypass the stage restriction.

Printed
```
trial-back-note 1 [ 'Your note: “second report”' ]
trial-stage-line 0 []
Send the app back to Priya
trial-back-note 1 [ 'Your note: “first draft”' ]
[
  'Shift sign-up formJust nowfirst draftSent to Priya · not looked at yet',
```
Required by the build stage table (run 62), the trial card rule and the reporting rule (run 24). After the first send-back the stage is building. Continue must not offer a second send-back. The note must still read “second report” and the first draft must stay unsent. Run 27 also sent a nonblocking draft during building.

## 2. Progress tells the NGO to retry an unavailable app

Run 44, `node .review636/verify.cjs`. Send back Something else from TrialReports, then open progress. Main.dc.html line 238 gives the retry instruction for every fixed part regardless of stage.

Printed
```
Fixed · check it when Priya sends the app back
Shift sign-up form · built · fixed, try it again
```
Required by the fixed report rule and review decision 15 (runs 24 and 56). Progress must also say to check the sign-up form when Priya sends the app back. The NGO cannot launch the app in building.

## 3. Choosing that the team cannot continue leaves a hidden send-back selected

Runs 27 and 44, `node .review636/probe.cjs` and `node .review636/verify.cjs`. Choose the blocking answer first and leave via Questions and updates. Reopen the same form. The text and part checks at Main.dc.html line 259 hide this saved choice.

Printed
```
trial-draft 0 []
reopen Send the app back to Priya
trial-follow-draft 0 []
reopened Send the app back to Priya
```
Required by the draft rule (run 24) and review decisions 10 and 16 (run 8). Expect trial-draft 1 and trial-follow-draft 1 with Continue and Discard in the respective runs. The form retained a decision that changes the project stage.

## 4. Escape leaves the menu open after one Tab

Run 44, `node .review636/verify.cjs`. Open the menu on Main, press Tab, then Escape.

Printed
```
Main
focus nav-backdrop
nav 1 [ 'Questions and updatesYour app so far' ]
```
Review decision 14 (run 8) requires nav 0 []. The backdrop is a focusable sibling outside both Escape handlers (run 7, lines 30–35). The five trial acceptance cases omit menu dismissal (runs 24 and 46).

## 5. The trial version of the NGO progress page drops the existing progress measures

Run 27, `node .review636/probe.cjs`, and run 48, `sed -n '72,74p' .taskmaster/docs/acceptance/at-req-026.md`. The trial card opens the same ngo-progress handle covered by the coordinator progress test. The complete section on TrialBuilding printed

```
Parts built
4 of 6

Priya checks the built parts before she sends the app to you to try.

Shift sign-up form · built
Reminder emails · built
Who is coming · built
Google sign-in · built
Shift roles · being built
Hours export · being built
```
The existing progress test AT-026.41 requires a percentage of agreed scope, four part counts, answers owed by each side, and weekly steps. The new progress test AT-026.47 checks the stage and part count alone. The displayed section needs both sets of information when the trial board is used as the NGO progress page. This is a gap in the sample board. The existing acceptance requirement still applies.

## Other results

The assembled product document gained two lines and lost zero (runs 18 and 25). Assembly matched. All 47 cases registered and the local run matched all 47 expected pending results, including the five trial stubs. The tree check failed only for the three known requirements (run 36). No finding relies on the simulated app launch, hosting, approval, or future backend behavior.

## Command transcript

Run from /home/user/ai4good/.claude/worktrees/item-636-adv-codex. Empty output is marked. The inspection commands include their captured output up to the tool limit. The first two verification attempts lacked local dependencies or a writable cache. Run 55 linked the available packages individually so Vitest could use a local cache. Run 60 removed those links.

### Run 1

````sh
cat .claude/pstack-models.md
````

Exit 0

````text
# pstack model configuration
# defaults: 3

Provider-qualified per-role choices. Read the installed pstack provider-dispatch reference before dispatching a configured role. Every documented role remains present. `inherit-parent` and `auto` use the parent model natively and still count as one panel lane.

feature, refactoring: claude:opus@medium
bug-fix: claude:opus@high
perf-issue: codex:gpt-6.2-sol@xhigh
hillclimb: codex:gpt-6.2-sol@xhigh
judgment and prose: agy:gemini-4-neon@high
arena runners: agy:gemini-4-neon@high, codex:gpt-6.3-astra@high, claude:fable@medium
arena cross-judge pool: agy:gemini-4-neon@high, claude:fable@medium, codex:gpt-6.3-astra@high
swarm workers: claude:opus@medium
interrogate reviewers: codex:gpt-6.2-sol@xhigh, agy:gemini-4-neon@high, claude:opus@medium
codex writer sandbox: full-access
opencode writer sandbox: full-access
agy writer sandbox: full-access
````

### Run 2

````sh
git status -sb
````

Exit 0

````text
## HEAD (no branch)
````

### Run 3

````sh
git diff --stat origin/main...HEAD
````

Exit 0

````text
 .taskmaster/docs/acceptance/at-req-026.md          |  11 +
 .taskmaster/docs/prd-mvp.md                        |   2 +
 .taskmaster/docs/requirements/req-026.md           |   2 +
 design/astra/screens.json                          |   9 +
 design/canvas/ngo-trial/project/Main.dc.html       | 308 +++++++++++++++++++++
 .../canvas/ngo-trial/project/TrialBuilding.dc.html |  26 ++
 .../canvas/ngo-trial/project/TrialReports.dc.html  |  26 ++
 .../canvas/ngo-trial/project/TrialSentBack.dc.html |  26 ++
 .../canvas/ngo-trial/project/TrialWorked.dc.html   |  26 ++
 design/canvas/ngo-trial/project/canvas.json        |   1 +
 design/canvas/ngo-trial/review.md                  |  75 +++++
 design/ui-ux-instructions.md                       |   1 +
 loop/decomp/req-026.md                             |   8 +-
 loop/items/item-636/brief.md                       |  54 ++++
 loop/items/item-636/codex-review/prompt-ngo.md     |  30 ++
 .../item-636/codex-review/round-1-codex-ngo.md     |  28 ++
 .../item-636/codex-review/round-2-codex-ngo.md     |  25 ++
 .../item-636/codex-review/round-3-codex-ngo.md     |  25 ++
 .../item-636/codex-review/round-4-codex-ngo.md     |  25 ++
 .../items/item-636/codex-review/round-5-agy-ngo.md |  46 +++
 .../item-636/codex-review/round-5-codex-ngo.md     |  25 ++
 .../item-636/codex-review/round-6-codex-ngo.md     |  27 ++
 loop/items/item-636/resume.md                      |  10 +
 loop/out/pure-s5-req-021-026.md                    |   2 +
 loop/state/decisions.jsonl                         |   1 +
 tests/at/expected/req-026.json                     |  40 +++
 tests/at/suites/req-026/s-screens.test.ts          |   8 +
 27 files changed, 866 insertions(+), 1 deletion(-)
````

### Run 4

````sh
ls -ld /home/user/scratch/interrogate /home/user/scratch/serve/support.js
````

Exit 0

````text
drwxr-xr-x 2 root root   4096 Dec 31 12:34 /home/user/scratch/interrogate
-rw-r--r-- 1 root root 233422 Dec 31 11:54 /home/user/scratch/serve/support.js
````

### Run 5

````sh
ls design/canvas/ngo-trial/project
````

Exit 0

````text
Main.dc.html
TrialBuilding.dc.html
TrialReports.dc.html
TrialSentBack.dc.html
TrialWorked.dc.html
canvas.json
````

### Run 6

````sh
which node bun pwsh chromium
````

Exit 1

````text
/opt/node22/bin/node
/root/.bun/bin/bun
/usr/bin/pwsh
````

### Run 7

````sh
cat design/canvas/ngo-trial/project/Main.dc.html
````

Exit 0

````text
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>NGO trial, NGO phone</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a;background:#fff}
main{overflow-wrap:anywhere}
button,input,textarea{font:inherit;color:inherit}
button:disabled{opacity:.45;cursor:not-allowed}
.btn{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-size:14px;font-weight:600;cursor:pointer}
.btn:hover{border-color:#64748b}
.pri{background:#0f172a;color:#fff;border-color:#0f172a}
.pri:hover{background:#334155}
.card{border:1px solid #e2e8f0;border-radius:14px;background:#fff}
.opt{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:6px 12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;text-align:left;cursor:pointer;font-size:14px}
.opt:hover{border-color:#6d28d9;background:#faf5ff}
.nav{display:flex;align-items:center;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:8px;background:transparent;text-align:left;cursor:pointer;font-size:15px}
.nav:hover{background:#f1f5f9}
</style>
</helmet>
<div style="width: 390px; height: 844px; position: relative; box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden">
<header style="height: 56px; flex-shrink: 0; display: flex; align-items: center; gap: 10px; padding: 0 12px; border-bottom: 1px solid #e2e8f0">
<button type="button" data-testid="menu" onClick="{{ toggleNav }}" onKeyDown="{{ navKey }}" aria-label="{{ menuLabel }}" aria-expanded="{{ navOpen }}" style="width: 44px; height: 44px; border: 1px solid #cbd5e1; border-radius: 10px; background: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 4 L16 4 M2 9 L16 9 M2 14 L16 14" stroke="#0f172a" stroke-width="2" stroke-linecap="round"></path></svg></button>
<span style="display: flex; flex-direction: column; line-height: 1.2; min-width: 0"><span style="font-size: 16px; font-weight: 700">ai4good</span><span style="font-size: 12px; color: #475569">Harbor Kitchen · Volunteer scheduling</span></span>
</header>
<sc-if value="{{ navOpen }}" hint-placeholder-val="{{ false }}">
<button type="button" data-testid="nav-backdrop" onClick="{{ toggleNav }}" aria-label="Close menu" style="position: absolute; top: 56px; left: 0; right: 0; bottom: 0; z-index: 4; border: 0; background: rgba(15,23,42,.25); cursor: pointer"></button>
<nav data-testid="nav" aria-label="Pages" onKeyDown="{{ navKey }}" style="position: absolute; top: 56px; left: 0; right: 0; z-index: 5; background: #fff; border-bottom: 1px solid #e2e8f0; padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; box-shadow: 0 8px 16px rgba(15,23,42,.08)">
<button type="button" class="nav" data-testid="nav-home" onClick="{{ goHome }}" aria-current="{{ homeCurrent }}" style="background: {{ homeBg }}; font-weight: {{ homeWeight }}">Questions and updates</button>
<button type="button" class="nav" data-testid="nav-progress" onClick="{{ goProgress }}" aria-current="{{ progCurrent }}" style="background: {{ progBg }}; font-weight: {{ progWeight }}">Your app so far</button>
</nav>
</sc-if>
<sc-if value="{{ flash }}" hint-placeholder-val="{{ false }}"><div role="status" data-testid="trial-flash" style="border: 1px solid #bbf7d0; background: #f0fdf4; color: #166534; border-radius: 0; border-width: 0 0 1px 0; padding: 8px 12px; font-size: 14px; display: flex; gap: 8px; align-items: flex-start"><span style="flex-grow: 1">{{ flash }}</span><button type="button" data-testid="trial-flash-close" onClick="{{ closeFlash }}" aria-label="Close message" style="width: 32px; height: 32px; border: 0; background: transparent; cursor: pointer; font-size: 18px; color: #166534">×</button></div></sc-if>
<main style="flex-grow: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 14px">



<sc-if value="{{ pHome }}" hint-placeholder-val="{{ true }}">
<h1 style="margin: 0; font-size: 20px">Questions and updates</h1>

<sc-if value="{{ hasNewDraft }}" hint-placeholder-val="{{ false }}"><div data-testid="trial-draft" class="card" style="padding: 10px 12px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; border-color: #fdba74; background: #fff7ed"><span style="flex-grow: 1; font-size: 14px">You have a report you did not send.</span><button type="button" class="btn" data-testid="trial-draft-continue" onClick="{{ continueNew }}">Continue</button><button type="button" class="btn" data-testid="trial-draft-discard" onClick="{{ discardNew }}">Discard</button></div></sc-if>
<sc-if value="{{ hasFollowDraft }}" hint-placeholder-val="{{ false }}"><div data-testid="trial-follow-draft" class="card" style="padding: 10px 12px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; border-color: #fdba74; background: #fff7ed"><span style="flex-grow: 1; font-size: 14px">You did not send your check of the fix for {{ followDraftPart }}.</span><button type="button" class="btn" data-testid="trial-follow-continue" onClick="{{ continueFollow }}">Continue</button><button type="button" class="btn" data-testid="trial-follow-discard" onClick="{{ discardFollow }}">Discard</button></div></sc-if>
<sc-if value="{{ isTrial }}" hint-placeholder-val="{{ true }}">
<section data-testid="ngo-trial-card" aria-labelledby="trial-h" style="border: 1px solid #c4b5fd; background: #faf5ff; border-radius: 14px; padding: 16px; display: flex; flex-direction: column; gap: 12px">
<h2 id="trial-h" style="margin: 0; font-size: 18px">Your app is ready to try</h2>
<p style="margin: 0; font-size: 14px; color: #334155">Priya sent it to you on {{ sentOn }}. Try the parts below the way your team would use them, then tell Priya what you found.</p>
<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap"><p data-testid="trial-stage-line" style="margin: 0; font-size: 13px; font-weight: 600; color: #6d28d9; flex-grow: 1">With you to try · not online yet</p><button type="button" data-testid="trial-see-progress" onClick="{{ goProgress }}" style="min-height: 44px; border: 0; background: transparent; color: #1d4ed8; font-size: 13px; font-weight: 600; cursor: pointer; padding: 0 4px">Your app so far</button></div>
<sc-if value="{{ hasFixReady }}" hint-placeholder-val="{{ false }}"><a data-testid="trial-fix-ready" href="{{ fixReadyHref }}" style="font-size: 14px; font-weight: 600; color: #15803d; min-height: 44px; display: flex; align-items: center">{{ fixReadyLabel }}</a></sc-if>
<button type="button" class="btn pri" data-testid="trial-try" onClick="{{ tryApp }}" style="align-self: stretch">Try your app</button>
<sc-if value="{{ opened }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-opened" style="margin: 0; font-size: 13px; color: #334155">Your app opened in a new tab. Come back to this page to tell Priya what you found.</p></sc-if>
<div style="display: flex; flex-direction: column; gap: 6px">
<h3 style="margin: 0; font-size: 14px">What to try</h3>
<ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #334155; display: flex; flex-direction: column; gap: 4px">
<sc-for list="{{ doneParts }}" as="p" hint-placeholder-count="4"><li data-testid="trial-part" data-testkey="{{ p.id }}">{{ p.name }}</li></sc-for>
</ul>
<p style="margin: 0; font-size: 13px; color: #475569">Not ready yet: {{ notReady }}.</p>
</div>
<sc-if value="{{ worked }}" hint-placeholder-val="{{ false }}"><div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap"><p data-testid="trial-works-done" style="margin: 0; font-size: 14px; color: #166534; font-weight: 600; flex-grow: 1">You told Priya it works for you · {{ workedAt }}</p><sc-if value="{{ canUndoWorks }}" hint-placeholder-val="{{ false }}"><button type="button" class="btn" data-testid="trial-works-undo" onClick="{{ undoWorks }}">Undo</button></sc-if></div></sc-if>
<div style="display: flex; gap: 8px; flex-wrap: wrap">
<button type="button" class="btn" data-testid="trial-report-open" onClick="{{ openReport }}" style="flex: 1 1 140px; border-color: #fdba74; background: #fff7ed">This doesn't work</button>
<sc-if value="{{ canWork }}" hint-placeholder-val="{{ true }}"><button type="button" class="btn" data-testid="trial-works-open" onClick="{{ openWorks }}" style="flex: 1 1 140px; border-color: #86efac; background: #f0fdf4">This works for us</button></sc-if>
</div>
<p data-testid="trial-not-online" style="margin: 0; font-size: 13px; color: #475569">Neither answer puts your app online.</p>
<sc-if value="{{ worksOpen }}" hint-placeholder-val="{{ false }}">
<div id="trial-works-ask" data-testid="trial-works-ask" role="group" aria-labelledby="works-h" style="border: 1px solid #86efac; background: #fff; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 10px">
<h3 id="works-h" style="margin: 0; font-size: 15px">Tell Priya the app works for you?</h3>
<sc-if value="{{ hasOpenReports }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-works-open-reports" style="margin: 0; font-size: 14px; color: #9a3412">{{ openReportsLine }}</p></sc-if>
<p style="margin: 0; font-size: 14px; color: #334155">Priya and ai4good will see that the parts you tried work for Harbor Kitchen. This does not put your app online. You can still report a problem afterwards.</p>
<div style="display: flex; gap: 8px; flex-wrap: wrap"><button type="button" class="btn pri" data-testid="trial-works-confirm" onClick="{{ confirmWorks }}">Yes, it works for us</button><button type="button" class="btn" data-testid="trial-works-cancel" onClick="{{ cancelWorks }}">Not yet</button></div>
</div>
</sc-if>
</section>
</sc-if>

<sc-if value="{{ isBuilding }}" hint-placeholder-val="{{ false }}">
<section data-testid="trial-building-card" class="card" style="padding: 16px; display: flex; flex-direction: column; gap: 8px">
<h2 style="margin: 0; font-size: 18px">{{ buildTitle }}</h2>
<p style="margin: 0; font-size: 14px; color: #334155">{{ buildText }}</p>
<sc-if value="{{ hasBackNote }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-back-note" style="margin: 0; font-size: 14px; color: #334155; border-left: 0; background: #f8fafc; border-radius: 8px; padding: 8px 10px">Your note: “{{ backNote }}”</p></sc-if>
<button type="button" class="btn" data-testid="trial-building-progress" onClick="{{ goProgress }}" style="align-self: flex-start">See your app so far</button>
</section>
</sc-if>

<sc-if value="{{ hasReports }}" hint-placeholder-val="{{ false }}">
<section data-testid="trial-reports" aria-labelledby="trial-reports-h" style="display: flex; flex-direction: column; gap: 10px">
<h2 id="trial-reports-h" style="margin: 0; font-size: 16px">Your reports</h2>
<sc-for list="{{ reports }}" as="r" hint-placeholder-count="2">
<article id="rep-{{ r.id }}" class="card" data-testid="trial-report" data-testkey="{{ r.id }}" style="padding: 12px 14px; display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap"><strong style="font-size: 14px; flex-grow: 1">{{ r.part }}</strong><span style="font-size: 12px; color: #475569">{{ r.when }}</span></div>
<p style="margin: 0; font-size: 14px; color: #334155">{{ r.text }}</p>
<p data-testid="trial-report-status" style="margin: 0; font-size: 13px; font-weight: 600; color: {{ r.color }}">{{ r.status }}</p>
<sc-if value="{{ r.hasReason }}" hint-placeholder-val="{{ false }}"><p style="margin: 0; font-size: 13px; color: #334155">Priya: “{{ r.reason }}”</p></sc-if>
<sc-if value="{{ r.canUndo }}" hint-placeholder-val="{{ false }}"><button type="button" class="btn" data-testid="trial-fixed-undo" onClick="{{ r.undo }}" style="align-self: flex-start">Undo</button></sc-if>
<sc-if value="{{ r.openedHere }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-fixed-opened" style="margin: 0; font-size: 13px; color: #334155">Your app opened in a new tab. Come back here to say whether the fix works.</p></sc-if>
<sc-if value="{{ r.isFixed }}" hint-placeholder-val="{{ false }}"><div style="display: flex; gap: 8px; flex-wrap: wrap"><button type="button" class="btn pri" data-testid="trial-fixed-try" onClick="{{ r.tryHere }}">Try your app</button><button type="button" class="btn" data-testid="trial-fixed-ok" onClick="{{ r.ok }}" style="border-color: #86efac; background: #f0fdf4">It works now</button><button type="button" class="btn" data-testid="trial-fixed-again" onClick="{{ r.again }}" style="border-color: #fdba74; background: #fff7ed">Still not working</button></div></sc-if>
</article>
</sc-for>
</section>
</sc-if>

<section class="card" data-testid="ngo-updates" style="padding: 12px 14px; display: flex; flex-direction: column; gap: 4px">
<h2 style="margin: 0; font-size: 15px">Questions for you</h2>
<p style="margin: 0; font-size: 14px; color: #475569">No questions are waiting for you.</p>
</section>
</sc-if>

<sc-if value="{{ pReport }}" hint-placeholder-val="{{ false }}">
<form data-testid="trial-report-form" onSubmit="{{ sendReport }}" style="display: flex; flex-direction: column; gap: 14px">
<h1 style="margin: 0; font-size: 20px">What doesn't work?</h1>
<sc-if value="{{ hasAbout }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-report-fixed-part" style="margin: 0; font-size: 14px"><strong>Part:</strong> {{ aboutPart }}</p></sc-if>
<sc-if value="{{ noAbout }}" hint-placeholder-val="{{ true }}">
<fieldset style="border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px">
<legend style="font-size: 14px; font-weight: 600; margin-bottom: 6px">Which part? Pick one</legend>
<sc-for list="{{ partOpts }}" as="o" hint-placeholder-count="5"><button type="button" class="opt" data-testid="trial-report-part" data-testkey="{{ o.id }}" onClick="{{ o.pick }}" aria-pressed="{{ o.on }}" style="border-color: {{ o.border }}; background: {{ o.bg }}"><span aria-hidden="true" style="width: 16px; height: 16px; border-radius: 8px; border: 2px solid {{ o.border }}; background: {{ o.dot }}; flex-shrink: 0"></span>{{ o.name }}</button></sc-for>
</fieldset>
</sc-if>
<sc-if value="{{ hasAbout }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-report-about" style="margin: 0; font-size: 14px; color: #334155; background: #f8fafc; border-radius: 8px; padding: 8px 10px">About the fix for your report of {{ aboutWhen }}: “{{ aboutText }}”</p></sc-if>
<div style="display: flex; flex-direction: column; gap: 6px">
<label for="rep-text" style="font-size: 14px; font-weight: 600">What happened?</label>
<textarea id="rep-text" data-testid="trial-report-text" rows="4" onChange="{{ onText }}" placeholder="For example: I pressed Sign up for the Saturday shift and nothing happened." style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 10px; resize: vertical; font-size: 14px">{{ text }}</textarea>
</div>
<fieldset style="border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px">
<legend style="font-size: 14px; font-weight: 600; margin-bottom: 6px">Can your team keep trying the rest?</legend>
<button type="button" class="opt" data-testid="trial-report-keep" onClick="{{ pickKeep }}" aria-pressed="{{ keepOn }}" style="border-color: {{ keepBorder }}; background: {{ keepBg }}"><span aria-hidden="true" style="width: 16px; height: 16px; border-radius: 8px; border: 2px solid {{ keepBorder }}; background: {{ keepDot }}; flex-shrink: 0"></span>Yes, we keep trying</button>
<button type="button" class="opt" data-testid="trial-report-blocks" onClick="{{ pickBlocks }}" aria-pressed="{{ blocksOn }}" style="border-color: {{ blocksBorder }}; background: {{ blocksBg }}"><span aria-hidden="true" style="width: 16px; height: 16px; border-radius: 8px; border: 2px solid {{ blocksBorder }}; background: {{ blocksDot }}; flex-shrink: 0"></span><span style="display: flex; flex-direction: column; gap: 2px"><span>No, we can't use it until this is fixed</span><span style="font-size: 12px; color: #9a3412">The app goes back to Priya with this report. You try it again when she sends it back.</span></span></button>
</fieldset>
<div style="display: flex; gap: 8px; flex-wrap: wrap"><button type="submit" class="btn pri" data-testid="trial-report-send" disabled="{{ cantSend }}">{{ sendLabel }}</button><button type="button" class="btn" data-testid="trial-report-cancel" onClick="{{ cancelReport }}">Cancel</button></div>
<sc-if value="{{ cantSend }}" hint-placeholder-val="{{ true }}"><p data-testid="trial-report-missing" style="margin: 0; font-size: 13px; color: #475569">{{ missing }}</p></sc-if>
</form>
</sc-if>

<sc-if value="{{ pProgress }}" hint-placeholder-val="{{ false }}">
<h1 style="margin: 0; font-size: 20px">Your app so far</h1>
<ol data-testid="trial-stage" aria-label="Where your app is" style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px">
<sc-for list="{{ stages }}" as="s" hint-placeholder-count="4"><li data-testid="trial-stage-step" data-testkey="{{ s.id }}" aria-current="{{ s.current }}" style="display: flex; gap: 10px; align-items: center; min-height: 44px; padding: 0 12px; border-radius: 10px; border: 1px solid {{ s.border }}; background: {{ s.bg }}; font-size: 14px"><span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 11px; background: {{ s.dot }}; color: #fff; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center">{{ s.n }}</span><span style="flex-grow: 1; font-weight: {{ s.weight }}">{{ s.name }}</span><span style="font-size: 12px; color: #475569">{{ s.tag }}</span></li></sc-for>
</ol>
<section data-testid="ngo-progress" style="border: 1px solid #bbf7d0; background: #f7fef9; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 8px">
<div style="display: flex; align-items: baseline; gap: 10px"><h2 style="margin: 0; font-size: 16px; flex-grow: 1">Parts built</h2><span style="font-size: 24px; font-weight: 800; color: #15803d">{{ doneCount }} of 6</span></div>
<sc-if value="{{ preTrial }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-progress-pretrial" style="margin: 0; font-size: 13px; color: #475569">Priya checks the built parts before she sends the app to you to try.</p></sc-if>
<sc-if value="{{ hasBackPart }}" hint-placeholder-val="{{ false }}"><p data-testid="trial-progress-back" style="margin: 0; font-size: 13px; color: #9a3412">{{ backPartLine }}</p></sc-if>
<ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #334155; display: flex; flex-direction: column; gap: 4px"><sc-for list="{{ allParts }}" as="p" hint-placeholder-count="6"><li>{{ p.name }} · {{ p.state }}</li></sc-for></ul>
</section>
<button type="button" class="btn" data-testid="progress-home" onClick="{{ goHome }}" style="align-self: flex-start">Back to questions and updates</button>
</sc-if>

</main>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"start":{"editor":"enum","options":["trial","reports","building","sentBack","worked"],"default":"trial"},"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic {
  constructor(props) {
    super(props);
    const start = props.start || 'trial';
    const s = { page: 'home', navOpen: false, opened: false, flash: '', worksOpen: false, worked: start === 'worked' ? 'Today 13:40' : '', stage: start === 'building' || start === 'sentBack' ? 'building' : 'ngo_trial', backNote: '', backAt: '', reports: [], form: null };
    if (start === 'sentBack') {
      s.backAt = 'today at 11:20';
      s.backPart = 'Shift sign-up form';
      s.backNote = 'The sign-up button does nothing on my phone, so volunteers cannot sign up.';
      s.reports = [{ id: 'r1', part: 'Shift sign-up form', text: s.backNote, when: 'Today 11:20', status: 'sent', blocks: true }];
    }
    if (start === 'reports') {
      s.reports = [
        { id: 'r3', part: 'Who is coming', text: 'The list shows last week\u2019s names.', when: 'Today 10:05', status: 'sent' },
        { id: 'r2', part: 'Reminder emails', text: 'The reminder came at 3 in the morning.', when: 'Yesterday 16:30', status: 'fixing' },
        { id: 'r1', part: 'Shift sign-up form', text: 'I could not pick Saturday.', when: 'Mon 09:12', status: 'fixed' },
        { id: 'r0', part: 'Something else', text: 'Can the app be in Spanish too?', when: 'Mon 09:15', status: 'notFix', reason: 'This is a new wish, not a fault. I added it to the list of ideas for after the trial.' }
      ];
    }
    this.state = s;
    this.seq = 10;
  }
  parts() {
    return [
      { id: 'signup', name: 'Shift sign-up form', done: true },
      { id: 'reminders', name: 'Reminder emails', done: true },
      { id: 'coming', name: 'Who is coming', done: true },
      { id: 'google', name: 'Google sign-in', done: true },
      { id: 'roles', name: 'Shift roles', done: false },
      { id: 'hours', name: 'Hours export', done: false }
    ];
  }
  scrollTo(id) { setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: 'nearest' }); }, 30); }
  go(page) { this.setState({ page, navOpen: false, worksOpen: false }); }
  newForm(part, about) { return { part: part || '', text: '', blocks: false, about: about || null }; }
  renderVals() {
    const st = this.state;
    const isTrial = st.stage === 'ngo_trial';
    const sentBack = st.stage === 'building' && !!st.backNote;
    const parts = this.parts();
    const slot = st.editing === 'follow' ? 'follow' : 'form';
    const f = st[slot] || this.newForm();
    const put = (patch) => this.setState({ [slot]: Object.assign({}, f, patch) });
    const sel = '#6d28d9';
    const pickStyle = (on) => ({ border: on ? sel : '#cbd5e1', bg: on ? '#faf5ff' : '#fff', dot: on ? sel : '#fff' });
    const partOpts = parts.filter((p) => p.done).map((p) => p.name).concat(['Something else']).map((name, i) => {
      const on = f.part === name;
      const ps = pickStyle(on);
      return { id: 'p' + i, name, on, border: ps.border, bg: ps.bg, dot: ps.dot, pick: () => put({ part: name }) };
    });
    const textEmpty = f.text.trim() === '';
    const missing = !f.part && textEmpty ? 'Pick a part and say what happened to send.' : !f.part ? 'Pick a part to send.' : 'Say what happened to send.';
    const statusOf = { sent: ['Sent to Priya · not looked at yet', '#475569'], fixing: ['Priya is fixing it', '#6d28d9'], fixed: [isTrial ? 'Fixed · please try it again' : 'Fixed · check it when Priya sends the app back', '#15803d'], again: ['Fixed, but you said it still does not work · see your newer report', '#9a3412'], works: ['Fixed · you said it works now', '#166534'], notFix: ['Priya did not change the app', '#9a3412'] };
    const order = (r) => (r.status === 'fixed' && isTrial ? 0 : 1);
    const reports = st.reports.slice().sort((a, b) => order(a) - order(b)).map((r) => ({
      id: r.id, part: r.part, text: r.text, when: r.when,
      status: statusOf[r.status][0], color: statusOf[r.status][1],
      hasReason: !!r.reason, reason: r.reason || '',
      isFixed: r.status === 'fixed' && isTrial,
      canUndo: r.status === 'works' && isTrial && !!r.byYou,
      openedHere: r.status === 'fixed' && isTrial && st.openedFrom === r.id,
      tryHere: () => this.setState({ opened: true, openedFrom: r.id }),
      ok: () => this.setState({ reports: st.reports.map((x) => x.id === r.id ? Object.assign({}, x, { status: 'works', byYou: true }) : x), flash: 'Thanks. Priya sees that ' + r.part.toLowerCase() + ' works now.' }),
      undo: () => this.setState({ reports: st.reports.map((x) => x.id === r.id ? Object.assign({}, x, { status: 'fixed', byYou: false }) : x), flash: '' }),
      again: () => this.setState({ page: 'report', navOpen: false, editing: 'follow', follow: st.follow && st.follow.about && st.follow.about.id === r.id ? st.follow : this.newForm(r.part, r), flash: '' })
    }));
    const keepOn = !f.blocks, blocksOn = f.blocks;
    const k = pickStyle(keepOn), b = pickStyle(blocksOn);
    const stageIdx = { building: 0, ngo_trial: 1 }[st.stage];
    const stageNames = [['building', sentBack ? 'Back with Priya to fix' : 'Priya builds a version to try', ''], ['ngo_trial', 'You try it', ''], ['online', 'Online for your team', ''], ['complete', 'Complete', '']];
    const stages = stageNames.map((x, i) => {
      const cur = i === stageIdx;
      return { id: x[0], n: i + 1, name: x[1], current: cur ? 'step' : 'false', tag: cur ? 'Now' : i < stageIdx ? 'Done' : '', border: cur ? '#6d28d9' : '#e2e8f0', bg: cur ? '#faf5ff' : '#fff', dot: cur ? '#6d28d9' : i < stageIdx ? '#15803d' : '#94a3b8', weight: cur ? 700 : 400 };
    });
    const openOf = (name) => st.reports.find((x) => x.part === name && ['sent', 'fixing', 'fixed'].indexOf(x.status) >= 0);
    const partState = (p) => {
      if (!p.done) return 'being built';
      if (sentBack && st.backPart === p.name) return 'back with Priya to fix';
      const o = openOf(p.name);
      if (o && o.status === 'sent') return 'built · you reported a problem';
      if (o && o.status === 'fixing') return 'built · Priya is fixing a problem';
      if (o && o.status === 'fixed') return 'built · fixed, try it again';
      return isTrial ? 'built · ready to try' : 'built';
    };
    const openReports = st.reports.filter((x) => ['sent', 'fixing', 'fixed'].indexOf(x.status) >= 0);
    return {
      navOpen: st.navOpen, menuLabel: st.navOpen ? 'Close menu' : 'Open menu',
      toggleNav: () => this.setState({ navOpen: !st.navOpen }),
      goHome: () => this.go('home'), goProgress: () => this.go('progress'),
      homeCurrent: st.page === 'home' ? 'page' : 'false', progCurrent: st.page === 'progress' ? 'page' : 'false',
      pHome: st.page === 'home', pReport: st.page === 'report', pProgress: st.page === 'progress',
      flash: st.flash, closeFlash: () => this.setState({ flash: '' }),
      isTrial, isBuilding: st.stage === 'building',
      sentOn: '30 Dec',
      tryApp: () => this.setState({ opened: true }), opened: st.opened,
      doneParts: parts.filter((p) => p.done), notReady: 'Shift roles, Hours export',
      worked: !!st.worked, workedAt: st.worked, canWork: !st.worked,
      openReport: () => this.setState({ page: 'report', editing: 'new', form: st.form || this.newForm(), worksOpen: false, flash: '' }),
      continueFollow: () => this.setState({ page: 'report', editing: 'follow', flash: '' }),
      continueNew: () => this.setState({ page: 'report', editing: 'new', flash: '' }),
      discardFollow: () => this.setState({ follow: null }),
      discardNew: () => this.setState({ form: null }),
      hasNewDraft: !!st.form && (st.form.text.trim() !== '' || !!st.form.part), hasFollowDraft: !!st.follow && st.follow.text.trim() !== '' && isTrial, followDraftPart: st.follow ? st.follow.part : '',
      hasAbout: !!f.about, noAbout: !f.about, aboutPart: f.about ? f.about.part : '', aboutWhen: f.about ? f.about.when : '', aboutText: f.about ? f.about.text : '',
      hasFixReady: isTrial && st.page === 'home' && st.reports.some((x) => x.status === 'fixed'),
      fixReadyLabel: (() => { const n = st.reports.filter((x) => x.status === 'fixed').length; return n === 1 ? '1 fix is ready to try again' : n + ' fixes are ready to try again'; })(),
      openWorks: () => { this.setState({ worksOpen: true, flash: '' }); this.scrollTo('trial-works-ask'); },
      worksOpen: st.worksOpen,
      canUndoWorks: !!st.worked && isTrial,
      navKey: (e) => { if (e.key === 'Escape' && st.navOpen) this.setState({ navOpen: false }); },
      homeBg: st.page === 'home' ? '#f1f5f9' : 'transparent', homeWeight: st.page === 'home' ? 700 : 400, progBg: st.page === 'progress' ? '#f1f5f9' : 'transparent', progWeight: st.page === 'progress' ? 700 : 400,
      fixReadyHref: (() => { const x = st.reports.find((y) => y.status === 'fixed'); return x ? '#rep-' + x.id : '#trial-reports-h'; })(),
      sendLabel: f.blocks ? 'Send the app back to Priya' : 'Send to Priya',
      preTrial: st.stage === 'building' && !st.backNote,
      undoWorks: () => this.setState({ worked: '', flash: '' }),
      confirmWorks: () => this.setState({ worked: 'Today 14:05', worksOpen: false, flash: 'Sent. Priya and ai4good see that the app works for you.' }),
      cancelWorks: () => this.setState({ worksOpen: false }),
      buildTitle: sentBack ? 'Back with Priya to fix' : 'Priya is building your app',
      buildText: sentBack ? 'You sent your app back ' + st.backAt + '. Priya fixes it and sends it to you again to try.' : 'When the parts are ready, Priya sends the app to you to try. You will see it here.',
      hasBackNote: sentBack, backNote: st.backNote,
      hasReports: reports.length > 0, reports,
      partOpts, text: f.text,
      onText: (e) => put({ text: e.target.value }),
      keepOn, blocksOn, keepBorder: k.border, keepBg: k.bg, keepDot: k.dot, blocksBorder: b.border, blocksBg: b.bg, blocksDot: b.dot,
      pickKeep: () => put({ blocks: false }),
      pickBlocks: () => put({ blocks: true }),
      cantSend: textEmpty || !f.part, missing,
      cancelReport: () => { const back = f.about ? 'rep-' + f.about.id : ''; this.setState({ page: 'home', [slot]: null }); if (back) this.scrollTo(back); },
      sendReport: (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (textEmpty || !f.part) return;
        this.seq += 1;
        const r = { id: 'n' + this.seq, part: f.part, text: f.text.trim(), when: 'Just now', status: 'sent' };
        const rest = st.reports.map((x) => f.about && x.id === f.about.id ? Object.assign({}, x, { status: 'again' }) : x);
        if (f.blocks) {
          this.setState({ page: 'home', [slot]: null, reports: [r].concat(rest), stage: 'building', backNote: r.text, backAt: 'just now', backPart: r.part, worked: '', flash: 'Sent. Your app went back to Priya to fix.' });
        } else {
          this.setState({ page: 'home', [slot]: null, reports: [r].concat(rest), flash: 'Sent to Priya. You see her answer under Your reports.' });
        }
      },
      stages,
      hasBackPart: sentBack && !!st.backPart, backPartLine: !st.backPart ? '' : parts.some((p) => p.name === st.backPart) ? st.backPart + ' went back to Priya to fix, so it is not counted as built. Nothing you made is lost.' : 'You sent the app back to Priya: “' + st.backNote + '”',
      hasOpenReports: openReports.length > 0,
      openReportsLine: (openReports.length === 1 ? '1 report is still open: ' : openReports.length + ' reports are still open: ') + openReports.map((x) => x.part).join(', ') + (openReports.length === 1 ? '. Saying it works does not close it.' : '. Saying it works does not close them.'),
      doneCount: parts.filter((p) => p.done && !(sentBack && st.backPart === p.name)).length,
      allParts: parts.map((p) => ({ name: p.name, state: partState(p) }))
    };
  }
}
</script>
</body>
</html>
````

### Run 8

````sh
cat design/canvas/ngo-trial/review.md
````

Exit 0

````text
# NGO trial: review record

Requirement: REQ-026 (the NGO's coordinator pages) with the build stages of REQ-005.5 (d128). Screen: the NGO trial, as the NGO sees it on a phone while the build stage is `ngo_trial`.
Canvas: https://claude.ai/artifact/JpQcu6FQEJHnBFGPLScPyq, version 1798720443-b1e2.
Copy for screen build: `design/canvas/ngo-trial/project/` (all boards and `canvas.json`). The canvas player (`support.js`) is not committed.

## How this design was made

The coordinator started this item on 2026-12-31. Under the founder's rule of that day ("No, don't wait for me"), the lead made every call, and nothing waited for the founder. Persona lanes played the NGO on the boards. The two open founder decisions are not answered by this design: whether the NGO must say OK before its app goes online, and where the finished app is hosted.

## Boards

- `Main.dc.html` (390 by 844) holds the whole screen. Prop `start`: `trial`, `reports`, `building`, `sentBack` or `worked`.
- Wrappers: `Main` (the day the app arrives), `TrialReports` (reports in each state), `TrialWorked` (after "This works for us"), `TrialSentBack` (after the NGO sent the app back), `TrialBuilding` (before the first trial).

Sample: Harbor Community Kitchen's volunteer shift scheduling app. Priya Raman is the volunteer developer. Maya Okafor answers for the kitchen. Six parts: four built (shift sign-up form, reminder emails, who is coming, Google sign-in) and two still being built (shift roles, hours export).

## What the screen does

1. During `ngo_trial`, the NGO's home shows a trial card: "With you to try · not online yet", "Try your app", the built parts and the parts not yet built, "This doesn't work" and "This works for us".
2. "This doesn't work" asks for one built part or "Something else", what happened, and whether the team can keep trying. Send stays disabled and says what is missing. "No, we can't use it until this is fixed" says beforehand that the app goes back to Priya, and the button then reads "Send the app back to Priya". That send is the NGO admin's `ngo_trial` to `building` move, with the report as its note.
3. "This works for us" opens a question that says who sees the answer, that it does not put the app online, and which reports are still open. Confirm records it with its time. Undo stays during the trial.
4. "Your reports" lists each report with its state: sent, being fixed, fixed and waiting for the NGO's check, works now, still not working, or not changed with Priya's reason. A fixed report offers "Try your app", "It works now" (Undo during the trial) and "Still not working", which opens a report about that fix with its part kept. A link near the top jumps to the first fix waiting for a check.
5. "Your app so far" shows the four build stages, the parts built against six, and each part's state from its reports. After a send-back it says which part went back, or repeats the note when no part was named.
6. An unsent report survives leaving the page. Cancel discards it. Escape and a tap outside close the menu. The confirmation message sits under the header.

## Design decisions

Each row: the decision, why, the evidence, the result. PRD marks a decision that changes the requirement (decision d129).

| # | Decision | Why | Evidence | Result |
| --- | --- | --- | --- | --- |
| 1 | Phone only, as part of the NGO's coordinator pages; no desktop boards. | The coordinator design ruled that the NGO uses a phone and has no desktop view (its decision 3). Step 5's completion call: the screen is complete on phone. | design/canvas/coordinator/review.md, decision 3. | Boards. |
| 2 | One component with a `start` prop and a wrapper board for each starting state. | One logic for every board, as in the coordinator design. | Coordinator decision 2. | Boards. |
| 3 | "Try your app" opens the app's address in a new tab; the canvas shows only a message. | Where the finished app is hosted is an open founder decision, so the boards name no address. | Brief. | Boards, AT-026.43. |
| 4 | A report names one built part or "Something else" and says what happened; both are needed to send. | The volunteer needs the place and the symptom to act. | Round 1 (Codex). | Boards, AT-026.44. |
| 5 | "No, we can't use it until this is fixed" is the NGO admin's `ngo_trial` to `building` move, with the report as its note. Any other report leaves the stage. | The stage table lets the NGO admin make this move with a note about the problem; the report is that note. | REQ-005.5, d128. | Boards, AT-026.44. PRD. |
| 6 | "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage. | Whether the NGO's OK is needed before online is an open founder decision; the button must not answer it. | Brief; rounds 2 and 5 (Codex). | Boards, AT-026.45. PRD. |
| 7 | The NGO sees each report with its state, and on a fixed report says it works now or still does not; "still not working" keeps the part and marks the old report. | The NGO needs to know what happened to what it said. How a report becomes a fix is the volunteer's step, a later item. | Rounds 1 and 2 (Codex). | Boards, AT-026.46. PRD. |
| 8 | "Your app so far" shows the four build stages and each part's state from its open report. | Round 2 found the progress page contradicting the reports. | round-2-codex-ngo defect 2. | Boards, AT-026.47. |
| 9 | Both Undo buttons last for the trial, not until the NGO leaves the page. | Gemini found that a visit to the progress page took Undo away; Codex asked how long Undo lasts. | round-5-agy-ngo defects 3 and 4; round-5-codex-ngo. | Boards, AT-026.45, AT-026.46. |
| 10 | An unsent report survives leaving the page; a half-written "still not working" report does not lock a new report to its part. | Rounds 1 (Codex) and 5 (Gemini). | round-1-codex-ngo defect 3; round-5-agy-ngo defect 1. | Boards, AT-026.44. |
| 11 | The stage line "With you to try · not online yet" and a link to "Your app so far" sit in the trial card. | Codex looked for the stage in the menu in rounds 1 and 2. | round-1, round-2 codex hints. | Boards, AT-026.43. |
| 12 | The send button reads "Send the app back to Priya" when the app goes back, and the option says so before sending. | Rounds 1 (Codex) and 5 (Gemini). | round-5-agy-ngo hint. | Boards, AT-026.44. |
| 13 | The fixed report has its own "Try your app" and shows the opened message beside it; a link near the top jumps to the first fix to check. | Round 3 (Codex) defect; round 5 (Gemini) hint. | round-3-codex-ngo. | Boards, AT-026.46. |
| 14 | The confirmation message is pinned under the header; the menu marks the current page; Escape and a tap outside close it. | Round 1 (Codex), round 5 (Gemini). | round-5-agy-ngo defect 5. | Boards. |
| 16 | A new report and an unsent check of a fix are kept apart; the home page shows each unsent one with Continue and Discard. | Round 6 (Codex) lost a draft after Gemini's round 5 fix; one place for drafts served neither. | round-6-codex-ngo defect 1. | Boards, AT-026.44. |
| 17 | "Neither answer puts your app online" sits under the two buttons; fixes waiting for a check come first; the part question says "Pick one". | Round 6 (Codex) hints. | round-6-codex-ngo. | Boards, AT-026.43, AT-026.46. |
| 15 | During `building`, a fixed report says it can be checked when the app comes back; before the first trial, the progress page says that Priya checks the built parts first. | Rounds 5 (Codex and Gemini). | round-5 hints. | Boards, AT-026.46, AT-026.47. |

### Hints declined

| Hint | Lanes | Reason |
| --- | --- | --- |
| Say who puts the app online and whether the NGO is asked first. | Codex rounds 1 to 5, Gemini round 5 | Two open founder decisions (the NGO's OK before online, where the app goes). The screen says only what is true today: saying it works does not put the app online. |
| Rename "This works for us" to "The parts we tried work for us". | Codex round 3 | The item names the label. The question under it now lists the open reports, which was the worry. |
| Ask "is this the same problem?" when a second report names a part with a fix waiting. | Codex round 5 | A second report is harmless; the fixed report still asks for its own check. |
| Make the header title go back to Questions and updates. | Gemini round 5 | The menu and the back button already do; the coordinator boards keep the title still. |
| Ask for a confirm press before sending the app back. | Codex round 6 | The option says beforehand that the app goes back, and the button reads "Send the app back to Priya"; the volunteer sends it again after the fix. |
| A screenshot with a report. | none (lead) | An upload brings the sensitive-data agreement into this screen; it is not needed for the pilot. Listed under Not done here. |

## Persona reviews

The prompt is in `loop/items/item-636/codex-review/prompt-ngo.md`; reports are beside it.

| Round | Lanes | Result | Changed |
| --- | --- | --- | --- |
| 1 | Codex (gpt-6.2-sol, xhigh) | 4 do not work | decisions 4, 10, 11, 14; follow-up reports, menu |
| 2 | Codex | 2 do not work | decisions 7, 8 |
| 3 | Codex | 1 does not work | decision 13 |
| 4 | Codex | 1 does not work | the works question scrolls into view; decisions 9 (first form), 15 |
| 5 | Codex, Gemini (gemini-4-neon, high) | Codex ALL WORKS; Gemini 5 do not work | decisions 9, 10, 12 to 15 |
| 6 | Codex; Gemini dropout (no allowance) | 1 does not work | decisions 16, 17 |

Gemini's weekly allowance was 2% at the start and ran out with round 5 (0% until 2 January 21:55 Israel time). From round 6 the Gemini lane is a recorded dropout, as the coordinator asked on 2026-12-31. The persona review file asks for every round to wait for Gemini (founder ruling, 2026-12-17); the pull request names this conflict for the founder.
````

### Run 9

````sh
git diff -U0 origin/main...HEAD -- .taskmaster/docs/prd-mvp.md .taskmaster/docs/acceptance/at-req-026.md design/ui-ux-instructions.md loop/state/decisions.jsonl loop/decomp/req-026.md
````

Exit 0

````text
diff --git a/.taskmaster/docs/acceptance/at-req-026.md b/.taskmaster/docs/acceptance/at-req-026.md
index 9419cd20..75ed096a 100644
--- a/.taskmaster/docs/acceptance/at-req-026.md
+++ b/.taskmaster/docs/acceptance/at-req-026.md
@@ -75,0 +76,10 @@ The volunteer's desktop and phone views and the NGO's phone view of the project
+## H. NGO trial (screen design d129, the canvas in design/canvas/ngo-trial/)
+
+The NGO's phone view while the build stage is NGO trial (REQ-005.5, d128). Each test names the `data-testid` handles of the boards. Sample people: Priya, the volunteer developer, and Maya, at the kitchen.
+
+- **AT-026.43 (P0)** — Given a project whose build stage is `ngo_trial`, When the NGO opens its coordinator home, Then the trial card (`ngo-trial-card`) says the app is with the NGO to try and not online (`trial-stage-line`), "Try your app" (`trial-try`) opens the app's address in a new tab and says so on the page (`trial-opened`), the built parts are listed (`trial-part`) with the parts not yet built named, and "This doesn't work" (`trial-report-open`) and "This works for us" (`trial-works-open`) are offered with a line that neither puts the app online (`trial-not-online`); When the build stage is `building`, Then no trial card shows and the building card (`trial-building-card`) says the volunteer sends the app when it is ready to try, or, after the NGO sent it back, repeats the NGO's note (`trial-back-note`).
+- **AT-026.44 (P0)** — Given the trial card, When the NGO reports a problem (`trial-report-form`), Then "Send to Priya" (`trial-report-send`) stays disabled and says what is missing (`trial-report-missing`) until one part or "Something else" is picked (`trial-report-part`) and what happened is typed (`trial-report-text`); When the NGO keeps trying (`trial-report-keep`), Then the report reaches the assigned volunteer, shows under the NGO's reports as sent, and the stage stays `ngo_trial`; When the NGO says its team cannot use the app until it is fixed (`trial-report-blocks`, which says beforehand that the app goes back to the volunteer, and the send button then reads "Send the app back to Priya"), Then the NGO admin's `ngo_trial` → `building` move is recorded with the report as its note, and the home shows the building card; an unsent report survives leaving the page and shows on the home page with Continue and Discard (`trial-draft`, `trial-follow-draft` for an unsent check of a fix), a new report never replaces an unsent check of a fix, and Cancel (`trial-report-cancel`) discards the open report and sends nothing.
+- **AT-026.45 (P0)** — Given the trial card, When the NGO presses "This works for us", Then a question (`trial-works-ask`) says who sees the answer, that it does not put the app online, and which reports are still open (`trial-works-open-reports`); When the NGO confirms (`trial-works-confirm`), Then the statement is recorded with its time for the volunteer and platform admins and shown (`trial-works-done`), the build stage stays `ngo_trial`, the NGO can still report a problem, and Undo (`trial-works-undo`) removes the statement while the build stage is `ngo_trial`; "Not yet" (`trial-works-cancel`) records nothing.
+- **AT-026.46 (P0)** — Given the NGO's reports (`trial-reports`, `trial-report`), When the page opens, Then fixes waiting for the NGO's check come first, and each report shows its part, its text, its time and its state (`trial-report-status`): sent, being fixed, fixed and waiting for the NGO's check, works now, still not working, or not changed with the volunteer's reason; a link near the top (`trial-fix-ready`) counts the fixes waiting for a check and moves to the first of them; during `building` a fixed report says it can be checked when the app comes back; on a fixed report during the trial, "Try your app" (`trial-fixed-try`) says beside it that the app opened, "It works now" (`trial-fixed-ok`) records that with Undo (`trial-fixed-undo`) while the build stage is `ngo_trial`, and "Still not working" (`trial-fixed-again`) opens a report about that fix that keeps its part (`trial-report-fixed-part`, `trial-report-about`), marks the old report as still not working when sent, and returns to the old report on Cancel.
+- **AT-026.47 (P0)** — Given the NGO's progress page, When it opens, Then the four build stages (`trial-stage`, `trial-stage-step`) show which one is now and which are done, the parts built are counted against the six parts, and each part says whether it is built, ready to try, reported, being fixed, fixed, back with the volunteer to fix, or still being built; after the NGO sent the app back, the page says which part went back and that it is not counted as built (`trial-progress-back`), or, when the report named no part, repeats the NGO's note; before the first trial the page says that the volunteer checks the built parts before sending the app (`trial-progress-pretrial`).
+
@@ -95,0 +106 @@ The volunteer's desktop and phone views and the NGO's phone view of the project
+| NGO trial: try the app, report a problem or send it back, say it works, the NGO's reports and their states, the build stages on the progress page | 43-47 [d129] |
diff --git a/.taskmaster/docs/prd-mvp.md b/.taskmaster/docs/prd-mvp.md
index 4e8104a3..e8b225d6 100644
--- a/.taskmaster/docs/prd-mvp.md
+++ b/.taskmaster/docs/prd-mvp.md
@@ -491,0 +492,2 @@ Linear is the task system of record: real-time signals per event and per actor;
+**NGO trial (d129):** while a project's build stage is `ngo_trial` (REQ-005.5), the NGO's coordinator home shows the app to try: "Try your app" opens it, the parts built and the parts not yet built are listed, and the NGO has two answers. "This doesn't work" sends the assigned volunteer a report that names one built part, or "something else", and says what happened; the NGO also says whether its team can keep trying. A report that stops the team's use is the NGO admin's `ngo_trial` → `building` move, with the report as its note; any other report leaves the stage as it is. The NGO sees each of its reports with its state: sent, being fixed, fixed and waiting for the NGO's check, or not changed, with the volunteer's reason. On a fixed report the NGO says that it works now, or that it still does not, which sends a new report about that fix. "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage; whether that statement is needed before `online` is not decided. How a report becomes a fix is the volunteer's step and is not part of this screen.
+
diff --git a/design/ui-ux-instructions.md b/design/ui-ux-instructions.md
index e19c636d..c3afde3b 100644
--- a/design/ui-ux-instructions.md
+++ b/design/ui-ux-instructions.md
@@ -366,0 +367 @@ lifecycle badges.
+| 30 | **NGO trial** (private: the NGO on a phone; d128, d129) | Canvas: `design/canvas/ngo-trial/`. Part of the NGO's coordinator home while the build stage is NGO trial: "Try your app", the parts built and not yet built, "This doesn't work" (a report naming one part or something else, what happened, and whether the team can keep trying; "can't keep trying" sends the app back to building with the report as its note) and "This works for us" (recorded with its time, lists the reports still open, moves no stage). The NGO's reports with their state; a fixed report offers "Try your app", "It works now" (with Undo) and "Still not working". "Your app so far" shows the four build stages and the parts built. | Building; NGO trial; sent back; said it works; report sent, being fixed, fixed, still not working, works now, not changed | 026, 005.5 |
diff --git a/loop/decomp/req-026.md b/loop/decomp/req-026.md
index c411e5ed..2edf4675 100644
--- a/loop/decomp/req-026.md
+++ b/loop/decomp/req-026.md
@@ -55,0 +56,6 @@ Verify commands: `bun run at:verify req-026 --tier integration` (+ `--wired` for
+### D8 — NGO trial [ui-screen: ngo-trial]
+  leaves:
+  - L1 Screen design: the NGO's trial card, the report and send-back form, "This works for us", the NGO's reports and their states, and the build stages on the progress page, on phone [d129] · blocked-by: —
+  - L2 Screen build on sample data · blocked-by: L1
+  - L3 Screen wiring: connect the trial card, reports, the send-back move and the works statement to edge functions and the build-stage record · verify: AT-026.43,44,45,46,47 [d129] · blocked-by: L2, D7.L3
+
@@ -57 +63 @@ Verify commands: `bun run at:verify req-026 --tier integration` (+ `--wired` for
-D1: 01,06 / 07 (3) · D2: 02,03 / 23,28 / 04,05 / 24 (7) · D3: 27 / 08,09 / 26 (4) · D4: 10,11,12 / 13,25 / 14,15 / 29,30 (9) · D5: 16,17 / 18,19 (4) · D6: 20,21 / 22 (3) · D7: 31-42 (12). Total 42 = suite's 42 P0; each id in exactly one leaf.
+D1: 01,06 / 07 (3) · D2: 02,03 / 23,28 / 04,05 / 24 (7) · D3: 27 / 08,09 / 26 (4) · D4: 10,11,12 / 13,25 / 14,15 / 29,30 (9) · D5: 16,17 / 18,19 (4) · D6: 20,21 / 22 (3) · D7: 31-42 (12) · D8: 43-47 (5). Total 47 = suite's 47 P0; each id in exactly one leaf.
diff --git a/loop/state/decisions.jsonl b/loop/state/decisions.jsonl
index 988c9f48..97c641c7 100644
--- a/loop/state/decisions.jsonl
+++ b/loop/state/decisions.jsonl
@@ -136,0 +137 @@
+{"id": "d129", "date": "2026-12-31", "title": "The NGO trial on the NGO's coordinator home", "decision": "while a project's build stage is `ngo_trial` (REQ-005.5), the NGO's coordinator home shows the app to try: \"Try your app\" opens it, the parts built and the parts not yet built are listed, and the NGO has two answers. \"This doesn't work\" sends the assigned volunteer a report that names one built part, or \"something else\", and says what happened; the NGO also says whether its team can keep trying. A report that stops the team's use is the NGO admin's `ngo_trial` → `building` move, with the report as its note; any other report leaves the stage as it is. The NGO sees each of its reports with its state: sent, being fixed, fixed and waiting for the NGO's check, or not changed, with the volunteer's reason. On a fixed report the NGO says that it works now, or that it still does not, which sends a new report about that fix. \"This works for us\" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage; whether that statement is needed before `online` is not decided. How a report becomes a fix is the volunteer's step and is not part of this screen.", "source": "item 636 (NGO trial screen design), canvas design/canvas/ngo-trial/ and its review record; the lead's design calls under the founder's 2026-12-31 rule that screen designs do not wait for the founder; persona review rounds 1 to 5. The two open founder decisions (the NGO's OK before online, where the finished app goes) are not answered."}
````

### Run 10

````sh
sed -n '106p' loop/out/pure-s3-req-001-006.md
````

Exit 0

````text
- **Build stages.** From the PRD's close until completion, an `in_progress` project also has a build stage that says where the NGO's app is: `building`, `ngo_trial`, `online`, `complete`. A build stage is not a lifecycle state, and `complete` is reached in the same step as `completed`. One closed table lists the moves and who may make each: the system starts `building` when the PRD closes; the assigned volunteer or a platform admin moves `building` → `ngo_trial`; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `building` with a note about the problem; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `online`; only the completion check moves `online` → `complete`. Every other move is refused, for people and for workers alike, and each move leaves an append-only record of actor, time, from and to. Whether the NGO must agree before `online`, and who merges a change, are not decided; the stages do not depend on either.
````

### Run 11

````sh
rg -in 'trial|ngo admin|ngo member' design/canvas/coordinator/review.md .taskmaster/docs/requirements/req-{015,034,026}.md
````

Exit 0

````text
.taskmaster/docs/requirements/req-026.md:9:**NGO trial (d129):** while a project's build stage is `ngo_trial` (REQ-005.5), the NGO's coordinator home shows the app to try: "Try your app" opens it, the parts built and the parts not yet built are listed, and the NGO has two answers. "This doesn't work" sends the assigned volunteer a report that names one built part, or "something else", and says what happened; the NGO also says whether its team can keep trying. A report that stops the team's use is the NGO admin's `ngo_trial` → `building` move, with the report as its note; any other report leaves the stage as it is. The NGO sees each of its reports with its state: sent, being fixed, fixed and waiting for the NGO's check, or not changed, with the volunteer's reason. On a fixed report the NGO says that it works now, or that it still does not, which sends a new report about that fix. "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage; whether that statement is needed before `online` is not decided. How a report becomes a fix is the volunteer's step and is not part of this screen.
.taskmaster/docs/requirements/req-015.md:4:A project-page comment thread replaces the v1 real-time channel (NGO admins, the assigned volunteer, and the platform admin only when escalated); the concierge pilot coordinates via blockers, comments, notifications, and email (→ RM-43). Only current thread participants may READ its history or post — the project's NGO account, the currently assigned volunteer, and the platform admin only while escalated; role changes update access automatically, and after completion or cancellation authorized readers retain history access while posting is disabled.
````

### Run 12

````sh
git rev-parse HEAD origin/main
````

Exit 0

````text
975ee4ff392ced3ef53a417313eae45f9eb12b67
76783678c174066985a17509c3fb5275c45a05b2
````

### Run 13

````sh
ls /root/.cache/ms-playwright
````

Exit 0

````text
chromium_headless_shell-1243
chromium_headless_shell-1248
````

### Run 14

````sh
ls -a /home/user/scratch/interrogate
````

Exit 0

````text
.
..
brief.md
codex-final.md
codex-prompt.md
codex.log
````

### Run 15

````sh
mkdir .review636
````

Exit 0

````text
(no output)
````

### Run 16

````sh
cat design/canvas/ngo-trial/project/TrialReports.dc.html
````

Exit 0

````text
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>NGO trial, reports in each state</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width:390px;height:844px">
<dc-import name="Main" start="reports" hint-size="390px,844px"></dc-import>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic {
  renderVals() { return {}; }
}
</script>
</body>
</html>
````

### Run 17

````sh
cat .taskmaster/docs/requirements/req-034.md
````

Exit 0

````text
<!-- ISOLATED requirement, extracted from prd-mvp.md. Source of truth is the PRD; re-extract if it changes. -->

#### REQ-034: Requirement-Level Attribution (telemetry, never gating)
Classification (load-bearing): this is telemetry, NOT a security control — it is spoofable, soft-degrading, and never gates a request. Its purpose is the NGO burn-per-requirement view, per-requirement burn baselines, and usage reconciliation. Attribution granularity is the PM-tree REQUIREMENT — the same items the NGO tracks — never finer.
- A metered request may carry a binding to a pulled PM-TREE REQUIREMENT (REQ-026's requirement-level items — the attribution granularity; dev-tree items are never attribution targets), and burn is attributed when recorded; capture ships in v1 (→ RM-39). A request with no resolvable binding is recorded as "unattributed," never rejected.
- "Exploration" and "onboarding" are first-class taskless values, offered proactively, because falsely-attributed burn corrupts baselines.
- **One usage log, not an event system:** every metered AI request — gateway or direct — is recorded as a single row in one append-only usage log, written in-line by the component already handling that request (the gateway for volunteer traffic; the platform backend for its own Discovery/assistant calls). A row carries surface/actor, project, request id, provider status, and the provider's echoed token usage by category (record the provider token fields only, even when its response also includes cost) — metadata only, never bodies, and **no money fields: the log is token-denominated**.
- **Money and attribution remain separate:** attribution displays tokens. Build and assistant credit follow provider workspace reporting and billed cost (REQ-006, RM-66). Platform-owned paid Discovery is the explicit exception: its billing handler prices response usage with versioned rates and records provisional USD in the money ledger (REQ-004/006). The token log still has no money fields. Billing records reference provider request identifiers; copying or replaying attribution rows cannot create charges. Reconcile token totals to provider usage and money entries to billed cost. Free Discovery usage remains attributed to its project but never becomes NGO credit consumption.
- **PRD attribution:** PRD agent sessions record actor, project, session and model-request identifiers, operation, and token usage against the pulled PRD bootstrap, or the existing degraded bucket. The PRD billing handler records priced usage only in the money ledger (REQ-006/036). Attribution gaps never block an otherwise authorized funded request. Replaying token rows cannot debit money.
- **Attribution spans all AI usage:** gateway traffic attributes to a task or taskless bucket. Direct NGO-facing calls attribute to the Discovery or NGO-assistant project category. Record both free and paid Discovery with the funding mode, project, turn, and provider request identifiers. Keep sponsored usage distinguishable from paid usage when reconciling provider accounts. Never fold Discovery into build burn.
- Steering is conversational (the agent is nudged to know its task context and select the matching task when exploration becomes implementation), never platform-enforced. The ceiling, verbatim: attribution telemetry and platform/gateway steering are detection-and-suggestion only and never gate the forwarding of an otherwise-valid metered request. The one permitted pause is Skill-local: the optional Skill may pause only its OWN guided workflow pending the task-or-exploration choice (REQ-028); disabling the Skill is immediate, penalty-free, and degrades attribution to unattributed.
- Aggregation boundary: the NGO sees burn per requirement and per NGO-facing category (Discovery, assistant), token-denominated, no celebration — the recorded granularity IS the displayed granularity (no finer detail exists to leak). Exploration, onboarding, and unattributed appear as their own honest buckets, so total token usage always reconciles to visible lines — usage is never hidden or folded into a requirement. The per-project unattributed-% / binding-failure signals stay coordinator-side. Wide per-requirement burn variation is expected data, not an anomaly.
- v1: capture plus the NGO burn-per-deliverable view (→ RM-39).

### P0 (promoted from P1): Required dependencies of REQ-024 / REQ-025 / REQ-026
REQ-013/014/015/016 (drafted P1) are P0-feature dependencies, reclassified P0 with minimal v1 cuts (→ RM-42, RM-3, RM-43, RM-45). Post-completion feature-request surfacing is out of v1 (→ RM-4); no P1 work in v1.
````

### Run 18

````sh
git diff --numstat origin/main...HEAD -- .taskmaster/docs/prd-mvp.md
````

Exit 0

````text
2	0	.taskmaster/docs/prd-mvp.md
````

### Run 19

````sh
rg -in 'report|comment|relay|granularity' .taskmaster/docs/requirements/req-015.md design/canvas/coordinator/review.md
````

Exit 0

````text
design/canvas/coordinator/review.md:9:The coordinator started this item on 2026-12-26 under the founder's standing rule of that day: "From now on, merge every PR that is green, reviewed and has no open question, without asking me." The starting point was the founder's private mock (https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN) and the rulings copied into the item: a Claude Projects layout with the project chat as home, a push pill and a "What I did on your boards" card, credits as a bar only, memory with a brain mark and a Memory page, a Questions panel, the NGO's "Your app so far" card, and walkthrough videos. The lead made every other call; persona lanes played the volunteer and the NGO until every lane reported that all works.
design/canvas/coordinator/review.md:57:| 18 | The NGO sees parts and steps done, recorded on the PM-tree item, and a thread it was invited into, in plain words. Dev item ids, relations, comments and agent logs stay hidden. | The founder's "Your app so far" card needs the counts; the older rule showed the NGO nothing from the build. | Item text; interrogate-claude finding 15, interrogate-codex finding 3. | Boards, AT-026.02, AT-026.40, AT-026.41. PRD. |
design/canvas/coordinator/review.md:105:Each lane drove the boards in headless Chromium at the board sizes. The same prompts ran on Codex GPT-6.2 Sol (xhigh), Claude Opus (medium) and Gemini 4 Neon (high). Personas: Priya Raman, a volunteer developer who worries that the AI spends credits unasked, and Maya Okafor at the kitchen, on a phone between shifts. Reports: `loop/items/AI4DEV-327/codex-review/`. A dash is a lane that did not run that round. The numbers are the interactions that do not work, in the order Codex, Claude, Gemini.
design/canvas/coordinator/review.md:127:| 19 | 4, 2, – | 1, 0, – | "Add it" adds the idea under discussion; a thread that is not running cannot be paused; "do not resume" changes nothing; Memory and the board log say what is true after a stop. The Codex NGO finding (chat says an answer is still owed after it was sent) did not reproduce in eight scripted tries, by the reported steps on both start boards |
.taskmaster/docs/requirements/req-015.md:3:#### REQ-015: Per-Project Comment Thread (full Slack-style channel deferred to v1.5)
.taskmaster/docs/requirements/req-015.md:4:A project-page comment thread replaces the v1 real-time channel (NGO admins, the assigned volunteer, and the platform admin only when escalated); the concierge pilot coordinates via blockers, comments, notifications, and email (→ RM-43). Only current thread participants may READ its history or post — the project's NGO account, the currently assigned volunteer, and the platform admin only while escalated; role changes update access automatically, and after completion or cancellation authorized readers retain history access while posting is disabled.
.taskmaster/docs/requirements/req-015.md:5:- v1: a chronological plain-text stream with auto-linked URLs (no markdown, code blocks, attachments, or @-mentions); it need not update in real time but shows current comments on view; posting notifies the other party; membership is implicit from project roles. System events never post to the thread — they surface in notifications and activity feeds. (Scope-addition discussions live here per REQ-025.) (→ RM-10) Post-completion it is read-only. No cross-project DMs.
.taskmaster/docs/requirements/req-015.md:6:- **Requirement-anchored NGO comments:** from the read-only status panel the NGO can attach a comment to a specific requirement item (queued or in progress); the platform surfaces it to the volunteer in context on that requirement's PM-tree item (REQ-026) and notifies them, and the volunteer's reply returns to the thread. Anchors are PM-tree requirement items only — dev-tree items are never NGO-facing anchors. Routine dev-internal task chatter never surfaces to the NGO, and the NGO never accesses the task system directly.
````

### Run 20

````sh
cp design/canvas/ngo-trial/project/*.dc.html /home/user/scratch/serve/support.js .review636/
````

Exit 0

````text
(no output)
````

### Run 20a

````sh
python3 -m http.server 4476 --bind 127.0.0.1 --directory .review636
````

Exit 1

````text
Serving HTTP on 127.0.0.1 port 4476 (http://127.0.0.1:4476/) ...
GET requests for the boards and support.js returned 200. Stopped with Ctrl+C after run 59.
````

### Run 21

````sh
rg -in 'parts|steps' .taskmaster/docs/acceptance/at-req-026.md | cut -c1-270
````

Exit 0

````text
12:- **AT-026.02 (P0)** — Given the NGO-visible status panel AND the project assistant's task context [cross: REQ-033], When each is compared against the platform's read-only Linear mirror and a sentinel manual edit attempt, Then every NGO-visible task state derives s
23:- **AT-026.06 (P0)** — Given kickoff, When it completes, Then the workspace is assigned, the volunteer invited, and the PRD bootstrap task seeded — with zero manual steps on the kickoff critical path. [cross: AT-005.5.41-43]
73:- **AT-026.41 (P0)** — Given the NGO's progress page (`ngo-progress`), When it opens, Then "Your app so far" shows one percentage against a fixed 100% (the requests the NGO made, split into parts and steps, changed only when the NGO adds or removes a request), the 
80:- **AT-026.43 (P0)** — Given a project whose build stage is `ngo_trial`, When the NGO opens its coordinator home, Then the trial card (`ngo-trial-card`) says the app is with the NGO to try and not online (`trial-stage-line`), "Try your app" (`trial-try`) opens the 
84:- **AT-026.47 (P0)** — Given the NGO's progress page, When it opens, Then the four build stages (`trial-stage`, `trial-stage-step`) show which one is now and which are done, the parts built are counted against the six parts, and each part says whether it is built,
````

### Run 22

````sh
cat .taskmaster/docs/requirements/req-015.md
````

Exit 0

````text
<!-- ISOLATED requirement, extracted from prd-mvp.md. Source of truth is the PRD; re-extract if it changes. -->

#### REQ-015: Per-Project Comment Thread (full Slack-style channel deferred to v1.5)
A project-page comment thread replaces the v1 real-time channel (NGO admins, the assigned volunteer, and the platform admin only when escalated); the concierge pilot coordinates via blockers, comments, notifications, and email (→ RM-43). Only current thread participants may READ its history or post — the project's NGO account, the currently assigned volunteer, and the platform admin only while escalated; role changes update access automatically, and after completion or cancellation authorized readers retain history access while posting is disabled.
- v1: a chronological plain-text stream with auto-linked URLs (no markdown, code blocks, attachments, or @-mentions); it need not update in real time but shows current comments on view; posting notifies the other party; membership is implicit from project roles. System events never post to the thread — they surface in notifications and activity feeds. (Scope-addition discussions live here per REQ-025.) (→ RM-10) Post-completion it is read-only. No cross-project DMs.
- **Requirement-anchored NGO comments:** from the read-only status panel the NGO can attach a comment to a specific requirement item (queued or in progress); the platform surfaces it to the volunteer in context on that requirement's PM-tree item (REQ-026) and notifies them, and the volunteer's reply returns to the thread. Anchors are PM-tree requirement items only — dev-tree items are never NGO-facing anchors. Routine dev-internal task chatter never surfaces to the NGO, and the NGO never accesses the task system directly.
- (→ RM-43, RM-44)
````

### Run 23

````sh
cat > .review636/probe.cjs <<'EOF'
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{
const browser=await chromium.launch({args:['--no-sandbox']});
try{
const p=await browser.newPage({viewport:{width:390,height:844}});
p.setDefaultTimeout(2500);
const get=id=>p.getByTestId(id);
const click=async(...ids)=>{for(const id of ids)await get(id).first().click()};
const home=()=>click('menu','nav-home');
const check=async(id)=>console.log(id,await get(id).count(),await get(id).allTextContents());
const start=async(name='Main')=>{
await p.goto('http://127.0.0.1:4476/'+name+'.dc.html');
await get('menu').waitFor();
console.log(name)};
const fill=text=>get('trial-report-text').fill(text);
const progress=async()=>console.log(await get('ngo-progress').innerText());
await start();
await click('trial-report-open','trial-report-blocks');
await home();
await check('trial-draft');
await click('trial-report-open');
console.log('reopen',await get('trial-report-send').innerText());
await start('TrialReports');
await click('trial-fixed-again');
await fill('Saturday still fails');
await home();
await click('trial-fixed-ok');
await check('trial-follow-draft');
await check('trial-report-status');
await click('trial-follow-continue','trial-report-send');
await check('trial-report-status');
await start('TrialReports');
await click('trial-report-open','trial-report-part');
await fill('No access');
await home();
await click('trial-fixed-again');
await fill('Still broken');
await click('trial-report-blocks','trial-report-send');
await check('trial-building-card');
await check('trial-draft');
await click('trial-building-progress');
await progress();
await click('progress-home','trial-draft-continue','trial-report-send');
await check('trial-flash');
await check('trial-report-status');
await start('TrialReports');
await click('trial-report-open');
await get('trial-report-part').last().click();
await fill('Whole app unavailable');
await click('trial-report-blocks','trial-report-send','trial-building-progress');
await progress();
await start('TrialWorked');
await click('menu');
await p.keyboard.press('Tab');
await p.keyboard.press('Escape');
await check('nav');
await start('TrialBuilding');
await click('trial-building-progress');
await progress();
await start('TrialSentBack');
await click('trial-building-progress');
await progress();
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
EOF
````

Exit 0

````text
(no output)
````

### Run 24

````sh
sed -n '73p;80,84p' .taskmaster/docs/acceptance/at-req-026.md
````

Exit 0

````text
- **AT-026.41 (P0)** — Given the NGO's progress page (`ngo-progress`), When it opens, Then "Your app so far" shows one percentage against a fixed 100% (the requests the NGO made, split into parts and steps, changed only when the NGO adds or removes a request), the parts done, being built, waiting and not started adding up to the total, the answers owed by each side with the NGO's own count linking to its questions (`ngo-progress-questions`) only while one is open, and the steps done per week; each part says whose answer it waits on.
- **AT-026.43 (P0)** — Given a project whose build stage is `ngo_trial`, When the NGO opens its coordinator home, Then the trial card (`ngo-trial-card`) says the app is with the NGO to try and not online (`trial-stage-line`), "Try your app" (`trial-try`) opens the app's address in a new tab and says so on the page (`trial-opened`), the built parts are listed (`trial-part`) with the parts not yet built named, and "This doesn't work" (`trial-report-open`) and "This works for us" (`trial-works-open`) are offered with a line that neither puts the app online (`trial-not-online`); When the build stage is `building`, Then no trial card shows and the building card (`trial-building-card`) says the volunteer sends the app when it is ready to try, or, after the NGO sent it back, repeats the NGO's note (`trial-back-note`).
- **AT-026.44 (P0)** — Given the trial card, When the NGO reports a problem (`trial-report-form`), Then "Send to Priya" (`trial-report-send`) stays disabled and says what is missing (`trial-report-missing`) until one part or "Something else" is picked (`trial-report-part`) and what happened is typed (`trial-report-text`); When the NGO keeps trying (`trial-report-keep`), Then the report reaches the assigned volunteer, shows under the NGO's reports as sent, and the stage stays `ngo_trial`; When the NGO says its team cannot use the app until it is fixed (`trial-report-blocks`, which says beforehand that the app goes back to the volunteer, and the send button then reads "Send the app back to Priya"), Then the NGO admin's `ngo_trial` → `building` move is recorded with the report as its note, and the home shows the building card; an unsent report survives leaving the page and shows on the home page with Continue and Discard (`trial-draft`, `trial-follow-draft` for an unsent check of a fix), a new report never replaces an unsent check of a fix, and Cancel (`trial-report-cancel`) discards the open report and sends nothing.
- **AT-026.45 (P0)** — Given the trial card, When the NGO presses "This works for us", Then a question (`trial-works-ask`) says who sees the answer, that it does not put the app online, and which reports are still open (`trial-works-open-reports`); When the NGO confirms (`trial-works-confirm`), Then the statement is recorded with its time for the volunteer and platform admins and shown (`trial-works-done`), the build stage stays `ngo_trial`, the NGO can still report a problem, and Undo (`trial-works-undo`) removes the statement while the build stage is `ngo_trial`; "Not yet" (`trial-works-cancel`) records nothing.
- **AT-026.46 (P0)** — Given the NGO's reports (`trial-reports`, `trial-report`), When the page opens, Then fixes waiting for the NGO's check come first, and each report shows its part, its text, its time and its state (`trial-report-status`): sent, being fixed, fixed and waiting for the NGO's check, works now, still not working, or not changed with the volunteer's reason; a link near the top (`trial-fix-ready`) counts the fixes waiting for a check and moves to the first of them; during `building` a fixed report says it can be checked when the app comes back; on a fixed report during the trial, "Try your app" (`trial-fixed-try`) says beside it that the app opened, "It works now" (`trial-fixed-ok`) records that with Undo (`trial-fixed-undo`) while the build stage is `ngo_trial`, and "Still not working" (`trial-fixed-again`) opens a report about that fix that keeps its part (`trial-report-fixed-part`, `trial-report-about`), marks the old report as still not working when sent, and returns to the old report on Cancel.
- **AT-026.47 (P0)** — Given the NGO's progress page, When it opens, Then the four build stages (`trial-stage`, `trial-stage-step`) show which one is now and which are done, the parts built are counted against the six parts, and each part says whether it is built, ready to try, reported, being fixed, fixed, back with the volunteer to fix, or still being built; after the NGO sent the app back, the page says which part went back and that it is not counted as built (`trial-progress-back`), or, when the report named no part, repeats the NGO's note; before the first trial the page says that the volunteer checks the built parts before sending the app (`trial-progress-pretrial`).
````

### Run 25

````sh
git diff origin/main...HEAD -- .taskmaster/docs/prd-mvp.md | cut -c1-160
````

Exit 0

````text
diff --git a/.taskmaster/docs/prd-mvp.md b/.taskmaster/docs/prd-mvp.md
index 4e8104a3..e8b225d6 100644
--- a/.taskmaster/docs/prd-mvp.md
+++ b/.taskmaster/docs/prd-mvp.md
@@ -489,6 +489,8 @@ Linear is the task system of record: real-time signals per event and per actor;
 
 **Model (two trees):** task state lives in Linear — one free workspace per project carrying TWO trees. The **PM tree** holds requirement-level items deduced 
 
+**NGO trial (d129):** while a project's build stage is `ngo_trial` (REQ-005.5), the NGO's coordinator home shows the app to try: "Try your app" opens it, the p
+
 **Ownership asymmetry (deliberate):** delivery infrastructure is NGO-owned (the Lovable workspace, the repo); coordination infrastructure is platform-owned (Li
 
 **UI work from Design sign-off:** The closed PRD supplies the screens for UI Design review (REQ-036). A developer's sign-off creates or updates one UI developm
````

### Run 26

````sh
rg -n 'parts|steps' .taskmaster/docs/requirements/req-026.md | cut -c1-500
````

Exit 0

````text
7:**Model (two trees):** task state lives in Linear — one free workspace per project carrying TWO trees. The **PM tree** holds requirement-level items deduced from the Discovery scope doc (seeded at kickoff alongside the PRD bootstrap item); it is the ONLY tree the NGO-facing panel and assistant read (via the platform's read-only mirror), and the only tree carrying NGO-facing authority. The **dev tree** holds the volunteer's generated decomposition (REQ-036) and working items; it is the volunt
9:**NGO trial (d129):** while a project's build stage is `ngo_trial` (REQ-005.5), the NGO's coordinator home shows the app to try: "Try your app" opens it, the parts built and the parts not yet built are listed, and the NGO has two answers. "This doesn't work" sends the assigned volunteer a report that names one built part, or "something else", and says what happened; the NGO also says whether its team can keep trying. A report that stops the team's use is the NGO admin's `ngo_trial` → `buildi
````

### Run 27

````sh
node .review636/probe.cjs
````

Exit 0

````text
Main
trial-draft 0 []
reopen Send the app back to Priya
TrialReports
trial-follow-draft 1 [
  'You did not send your check of the fix for Shift sign-up form.ContinueDiscard'
]
trial-report-status 4 [
  'Sent to Priya · not looked at yet',
  'Priya is fixing it',
  'Fixed · you said it works now',
  'Priya did not change the app'
]
trial-report-status 5 [
  'Sent to Priya · not looked at yet',
  'Sent to Priya · not looked at yet',
  'Priya is fixing it',
  'Fixed, but you said it still does not work · see your newer report',
  'Priya did not change the app'
]
TrialReports
trial-building-card 1 [
  'Back with Priya to fixYou sent your app back just now. Priya fixes it and sends it to you again to try.Your note: “Still broken”See your app so far'
]
trial-draft 1 [ 'You have a report you did not send.ContinueDiscard' ]
Parts built
3 of 6

Shift sign-up form went back to Priya to fix, so it is not counted as built. Nothing you made is lost.

Shift sign-up form · back with Priya to fix
Reminder emails · built · Priya is fixing a problem
Who is coming · built · you reported a problem
Google sign-in · built
Shift roles · being built
Hours export · being built
trial-flash 1 [ 'Sent to Priya. You see her answer under Your reports.×' ]
trial-report-status 6 [
  'Sent to Priya · not looked at yet',
  'Sent to Priya · not looked at yet',
  'Sent to Priya · not looked at yet',
  'Priya is fixing it',
  'Fixed, but you said it still does not work · see your newer report',
  'Priya did not change the app'
]
TrialReports
Parts built
4 of 6

You sent the app back to Priya: “Whole app unavailable”

Shift sign-up form · built · fixed, try it again
Reminder emails · built · Priya is fixing a problem
Who is coming · built · you reported a problem
Google sign-in · built
Shift roles · being built
Hours export · being built
TrialWorked
nav 1 [ 'Questions and updatesYour app so far' ]
TrialBuilding
Parts built
4 of 6

Priya checks the built parts before she sends the app to you to try.

Shift sign-up form · built
Reminder emails · built
Who is coming · built
Google sign-in · built
Shift roles · being built
Hours export · being built
TrialSentBack
Parts built
3 of 6

Shift sign-up form went back to Priya to fix, so it is not counted as built. Nothing you made is lost.

Shift sign-up form · back with Priya to fix
Reminder emails · built
Who is coming · built
Google sign-in · built
Shift roles · being built
Hours export · being built
````

### Run 28

````sh
bun run at:check 026
````

Exit 0

````text
$ bun tests/at/harness/check.ts "026"
at:check req-026 — 47 P0 in the acceptance file, 47 registered in the suite
RESULT: 47 P0 ids in bijection
````

### Run 29

````sh
pwsh -NoProfile -File loop/assemble-pure.ps1 -Check
````

Exit 0

````text
VERIFY OK  29 REQ headings · 0 decision refs · 0 banned words · 0 FFFD · 63 RM refs all in roadmap
CHECK OK  assembly reproduces prd-mvp.md exactly
````

### Run 30

````sh
bun run at:verify 026 --tier loop --expect | tail -12
````

Exit 0

````text
$ bun tests/at/harness/runner.ts "026" --tier loop --expect
error: Module not found "/home/user/ai4good/.claude/worktrees/item-636-adv-codex/node_modules/vitest/vitest.mjs"
at:verify req-026 — vitest produced no report (exit 1)
error: script "at:verify" exited with code 4
````

### Run 31

````sh
pwsh -NoProfile -File loop/decomp/check-tree.ps1 | tail -10
````

Exit 0

````text
req-027  OK    11 P0 in bijection
req-028  OK    24 P0 in bijection
req-030  OK    11 P0 in bijection
req-031  OK    10 P0 in bijection
req-032  OK    13 P0 in bijection
req-033  OK    10 P0 in bijection
req-034  OK    17 P0 in bijection
req-036  OK    18 P0 in bijection
GRAPH OK  topological order exists (29 nodes)
RESULT: 3 FAILURE(S)
````

### Run 32

````sh
rg -n 'ngo-progress|navKey|hasNewDraft|hasFollowDraft|partState|works:|sendReport:|report-blocks|trial-fixed-ok' design/canvas/ngo-trial/project/Main.dc.html | cut -c1-140
````

Exit 0

````text
30:<button type="button" data-testid="menu" onClick="{{ toggleNav }}" onKeyDown="{{ navKey }}" aria-label="{{ menuLabel }}" aria-expanded="{
35:<nav data-testid="nav" aria-label="Pages" onKeyDown="{{ navKey }}" style="position: absolute; top: 56px; left: 0; right: 0; z-index: 5; b
48:<sc-if value="{{ hasNewDraft }}" hint-placeholder-val="{{ false }}"><div data-testid="trial-draft" class="card" style="padding: 10px 12px
49:<sc-if value="{{ hasFollowDraft }}" hint-placeholder-val="{{ false }}"><div data-testid="trial-follow-draft" class="card" style="padding:
102:<sc-if value="{{ r.isFixed }}" hint-placeholder-val="{{ false }}"><div style="display: flex; gap: 8px; flex-wrap: wrap"><button type="bu
132:<button type="button" class="opt" data-testid="trial-report-blocks" onClick="{{ pickBlocks }}" aria-pressed="{{ blocksOn }}" style="bord
144:<section data-testid="ngo-progress" style="border: 1px solid #bbf7d0; background: #f7fef9; border-radius: 14px; padding: 14px; display: 
209:    const statusOf = { sent: ['Sent to Priya · not looked at yet', '#475569'], fixing: ['Priya is fixing it', '#6d28d9'], fixed: [isTri
232:    const partState = (p) => {
259:      hasNewDraft: !!st.form && (st.form.text.trim() !== '' || !!st.form.part), hasFollowDraft: !!st.follow && st.follow.text.trim() !==
266:      navKey: (e) => { if (e.key === 'Escape' && st.navOpen) this.setState({ navOpen: false }); },
285:      sendReport: (e) => {
302:      allParts: parts.map((p) => ({ name: p.name, state: partState(p) }))
````

### Run 33

````sh
git merge-base origin/main HEAD
````

Exit 0

````text
76783678c174066985a17509c3fb5275c45a05b2
````

### Run 34

````sh
ls /home/user/ai4good/node_modules/vitest/vitest.mjs
````

Exit 0

````text
/home/user/ai4good/node_modules/vitest/vitest.mjs
````

### Run 35

````sh
sed -n '218,241p;285,298p' design/canvas/ngo-trial/project/Main.dc.html
````

Exit 0

````text
      tryHere: () => this.setState({ opened: true, openedFrom: r.id }),
      ok: () => this.setState({ reports: st.reports.map((x) => x.id === r.id ? Object.assign({}, x, { status: 'works', byYou: true }) : x), flash: 'Thanks. Priya sees that ' + r.part.toLowerCase() + ' works now.' }),
      undo: () => this.setState({ reports: st.reports.map((x) => x.id === r.id ? Object.assign({}, x, { status: 'fixed', byYou: false }) : x), flash: '' }),
      again: () => this.setState({ page: 'report', navOpen: false, editing: 'follow', follow: st.follow && st.follow.about && st.follow.about.id === r.id ? st.follow : this.newForm(r.part, r), flash: '' })
    }));
    const keepOn = !f.blocks, blocksOn = f.blocks;
    const k = pickStyle(keepOn), b = pickStyle(blocksOn);
    const stageIdx = { building: 0, ngo_trial: 1 }[st.stage];
    const stageNames = [['building', sentBack ? 'Back with Priya to fix' : 'Priya builds a version to try', ''], ['ngo_trial', 'You try it', ''], ['online', 'Online for your team', ''], ['complete', 'Complete', '']];
    const stages = stageNames.map((x, i) => {
      const cur = i === stageIdx;
      return { id: x[0], n: i + 1, name: x[1], current: cur ? 'step' : 'false', tag: cur ? 'Now' : i < stageIdx ? 'Done' : '', border: cur ? '#6d28d9' : '#e2e8f0', bg: cur ? '#faf5ff' : '#fff', dot: cur ? '#6d28d9' : i < stageIdx ? '#15803d' : '#94a3b8', weight: cur ? 700 : 400 };
    });
    const openOf = (name) => st.reports.find((x) => x.part === name && ['sent', 'fixing', 'fixed'].indexOf(x.status) >= 0);
    const partState = (p) => {
      if (!p.done) return 'being built';
      if (sentBack && st.backPart === p.name) return 'back with Priya to fix';
      const o = openOf(p.name);
      if (o && o.status === 'sent') return 'built · you reported a problem';
      if (o && o.status === 'fixing') return 'built · Priya is fixing a problem';
      if (o && o.status === 'fixed') return 'built · fixed, try it again';
      return isTrial ? 'built · ready to try' : 'built';
    };
    const openReports = st.reports.filter((x) => ['sent', 'fixing', 'fixed'].indexOf(x.status) >= 0);
      sendReport: (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (textEmpty || !f.part) return;
        this.seq += 1;
        const r = { id: 'n' + this.seq, part: f.part, text: f.text.trim(), when: 'Just now', status: 'sent' };
        const rest = st.reports.map((x) => f.about && x.id === f.about.id ? Object.assign({}, x, { status: 'again' }) : x);
        if (f.blocks) {
          this.setState({ page: 'home', [slot]: null, reports: [r].concat(rest), stage: 'building', backNote: r.text, backAt: 'just now', backPart: r.part, worked: '', flash: 'Sent. Your app went back to Priya to fix.' });
        } else {
          this.setState({ page: 'home', [slot]: null, reports: [r].concat(rest), flash: 'Sent to Priya. You see her answer under Your reports.' });
        }
      },
      stages,
      hasBackPart: sentBack && !!st.backPart, backPartLine: !st.backPart ? '' : parts.some((p) => p.name === st.backPart) ? st.backPart + ' went back to Priya to fix, so it is not counted as built. Nothing you made is lost.' : 'You sent the app back to Priya: “' + st.backNote + '”',
````

### Run 36

````sh
pwsh -NoProfile -File loop/decomp/check-tree.ps1 | rg 'FAIL|req-00[147]|req-026'
````

Exit 0

````text
req-001  FAIL  suiteP0=48 mapped=46  missing=[50 51] extra=[] duplicated=[]
req-004  FAIL  suiteP0=69 mapped=70  missing=[75 82 83] extra=[12 13 15 80] duplicated=[]
req-007  FAIL  suiteP0=51 mapped=49  missing=[45 46] extra=[] duplicated=[]
req-026  OK    47 P0 in bijection
RESULT: 3 FAILURE(S)
````

### Run 37

````sh
rg -n 'ngo-progress|trial-stage|trial-report' .taskmaster/docs/acceptance --glob '!at-req-026.md' | cut -c1-120
````

Exit 0

````text
(no output)
````

### Run 38

````sh
pwd
````

Exit 0

````text
/home/user/ai4good/.claude/worktrees/item-636-adv-codex
````

### Run 39

````sh
cat > .review636/verify.cjs <<'EOF'
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{
const browser=await chromium.launch({args:['--no-sandbox']});
try{
const p=await browser.newPage({viewport:{width:390,height:844}});
p.setDefaultTimeout(2500);
const get=id=>p.getByTestId(id);
const click=async(...ids)=>{for(const id of ids)await get(id).first().click()};
const home=()=>click('menu','nav-home');
const check=async(id)=>console.log(id,await get(id).count(),await get(id).allTextContents());
const start=async(name='Main')=>{
await p.goto('http://127.0.0.1:4476/'+name+'.dc.html');
await get('menu').waitFor();
console.log(name)};
const fill=text=>get('trial-report-text').fill(text);
const progress=async()=>console.log(await get('ngo-progress').innerText());
await start('TrialReports');
await click('trial-report-open','trial-report-part');
await fill('first draft');
await click('trial-report-blocks');
await home();
await click('trial-fixed-again');
await fill('second report');
await click('trial-report-blocks','trial-report-send');
await check('trial-back-note');
await check('trial-stage-line');
await click('trial-draft-continue');
console.log(await get('trial-report-send').innerText());
await click('trial-report-send');
await check('trial-back-note');
console.log(await get('trial-report').allTextContents());
await start('TrialReports');
await click('trial-report-open');
await get('trial-report-part').last().click();
await fill('All parts unusable');
await click('trial-report-blocks','trial-report-send');
await check('trial-report-status');
await click('trial-building-progress');
await progress();
await start('Main');
await click('menu');
await p.keyboard.press('Tab');
console.log('focus',await p.evaluate(()=>document.activeElement.dataset.testid));
await p.keyboard.press('Escape');
await check('nav');
await start('TrialReports');
await click('trial-fixed-again','trial-report-blocks');
await home();
await check('trial-follow-draft');
await click('trial-fixed-again');
console.log('reopened',await get('trial-report-send').innerText());
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
EOF
````

Exit 0

````text
(no output)
````

### Run 40

````sh
ls -ld node_modules
````

Exit 2

````text
ls: cannot access 'node_modules': No such file or directory
````

### Run 41

````sh
rg -n 'trial|NGO' design/ui-ux-instructions.md | tail -2
````

Exit 0

````text
395:- Keep NGO screens (Batches 2–3) noticeably calmer and more guided than volunteer (Batch 4)
418:Make a non-technical NGO feel **safe, informed, and in control** while spending money on AI it
````

### Run 42

````sh
sed -n '290,295p' design/canvas/ngo-trial/project/Main.dc.html
````

Exit 0

````text
        const rest = st.reports.map((x) => f.about && x.id === f.about.id ? Object.assign({}, x, { status: 'again' }) : x);
        if (f.blocks) {
          this.setState({ page: 'home', [slot]: null, reports: [r].concat(rest), stage: 'building', backNote: r.text, backAt: 'just now', backPart: r.part, worked: '', flash: 'Sent. Your app went back to Priya to fix.' });
        } else {
          this.setState({ page: 'home', [slot]: null, reports: [r].concat(rest), flash: 'Sent to Priya. You see her answer under Your reports.' });
        }
````

### Run 43

````sh
ln -s /home/user/ai4good/node_modules node_modules
````

Exit 0

````text
(no output)
````

### Run 44

````sh
node .review636/verify.cjs
````

Exit 0

````text
TrialReports
trial-back-note 1 [ 'Your note: “second report”' ]
trial-stage-line 0 []
Send the app back to Priya
trial-back-note 1 [ 'Your note: “first draft”' ]
[
  'Shift sign-up formJust nowfirst draftSent to Priya · not looked at yet',
  'Shift sign-up formJust nowsecond reportSent to Priya · not looked at yet',
  'Who is comingToday 10:05The list shows last week’s names.Sent to Priya · not looked at yet',
  'Reminder emailsYesterday 16:30The reminder came at 3 in the morning.Priya is fixing it',
  'Shift sign-up formMon 09:12I could not pick Saturday.Fixed, but you said it still does not work · see your newer report',
  'Something elseMon 09:15Can the app be in Spanish too?Priya did not change the appPriya: “This is a new wish, not a fault. I added it to the list of ideas for after the trial.”'
]
TrialReports
trial-report-status 5 [
  'Sent to Priya · not looked at yet',
  'Sent to Priya · not looked at yet',
  'Priya is fixing it',
  'Fixed · check it when Priya sends the app back',
  'Priya did not change the app'
]
Parts built
4 of 6

You sent the app back to Priya: “All parts unusable”

Shift sign-up form · built · fixed, try it again
Reminder emails · built · Priya is fixing a problem
Who is coming · built · you reported a problem
Google sign-in · built
Shift roles · being built
Hours export · being built
Main
focus nav-backdrop
nav 1 [ 'Questions and updatesYour app so far' ]
TrialReports
trial-follow-draft 0 []
reopened Send the app back to Priya
````

### Run 45

````sh
rg -in 'ngo trial' design/ui-ux-instructions.md design/astra/screens.json
````

Exit 0

````text
design/astra/screens.json:176:      "title": "NGO trial",
design/ui-ux-instructions.md:367:| 30 | **NGO trial** (private: the NGO on a phone; d128, d129) | Canvas: `design/canvas/ngo-trial/`. Part of the NGO's coordinator home while the build stage is NGO trial: "Try your app", the parts built and not yet built, "This doesn't work" (a report naming one part or something else, what happened, and whether the team can keep trying; "can't keep trying" sends the app back to building with the report as its note) and "This works for us" (recorded with its time, lists the reports still open, moves no stage). The NGO's reports with their state; a fixed report offers "Try your app", "It works now" (with Undo) and "Still not working". "Your app so far" shows the four build stages and the parts built. | Building; NGO trial; sent back; said it works; report sent, being fixed, fixed, still not working, works now, not changed | 026, 005.5 |
````

### Run 46

````sh
rg -n 'Escape|tap outside|menu' .taskmaster/docs/acceptance/at-req-026.md | cut -c1-150
````

Exit 0

````text
66:- **AT-026.34 (P0)** — Given the Threads pane (`switch-threads`, `threads-pane`), When it opens, Then threads are grouped by state (ready for rev
72:- **AT-026.40 (P0)** — Given the NGO on a phone, When the project opens, Then the home page shows how many questions wait on the NGO on the menu
````

### Run 47

````sh
bun run at:verify 026 --tier loop --expect
````

Exit 4

````text
$ bun tests/at/harness/runner.ts "026" --tier loop --expect
failed to load config from /home/user/ai4good/.claude/worktrees/item-636-adv-codex/tests/at/vitest.config.ts

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Startup Error [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯⎯[39m
35913 | 			if (e$1.code === "EACCES") nodeModulesDir = void 0;
35914 | 			else throw e$1;
35915 | 		}
35916 | 		const hash$1 = `timestamp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
35917 | 		const tempFileName = nodeModulesDir ? path.resolve(nodeModulesDir, `.vite-temp/${path.basename(fileName)}.${hash$1}.mjs`) : `${fileName}.${hash$1}.mjs`;
35918 | 		await fsp.writeFile(tempFileName, bundledCode);
                    ^
EROFS: read-only file system, open '/home/user/ai4good/.claude/worktrees/item-636-adv-codex/node_modules/.vite-temp/vitest.config.ts.timestamp-1798720562878-6c7a99c4c4d63.mjs'
    path: "/home/user/ai4good/.claude/worktrees/item-636-adv-codex/node_modules/.vite-temp/vitest.config.ts.timestamp-1798720562878-6c7a99c4c4d63.mjs",
 syscall: "open",
   errno: -30,
    code: "EROFS"

      at async loadConfigFromBundledFile (/home/user/ai4good/node_modules/vite/dist/node/chunks/config.js:35918:13)
      at async bundleAndLoadConfigFile (/home/user/ai4good/node_modules/vite/dist/node/chunks/config.js:35808:23)
      at async loadConfigFromFile (/home/user/ai4good/node_modules/vite/dist/node/chunks/config.js:35775:156)
      at async resolveConfig (/home/user/ai4good/node_modules/vite/dist/node/chunks/config.js:35424:28)
      at async _createServer (/home/user/ai4good/node_modules/vite/dist/node/chunks/config.js:25365:73)
      at async createViteServer (/home/user/ai4good/node_modules/vitest/dist/chunks/cli-api.BK8pd4xc.js:8835:23)
      at async createVitest (/home/user/ai4good/node_modules/vitest/dist/chunks/cli-api.BK8pd4xc.js:14221:24)
      at async prepareVitest (/home/user/ai4good/node_modules/vitest/dist/chunks/cli-api.BK8pd4xc.js:14588:20)
      at async startVitest (/home/user/ai4good/node_modules/vitest/dist/chunks/cli-api.BK8pd4xc.js:14531:20)
      at async start (/home/user/ai4good/node_modules/vitest/dist/chunks/cac.DdICfEr1.js:2340:21)




at:verify req-026 — vitest produced no report (exit 1)
error: script "at:verify" exited with code 4
````

### Run 48

````sh
sed -n '72,74p' .taskmaster/docs/acceptance/at-req-026.md
````

Exit 0

````text
- **AT-026.40 (P0)** — Given the NGO on a phone, When the project opens, Then the home page shows how many questions wait on the NGO on the menu button (`menu`, `menu-badge`) and on the page, each question with who asked, since when, what it holds up and the volunteer's suggestion (`ngo-question`, `ngo-option`, `ngo-note`, `ngo-send`), any discussion the NGO was invited to (`ngo-invite`, `ngo-invite-open`), and "What changed this week" (`weekly-update`); "Ask the AI helper about this" (`ngo-open-chat`) opens the chat with the question as its topic, keeps an unsent message, and keeps the NGO's note on the answer; until the volunteer uses a sent answer, the NGO can change it (`ngo-change`) or go back to it (`ngo-keep`); opening it for a change does not count as an open question, and nothing changes for the volunteer until the NGO sends the new answer.
- **AT-026.41 (P0)** — Given the NGO's progress page (`ngo-progress`), When it opens, Then "Your app so far" shows one percentage against a fixed 100% (the requests the NGO made, split into parts and steps, changed only when the NGO adds or removes a request), the parts done, being built, waiting and not started adding up to the total, the answers owed by each side with the NGO's own count linking to its questions (`ngo-progress-questions`) only while one is open, and the steps done per week; each part says whose answer it waits on.
- **AT-026.42 (P0)** — Given the coordinator's chat, When a participant asks a question the coordinator can answer from the project's state (what happened while they were away, what waits on them, credits left and what used them, how far along the project is, when a part will be ready, what a technical word means), Then it answers from that state in plain words and agrees with the boards, the thread pages and the progress page; it opens the thread and asks for the confirm press before it stops a thread or merges, never treats a refusal as an approval, never treats a question or an approval typed in a review thread as a change request, and says that it did nothing when it did not act, or that it does not know when it has no answer; When a typed message is not a plain command and the coordinator reads it as new work, a pause, or a change to a thread's work, Then it shows what it read (`typed-check`) and acts only after the volunteer confirms (`typed-check-yes`); a message in a thread never adds a paid service; When what it read no longer applies (the thread or the push is already paused), Then that check goes away; When a message names a later time, a condition or a spending limit, or is only a thought, Then nothing changes and the coordinator says so; When one message holds two instructions, Then nothing changes; When a message in a thread is about the push, the boards or Memory, Then the thread changes nothing and points to Project chat.
````

### Run 49

````sh
rg -n 'trial|ngo-progress' tests/at/suites/req-026/s-screens.test.ts | tail -9
````

Exit 0

````text
18:const TRIAL = 'The NGO trial screens have not been built.';
20:atTest('AT-026.43', 'the NGO trial card and the building card', async () => { throw new AtPending('AT-026.43', 'sut-missing', TRIAL); });
````

### Run 50

````sh
test -w /home/user/scratch/interrogate
````

Exit 1

````text
(no output)
````

### Run 51

````sh
unlink node_modules
````

Exit 0

````text
(no output)
````

### Run 52

````sh
cat tests/at/vitest.config.ts | head -24
````

Exit 0

````text
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'npm:@anthropic-ai/sdk@0.115.0': '@anthropic-ai/sdk',
      'npm:ai@7.0.102': 'ai',
      'npm:@ai-sdk/openai@4.0.67': '@ai-sdk/openai',
    },
  },
  test: {
    include: ['suites/**/*.test.ts', 'harness/**/*.selftest.ts'],
    globalSetup: ['harness/github-fixture.ts'],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: process.env.AT_TIER !== 'integration',
  },
});
````

### Run 53

````sh
git diff origin/main...HEAD -- design/astra/screens.json
````

Exit 0

````text
diff --git a/design/astra/screens.json b/design/astra/screens.json
index bb4dd4b5..aa8bc212 100644
--- a/design/astra/screens.json
+++ b/design/astra/screens.json
@@ -170,6 +170,15 @@
       "audience": "ngo, volunteer",
       "status": "ready-for-founder-review",
       "reviewDocument": "design/canvas/coordinator/review.md"
+    },
+    {
+      "id": "ngo-trial",
+      "title": "NGO trial",
+      "canvas": "https://claude.ai/artifact/JpQcu6FQEJHnBFGPLScPyq",
+      "canvasCopy": "design/canvas/ngo-trial/project/",
+      "audience": "ngo",
+      "status": "design-complete",
+      "reviewDocument": "design/canvas/ngo-trial/review.md"
     }
   ]
 }
````

### Run 54

````sh
rg -n 'NGO trial|progress' loop/decomp/req-026.md | tail -4
````

Exit 0

````text
52:  - L1 Screen design: the project chat as home with the catch-up and Tonight, the push pill, Threads, the thread page, Questions, Memory and credits for the volunteer on desktop and phone, and the NGO home, chat, discussion and progress on phone [d124] · blocked-by: —
54:  - L3 Screen wiring: connect the chat, the push, threads, questions, memory rules and credits to edge functions, and the NGO's questions and progress to the PM tree · verify: AT-026.31,32,33,34,35,36,37,38,39,40,41,42 [d124] · blocked-by: L2, D4.L4
56:### D8 — NGO trial [ui-screen: ngo-trial]
58:  - L1 Screen design: the NGO's trial card, the report and send-back form, "This works for us", the NGO's reports and their states, and the build stages on the progress page, on phone [d129] · blocked-by: —
````

### Run 55

````sh
python3 - <<'PY'
from pathlib import Path
target=Path('node_modules')
target.mkdir()
for dep in Path('/home/user/ai4good/node_modules').iterdir():
    if not dep.name.startswith('.'):
        (target/dep.name).symlink_to(dep)
PY
````

Exit 0

````text
(no output)
````

### Run 56

````sh
rg -n 'progress|stage|NGO trial' design/canvas/ngo-trial/review.md | tail -5
````

Exit 0

````text
38:| 6 | "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage. | Whether the NGO's OK is needed before online is an open founder decision; the button must not answer it. | Brief; rounds 2 and 5 (Codex). | Boards, AT-026.45. PRD. |
40:| 8 | "Your app so far" shows the four build stages and each part's state from its open report. | Round 2 found the progress page contradicting the reports. | round-2-codex-ngo defect 2. | Boards, AT-026.47. |
41:| 9 | Both Undo buttons last for the trial, not until the NGO leaves the page. | Gemini found that a visit to the progress page took Undo away; Codex asked how long Undo lasts. | round-5-agy-ngo defects 3 and 4; round-5-codex-ngo. | Boards, AT-026.45, AT-026.46. |
43:| 11 | The stage line "With you to try · not online yet" and a link to "Your app so far" sit in the trial card. | Codex looked for the stage in the menu in rounds 1 and 2. | round-1, round-2 codex hints. | Boards, AT-026.43. |
49:| 15 | During `building`, a fixed report says it can be checked when the app comes back; before the first trial, the progress page says that Priya checks the built parts first. | Rounds 5 (Codex and Gemini). | round-5 hints. | Boards, AT-026.46, AT-026.47. |
````

### Run 57

````sh
bun run at:verify 026 --tier loop --expect
````

Exit 0

````text
$ bun tests/at/harness/runner.ts "026" --tier loop --expect
JSON report written to /tmp/at-verify-EzKLNE/vitest-report.json

at:verify req-026 --tier loop
  AT-026.01    red      AtPending: AT-026.01 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.02    red      AtPending: AT-026.02 PENDING [sut-missing] — The NGO status panel and the project assistant have not landed.
  AT-026.23    red      AtPending: AT-026.23 PENDING [sut-missing] — The NGO status panel and the project assistant have not landed.
  AT-026.24    red      AtPending: AT-026.24 PENDING [sut-missing] — The volunteer pull and its Skill route have not landed.
  AT-026.03    red      AtPending: AT-026.03 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.04    red      AtPending: AT-026.04 PENDING [sut-missing] — The NGO status panel and the project assistant have not landed.
  AT-026.05    red      AtPending: AT-026.05 PENDING [sut-missing] — The comment relay to Linear has not landed.
  AT-026.06    red      AtPending: AT-026.06 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.07    red      AtPending: AT-026.07 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.08    red      AtPending: AT-026.08 PENDING [sut-missing] — The plan job that writes the dev tree has not landed.
  AT-026.09    red      AtPending: AT-026.09 PENDING [sut-missing] — The plan job that writes the dev tree has not landed.
  AT-026.27    red      AtPending: AT-026.27 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.28    red      AtPending: AT-026.28 PENDING [sut-missing] — The NGO status panel and the project assistant have not landed.
  AT-026.26    red      AtPending: AT-026.26 PENDING [sut-missing] — The plan job that writes the dev tree has not landed.
  AT-026.10    red      AtPending: AT-026.10 PENDING [sut-missing] — The volunteer pull and its Skill route have not landed.
  AT-026.11    red      AtPending: AT-026.11 PENDING [sut-missing] — The volunteer pull and its Skill route have not landed.
  AT-026.12    red      AtPending: AT-026.12 PENDING [sut-missing] — The coordinator runs on the database and the edge functions, which the loop tier does not have.
  AT-026.29    red      AtPending: AT-026.29 PENDING [sut-missing] — The coordinator runs on the database and the edge functions, which the loop tier does not have.
  AT-026.30    red      AtPending: AT-026.30 PENDING [sut-missing] — The coordinator runs on the database and the edge functions, which the loop tier does not have.
  AT-026.13    red      AtPending: AT-026.13 PENDING [sut-missing] — The volunteer pull and its Skill route have not landed.
  AT-026.25    red      AtPending: AT-026.25 PENDING [sut-missing] — The volunteer pull and its Skill route have not landed.
  AT-026.14    red      AtPending: AT-026.14 PENDING [sut-missing] — Branch activity reads have not landed.
  AT-026.15    red      AtPending: AT-026.15 PENDING [sut-missing] — Agentic loops have not landed.
  AT-026.16    red      AtPending: AT-026.16 PENDING [sut-missing] — Detect-and-revert on the PM tree has not landed.
  AT-026.17    red      AtPending: AT-026.17 PENDING [sut-missing] — Detect-and-revert on the PM tree has not landed.
  AT-026.18    red      AtPending: AT-026.18 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.19    red      AtPending: AT-026.19 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.20    red      AtPending: AT-026.20 PENDING [sut-missing] — The completion lifecycle is parked with the lifecycle engine.
  AT-026.21    red      AtPending: AT-026.21 PENDING [sut-missing] — The abandonment lifecycle is parked with the lifecycle engine.
  AT-026.22    red      AtPending: AT-026.22 PENDING [sut-missing] — No project has a Linear workspace yet.
  AT-026.31    red      AtPending: AT-026.31 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.32    red      AtPending: AT-026.32 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.33    red      AtPending: AT-026.33 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.34    red      AtPending: AT-026.34 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.35    red      AtPending: AT-026.35 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.36    red      AtPending: AT-026.36 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.37    red      AtPending: AT-026.37 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.38    red      AtPending: AT-026.38 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.39    red      AtPending: AT-026.39 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.40    red      AtPending: AT-026.40 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.41    red      AtPending: AT-026.41 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.42    red      AtPending: AT-026.42 PENDING [sut-missing] — The coordinator screens have not been built.
  AT-026.43    red      AtPending: AT-026.43 PENDING [sut-missing] — The NGO trial screens have not been built.
  AT-026.44    red      AtPending: AT-026.44 PENDING [sut-missing] — The NGO trial screens have not been built.
  AT-026.45    red      AtPending: AT-026.45 PENDING [sut-missing] — The NGO trial screens have not been built.
  AT-026.46    red      AtPending: AT-026.46 PENDING [sut-missing] — The NGO trial screens have not been built.
  AT-026.47    red      AtPending: AT-026.47 PENDING [sut-missing] — The NGO trial screens have not been built.
  47 P0: 0 green, 47 red, 0 missing
  EXPECTED: the run matches /home/user/ai4good/.claude/worktrees/item-636-adv-codex/tests/at/expected/req-026.json exactly (0 declared green, 47 declared red)
````

### Run 58

````sh
git status --short
````

Exit 0

````text
?? .review636/
````

### Run 59

````sh
rg -n 'trial-|ngo-progress|ngo-question|weekly-update' design/canvas/ngo-trial/project/Main.dc.html -o --no-line-number | sort | uniq -c
````

Exit 0

````text
      1 ngo-progress
     56 trial-
````

### Run 60

````sh
python3 - <<'PY'
from pathlib import Path
mods=Path('node_modules')
for dep in mods.iterdir():
    if dep.is_symlink() and dep.readlink().parent == Path('/home/user/ai4good/node_modules'):
        dep.unlink()
mods.rename('.review636/vite-cache')
PY
````

Exit 0

````text
(no output)
````

### Run 61

````sh
rg -n 'trial|NGO' design/canvas/ngo-trial/project/Main.dc.html | rg 'report-send|stage-line|continueNew|isTrial|trial-fixed-again' | cut -c1-100
````

Exit 0

````text
48:<sc-if value="{{ hasNewDraft }}" hint-placeholder-val="{{ false }}"><div data-testid="trial-draft
54:<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap"><p data-testid="trial-
102:<sc-if value="{{ r.isFixed }}" hint-placeholder-val="{{ false }}"><div style="display: flex; gap
134:<div style="display: flex; gap: 8px; flex-wrap: wrap"><button type="submit" class="btn pri" data
194:    const isTrial = st.stage === 'ngo_trial';
````

### Run 62

````sh
sed -n '106p' loop/out/pure-s3-req-001-006.md
````

Exit 0

````text
- **Build stages.** From the PRD's close until completion, an `in_progress` project also has a build stage that says where the NGO's app is: `building`, `ngo_trial`, `online`, `complete`. A build stage is not a lifecycle state, and `complete` is reached in the same step as `completed`. One closed table lists the moves and who may make each: the system starts `building` when the PRD closes; the assigned volunteer or a platform admin moves `building` → `ngo_trial`; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `building` with a note about the problem; the NGO admin, the assigned volunteer or a platform admin moves `ngo_trial` → `online`; only the completion check moves `online` → `complete`. Every other move is refused, for people and for workers alike, and each move leaves an append-only record of actor, time, from and to. Whether the NGO must agree before `online`, and who merges a change, are not decided; the stages do not depend on either.
````
