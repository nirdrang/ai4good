# NGO trial screen review

I reproduced three issues in Chromium with touch enabled at 390 × 844. Coordinates below are vertical CSS pixels from the top of the viewport. Each command number links to the full command and output below. I used the sample app and its in-memory state. I skipped the full acceptance suite as requested.

## 1. Undo restores a draft into a discard question

[Run 42](#command-42) and [run 40](#command-40). In the reports sample, type a follow-up, visit progress, return home, press Discard on the strip, then mark the fix as working while the question is open. Undo that answer.

Actual output from run 40

```text
draft after Undo Throw away what you wrote?
Yes, discard
Keep it Continue buttons 0
text still recoverable The form is still broken
```

Expected under the draft and fix requirements (AT-026.44 and AT-026.46) after Undo is one Continue button and one Discard button on the restored draft. Discard should open the question. The user can recover the text by choosing Keep it. The old question survives because DraftStrips in src/components/ngo-trial/TrialHome.tsx remembers which strip was asking even after Reports.tsx removes the draft.

## 2. The Undo message hides the fix and the coordinator question heading

[Run 42](#command-42). Mark the fix as working, undo it, then tap the link to the waiting fix. Visit progress and tap the questions owed link. The browser hit test at the center height of each text line identifies what covers it.

```text
link target [
  [ 'Shift sign-up form\nMon 09:12', 77, 97, 'trial-flash' ],
  [ 'I could not pick Saturday.', 103, 123, 'trial-flash' ]
] message [ 60, 118 ]
question target [ 'Questions from Priya · 1', 79, 103, 'trial-flash' ] message [ 60, 118 ]
no trial [ 'Questions from Priya · 1', 79, 103, undefined ] messages 0
```

Expected under the fix link requirement (AT-026.46) and question navigation is a visible part, original report and question heading at each destination. The hit tests should reach the destination content. The status message spans y=60–118, covering the whole part heading and most of the problem text. It also covers the questions heading after the page change. The control run without a trial shows the question heading at the same height with zero messages. Flash in TrialHome.tsx stays fixed over both scroll targets until dismissed.

## 3. Sending the app back can leave the building card above the screen

[Run 43](#command-43) and [run 41](#command-41). From the reports sample, open a new problem, pick the first part, type the note, choose the blocking option and send. The success message appears but the NGO lands among the reports. Closing the message leaves the note above the viewport.

```text
confirmation Sent. Your app went back to Priya to fix. y [ 60, 110 ]
card [ -132, 94 ] note [ -11, 25 ] progress [ 33, 77 ]
progress hit [ 'trial-building-progress', 'trial-flash' ]
current report [ 144, 243 ] Shift sign-up form
Just now

I can't choose Friday

Sent to Priya · not looked at yet
top visible status [
  'Sent to Priya · not looked at yet',
  'Sent to Priya · not looked at yet',
  'Priya is fixing it',
  'Fixed · check it when Priya sends the app back',
  'Priya did not change the app'
]
after closing [ -132, 94 ] [ -11, 25 ]
after still not working [ -57, 42 ] Shift sign-up form
Just now

Saturday still missing

Sent to Priya · not looked at yet [ 60, 118 ]
after closing [ -57, 42 ]
```

Expected under the send-back requirement (AT-026.44) is the building heading and note visible when home returns, with the progress action clear of the message. The note should fit between the header and the bottom of the phone. In run 41, the empty trial sample places the note at y=229–265. With existing reports the note ends at y=25, behind the header. The same retained scroll position puts the newly sent follow-up entirely above the visible content. ReportForm.tsx closes the form after sending without positioning the replacement content.

## Command log

The browser commands use the development server in command 11. Run 40 includes a timeout from reopening the same URL after sending back. I repeated the checks with a blank page between samples in runs 41–43. The timeout is excluded from the findings. The first browser run also checked a long note. The inspection commands and their output are included for completeness. For the read-only inspections I collected the output again with the same commands for this appendix. The server entry records startup. The report write and its own verification are excluded.

### Command 11

```bash
bun run design:astra -- --port 4597
```

```text
$ vite --config design/astra/vite.config.ts --configLoader native --port "4597"
5:17:19 PM [vite] (client) Re-optimizing dependencies because vite config has changed

  VITE v7.3.2  ready in 335 ms

  ➜  Local:   http://127.0.0.1:4597/
error: script "design:astra" exited with code 143 (after command 46 stopped Vite)
```

### Command 42

```bash
node --input-type=module <<'JS'
import { chromium } from 'playwright-core'
const b=await chromium.launch({args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(3000)
const open=async (s='reports')=>{await p.goto('about:blank');await p.goto('http://127.0.0.1:4597/?coordinator=ngo'+(s?'&trial='+s:'')+'#coordinator');await p.waitForTimeout(450)}
const t=x=>p.getByTestId('trial-'+x)
const tap=async x=>{await t(x).first().tap();await p.waitForTimeout(150)}
const pos=async x=>t(x).first().evaluate(e=>[Math.round(e.getBoundingClientRect().y),Math.round(e.getBoundingClientRect().bottom)])
const nav=async k=>{await p.getByTestId('menu').tap();await p.getByTestId('nav-'+k).tap();await p.waitForTimeout(250)}
const leave=async()=>{await nav("pm");await nav("ngohome")}
await open()
await tap("fixed-again")
await t("report-text").fill("Saturday still missing")
await leave()
await tap("follow-discard")
await tap("fixed-ok")
await tap("fixed-undo")
console.log("restored strip",await t("follow-draft").innerText())
await tap("discard-no")
await tap("follow-continue")
console.log("restored text",await t("report-text").inputValue())
await tap("report-cancel")
await tap("discard-yes")
await p.waitForTimeout(350)
console.log("discard target",await pos("report"),"flash",await t("flash").count())
await open()
await tap("fixed-ok")
await tap("fixed-undo")
await tap("fix-ready")
await p.waitForTimeout(500)
const hit=e=>{const r=e.getBoundingClientRect();return [e.innerText.slice(0,34),Math.round(r.top),Math.round(r.bottom),document.elementFromPoint(r.x+16,r.y+r.height/2)?.closest("[data-testid]")?.dataset.testid]}
console.log("link target",await t("report").first().locator(':scope > *').evaluateAll((es,h)=>es.slice(0,2).map(eval(h)),hit.toString()),"message",await pos("flash"))
await tap("see-progress")
await p.getByTestId("ngo-progress-questions").tap()
await p.waitForTimeout(500)
console.log("question target",await p.getByText(/Questions from Priya/).first().evaluate(hit),"message",await pos("flash"))
await open("")
await nav("pm")
await p.getByTestId("ngo-progress-questions").tap()
await p.waitForTimeout(500)
console.log("no trial",await p.getByText(/Questions from Priya/).first().evaluate(hit),"messages",await t("flash").count())
await b.close()
JS
```

```text
restored strip Throw away what you wrote?
Yes, discard
Keep it
restored text Saturday still missing
discard target [ 64, 317 ] flash 0
link target [
  [ 'Shift sign-up form\nMon 09:12', 77, 97, 'trial-flash' ],
  [ 'I could not pick Saturday.', 103, 123, 'trial-flash' ]
] message [ 60, 118 ]
question target [ 'Questions from Priya · 1', 79, 103, 'trial-flash' ] message [ 60, 118 ]
no trial [ 'Questions from Priya · 1', 79, 103, undefined ] messages 0
```

### Command 43

```bash
node --input-type=module <<'JS'
import { chromium } from 'playwright-core'
const b=await chromium.launch({args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(3000)
const open=async (s='reports')=>{await p.goto('about:blank');await p.goto('http://127.0.0.1:4597/?coordinator=ngo'+(s?'&trial='+s:'')+'#coordinator');await p.waitForTimeout(450)}
const t=x=>p.getByTestId('trial-'+x)
const tap=async x=>{await t(x).first().tap();await p.waitForTimeout(150)}
const pos=async x=>t(x).first().evaluate(e=>[Math.round(e.getBoundingClientRect().y),Math.round(e.getBoundingClientRect().bottom)])
const nav=async k=>{await p.getByTestId('menu').tap();await p.getByTestId('nav-'+k).tap();await p.waitForTimeout(250)}
const leave=async()=>{await nav("pm");await nav("ngohome")}
await open()
await tap("report-open")
await t("report-part").first().tap()
await t("report-text").fill("I can't choose Friday")
await tap("report-blocks")
await tap("report-send")
await p.waitForTimeout(550)
console.log("confirmation",await t("flash").innerText(),"y",await pos("flash"))
console.log("card",await pos("building-card"),"note",await pos("back-note"),"progress",await pos("building-progress"))
console.log("progress hit",await t("building-progress").evaluate(e=>{const r=e.getBoundingClientRect();return [[0.5,0.5],[0.5,0.8]].map(([a,b])=>document.elementFromPoint(r.x+r.width*a,r.y+r.height*b)?.closest("[data-testid]")?.dataset.testid)}))
console.log("current report",await pos("report"),await t("report").first().innerText())
console.log("top visible status",await t("report-status").evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().top>=118).map(e=>e.innerText)))
await tap("flash-close")
console.log("after closing",await pos("building-card"),await pos("back-note"))
await open()
await tap("fixed-again")
await t("report-text").fill("Saturday still missing")
await tap("report-send")
await p.waitForTimeout(550)
console.log("after still not working",await pos("report"),await t("report").first().innerText(),await pos("flash"))
await tap("flash-close")
console.log("after closing",await pos("report"))
await b.close()
JS
```

```text
confirmation Sent. Your app went back to Priya to fix. y [ 60, 110 ]
card [ -132, 94 ] note [ -11, 25 ] progress [ 33, 77 ]
progress hit [ 'trial-building-progress', 'trial-flash' ]
current report [ 144, 243 ] Shift sign-up form
Just now

I can't choose Friday

Sent to Priya · not looked at yet
top visible status [
  'Sent to Priya · not looked at yet',
  'Sent to Priya · not looked at yet',
  'Priya is fixing it',
  'Fixed · check it when Priya sends the app back',
  'Priya did not change the app'
]
after closing [ -132, 94 ] [ -11, 25 ]
after still not working [ -57, 42 ] Shift sign-up form
Just now

Saturday still missing

Sent to Priya · not looked at yet [ 60, 118 ]
after closing [ -57, 42 ]
```

### Command 41

```bash
node --input-type=module <<'JS'
import { chromium } from 'playwright-core'
const b=await chromium.launch({args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(3000)
const open=async (s='reports')=>{await p.goto('about:blank');await p.goto('http://127.0.0.1:4597/?coordinator=ngo'+(s?'&trial='+s:'')+'#coordinator');await p.waitForTimeout(450)}
const t=x=>p.getByTestId('trial-'+x)
const tap=async x=>{await t(x).first().tap();await p.waitForTimeout(150)}
const pos=async x=>t(x).first().evaluate(e=>[Math.round(e.getBoundingClientRect().y),Math.round(e.getBoundingClientRect().bottom)])
const nav=async k=>{await p.getByTestId('menu').tap();await p.getByTestId('nav-'+k).tap();await p.waitForTimeout(250)}
const leave=async()=>{await nav("pm");await nav("ngohome")}
for (const s of ["reports","trial"]){
 await open(s)
 await tap("works-open")
 await tap("works-confirm")
 await p.waitForTimeout(400)
 console.log(s,"works",await pos("works-done"),await pos("works-undo"),await pos("flash"))
}
for(const s of ["reports","trial"]){
 await open(s)
 await tap("report-open")
 await t("report-part").first().tap()
 await t("report-text").fill("I can't choose Friday")
 await tap("report-blocks")
 await tap("report-send")
 await p.waitForTimeout(400)
 console.log(s,"sent back, home",await pos("building-card"),await pos("back-note"),await pos("building-progress"),"progress hit",await t("building-progress").evaluate(e=>{let r=e.getBoundingClientRect();return document.elementFromPoint(r.x+55,r.y+22)?.closest("[data-testid]")?.dataset.testid}),"visible reports",await t("report").evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().y>120).map(e=>e.innerText.slice(0,35))))
}
await open()
await tap("fixed-again")
await t("report-text").fill("I can't choose Friday")
await tap("report-send")
await p.waitForTimeout(500)
console.log("followup",await pos("report"),await t("report").first().innerText(),await pos("flash"))
await b.close()
JS
```

```text
reports works [ 491, 531 ] [ 489, 533 ] [ 60, 118 ]
trial works [ 508, 548 ] [ 506, 550 ] [ 60, 118 ]
reports sent back, home [ -132, 94 ] [ -11, 25 ] [ 33, 77 ] progress hit trial-building-progress visible reports [
  "Shift sign-up form\nJust now\n\nI can'",
  'Who is coming\nToday 10:05\n\nThe list',
  'Reminder emails\nYesterday 16:30\n\nTh',
  'Shift sign-up form\nMon 09:12\n\nI cou',
  'Something else\nMon 09:15\n\nCan the a'
]
trial sent back, home [ 108, 334 ] [ 229, 265 ] [ 273, 317 ] progress hit trial-building-progress visible reports [ "Shift sign-up form\nJust now\n\nI can'" ]
followup [ -57, 42 ] Shift sign-up form
Just now

I can't choose Friday

Sent to Priya · not looked at yet [ 60, 118 ]
```

### Command 40

```bash
node --input-type=module <<'JS'
import { chromium } from 'playwright-core'
const b=await chromium.launch({args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(3000)
const open=async (s='reports')=>{await p.goto('http://127.0.0.1:4597/?coordinator=ngo'+(s?'&trial='+s:'')+'#coordinator');await p.waitForTimeout(450)}
const t=x=>p.getByTestId('trial-'+x)
const tap=async x=>{await t(x).first().tap();await p.waitForTimeout(150)}
const pos=async x=>t(x).first().evaluate(e=>[Math.round(e.getBoundingClientRect().y),Math.round(e.getBoundingClientRect().bottom)])
const nav=async k=>{await p.getByTestId('menu').tap();await p.getByTestId('nav-'+k).tap();await p.waitForTimeout(250)}
const leave=async()=>{await nav("pm");await nav("ngohome")}
await open("reports")
await tap("fixed-again")
await t("report-text").fill("The form is still broken")
await leave()
await tap("follow-discard")
await tap("fixed-ok")
await tap("fixed-undo")
console.log("draft after Undo",await t("follow-draft").innerText(), "Continue buttons",await t("follow-continue").count())
await tap("discard-no")
await tap("follow-continue")
console.log("text still recoverable",await t("report-text").inputValue())
await open("reports")
await tap("report-open")
await t("report-part").first().tap()
await t("report-text").fill("I can't choose Friday")
await tap("report-blocks")
await tap("report-send")
await p.waitForTimeout(400)
console.log("sent back, home",await pos("building-card"),await pos("back-note"),await pos("building-progress"),"first visible report",await t("report").evaluateAll(es=>es.find(e=>e.getBoundingClientRect().y>120)?.innerText))
await open("reports")
await tap("works-open")
await tap("works-confirm")
await p.waitForTimeout(400)
console.log("works",await pos("works-done"),await pos("works-undo"),await pos("flash"))
await open("trial")
await tap("works-open")
await tap("works-confirm")
await p.waitForTimeout(400)
console.log("works",await pos("works-done"),await pos("works-undo"),await pos("flash"))
await b.close()
JS
```

```text
draft after Undo Throw away what you wrote?
Yes, discard
Keep it Continue buttons 0
text still recoverable The form is still broken
sent back, home [ -132, 94 ] [ -11, 25 ] [ 33, 77 ] first visible report Shift sign-up form
Just now

I can't choose Friday

Sent to Priya · not looked at yet
node:internal/modules/run_main:123
    triggerUncaughtException(
    ^

locator.tap: Timeout 3000ms exceeded.
Call log:
[2m  - waiting for getByTestId('trial-works-open').first()[22m

    at tap (/home/user/ai4good/.claude/worktrees/item-637-adv-codex/[eval1]:7:40)
    at /home/user/ai4good/.claude/worktrees/item-637-adv-codex/[eval1]:31:7 {
  log: [ "  - waiting for getByTestId('trial-works-open').first()" ],
  name: 'TimeoutError'
}

Node.js v22.24.0
```

### Command 39

```bash
node --input-type=module <<'JS'
import { chromium } from 'playwright-core'
const b=await chromium.launch({args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(3000)
const open=async (s='reports')=>{await p.goto('http://127.0.0.1:4597/?coordinator=ngo'+(s?'&trial='+s:'')+'#coordinator');await p.waitForTimeout(450)}
const t=x=>p.getByTestId('trial-'+x)
const tap=async x=>{await t(x).first().tap();await p.waitForTimeout(150)}
const pos=async x=>t(x).first().evaluate(e=>[Math.round(e.getBoundingClientRect().y),Math.round(e.getBoundingClientRect().bottom)])
const nav=async k=>{await p.getByTestId('menu').tap();await p.getByTestId('nav-'+k).tap();await p.waitForTimeout(250)}
const leave=async()=>{await nav("pm");await nav("ngohome")}
for(const how of ["fixed-again","report-open","blocks"]){
 await open()
 await tap(how==="blocks"?"report-open":how)
 if(how!=="fixed-again")await t("report-part").first().tap()
 await t("report-text").fill("Saturday missing")
 if(how==="blocks")await tap("report-blocks")
 await tap("report-send")
 await p.waitForTimeout(450)
 console.log(how,await t("report").first().innerText(),await pos("report"),await pos("flash"))
 console.log("visible text",await p.locator('[data-testid^="trial-"]').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().y>=53&&e.getBoundingClientRect().y<550).map(e=>[e.dataset.testid,Math.round(e.getBoundingClientRect().y)])))
}
await tap("building-progress")
await p.getByTestId("ngo-progress-questions").tap()
await p.waitForTimeout(600)
console.log("heading",await p.getByText(/Questions from Priya/).first().evaluate(e=>{const r=e.getBoundingClientRect();return [r.y,r.bottom,document.elementFromPoint(r.x+12,r.y+12).closest("[data-testid]")?.dataset.testid]}))
await open()
await tap('fixed-ok')
await tap('fixed-undo')
await tap('fix-ready')
await p.waitForTimeout(500)
console.log("after jumping",await t('report').first().evaluate(e=>[...e.children].slice(0,3).map(c=>{const r=c.getBoundingClientRect();return [c.innerText,r.y,r.bottom,document.elementFromPoint(r.x+12,r.y+10).closest("[data-testid]")?.dataset.testid]})))
await b.close()
JS
```

```text
fixed-again Shift sign-up form
Just now

Saturday missing

Sent to Priya · not looked at yet [ -57, 42 ] [ 60, 118 ]
visible text [
  [ 'trial-flash', 60 ],
  [ 'trial-flash-close', 69 ],
  [ 'trial-report-status', 117 ],
  [ 'trial-report', 162 ],
  [ 'trial-report-status', 227 ],
  [ 'trial-report', 271 ],
  [ 'trial-report-status', 336 ],
  [ 'trial-report', 402 ],
  [ 'trial-report-status', 467 ]
]
report-open Shift sign-up form
Just now

Saturday missing

Sent to Priya · not looked at yet [ 13, 112 ] [ 60, 118 ]
visible text [
  [ 'trial-flash', 60 ],
  [ 'trial-flash-close', 69 ],
  [ 'trial-report-status', 78 ],
  [ 'trial-report', 122 ],
  [ 'trial-report-status', 187 ],
  [ 'trial-report', 232 ],
  [ 'trial-report-status', 297 ],
  [ 'trial-report', 341 ],
  [ 'trial-report-status', 406 ],
  [ 'trial-report', 451 ],
  [ 'trial-report-status', 516 ]
]
blocks Shift sign-up form
Just now

Saturday missing

Sent to Priya · not looked at yet [ -96, 3 ] [ 60, 110 ]
visible text [
  [ 'trial-flash', 60 ],
  [ 'trial-flash-close', 69 ],
  [ 'trial-report-status', 78 ],
  [ 'trial-report', 123 ],
  [ 'trial-report-status', 188 ],
  [ 'trial-report', 232 ],
  [ 'trial-report-status', 297 ],
  [ 'trial-report', 342 ],
  [ 'trial-report-status', 407 ],
  [ 'trial-report', 451 ],
  [ 'trial-report-status', 516 ]
]
heading [ 79.375, 103.375, 'trial-flash' ]
after jumping [
  [ 'Shift sign-up form\nMon 09:12', 76.875, 96.875, 'trial-flash' ],
  [ 'I could not pick Saturday.', 102.875, 122.875, 'trial-flash' ],
  [
    'Fixed · please try it again',
    128.875,
    150.3125,
    'trial-report-status'
  ]
]
```

### Command 38

```bash
node --input-type=module <<'JS'
import { chromium } from 'playwright-core'
const b=await chromium.launch({args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(3000)
const open=async (s='reports')=>{await p.goto('http://127.0.0.1:4597/?coordinator=ngo'+(s?'&trial='+s:'')+'#coordinator');await p.waitForTimeout(450)}
const t=x=>p.getByTestId('trial-'+x)
const tap=async x=>{await t(x).first().tap();await p.waitForTimeout(150)}
const pos=async x=>t(x).first().evaluate(e=>[Math.round(e.getBoundingClientRect().y),Math.round(e.getBoundingClientRect().bottom)])
const nav=async k=>{await p.getByTestId('menu').tap();await p.getByTestId('nav-'+k).tap();await p.waitForTimeout(250)}
const leave=async()=>{await nav("pm");await nav("ngohome")}
await open()
await tap("fixed-again")
await t("report-text").fill("first draft")
await leave()
await tap("follow-discard")
await tap("fixed-ok")
await tap("fixed-undo")
console.log("after undo",await t("follow-draft").innerText())
await tap("follow-continue").catch(()=>console.log("Continue missing"))
await open()
await tap("fixed-again")
await t("report-text").fill("Still broken")
await tap("report-send")
console.log("after followup",await pos("report"),await pos("stage-line"),await pos("flash"),await p.evaluate(()=>document.elementFromPoint(160,90).innerText.slice(0,100)))
await open("trial")
await tap("report-open")
await t("report-part").first().tap()
await t("report-text").fill("Saturday missing")
await tap("report-blocks")
await tap("report-send")
console.log("after sending back",await pos("building-card"),await pos("back-note"),await pos("flash"))
await tap("building-progress")
await p.getByTestId("ngo-progress-questions").tap()
await p.waitForTimeout(350)
console.log("ask",await p.getByText(/Questions from Priya/).first().boundingBox(),await pos("flash"))
await open("")
console.log("no trial",await p.locator('[data-testid^=trial-]').count())
await p.getByTestId("menu").tap()
await p.getByTestId("nav-pm").tap()
await p.getByTestId("ngo-progress-questions").tap()
await p.waitForTimeout(350)
console.log("no trial ask",await p.getByText(/Questions from Priya/).first().boundingBox())
await b.close()
JS
```

```text
after undo Throw away what you wrote?
Yes, discard
Keep it
Continue missing
after followup [ -57, 42 ] [ -460, -438 ] [ 60, 118 ] Sent to Priya. You see Priya’s answer under Your reports.
after sending back [ 108, 334 ] [ 229, 265 ] [ 60, 110 ]
ask { x: 29, y: 79.4375, width: 332, height: 24 } [ 60, 110 ]
no trial 0
no trial ask { x: 29, y: 79, width: 332, height: 24 }
```

### Command 28

```bash
node --input-type=module <<'JS'
import { chromium } from 'playwright-core'
const b=await chromium.launch({args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
p.setDefaultTimeout(3000)
const open=async (s='reports')=>{await p.goto('http://127.0.0.1:4597/?coordinator=ngo'+(s?'&trial='+s:'')+'#coordinator');await p.waitForTimeout(450)}
const t=x=>p.getByTestId('trial-'+x)
const tap=async x=>{await t(x).first().tap();await p.waitForTimeout(150)}
const pos=async x=>t(x).first().evaluate(e=>[Math.round(e.getBoundingClientRect().y),Math.round(e.getBoundingClientRect().bottom)])
await open()
console.log(await p.locator('button:visible').evaluateAll(es=>es.map(e=>[e.dataset.testid,e.innerText.slice(0,20)])))
await tap('fixed-ok')
console.log("flash",await pos("flash"),"status",await pos("report-status"))
await tap("fixed-undo")
await tap("fix-ready")
console.log("flash",await pos("flash"),"report",await pos("report"),"text",await t("report").first().evaluate(e=>[...e.children].map(c=>[c.innerText.slice(0,30),c.getBoundingClientRect().y])))
await open('trial')
await tap('report-open')
await t('report-part').first().tap()
await t('report-text').fill('a'.repeat(140))
await tap('report-blocks')
await tap('report-send')
console.log("width",await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]),"note",await t("back-note").boundingBox(),"progress",await t("building-progress").boundingBox())
await b.close()
JS
```

```text
[
  [ 'menu', '1' ],
  [ 'credits-chip', 'Credits' ],
  [ 'trial-see-progress', 'Your app so far' ],
  [ 'trial-fix-ready', '1 fix is ready to tr' ],
  [ 'trial-report-open', "This doesn't work" ],
  [ 'trial-works-open', 'This works for us' ],
  [ 'trial-fixed-ok', 'Shift sign-up form w' ],
  [ 'trial-fixed-again', 'Still not working' ],
  [ 'ngo-option', 'They pick a role whe' ],
  [ 'ngo-option', 'The coordinator assi' ],
  [ 'ngo-option', 'Both: they pick, and' ],
  [ 'ngo-option', 'Something else' ],
  [ 'ngo-open-chat', 'Ask the AI helper ab' ],
  [ 'ngo-send', 'Send answer to Priya' ],
  [ 'ngo-invite-open', 'Open the discussion' ],
  [ undefined, 'Your app so far: 40%' ]
]
flash [ 60, 118 ] status [ 347, 368 ]
flash [ 60, 118 ] report [ 64, 317 ] text [
  [ 'Shift sign-up form\nMon 09:12', 76.875 ],
  [ 'I could not pick Saturday.', 102.875 ],
  [ 'Fixed · please try it again', 128.875 ],
  [ 'Try your app\nShift sign-up for', 156.3125 ]
]
width [ 390, 390 ] note { x: 29, y: 229, width: 332, height: 116 } progress { x: 29, y: 353, width: 164.203125, height: 44 }
```

### Command 1

```bash
cat /root/.claude/plugins/cache/open-pstack/pstack/1.23.0/skills/poteto-mode/worker.md
```

```text
You are working for the operator. The operator is the person this whole run works for, not the agent that wrote your kickoff. These rules hold for every task even where your kickoff does not repeat them. Your kickoff overrides one only when it says so in so many words.

- If you start an agent, the first line of its kickoff is `Read <path>/worker.md before anything else.`, with `<path>` the absolute path of the folder that holds this file.
- The bar in your kickoff is the whole bar. Add no check, gate, sign-off or review round above it.
- With no bar stated, the change must be no worse than its base and pass its own tests.
- Hold or block only for a failing run at this head or a bug a user would hit. Report a problem the base already has in one line.
- Never call a tool that shows a person a question. Make any choice you can undo, then say what you chose and why. Stop only for a deploy, deleted data, a force-push to a shared branch, or a message to someone outside the run.
- Open every PR ready for review unless repository instructions require a draft until named evidence exists.
- PR title, unless repository instructions name another: `type(scope): subject`.
- PR body, unless repository instructions name another: 40 lines at most, with these `##` headings in this order, empty ones dropped: `Why`, `What changed`, `Scope`, `Tradeoffs`, `Blast Radius`, `Verification`.
- Put evidence logs, run histories and long tables in a file or a PR comment, and link to them from the body.
```

### Command 2

```bash
cat .claude/pstack-models.md
```

```text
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
```

### Command 3

```bash
git rev-parse HEAD
```

```text
1a8e492170e7493dd53faebd34655649797dfa48
```

### Command 4

```bash
git diff --stat 3ba8d525 1a8e492170e7493dd53faebd34655649797dfa48 -- src/components/ngo-trial design/astra/src/ngo-trial src/components/coordinator/pages/{NgoHome,NgoProgress}.tsx design/astra/src/coordinator/{CoordinatorShell.tsx,world.ts} tests/at/suites/req-026/{_trial.ts,t-trial.test.ts} .taskmaster/docs/acceptance/at-req-026.md
```

```text
 .taskmaster/docs/acceptance/at-req-026.md         |   2 +-
 design/astra/src/coordinator/CoordinatorShell.tsx |  11 +-
 design/astra/src/coordinator/world.ts             |  16 +-
 design/astra/src/ngo-trial/fixture-port.ts        |  21 ++
 design/astra/src/ngo-trial/sample.ts              |  84 +++++
 design/astra/src/ngo-trial/world.ts               |  59 +++
 src/components/coordinator/pages/NgoHome.tsx      |  18 +-
 src/components/coordinator/pages/NgoProgress.tsx  |   4 +-
 src/components/ngo-trial/ReportForm.tsx           | 237 ++++++++++++
 src/components/ngo-trial/Reports.tsx              | 147 ++++++++
 src/components/ngo-trial/TrialHome.tsx            | 366 ++++++++++++++++++
 src/components/ngo-trial/TrialProgress.tsx        |  75 ++++
 src/components/ngo-trial/draft.ts                 |  18 +
 src/components/ngo-trial/index.ts                 |   5 +
 src/components/ngo-trial/port.ts                  |  59 +++
 src/components/ngo-trial/scroll.ts                |   8 +
 src/components/ngo-trial/state.tsx                |  98 +++++
 src/components/ngo-trial/testids.ts               |  58 +++
 src/components/ngo-trial/view.ts                  | 123 ++++++
 tests/at/suites/req-026/_trial.ts                 | 125 +++++++
 tests/at/suites/req-026/t-trial.test.ts           | 437 +++++++++++++++++++++-
 21 files changed, 1952 insertions(+), 19 deletions(-)
```

### Command 5

```bash
rg -n '026\.4[3-7]' .taskmaster/docs/acceptance/at-req-026.md
```

```text
80:- **AT-026.43 (P0)** — Given a project whose build stage is `ngo_trial`, When the NGO opens its coordinator home, Then the trial card (`ngo-trial-card`) says the app is with the NGO to try and not online (`trial-stage-line`), "Try your app" (`trial-try`) opens the app's address in a new tab and says so on the page (`trial-opened`), the built parts are listed (`trial-part`) with the parts not yet built named, and "This doesn't work" (`trial-report-open`) and "This works for us" (`trial-works-open`) are offered with a line that neither puts the app online (`trial-not-online`); When the build stage is `building`, Then no trial card shows and the building card (`trial-building-card`) says the volunteer sends the app when it is ready to try, or, after the NGO sent it back, repeats the NGO's note (`trial-back-note`).
81:- **AT-026.44 (P0)** — Given the trial card, When the NGO reports a problem (`trial-report-form`), Then "Send to Priya" (`trial-report-send`) stays disabled and says what is missing (`trial-report-missing`) until one part or "Something else" is picked (`trial-report-part`) and what happened is typed (`trial-report-text`); When the NGO keeps trying (`trial-report-keep`), Then the report reaches the assigned volunteer, shows under the NGO's reports as sent, and the stage stays `ngo_trial`; When the NGO says its team cannot use the app until it is fixed (`trial-report-blocks`, which says beforehand that the app goes back to the volunteer, and the send button then reads "Send the app back to Priya"), Then the NGO admin's `ngo_trial` → `building` move is recorded with the report as its note, and the home shows the building card, while an earlier "This works for us" statement stays on record; an unsent report survives leaving the page and shows on the home page with Continue and Discard (`trial-draft`, `trial-follow-draft` for an unsent check of a fix), whose Discard also asks first when something is typed, a new report never replaces an unsent check of a fix, Discard (`trial-report-cancel`) asks first when something is typed (`trial-discard-ask`) and then drops the open report and sends nothing, marking a fix as working drops an unsent check of that fix, and no report can be sent or continued while the stage is `building`.
82:- **AT-026.45 (P0)** — Given the trial card, When the NGO presses "This works for us", Then a question (`trial-works-ask`) says who sees the answer, that it does not put the app online, and which reports are still open (`trial-works-open-reports`); When the NGO confirms (`trial-works-confirm`), Then the statement is recorded with its time for the volunteer and platform admins and shown (`trial-works-done`), the build stage stays `ngo_trial`, the NGO can still report a problem, and Undo (`trial-works-undo`) removes the statement while the build stage is `ngo_trial`; "Not yet" (`trial-works-cancel`) records nothing.
83:- **AT-026.46 (P0)** — Given the NGO's reports (`trial-reports`, `trial-report`), When the page opens, Then fixes waiting for the NGO's check come first, and each report shows its part, its text, its time and its state (`trial-report-status`): sent, being fixed, fixed and waiting for the NGO's check, works now, still not working, or not changed with the volunteer's reason; a link near the top (`trial-fix-ready`) counts the fixes waiting for a check and moves to the first of them; during `building` a fixed report says it can be checked when the app comes back; on a fixed report during the trial, "Try your app" (`trial-fixed-try`) says beside it that the app opened, "<part> works now" (`trial-fixed-ok`) records that with Undo (`trial-fixed-undo`) while the build stage is `ngo_trial`, and Undo brings back an unsent check of that fix, and "Still not working" (`trial-fixed-again`) opens a report about that fix that keeps its part (`trial-report-fixed-part`, `trial-report-about`), marks the old report as still not working when sent, and returns to the old report on Discard (`trial-report-cancel`); a report just marked "works now" stays first while its Undo applies.
84:- **AT-026.47 (P0)** — Given the NGO's progress page of AT-026.41, which keeps its percentage, counts, answers owed and weekly steps, When it opens after the PRD closed, Then it adds the four build stages (`trial-stage`, `trial-stage-step`) show which one is now and which are done, the parts built are counted against all the project's parts, and each part says whether it is built, ready to try, reported, being fixed, fixed, back with the volunteer to fix, or still being built; after the NGO sent the app back, the page says which part went back and that it is not counted as built (`trial-progress-back`), or, when the report named no part, repeats the NGO's note; before the first trial the page says that the volunteer checks the built parts before sending the app (`trial-progress-pretrial`).
```

### Command 6

```bash
which chromium
```

```text
(no output)
```

### Command 7

```bash
ls /tmp/lead/adv
```

```text
codex-final.md
codex-receipt.json
codex-receipt.json.stderr
codex-receipt.json.stdout
prompt-claude.md
prompt-codex.md
```

### Command 8

```bash
cat design/astra/src/ngo-trial/world.ts src/components/ngo-trial/{view.ts,state.tsx,draft.ts}
```

```text
import type {
  ReportId,
  ReportState,
  TrialCommand,
  TrialReport,
  TrialWorld,
} from "../../../../src/components/ngo-trial/port";

const JUST_NOW = "Just now";
const NOW = "Today 14:05";

const setState = (world: TrialWorld, id: ReportId, state: ReportState): TrialWorld => ({
  ...world,
  reports: world.reports.map((r) => (r.id === id ? { ...r, state } : r)),
});

const stateOf = (world: TrialWorld, id: ReportId) =>
  world.reports.find((r) => r.id === id)?.state.kind;

export function applyTrial(world: TrialWorld, command: TrialCommand, seq: number): TrialWorld {
  if (world.stage !== "ngo_trial") return world;
  switch (command.kind) {
    case "report": {
      if (command.text.trim() === "") return world;
      const sent: TrialReport = {
        id: "n" + seq,
        part: command.part,
        text: command.text.trim(),
        sentAt: JUST_NOW,
        keepTrying: command.keepTrying,
        about: command.about,
        state: { kind: "sent" },
      };
      const rest = world.reports.map((r) =>
        r.id === command.about ? { ...r, state: { kind: "stillNotWorking" } as const } : r,
      );
      const next = { ...world, reports: [sent, ...rest] };
      return command.keepTrying
        ? next
        : {
            ...next,
            stage: "building",
            sentBack: { part: command.part, note: sent.text, at: "just now" },
          };
    }
    case "worksSay":
      return world.works ? world : { ...world, works: { at: NOW } };
    case "worksUndo":
      return { ...world, works: null };
    case "fixWorks":
      return stateOf(world, command.report) === "fixed"
        ? setState(world, command.report, { kind: "worksNow", at: NOW })
        : world;
    case "fixWorksUndo":
      return stateOf(world, command.report) === "worksNow"
        ? setState(world, command.report, { kind: "fixed" })
        : world;
  }
}
import type { BuildStage, Part, PartId, TrialReport, TrialWorld } from "./port";

export const SOMETHING_ELSE = "Something else";

export const OPEN_KINDS: readonly TrialReport["state"]["kind"][] = ["sent", "beingFixed", "fixed"];

export const isOpen = (report: TrialReport): boolean => OPEN_KINDS.includes(report.state.kind);

export function partName(world: TrialWorld, part: PartId | null): string {
  if (part === null) return SOMETHING_ELSE;
  return world.parts.find((p) => p.id === part)?.name ?? SOMETHING_ELSE;
}

export function reportOrder(world: TrialWorld): readonly TrialReport[] {
  const trial = world.stage === "ngo_trial";
  const rank = (report: TrialReport) =>
    trial && (report.state.kind === "fixed" || report.state.kind === "worksNow") ? 0 : 1;
  return world.reports
    .map((report, index) => ({ report, index }))
    .sort((a, b) => rank(a.report) - rank(b.report) || a.index - b.index)
    .map(({ report }) => report);
}

export type Tone = "muted" | "working" | "good" | "done" | "warn";

export function reportStatus(world: TrialWorld, report: TrialReport): { text: string; tone: Tone } {
  const volunteer = world.volunteer;
  switch (report.state.kind) {
    case "sent":
      return { text: `Sent to ${volunteer} · not looked at yet`, tone: "muted" };
    case "beingFixed":
      return { text: `${volunteer} is fixing it`, tone: "working" };
    case "fixed":
      return world.stage === "ngo_trial"
        ? { text: "Fixed · please try it again", tone: "good" }
        : { text: `Fixed · check it when ${volunteer} sends the app back`, tone: "good" };
    case "worksNow":
      return { text: "Fixed · you said it works now", tone: "done" };
    case "stillNotWorking":
      return {
        text: "Fixed, but you said it still does not work · see your newer report",
        tone: "warn",
      };
    case "notChanged":
      return { text: `${volunteer} did not change the app`, tone: "warn" };
  }
}

export const fixesReady = (world: TrialWorld): readonly TrialReport[] =>
  world.stage === "ngo_trial" ? reportOrder(world).filter((r) => r.state.kind === "fixed") : [];

export const fixReadyLabel = (count: number): string =>
  count === 1 ? "1 fix is ready to try again" : `${count} fixes are ready to try again`;

export function openReportsLine(world: TrialWorld): string | null {
  const open = world.reports.filter(isOpen);
  if (open.length === 0) return null;
  const names = open.map((r) => partName(world, r.part)).join(", ");
  return open.length === 1
    ? `1 report is still open: ${names}. Saying it works does not close it.`
    : `${open.length} reports are still open: ${names}. Saying it works does not close them.`;
}

const sentBackPart = (world: TrialWorld): PartId | null =>
  world.stage === "building" && world.sentBack ? world.sentBack.part : null;

export function partProgress(world: TrialWorld, part: Part): string {
  const volunteer = world.volunteer;
  const trial = world.stage === "ngo_trial";
  if (!part.built) return "being built";
  if (sentBackPart(world) === part.id) return `back with ${volunteer} to fix`;
  const open = world.reports.find((r) => r.part === part.id && isOpen(r));
  switch (open?.state.kind) {
    case "sent":
      return "built · you reported a problem";
    case "beingFixed":
      return `built · ${volunteer} is fixing a problem`;
    case "fixed":
      return trial
        ? "built · fixed, try it again"
        : `built · fixed, check it when ${volunteer} sends the app back`;
    default:
      return world.reports.some((r) => r.part === part.id && r.state.kind === "worksNow")
        ? "built · you said it works now"
        : trial
          ? "built · ready to try"
          : "built";
  }
}

export const builtCount = (world: TrialWorld): number =>
  world.parts.filter((p) => p.built && p.id !== sentBackPart(world)).length;

export type StageStep = {
  readonly id: BuildStage;
  readonly name: string;
  readonly now: boolean;
  readonly done: boolean;
};

const STAGES: readonly BuildStage[] = ["building", "ngo_trial", "online", "complete"];

export function stageSteps(world: TrialWorld): readonly StageStep[] {
  const volunteer = world.volunteer;
  const back = world.stage === "building" && world.sentBack !== null;
  const names: Record<BuildStage, string> = {
    building: back ? `Back with ${volunteer} to fix` : `${volunteer} builds a version to try`,
    ngo_trial: "You try it",
    online: "Online for your team",
    complete: "Complete",
  };
  const at = STAGES.indexOf(world.stage);
  return STAGES.map((id, index) => ({ id, name: names[id], now: index === at, done: index < at }));
}

export function sentBackLine(world: TrialWorld): string | null {
  if (world.stage !== "building" || !world.sentBack) return null;
  const { part, note } = world.sentBack;
  const named = part === null ? undefined : world.parts.find((p) => p.id === part);
  return named
    ? `${named.name} went back to ${world.volunteer} to fix, so it is not counted as built. Nothing you made is lost.`
    : `You sent the app back to ${world.volunteer}: “${note}”`;
}
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Draft } from "./draft";
import type { ReportId, TrialCommand, TrialPort, TrialWorld } from "./port";

export type Slot = "form" | "follow";

export type TrialClient = {
  readonly form: Draft | null;
  readonly follow: Draft | null;
  readonly editing: Slot | null;
  readonly askDiscard: boolean;
  readonly worksOpen: boolean;
  readonly opened: boolean;
  readonly openedFrom: ReportId | null;
  readonly flash: string;
  readonly dropped: Readonly<Record<ReportId, Draft>>;
};

const INITIAL: TrialClient = {
  form: null,
  follow: null,
  editing: null,
  askDiscard: false,
  worksOpen: false,
  opened: false,
  openedFrom: null,
  flash: "",
  dropped: {},
};

type Patch = Partial<TrialClient> | ((client: TrialClient) => Partial<TrialClient>);

export type Trial = {
  readonly world: TrialWorld;
  readonly client: TrialClient;
  readonly busy: boolean;
  patch(change: Patch): void;
  act(command: TrialCommand): Promise<void>;
};

const TrialContext = createContext<Trial | null>(null);

export function useTrial(): Trial | null {
  return useContext(TrialContext);
}

export function TrialProvider({ port, children }: { port: TrialPort; children: ReactNode }) {
  const [world, setWorld] = useState<TrialWorld | null>(null);
  const [client, setClient] = useState<TrialClient>(INITIAL);
  const [busy, setBusy] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let live = true;
    void port.load().then((loaded) => live && setWorld(loaded));
    return () => {
      live = false;
    };
  }, [port]);

  const patch = useCallback((change: Patch) => {
    setClient((current) => ({
      ...current,
      ...(typeof change === "function" ? change(current) : change),
    }));
  }, []);

  const act = useCallback(
    (command: TrialCommand) => {
      const step = queue.current.then(async () => {
        setBusy(true);
        try {
          setWorld(await port.act(command));
        } finally {
          setBusy(false);
        }
      });
      queue.current = step.catch(() => undefined);
      return step;
    },
    [port],
  );

  const value = useMemo<Trial | null>(
    () => (world ? { world, client, busy, patch, act } : null),
    [world, client, busy, patch, act],
  );
  return <TrialContext.Provider value={value}>{children}</TrialContext.Provider>;
}
import type { PartId, ReportId } from "./port";

export type Draft = {
  readonly pick: { readonly part: PartId | null } | null;
  readonly text: string;
  readonly keepTrying: boolean;
  readonly about: ReportId | null;
};

export const emptyDraft = (pick: Draft["pick"] = null, about: ReportId | null = null): Draft => ({
  pick,
  text: "",
  keepTrying: true,
  about,
});

export const draftStarted = (draft: Draft | null, withPick: boolean): boolean =>
  !!draft && (draft.text.trim() !== "" || !draft.keepTrying || (withPick && draft.pick !== null));
```

### Command 9

```bash
cat src/components/ngo-trial/TrialHome.tsx
```

```text
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportForm } from "./ReportForm";
import { draftStarted, emptyDraft } from "./draft";
import { Reports } from "./Reports";
import { scrollToReport } from "./scroll";
import { useTrial, type Slot, type Trial } from "./state";
import { trialIds } from "./testids";
import { fixesReady, fixReadyLabel, openReportsLine, partName } from "./view";

export function TrialHome({ onSeeProgress }: { onSeeProgress: () => void }) {
  const trial = useTrial();
  const patch = trial?.patch;
  useEffect(() => () => patch?.({ editing: null, askDiscard: false, worksOpen: false }), [patch]);
  if (!trial) return null;
  const { world, client } = trial;
  const isTrial = world.stage === "ngo_trial";
  if (client.editing && isTrial)
    return (
      <>
        <Flash trial={trial} />
        <ReportForm slot={client.editing} />
      </>
    );
  return (
    <>
      <Flash trial={trial} />
      {isTrial && <DraftStrips trial={trial} />}
      {isTrial && <TrialCard trial={trial} onSeeProgress={onSeeProgress} />}
      {world.stage === "building" && <BuildingCard trial={trial} onSeeProgress={onSeeProgress} />}
      <Reports />
    </>
  );
}

function Flash({ trial }: { trial: Trial }) {
  const { flash } = trial.client;
  if (!flash) return null;
  return (
    <div
      role="status"
      data-testid={trialIds.flash}
      className="fixed inset-x-3 top-[60px] z-40 mx-auto flex max-w-[736px] items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800 shadow-md"
    >
      <span className="grow">{flash}</span>
      <button
        type="button"
        data-testid={trialIds.flashClose}
        aria-label="Close message"
        onClick={() => trial.patch({ flash: "" })}
        className="inline-flex size-8 shrink-0 items-center justify-center"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

function DraftStrips({ trial }: { trial: Trial }) {
  const { world, client, patch } = trial;
  const [asking, setAsking] = useState<Slot | null>(null);
  const drop = (slot: Slot) => {
    setAsking(null);
    patch({ [slot]: null });
  };
  const strip = (slot: Slot, testId: string, text: string, go: string, dropId: string) => (
    <div
      data-testid={testId}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2.5"
    >
      {asking === slot ? (
        <div
          data-testid={trialIds.discardAsk}
          role="group"
          aria-label="Discard this report?"
          className="flex grow flex-wrap items-center gap-2"
        >
          <span className="grow text-sm">Throw away what you wrote?</span>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardYes}
            onClick={() => drop(slot)}
          >
            Yes, discard
          </Button>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardNo}
            onClick={() => setAsking(null)}
          >
            Keep it
          </Button>
        </div>
      ) : (
        <>
          <span className="grow text-sm">{text}</span>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={go}
            onClick={() => patch({ editing: slot, flash: "" })}
          >
            Continue
          </Button>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={dropId}
            onClick={() => (client[slot]?.text.trim() ? setAsking(slot) : drop(slot))}
          >
            Discard
          </Button>
        </>
      )}
    </div>
  );
  const followPart = client.follow?.pick ? partName(world, client.follow.pick.part) : "";
  return (
    <>
      {draftStarted(client.form, true) &&
        strip(
          "form",
          trialIds.draft,
          "You have a report you did not send.",
          trialIds.draftContinue,
          trialIds.draftDiscard,
        )}
      {draftStarted(client.follow, false) &&
        strip(
          "follow",
          trialIds.followDraft,
          `You did not send your check of the fix for ${followPart}.`,
          trialIds.followContinue,
          trialIds.followDiscard,
        )}
    </>
  );
}

function TrialCard({ trial, onSeeProgress }: { trial: Trial; onSeeProgress: () => void }) {
  const { world, client, patch, act } = trial;
  const volunteer = world.volunteer;
  const askRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (client.worksOpen) askRef.current?.scrollIntoView({ block: "nearest" });
  }, [client.worksOpen]);
  const built = world.parts.filter((p) => p.built);
  const notBuilt = world.parts.filter((p) => !p.built);
  const ready = fixesReady(world);
  const openLine = openReportsLine(world);
  return (
    <section
      data-testid={trialIds.card}
      aria-labelledby="trial-h"
      className="flex flex-col gap-3 rounded-[14px] border border-violet-300 bg-violet-50 p-4"
    >
      <h2 id="trial-h" className="m-0 text-lg font-bold">
        Your app is ready to try
      </h2>
      <p className="m-0 text-sm text-slate-700">
        {volunteer} sent it to you on {world.sentOn}. Try the parts below the way your team would
        use them, then tell {volunteer} what you found.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <p
          data-testid={trialIds.stageLine}
          className="m-0 grow text-[13px] font-semibold text-violet-700"
        >
          With you to try · not online yet
        </p>
        <button
          type="button"
          data-testid={trialIds.seeProgress}
          onClick={onSeeProgress}
          className="min-h-11 px-1 text-[13px] font-semibold text-blue-700"
        >
          Your app so far
        </button>
      </div>
      {ready.length > 0 && (
        <button
          type="button"
          data-testid={trialIds.fixReady}
          onClick={() => scrollToReport(ready[0].id)}
          className="flex min-h-11 items-center text-left text-sm font-semibold text-green-700 underline"
        >
          {fixReadyLabel(ready.length)}
        </button>
      )}
      <Button asChild className="min-h-11">
        <a
          href={world.appUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={trialIds.tryApp}
          onClick={() => patch({ opened: true, openedFrom: null })}
        >
          Try your app
        </a>
      </Button>
      {client.opened && client.openedFrom === null && (
        <p data-testid={trialIds.opened} className="m-0 text-[13px] text-slate-700">
          Your app opened in a new tab. Come back to this page to tell {volunteer} what you found.
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <h3 className="m-0 text-sm font-bold">What to try</h3>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-slate-700">
          {built.map((part) => (
            <li key={part.id} data-testid={trialIds.part} data-testkey={part.id}>
              {part.name}
            </li>
          ))}
        </ul>
        {notBuilt.length > 0 && (
          <p className="m-0 text-[13px] text-slate-600">
            Not ready yet: {notBuilt.map((p) => p.name).join(", ")}.
          </p>
        )}
      </div>
      {world.works && (
        <div className="flex flex-wrap items-center gap-2">
          <p
            data-testid={trialIds.worksDone}
            className="m-0 grow text-sm font-semibold text-green-800"
          >
            You told {volunteer} it works for you · {world.works.at}
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.worksUndo}
            onClick={() => {
              void act({ kind: "worksUndo" });
              patch({
                flash: `Taken back. ${volunteer} no longer sees that the app works for you.`,
              });
            }}
          >
            Undo
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          data-testid={trialIds.reportOpen}
          onClick={() =>
            patch((c) => ({
              editing: "form",
              form: c.form ?? emptyDraft(),
              worksOpen: false,
              flash: "",
            }))
          }
          className="min-h-11 flex-[1_1_140px] border-orange-300 bg-orange-50"
        >
          {"This doesn't work"}
        </Button>
        {!world.works && (
          <Button
            variant="outline"
            data-testid={trialIds.worksOpen}
            onClick={() => patch({ worksOpen: true, flash: "" })}
            className="min-h-11 flex-[1_1_140px] border-green-300 bg-green-50"
          >
            This works for us
          </Button>
        )}
      </div>
      <p data-testid={trialIds.notOnline} className="m-0 text-[13px] text-slate-600">
        Neither answer puts your app online.
      </p>
      {client.worksOpen && (
        <div
          ref={askRef}
          data-testid={trialIds.worksAsk}
          role="group"
          aria-labelledby="works-h"
          className="flex flex-col gap-2.5 rounded-xl border border-green-300 bg-background p-3"
        >
          <h3 id="works-h" className="m-0 text-[15px] font-bold">
            Tell {volunteer} the app works for you?
          </h3>
          {openLine && (
            <p data-testid={trialIds.worksOpenReports} className="m-0 text-sm text-orange-800">
              {openLine}
            </p>
          )}
          <p className="m-0 text-sm text-slate-700">
            {volunteer} and ai4good will see that the parts you tried work for {world.ngo}. This
            does not put your app online. You can still report a problem afterwards.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              className="min-h-11"
              data-testid={trialIds.worksConfirm}
              onClick={() => {
                void act({ kind: "worksSay" });
                patch({
                  worksOpen: false,
                  flash: `Sent. ${volunteer} and ai4good see that the app works for you.`,
                });
              }}
            >
              Yes, it works for us
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              data-testid={trialIds.worksCancel}
              onClick={() => patch({ worksOpen: false })}
            >
              Not yet
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function BuildingCard({ trial, onSeeProgress }: { trial: Trial; onSeeProgress: () => void }) {
  const { world } = trial;
  const volunteer = world.volunteer;
  const back = world.sentBack;
  return (
    <section
      data-testid={trialIds.buildingCard}
      className="flex flex-col gap-2 rounded-[14px] border bg-card p-4"
    >
      <h2 className="m-0 text-lg font-bold">
        {back ? `Back with ${volunteer} to fix` : `${volunteer} is building your app`}
      </h2>
      <p className="m-0 text-sm text-slate-700">
        {back
          ? `You sent your app back ${back.at}. ${volunteer} fixes it and sends it to you again to try. Nothing you made is lost.`
          : `When the parts are ready, ${volunteer} sends the app to you to try. You will see it here.`}
      </p>
      {back && (
        <p
          data-testid={trialIds.backNote}
          className="m-0 rounded-lg bg-slate-50 px-2.5 py-2 text-sm text-slate-700"
        >
          Your note: “{back.note}”
        </p>
      )}
      {world.works && (
        <p data-testid={trialIds.worksDone} className="m-0 text-sm text-green-800">
          Before you sent the app back, you told {volunteer} it works for you · {world.works.at}
        </p>
      )}
      <Button
        variant="outline"
        className="min-h-11 self-start"
        data-testid={trialIds.buildingProgress}
        onClick={onSeeProgress}
      >
        See your app so far
      </Button>
    </section>
  );
}
```

### Command 10

```bash
rg -n 'draft|report|Undo|focus|trial=' loop/items/item-637/{architecture,brief}.md design/canvas/ngo-trial/review.md
```

```text
loop/items/item-637/brief.md:14:**Model (two trees):** task state lives in Linear — one free workspace per project carrying TWO trees. The **PM tree** holds requirement-level items deduced from the Discovery scope doc (seeded at kickoff alongside the PRD bootstrap item); it is the ONLY tree the NGO-facing panel and assistant read (via the platform's read-only mirror), and the only tree carrying NGO-facing authority. The **dev tree** holds the volunteer's generated decomposition (REQ-036) and working items; it is the volunteer's working space — its state is working data, never NGO-facing authority. Volunteers and their agents (under the volunteer's identity) read, self-assign, and comment. **PM-tree status authorities, no others:** a pull authorizes In Progress on a requirement item (the volunteer's explicit pull via the Skill, or the coordinator's pull under that volunteer's push), and only verified completion — the requirement's linked dev work merged and its acceptance evidenced, recorded against the pull — authorizes Done; every other PM-tree status change is reverted. Dev-tree items use Linear's vendor-native mechanics as shipped, including the GitHub integration's merge-to-Done. The NGO never touches Linear; its Linear-visibility surfaces are exactly two PM-projection consumers — the status panel and the read-only project assistant (REQ-033) — and the panel is the only structured-tree surface. The NGO's coordinator pages add no third consumer: "Your app so far" shows the panel's data, and the NGO's chat answers as the assistant does, from the same mirror. Three things from the build reach the NGO through the coordinator screens: the number of parts and steps done for each requirement, which the coordinator records on the PM-tree item when a step ends, so the PM tree stays the source; a thread the volunteer invites the NGO into, told in plain words; and, during the NGO trial, the NGO's own trial reports with the state and reason the volunteer gives each one (d130). Dev item ids, relations, comments, and agent logs never reach the NGO. GitHub Issues (dev-internal code work: bugs, refactors, technical debt — never deliverable or scope authority; anything required for P0 acceptance must be represented in Linear) and Linear comments stay dev-internal; NGO conversation stays on the comment thread, except a requirement-anchored NGO comment is relayed onto that requirement's PM-tree item for the volunteer (REQ-015).
loop/items/item-637/brief.md:16:**NGO trial (d130):** while a project's build stage is `ngo_trial` (REQ-005.5), the NGO's coordinator home shows the app to try: "Try your app" opens it, the parts built and the parts not yet built are listed, and the NGO has two answers. "This doesn't work" sends the assigned volunteer a report that names one built part, or "something else", and says what happened; the NGO also says whether its team can keep trying. A report that stops the team's use is the NGO admin's `ngo_trial` → `building` move, with the report as its note; any other report leaves the stage as it is. The NGO sees each of its reports with its state: sent, being fixed, fixed and waiting for the NGO's check, or not changed, with the volunteer's reason. On a fixed report the NGO says that it works now, or that it still does not, which sends a new report about that fix. "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage; a later send-back keeps the statement on record; whether that statement is needed before `online` is not decided. A trial report names a part in plain words only: it is not a comment anchor under REQ-015, and no dev-tree item or id reaches the NGO through it. The volunteer sets the states being fixed, fixed and not changed. How a report becomes a fix is the volunteer's step and is not part of this screen.
loop/items/item-637/architecture.md:25:append-only log, the project's parts and which are built, the app's address, the reports with
loop/items/item-637/architecture.md:27:send-back record (the NGO admin's `ngo_trial` to `building` move with the report as its note).
loop/items/item-637/architecture.md:29:Client side (`src/components/ngo-trial/`): the open report form, the unsent report and the
loop/items/item-637/architecture.md:31:drafts are), the discard question, the "app opened" notes, the flash under the header, the
loop/items/item-637/architecture.md:32:fix-ready link, and the order of the reports. Pure derivations go in `view.ts`: report order,
loop/items/item-637/architecture.md:33:each part's progress state, open reports, the fix-ready count.
loop/items/item-637/architecture.md:52:  keepTrying: boolean;          // false: the report sent the app back
loop/items/item-637/architecture.md:53:  about: ReportId | null;       // a report about a fix
loop/items/item-637/architecture.md:61:  reports: TrialReport[];
loop/items/item-637/architecture.md:67:  | { kind: "report"; part: PartId | null; text: string; keepTrying: boolean; about: ReportId | null }
loop/items/item-637/architecture.md:69:  | { kind: "worksUndo" }
loop/items/item-637/architecture.md:70:  | { kind: "fixWorks"; report: ReportId }
loop/items/item-637/architecture.md:71:  | { kind: "fixWorksUndo"; report: ReportId };
loop/items/item-637/architecture.md:78:The reducer refuses what the PRD refuses: no report while the stage is `building`, no Undo
loop/items/item-637/architecture.md:88:  `fixture-port.ts` with a selection from the URL: `trial=trial|reports|building|sentBack|worked`
loop/items/item-637/architecture.md:91:  `TrialProvider` when `trial=` is set.
design/canvas/ngo-trial/review.md:13:- `Main.dc.html` (390 by 844) holds the whole screen. Prop `start`: `trial`, `reports`, `building`, `sentBack` or `worked`.
design/canvas/ngo-trial/review.md:14:- Wrappers: `Main` (the day the app arrives), `TrialReports` (reports in each state), `TrialWorked` (after "This works for us"), `TrialSentBack` (after the NGO sent the app back), `TrialBuilding` (before the first trial).
design/canvas/ngo-trial/review.md:21:2. "This doesn't work" asks for one built part or "Something else", what happened, and whether the team can keep trying. Send stays disabled and says what is missing. "No, we can't use it until this is fixed" says beforehand that the app goes back to Priya, and the button then reads "Send the app back to Priya". That send is the NGO admin's `ngo_trial` to `building` move, with the report as its note.
design/canvas/ngo-trial/review.md:22:3. "This works for us" opens a question that says who sees the answer, that it does not put the app online, and which reports are still open. Confirm records it with its time. Undo stays during the trial.
design/canvas/ngo-trial/review.md:23:4. "Your reports" lists each report with its state: sent, being fixed, fixed and waiting for the NGO's check, works now, still not working, or not changed with Priya's reason. A fixed report offers "Try your app", "It works now" (Undo during the trial) and "Still not working", which opens a report about that fix with its part kept. A link near the top jumps to the first fix waiting for a check.
design/canvas/ngo-trial/review.md:24:5. "Your app so far" shows the four build stages, the parts built against six, and each part's state from its reports. After a send-back it says which part went back, or repeats the note when no part was named.
design/canvas/ngo-trial/review.md:25:6. An unsent report survives leaving the page. Cancel discards it. Escape and a tap outside close the menu. The confirmation message sits under the header.
design/canvas/ngo-trial/review.md:36:| 4 | A report names one built part or "Something else" and says what happened; both are needed to send. | The volunteer needs the place and the symptom to act. | Round 1 (Codex). | Boards, AT-026.44. |
design/canvas/ngo-trial/review.md:37:| 5 | "No, we can't use it until this is fixed" is the NGO admin's `ngo_trial` to `building` move, with the report as its note. Any other report leaves the stage. | The stage table lets the NGO admin make this move with a note about the problem; the report is that note. | REQ-005.5, d128. | Boards, AT-026.44. PRD. |
design/canvas/ngo-trial/review.md:38:| 6 | "This works for us" records the NGO's statement with its time for the volunteer and platform admins, names the reports still open, and moves no stage. | Whether the NGO's OK is needed before online is an open founder decision; the button must not answer it. | Brief; rounds 2 and 5 (Codex). | Boards, AT-026.45. PRD. |
design/canvas/ngo-trial/review.md:39:| 7 | The NGO sees each report with its state, and on a fixed report says it works now or still does not; "still not working" keeps the part and marks the old report. | The NGO needs to know what happened to what it said. How a report becomes a fix is the volunteer's step, a later item. | Rounds 1 and 2 (Codex). | Boards, AT-026.46. PRD. |
design/canvas/ngo-trial/review.md:40:| 8 | "Your app so far" adds the four build stages and each part's state from its open report to the coordinator's progress page, which keeps its percentage, counts, answers owed and weekly steps (AT-026.41). The boards show only the added part. | Round 2 found the progress page contradicting the reports; interrogate (Codex) found the boards dropping the existing measures. | round-2-codex-ngo defect 2; interrogate codex finding 5. | Boards, AT-026.47. |
design/canvas/ngo-trial/review.md:41:| 9 | Both Undo buttons last for the trial, not until the NGO leaves the page. | Gemini found that a visit to the progress page took Undo away; Codex asked how long Undo lasts. | round-5-agy-ngo defects 3 and 4; round-5-codex-ngo. | Boards, AT-026.45, AT-026.46. |
design/canvas/ngo-trial/review.md:42:| 10 | An unsent report survives leaving the page; a half-written "still not working" report does not lock a new report to its part. | Rounds 1 (Codex) and 5 (Gemini). | round-1-codex-ngo defect 3; round-5-agy-ngo defect 1. | Boards, AT-026.44. |
design/canvas/ngo-trial/review.md:45:| 13 | The fixed report has its own "Try your app" and shows the opened message beside it; a link near the top jumps to the first fix to check. | Round 3 (Codex) defect; round 5 (Gemini) hint. | round-3-codex-ngo. | Boards, AT-026.46. |
design/canvas/ngo-trial/review.md:47:| 16 | A new report and an unsent check of a fix are kept apart; the home page shows each unsent one with Continue and Discard. | Round 6 (Codex) lost a draft after Gemini's round 5 fix; one place for drafts served neither. | round-6-codex-ngo defect 1. | Boards, AT-026.44. |
design/canvas/ngo-trial/review.md:49:| 18 | No report can be sent or continued while the app is back in building; a draft that only says the team cannot continue still shows its Continue and Discard strip; Escape closes the menu from its backdrop too; the progress page says when a fix can be checked. | Interrogate (Codex) proved each with a run. | loop/items/item-636/interrogate/codex.md findings 1 to 4. | Boards, AT-026.44, AT-026.47. |
design/canvas/ngo-trial/review.md:50:| 19 | Cancel on the report form reads Discard; a report just marked "works now" stays first while its Undo applies; the sent-back card says nothing is lost. | Round 7 (Codex) hints. | round-7-codex-ngo. | Boards, AT-026.44, AT-026.46. |
design/canvas/ngo-trial/review.md:53:| 22 | REQ-026's closed list of what reaches the NGO from the build gains a third thing: the NGO's own trial reports with the state and reason the volunteer gives them. A report names a part in words only and is not a REQ-015 comment anchor. | Interrogate (Claude) finding 4: the new paragraph contradicted the closed list. | loop/items/item-636/interrogate/claude.md. | PRD. |
design/canvas/ngo-trial/review.md:54:| 23 | Undo of either answer says what happened; Discard asks once when something is typed; the "app opened" note shows only beside the button tapped; choice markers are round; the stage rows have no border. | Round 8 (Claude) hints 5 to 9; Discard also round 7 (Codex). | round-8-claude-ngo. | Boards, AT-026.44. |
design/canvas/ngo-trial/review.md:55:| 24 | Undo of "works now" brings back the unsent check it dropped; the button names the part ("Shift sign-up form works now"); the works question waits for the page before it scrolls into view. | Round 9 (Codex). | round-9-codex-ngo. | Boards, AT-026.46. |
design/canvas/ngo-trial/review.md:56:| 15 | During `building`, a fixed report says it can be checked when the app comes back; before the first trial, the progress page says that Priya checks the built parts first. | Rounds 5 (Codex and Gemini). | round-5 hints. | Boards, AT-026.46, AT-026.47. |
design/canvas/ngo-trial/review.md:63:| Rename "This works for us" to "The parts we tried work for us". | Codex round 3 | The item names the label. The question under it now lists the open reports, which was the worry. |
design/canvas/ngo-trial/review.md:64:| Ask "is this the same problem?" when a second report names a part with a fix waiting. | Codex round 5 | A second report is harmless; the fixed report still asks for its own check. |
design/canvas/ngo-trial/review.md:68:| Say what happens after "This works for us", and how a later report relates to it. | Claude round 8 | Who puts the app online is an open founder decision; both records stay with their times for the volunteer. |
design/canvas/ngo-trial/review.md:69:| Let the NGO add to its note or take back a send-back. | Claude round 8 | How a report becomes a fix, and the volunteer's answer to it, is the later item "NGO reports become fixes"; listed under Not done here. |
design/canvas/ngo-trial/review.md:70:| Remind the NGO of open reports in the works question. | Claude round 8 | Already there (`trial-works-open-reports`), checked in a browser. |
design/canvas/ngo-trial/review.md:71:| Put the reports in date order. | Claude round 8 | They are newest first after the fixes that wait for a check. |
design/canvas/ngo-trial/review.md:73:| A screenshot with a report. | none (lead) | An upload brings the sensitive-data agreement into this screen; it is not needed for the pilot. Listed under Not done here. |
design/canvas/ngo-trial/review.md:77:The prompt is in `loop/items/item-636/codex-review/prompt-ngo.md`; reports are beside it.
design/canvas/ngo-trial/review.md:81:| 1 | Codex (gpt-6.2-sol, xhigh) | 4 do not work | decisions 4, 10, 11, 14; follow-up reports, menu |
design/canvas/ngo-trial/review.md:90:| 10 | Codex; Gemini dropout | ALL WORKS | nothing; its four hints repeat declined ones (who puts it online, a same-problem shortcut, the open-report count, a confirm before send-back) |
```

### Command 12

```bash
ls /root/.cache/ms-playwright
```

```text
chromium_headless_shell-1243
chromium_headless_shell-1248
```

### Command 13

```bash
cat src/components/ngo-trial/{Reports,ReportForm}.tsx design/astra/src/ngo-trial/sample.ts
```

```text
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TrialReport } from "./port";
import { emptyDraft } from "./draft";
import { reportAnchor } from "./scroll";
import { useTrial, type Trial } from "./state";
import { trialIds } from "./testids";
import { partName, reportOrder, reportStatus, type Tone } from "./view";

const TONE: Record<Tone, string> = {
  muted: "text-slate-600",
  working: "text-violet-700",
  good: "text-green-700",
  done: "text-green-800",
  warn: "text-orange-800",
};

export function Reports() {
  const trial = useTrial();
  if (!trial || trial.world.reports.length === 0) return null;
  return (
    <section
      data-testid={trialIds.reports}
      aria-labelledby="trial-reports-h"
      className="flex flex-col gap-2.5"
    >
      <h2 id="trial-reports-h" className="m-0 text-base font-bold">
        Your reports
      </h2>
      {reportOrder(trial.world).map((report) => (
        <Report key={report.id} trial={trial} report={report} />
      ))}
    </section>
  );
}

function Report({ trial, report }: { trial: Trial; report: TrialReport }) {
  const { world, client, patch, act } = trial;
  const volunteer = world.volunteer;
  const isTrial = world.stage === "ngo_trial";
  const name = partName(world, report.part);
  const status = reportStatus(world, report);
  const fixed = isTrial && report.state.kind === "fixed";
  const undoable = isTrial && report.state.kind === "worksNow";

  const ok = () => {
    void act({ kind: "fixWorks", report: report.id });
    patch((c) => {
      const drop = c.follow?.about === report.id ? c.follow : null;
      return {
        follow: drop ? null : c.follow,
        dropped: drop ? { ...c.dropped, [report.id]: drop } : c.dropped,
        flash: `Thanks. ${volunteer} sees that ${name.toLowerCase()} works now.`,
      };
    });
  };
  const undo = () => {
    void act({ kind: "fixWorksUndo", report: report.id });
    patch((c) => {
      const { [report.id]: kept, ...rest } = c.dropped;
      return {
        follow: kept ?? c.follow,
        dropped: rest,
        flash: `Taken back. ${volunteer} sees that the fix still waits for your check.`,
      };
    });
  };
  const again = () =>
    patch((c) => ({
      editing: "follow",
      follow:
        c.follow?.about === report.id ? c.follow : emptyDraft({ part: report.part }, report.id),
      flash: "",
    }));

  return (
    <article
      id={reportAnchor(report.id)}
      data-testid={trialIds.report}
      data-testkey={report.id}
      className="flex scroll-mt-3 flex-col gap-1.5 rounded-[14px] border bg-card px-3.5 py-3"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <strong className="grow text-sm">{name}</strong>
        <span className="text-xs text-slate-600">{report.sentAt}</span>
      </div>
      <p className="m-0 text-sm text-slate-700">{report.text}</p>
      <p
        data-testid={trialIds.reportStatus}
        className={cn("m-0 text-[13px] font-semibold", TONE[status.tone])}
      >
        {status.text}
      </p>
      {report.state.kind === "notChanged" && (
        <p className="m-0 text-[13px] text-slate-700">
          {volunteer}: “{report.state.reason}”
        </p>
      )}
      {undoable && (
        <Button
          variant="outline"
          className="min-h-11 self-start"
          data-testid={trialIds.fixedUndo}
          onClick={undo}
        >
          Undo
        </Button>
      )}
      {fixed && client.openedFrom === report.id && (
        <p data-testid={trialIds.fixedOpened} className="m-0 text-[13px] text-slate-700">
          Your app opened in a new tab. Come back here to say whether the fix works.
        </p>
      )}
      {fixed && (
        <div className="flex flex-wrap gap-2">
          <Button asChild className="min-h-11">
            <a
              href={world.appUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={trialIds.fixedTry}
              onClick={() => patch({ opened: true, openedFrom: report.id })}
            >
              Try your app
            </a>
          </Button>
          <Button
            variant="outline"
            className="min-h-11 border-green-300 bg-green-50"
            data-testid={trialIds.fixedOk}
            onClick={ok}
          >
            {name} works now
          </Button>
          <Button
            variant="outline"
            className="min-h-11 border-orange-300 bg-orange-50"
            data-testid={trialIds.fixedAgain}
            onClick={again}
          >
            Still not working
          </Button>
        </div>
      )}
    </article>
  );
}
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { PartId } from "./port";
import { emptyDraft, type Draft } from "./draft";
import { scrollToReport } from "./scroll";
import { useTrial, type Slot } from "./state";
import { trialIds } from "./testids";
import { partName, SOMETHING_ELSE } from "./view";

function Choice({
  testId,
  testKey,
  on,
  onPick,
  children,
}: {
  testId: string;
  testKey?: string;
  on: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      data-testkey={testKey}
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "flex min-h-11 w-full items-center gap-2.5 rounded-[10px] border px-3 py-1.5 text-left text-sm",
        on
          ? "border-violet-700 bg-violet-50"
          : "border-slate-300 bg-background hover:border-violet-700 hover:bg-violet-50",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-4 shrink-0 rounded-full border-2",
          on ? "border-violet-700 bg-violet-700" : "border-slate-300 bg-background",
        )}
      />
      {children}
    </button>
  );
}

function missingText(draft: Draft): string {
  const empty = draft.text.trim() === "";
  if (!draft.pick && empty) return "Pick a part and say what happened to send.";
  if (!draft.pick) return "Pick a part to send.";
  return "Say what happened to send.";
}

export function ReportForm({ slot }: { slot: Slot }) {
  const trial = useTrial();
  const formRef = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    formRef.current?.scrollIntoView({ block: "start" });
  }, []);
  if (!trial) return null;
  const { world, client, patch, act, busy } = trial;
  const volunteer = world.volunteer;
  const draft = client[slot] ?? emptyDraft();
  const about = draft.about ? world.reports.find((r) => r.id === draft.about) : undefined;
  const put = (change: Partial<Draft>) =>
    patch((c) => ({ [slot]: { ...(c[slot] ?? emptyDraft()), ...change } }));
  const canSend = draft.pick !== null && draft.text.trim() !== "";
  const textId = "trial-report-text-" + slot;

  const close = (back: boolean) => {
    patch({ [slot]: null, editing: null, askDiscard: false });
    if (back && draft.about) scrollToReport(draft.about);
  };
  const discard = () => {
    if (draft.text.trim() !== "") patch({ askDiscard: true });
    else close(true);
  };
  const send = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSend || !draft.pick || world.stage !== "ngo_trial") return;
    const part: PartId | null = draft.pick.part;
    void act({
      kind: "report",
      part,
      text: draft.text.trim(),
      keepTrying: draft.keepTrying,
      about: draft.about,
    });
    patch({
      [slot]: null,
      editing: null,
      askDiscard: false,
      flash: draft.keepTrying
        ? `Sent to ${volunteer}. You see ${volunteer}’s answer under Your reports.`
        : `Sent. Your app went back to ${volunteer} to fix.`,
    });
  };

  const options: { id: PartId | null; name: string }[] = [
    ...world.parts.filter((p) => p.built).map((p) => ({ id: p.id, name: p.name })),
    { id: null, name: SOMETHING_ELSE },
  ];

  return (
    <form
      ref={formRef}
      data-testid={trialIds.reportForm}
      onSubmit={send}
      className="flex scroll-mt-3 flex-col gap-3.5"
    >
      <h2 className="m-0 text-xl font-bold">{"What doesn't work?"}</h2>
      {about ? (
        <>
          <p data-testid={trialIds.reportFixedPart} className="m-0 text-sm">
            <strong>Part:</strong> {partName(world, about.part)}
          </p>
          <p
            data-testid={trialIds.reportAbout}
            className="m-0 rounded-lg bg-slate-50 px-2.5 py-2 text-sm text-slate-700"
          >
            About the fix for your report of {about.sentAt}: “{about.text}”
          </p>
        </>
      ) : (
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1.5 text-sm font-semibold">Which part? Pick one</legend>
          {options.map((option) => (
            <Choice
              key={option.id ?? "else"}
              testId={trialIds.reportPart}
              testKey={option.id ?? "else"}
              on={draft.pick !== null && draft.pick.part === option.id}
              onPick={() => put({ pick: { part: option.id } })}
            >
              {option.name}
            </Choice>
          ))}
        </fieldset>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={textId} className="text-sm font-semibold">
          What happened?
        </label>
        <Textarea
          id={textId}
          data-testid={trialIds.reportText}
          rows={4}
          value={draft.text}
          onChange={(event) => put({ text: event.target.value })}
          placeholder="For example: I pressed Sign up for the Saturday shift and nothing happened."
          className="bg-background text-sm"
        />
      </div>
      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="mb-1.5 text-sm font-semibold">
          Can your team keep trying the rest?
        </legend>
        <Choice
          testId={trialIds.reportKeep}
          on={draft.keepTrying}
          onPick={() => put({ keepTrying: true })}
        >
          Yes, we keep trying
        </Choice>
        <Choice
          testId={trialIds.reportBlocks}
          on={!draft.keepTrying}
          onPick={() => put({ keepTrying: false })}
        >
          <span className="flex flex-col gap-0.5">
            <span>{"No, we can't use it until this is fixed"}</span>
            <span className="text-xs text-orange-800">
              The app goes back to {volunteer} with this report. You try it again when she sends it
              back.
            </span>
          </span>
        </Choice>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          className="min-h-11"
          data-testid={trialIds.reportSend}
          disabled={!canSend || busy}
        >
          {draft.keepTrying ? `Send to ${volunteer}` : `Send the app back to ${volunteer}`}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          data-testid={trialIds.reportCancel}
          onClick={discard}
        >
          Discard
        </Button>
      </div>
      {client.askDiscard && (
        <div
          data-testid={trialIds.discardAsk}
          role="group"
          aria-label="Discard this report?"
          className="flex flex-wrap items-center gap-2 rounded-[10px] border border-orange-300 bg-orange-50 px-2.5 py-2"
        >
          <span className="grow text-sm">Throw away what you wrote?</span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardYes}
            onClick={() => close(true)}
          >
            Yes, discard
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardNo}
            onClick={() => patch({ askDiscard: false })}
          >
            Keep writing
          </Button>
        </div>
      )}
      {!canSend && (
        <p data-testid={trialIds.reportMissing} className="m-0 text-[13px] text-slate-600">
          {missingText(draft)}
        </p>
      )}
    </form>
  );
}
import type { Part, TrialReport, TrialWorld } from "../../../../src/components/ngo-trial/port";

export type TrialStart = "trial" | "reports" | "building" | "sentBack" | "worked";

export const TRIAL_STARTS: readonly TrialStart[] = [
  "trial",
  "reports",
  "building",
  "sentBack",
  "worked",
];

const PARTS: readonly Part[] = [
  { id: "signup", name: "Shift sign-up form", built: true },
  { id: "reminders", name: "Reminder emails", built: true },
  { id: "coming", name: "Who is coming", built: true },
  { id: "google", name: "Google sign-in", built: true },
  { id: "roles", name: "Shift roles", built: false },
  { id: "hours", name: "Hours export", built: false },
];

const BASE: TrialWorld = {
  stage: "ngo_trial",
  ngo: "Harbor Kitchen",
  appUrl: "https://harbor-kitchen-shifts.example",
  volunteer: "Priya",
  sentOn: "30 Dec",
  parts: PARTS,
  reports: [],
  works: null,
  sentBack: null,
  tried: true,
};

const report = (
  id: string,
  part: string | null,
  text: string,
  sentAt: string,
  state: TrialReport["state"],
): TrialReport => ({ id, part, text, sentAt, keepTrying: true, about: null, state });

const BACK_NOTE = "The sign-up button does nothing on my phone, so volunteers cannot sign up.";

export function sampleTrial(start: TrialStart): TrialWorld {
  switch (start) {
    case "trial":
      return BASE;
    case "worked":
      return { ...BASE, works: { at: "Today 13:40" } };
    case "building":
      return { ...BASE, stage: "building", sentOn: null, tried: false };
    case "sentBack":
      return {
        ...BASE,
        stage: "building",
        sentBack: { part: "signup", note: BACK_NOTE, at: "today at 11:20" },
        reports: [
          {
            ...report("r1", "signup", BACK_NOTE, "Today 11:20", { kind: "sent" }),
            keepTrying: false,
          },
        ],
      };
    case "reports":
      return {
        ...BASE,
        reports: [
          report("r3", "coming", "The list shows last week’s names.", "Today 10:05", {
            kind: "sent",
          }),
          report("r2", "reminders", "The reminder came at 3 in the morning.", "Yesterday 16:30", {
            kind: "beingFixed",
          }),
          report("r1", "signup", "I could not pick Saturday.", "Mon 09:12", { kind: "fixed" }),
          report("r0", null, "Can the app be in Spanish too?", "Mon 09:15", {
            kind: "notChanged",
            reason:
              "This is a new wish, not a fault. I added it to the list of ideas for after the trial.",
          }),
        ],
      };
  }
}
```

### Command 14

```bash
git diff 3ba8d525 HEAD -- src/components/coordinator/pages/{NgoHome,NgoProgress}.tsx design/astra/src/coordinator/{CoordinatorShell.tsx,world.ts}
```

```text
diff --git a/design/astra/src/coordinator/CoordinatorShell.tsx b/design/astra/src/coordinator/CoordinatorShell.tsx
index 99d28272..b99fac34 100644
--- a/design/astra/src/coordinator/CoordinatorShell.tsx
+++ b/design/astra/src/coordinator/CoordinatorShell.tsx
@@ -4,11 +4,17 @@ import {
   writeCoordinatorRoute,
   type CoordinatorRoute,
 } from "@/components/coordinator";
+import { TrialProvider } from "@/components/ngo-trial";
+import { trialFixturePort, trialSelection } from "../ngo-trial/fixture-port";
 import { coordinatorFixturePort, coordinatorSelection } from "./fixture-port";
 
 export function CoordinatorShell() {
   const [selection] = useState(() => coordinatorSelection());
   const [port] = useState(() => coordinatorFixturePort(selection.scenario, selection.given));
+  const [trialPort] = useState(() => {
+    const start = trialSelection();
+    return start ? trialFixturePort(start) : null;
+  });
   const [route, setRoute] = useState<CoordinatorRoute>(selection.route);
 
   useEffect(() => {
@@ -24,9 +30,12 @@ export function CoordinatorShell() {
     setRoute(next);
   }
 
+  const screen = (
+    <CoordinatorScreen port={port} viewer={selection.viewer} route={route} navigate={navigate} />
+  );
   return (
     <div className="coordinator-shell" data-runtime="fixtures-only">
-      <CoordinatorScreen port={port} viewer={selection.viewer} route={route} navigate={navigate} />
+      {trialPort ? <TrialProvider port={trialPort}>{screen}</TrialProvider> : screen}
     </div>
   );
 }
diff --git a/design/astra/src/coordinator/world.ts b/design/astra/src/coordinator/world.ts
index a86cdb91..adbf9d27 100644
--- a/design/astra/src/coordinator/world.ts
+++ b/design/astra/src/coordinator/world.ts
@@ -1382,6 +1382,8 @@ function session(s: ServerState, viewer: Viewer) {
     });
   };
   const tail = "( again| now| please| tonight| for tonight)*[.!]*$";
+  const stopsAll =
+    /(stop|pause) (all|every)|(and|plus|also) (all|every)( the)?( running)? threads|stop everything|spend(s)? no|no credits|(stop|no more|don.t|do not) spend/i;
   const plain = (t: string) =>
     !t
       .replace(/\b(until|till|because|so that|while|without)\b.*$/i, "")
@@ -1797,7 +1799,7 @@ function session(s: ServerState, viewer: Viewer) {
       );
       return;
     }
-    if (!asks0 && !ruled && !holdStart(t)) {
+    if (!asks0 && !ruled && !holdStart(t) && !stopsAll.test(t)) {
       const keep = /\b(keep|stay|stays|remain|remains|leave)\b.*\b(off|paused|stopped)\b/i.test(t);
       const noStop = /(\bnot|n't|\bnever|dont)\b.*\b(pause|stop)/i.test(t);
       if (
@@ -2170,11 +2172,7 @@ function session(s: ServerState, viewer: Viewer) {
       );
       return;
     }
-    if (
-      /(stop|pause) (all|every)|(and|plus|also) (all|every)( the)?( running)? threads|stop everything|spend(s)? no|no credits|(stop|no more|don.t|do not) spend/i.test(
-        t,
-      )
-    ) {
+    if (stopsAll.test(t)) {
       if (/too much|(more|less) than|half|at most|\d+ ?%|limit|budget/i.test(t)) {
         chatWith(
           t,
@@ -4027,7 +4025,11 @@ function session(s: ServerState, viewer: Viewer) {
         const mine = openAsks.find((a) => ts.indexOf(a.tid) >= 0);
         const inv = ts.find(inThread);
         if (mine)
-          c.link = { label: "Answer Priya’s question", tone: "waiting", action: open("ngoHome") };
+          c.link = {
+            label: "Answer Priya’s question",
+            tone: "waiting",
+            action: { kind: "open", to: { view: "ngoHome", focus: "ask" } },
+          };
         else if (inv)
           c.link = { label: "Open the discussion", tone: "progress", action: open("thread", inv) };
       });
diff --git a/src/components/coordinator/pages/NgoHome.tsx b/src/components/coordinator/pages/NgoHome.tsx
index 4e7c1c3e..0eb39356 100644
--- a/src/components/coordinator/pages/NgoHome.tsx
+++ b/src/components/coordinator/pages/NgoHome.tsx
@@ -1,18 +1,32 @@
+import { useEffect, useRef } from "react";
 import { Button } from "@/components/ui/button";
 import { Input } from "@/components/ui/input";
 import { cn } from "@/lib/utils";
+import { TrialHome } from "@/components/ngo-trial";
 import { PageHeading } from "../parts";
 import type { NgoAsk, NgoSent } from "../port";
 import { useCoordinator, type NgoDraft } from "../state";
 import { testIds } from "../testids";
 
 export function NgoHome() {
-  const { world, go } = useCoordinator();
+  const { world, go, client, patch } = useCoordinator();
   const { ngo, project, badges } = world;
+  const asksRef = useRef<HTMLElement | null>(null);
+
+  useEffect(() => {
+    if (client.focus !== "ask") return;
+    asksRef.current?.scrollIntoView({ block: "start" });
+    patch({ focus: null });
+  }, [client.focus, patch]);
+
   return (
     <div className="flex max-w-[760px] flex-col gap-4">
       <PageHeading>Hi {project.ngo}</PageHeading>
-      <section className="flex flex-col gap-2.5 rounded-xl border bg-card px-4 py-3.5">
+      <TrialHome onSeeProgress={() => go({ view: "pm" })} />
+      <section
+        ref={asksRef}
+        className="flex scroll-mt-3 flex-col gap-2.5 rounded-xl border bg-card px-4 py-3.5"
+      >
         <h2 className="m-0 text-base font-bold">
           Questions from {project.volunteer}
           {badges.ngoHome > 0 && " · " + badges.ngoHome}
diff --git a/src/components/coordinator/pages/NgoProgress.tsx b/src/components/coordinator/pages/NgoProgress.tsx
index 52e4dbe7..28524a4a 100644
--- a/src/components/coordinator/pages/NgoProgress.tsx
+++ b/src/components/coordinator/pages/NgoProgress.tsx
@@ -1,5 +1,6 @@
 import { useEffect, useRef } from "react";
 import { cn } from "@/lib/utils";
+import { TrialProgress } from "@/components/ngo-trial";
 import type { BoardCard, Progress, Tone } from "../port";
 import { useCoordinator } from "../state";
 import { testIds } from "../testids";
@@ -38,6 +39,7 @@ export function NgoProgress() {
     <div className="flex max-w-[760px] flex-col">
       <h1 className="m-0 mb-1 text-[22px] font-bold">{board.title}</h1>
       <p className="m-0 mb-4 text-sm text-slate-600">{board.sub}</p>
+      <TrialProgress />
       <ProgressCard progress={world.ngo.progress} />
       <div ref={listRef} className="grid grid-cols-1 gap-3">
         {board.columns.map((column) => (
@@ -140,7 +142,7 @@ function ProgressCard({ progress }: { progress: Progress }) {
           <button
             type="button"
             data-testid={testIds.ngoProgressQuestions}
-            onClick={() => go({ view: "ngoHome" })}
+            onClick={() => go({ view: "ngoHome", focus: "ask" })}
             className="inline-flex min-h-9 items-center text-blue-700 underline"
           >
             <strong>{progress.questionsForNgo}</strong>&nbsp;from you
```

### Command 15

```bash
rg -n 'test\(|atTest|draft|undo' tests/at/suites/req-026/t-trial.test.ts
```

```text
3:import { atTest } from "./_bind.ts";
25:atTest("AT-026.43", "the NGO trial card and the building card", UI, {
64:atTest("AT-026.44", "the NGO reports a problem or sends the app back", UI, {
108:      await screen.shows(t("draft"), "the unsent report shows on the home page");
110:      await screen.page.click(t("draftDiscard"));
114:      await screen.shows(t("draft"), "the unsent report is still offered");
115:      await screen.page.click(t("draftContinue"));
127:      await screen.none("nothing is kept", "draft");
151:      await screen.none("the trial is over", "card", "reportOpen", "draft", "followDraft");
171:      await screen.shows(t("draft"), "the new report is kept");
176:      await screen.shows(t("draft"), "the new report stays");
178:      await screen.page.click(t("draftContinue"));
185:        "draft",
193:atTest("AT-026.45", "the NGO says the app works for it", UI, {
240:atTest("AT-026.46", "the NGO's reports and their states", UI, {
310:      const [newest] = (await screen.keys("report")).filter((key) => !/^r\d$/.test(key));
348:atTest("AT-026.47", "the build stages on the NGO progress page", UI, {
```

### Command 16

```bash
rg -n 'draft|undo|scroll' design/canvas/ngo-trial/project/Main.dc.html | cut -c1-180
```

```text
48:<sc-if value="{{ hasNewDraft }}" hint-placeholder-val="{{ false }}"><div data-testid="trial-draft" class="card" style="padding: 10px 12px; display: flex; align-items: center; ga
49:<sc-if value="{{ hasFollowDraft }}" hint-placeholder-val="{{ false }}"><div data-testid="trial-follow-draft" class="card" style="padding: 10px 12px; display: flex; align-items: 
65:<sc-if value="{{ worked }}" hint-placeholder-val="{{ false }}"><div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap"><p data-testid="trial-works-done" style
100:<sc-if value="{{ r.canUndo }}" hint-placeholder-val="{{ false }}"><button type="button" class="btn" data-testid="trial-fixed-undo" onClick="{{ r.undo }}" style="align-self: fle
190:  scrollTo(id) { setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: 'nearest' }); }, 120); }
222:      undo: () => this.setState({ follow: r.dropped || st.follow, reports: st.reports.map((x) => x.id === r.id ? Object.assign({}, x, { status: 'fixed', byYou: false, dropped: 
265:      openWorks: () => { this.setState({ worksOpen: true, flash: '' }); this.scrollTo('trial-works-ask'); },
273:      undoWorks: () => this.setState({ worked: '', flash: 'Taken back. Priya no longer sees that the app works for you.' }),
286:      cancelReport: () => { if (f.text.trim() !== '') { this.setState({ askDiscard: true }); return; } const back = f.about ? 'rep-' + f.about.id : ''; this.setState({ page: 'h
288:      discardYes: () => { const back = f.about ? 'rep-' + f.about.id : ''; this.setState({ page: 'home', [slot]: null, askDiscard: false }); if (back) this.scrollTo(back); },
```

### Command 17

```bash
git status --short --branch
```

```text
## HEAD (no branch)
```

### Command 18

```bash
head -40 src/components/ngo-trial/view.ts
```

```text
import type { BuildStage, Part, PartId, TrialReport, TrialWorld } from "./port";

export const SOMETHING_ELSE = "Something else";

export const OPEN_KINDS: readonly TrialReport["state"]["kind"][] = ["sent", "beingFixed", "fixed"];

export const isOpen = (report: TrialReport): boolean => OPEN_KINDS.includes(report.state.kind);

export function partName(world: TrialWorld, part: PartId | null): string {
  if (part === null) return SOMETHING_ELSE;
  return world.parts.find((p) => p.id === part)?.name ?? SOMETHING_ELSE;
}

export function reportOrder(world: TrialWorld): readonly TrialReport[] {
  const trial = world.stage === "ngo_trial";
  const rank = (report: TrialReport) =>
    trial && (report.state.kind === "fixed" || report.state.kind === "worksNow") ? 0 : 1;
  return world.reports
    .map((report, index) => ({ report, index }))
    .sort((a, b) => rank(a.report) - rank(b.report) || a.index - b.index)
    .map(({ report }) => report);
}

export type Tone = "muted" | "working" | "good" | "done" | "warn";

export function reportStatus(world: TrialWorld, report: TrialReport): { text: string; tone: Tone } {
  const volunteer = world.volunteer;
  switch (report.state.kind) {
    case "sent":
      return { text: `Sent to ${volunteer} · not looked at yet`, tone: "muted" };
    case "beingFixed":
      return { text: `${volunteer} is fixing it`, tone: "working" };
    case "fixed":
      return world.stage === "ngo_trial"
        ? { text: "Fixed · please try it again", tone: "good" }
        : { text: `Fixed · check it when ${volunteer} sends the app back`, tone: "good" };
    case "worksNow":
      return { text: "Fixed · you said it works now", tone: "done" };
    case "stillNotWorking":
      return {
```

### Command 19

```bash
cat src/components/ngo-trial/testids.ts
```

```text
export const trialIds = {
  card: "ngo-trial-card",
  stageLine: "trial-stage-line",
  seeProgress: "trial-see-progress",
  fixReady: "trial-fix-ready",
  tryApp: "trial-try",
  opened: "trial-opened",
  part: "trial-part",
  worksDone: "trial-works-done",
  worksUndo: "trial-works-undo",
  reportOpen: "trial-report-open",
  worksOpen: "trial-works-open",
  notOnline: "trial-not-online",
  worksAsk: "trial-works-ask",
  worksOpenReports: "trial-works-open-reports",
  worksConfirm: "trial-works-confirm",
  worksCancel: "trial-works-cancel",
  buildingCard: "trial-building-card",
  backNote: "trial-back-note",
  buildingProgress: "trial-building-progress",
  reports: "trial-reports",
  report: "trial-report",
  reportStatus: "trial-report-status",
  fixedUndo: "trial-fixed-undo",
  fixedOpened: "trial-fixed-opened",
  fixedTry: "trial-fixed-try",
  fixedOk: "trial-fixed-ok",
  fixedAgain: "trial-fixed-again",
  draft: "trial-draft",
  draftContinue: "trial-draft-continue",
  draftDiscard: "trial-draft-discard",
  followDraft: "trial-follow-draft",
  followContinue: "trial-follow-continue",
  followDiscard: "trial-follow-discard",
  flash: "trial-flash",
  flashClose: "trial-flash-close",
  reportForm: "trial-report-form",
  reportFixedPart: "trial-report-fixed-part",
  reportPart: "trial-report-part",
  reportAbout: "trial-report-about",
  reportText: "trial-report-text",
  reportKeep: "trial-report-keep",
  reportBlocks: "trial-report-blocks",
  reportSend: "trial-report-send",
  reportCancel: "trial-report-cancel",
  discardAsk: "trial-discard-ask",
  discardYes: "trial-discard-yes",
  discardNo: "trial-discard-no",
  reportMissing: "trial-report-missing",
  stage: "trial-stage",
  stageStep: "trial-stage-step",
  parts: "trial-parts",
  progressPretrial: "trial-progress-pretrial",
  progressBack: "trial-progress-back",
} as const;

export type TrialIdKey = keyof typeof trialIds;
export type TrialId = (typeof trialIds)[TrialIdKey];
```

### Command 20

```bash
sed -n '95,121p;244,285p' tests/at/suites/req-026/t-trial.test.ts
```

```text
      const [first] = await screen.keys("report");
      const report = await screen.report(first);
      expect(report).toContain("Shift sign-up form");
      expect(report).toContain("Saturday shows twice");
      expect(await screen.status(first), "the report reached the volunteer").toBe(
        "Sent to Priya · not looked at yet",
      );
      expect(await screen.text(t("stageLine")), "the stage stays").toContain("With you to try");

      await screen.openReport();
      await screen.pick("coming");
      await screen.write("Names missing");
      await screen.leave();
      await screen.shows(t("draft"), "the unsent report shows on the home page");
      await screen.none("the form is closed", "reportForm");
      await screen.page.click(t("draftDiscard"));
      await screen.shows(t("discardAsk"), "the strip's Discard asks first when something is typed");
      await screen.page.click(t("discardNo"));
      await screen.gone(t("discardAsk"), "Keep it keeps the unsent report");
      await screen.shows(t("draft"), "the unsent report is still offered");
      await screen.page.click(t("draftContinue"));
      expect(await screen.page.value(t("reportText")), "the unsent text is kept").toBe(
        "Names missing",
      );
      await screen.page.click(t("reportCancel"));
      await screen.shows(t("discardAsk"), "Discard asks first when something is typed");
      await screen.page.click(t("discardNo"));
      expect(await screen.keys("report"), "fixes waiting for a check come first").toEqual([
        "r1",
        "r3",
        "r2",
        "r0",
      ]);
      const r1 = await screen.report("r1");
      for (const words of ["Shift sign-up form", "I could not pick Saturday.", "Mon 09:12"])
        expect(r1, "part, text and time").toContain(words);
      expect(await screen.status("r1")).toBe("Fixed · please try it again");
      expect(await screen.status("r3")).toBe("Sent to Priya · not looked at yet");
      expect(await screen.status("r2")).toBe("Priya is fixing it");
      expect(await screen.status("r0")).toBe("Priya did not change the app");
      expect(await screen.report("r0"), "with the volunteer's reason").toContain(
        "Priya: “This is a new wish, not a fault.",
      );
      expect(await screen.report("r0")).toContain("Something else");

      expect(await screen.text(t("fixReady"))).toBe("1 fix is ready to try again");
      await screen.scrollMain(0);
      await screen.page.click(t("fixReady"));
      await screen.inView(await screen.keyedTrial("report", "r1"), "the link moves to the fix");

      await opensApp(screen, "fixedTry");
      await screen.shows(t("fixedOpened"), "the app opened beside the fix");
      await screen.none("only beside the button tapped", "opened");

      await screen.page.click(t("fixedAgain"));
      expect(await screen.text(t("reportFixedPart")), "the report keeps its part").toBe(
        "Part: Shift sign-up form",
      );
      expect(await screen.text(t("reportAbout"))).toContain("“I could not pick Saturday.”");
      await screen.none("the part is not asked again", "reportPart");
      await screen.page.click(t("reportCancel"));
      await screen.gone(t("reportForm"), "Discard closes the report");
      await screen.inView(await screen.keyedTrial("report", "r1"), "and returns to the old report");

      await screen.page.click(t("fixedAgain"));
      await screen.write("Saturday is still grey");
      await screen.leave();
      await screen.shows(t("followDraft"), "the unsent check is kept");
      expect(await screen.text(t("fixedOk"))).toBe("Shift sign-up form works now");
```

### Command 21

```bash
cat src/components/ngo-trial/scroll.ts
```

```text
export const reportAnchor = (id: string) => "rep-" + id;

export function scrollToReport(id: string) {
  window.setTimeout(
    () => document.getElementById(reportAnchor(id))?.scrollIntoView({ block: "start" }),
    0,
  );
}
```

### Command 22

```bash
bun -e 'console.log(require("playwright-core").chromium.executablePath())'
```

```text
/opt/pw-browsers/chromium-1248/chrome-linux64/chrome
```

### Command 23

```bash
cat src/components/ngo-trial/{TrialHome.tsx,TrialProgress.tsx} | rg 'className|flash|scroll|editing'
```

```text
import { scrollToReport } from "./scroll";
  useEffect(() => () => patch?.({ editing: null, askDiscard: false, worksOpen: false }), [patch]);
  if (client.editing && isTrial)
        <ReportForm slot={client.editing} />
  const { flash } = trial.client;
  if (!flash) return null;
      data-testid={trialIds.flash}
      className="fixed inset-x-3 top-[60px] z-40 mx-auto flex max-w-[736px] items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800 shadow-md"
      <span className="grow">{flash}</span>
        data-testid={trialIds.flashClose}
        onClick={() => trial.patch({ flash: "" })}
        className="inline-flex size-8 shrink-0 items-center justify-center"
        <X className="size-4" />
      className="flex flex-wrap items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2.5"
          className="flex grow flex-wrap items-center gap-2"
          <span className="grow text-sm">Throw away what you wrote?</span>
            className="min-h-11"
            className="min-h-11"
          <span className="grow text-sm">{text}</span>
            className="min-h-11"
            onClick={() => patch({ editing: slot, flash: "" })}
            className="min-h-11"
    if (client.worksOpen) askRef.current?.scrollIntoView({ block: "nearest" });
      className="flex flex-col gap-3 rounded-[14px] border border-violet-300 bg-violet-50 p-4"
      <h2 id="trial-h" className="m-0 text-lg font-bold">
      <p className="m-0 text-sm text-slate-700">
      <div className="flex flex-wrap items-center gap-2">
          className="m-0 grow text-[13px] font-semibold text-violet-700"
          className="min-h-11 px-1 text-[13px] font-semibold text-blue-700"
          onClick={() => scrollToReport(ready[0].id)}
          className="flex min-h-11 items-center text-left text-sm font-semibold text-green-700 underline"
      <Button asChild className="min-h-11">
        <p data-testid={trialIds.opened} className="m-0 text-[13px] text-slate-700">
      <div className="flex flex-col gap-1.5">
        <h3 className="m-0 text-sm font-bold">What to try</h3>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-slate-700">
          <p className="m-0 text-[13px] text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
            className="m-0 grow text-sm font-semibold text-green-800"
            className="min-h-11"
                flash: `Taken back. ${volunteer} no longer sees that the app works for you.`,
      <div className="flex flex-wrap gap-2">
              editing: "form",
              flash: "",
          className="min-h-11 flex-[1_1_140px] border-orange-300 bg-orange-50"
            onClick={() => patch({ worksOpen: true, flash: "" })}
            className="min-h-11 flex-[1_1_140px] border-green-300 bg-green-50"
      <p data-testid={trialIds.notOnline} className="m-0 text-[13px] text-slate-600">
          className="flex flex-col gap-2.5 rounded-xl border border-green-300 bg-background p-3"
          <h3 id="works-h" className="m-0 text-[15px] font-bold">
            <p data-testid={trialIds.worksOpenReports} className="m-0 text-sm text-orange-800">
          <p className="m-0 text-sm text-slate-700">
          <div className="flex flex-wrap gap-2">
              className="min-h-11"
                  flash: `Sent. ${volunteer} and ai4good see that the app works for you.`,
              className="min-h-11"
      className="flex flex-col gap-2 rounded-[14px] border bg-card p-4"
      <h2 className="m-0 text-lg font-bold">
      <p className="m-0 text-sm text-slate-700">
          className="m-0 rounded-lg bg-slate-50 px-2.5 py-2 text-sm text-slate-700"
        <p data-testid={trialIds.worksDone} className="m-0 text-sm text-green-800">
        className="min-h-11 self-start"
    <div className="mb-3.5 flex flex-col gap-3">
        className="m-0 flex list-none flex-col gap-1.5 p-0"
            className={cn(
              className={cn(
            <span className={cn("grow", step.now && "font-bold")}>{step.name}</span>
            <span className="text-xs text-slate-600">
        className="flex flex-col gap-2 rounded-[14px] border border-green-200 bg-green-50/50 p-3.5"
        <div className="flex items-baseline gap-2.5">
          <h2 className="m-0 grow text-base font-bold">Parts built</h2>
          <span className="text-2xl font-extrabold text-green-700">
          <p data-testid={trialIds.progressPretrial} className="m-0 text-[13px] text-slate-600">
          <p data-testid={trialIds.progressBack} className="m-0 text-[13px] text-orange-800">
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-slate-700">
```

### Command 24

```bash
cat tests/at/suites/req-026/_trial.ts | head -75
```

```text
import { expect } from "vitest";
import { eventually, shellUrl, useScreenDriver, type LocatorStep } from "../../harness/screen.ts";
import { TIER, type AtContext } from "../../harness/registry.ts";
import { trialIds, type TrialIdKey } from "../../../../src/components/ngo-trial/testids.ts";
import { AtPending } from "./_bind.ts";
import { CoordinatorScreen, id, testIds } from "./_screens.ts";

export { trialIds };

export type TrialStart = "trial" | "reports" | "building" | "sentBack" | "worked";

export const APP_URL = "https://harbor-kitchen-shifts.example";

export function t(key: TrialIdKey, extra: Omit<LocatorStep, "testId"> = {}): LocatorStep[] {
  return [{ testId: trialIds[key], ...extra }];
}

export class TrialScreen extends CoordinatorScreen {
  async keyedTrial(key: TrialIdKey, testKey: string): Promise<LocatorStep[]> {
    const position = await eventually(
      `a ${trialIds[key]} keyed ${testKey}`,
      async () => {
        const count = await this.page.count(t(key));
        for (let at = 0; at < count; at += 1)
          if ((await this.page.attribute(t(key, { position: at }), "data-testkey")) === testKey)
            return at;
        return -1;
      },
      (at) => at >= 0,
    );
    return t(key, { position });
  }

  async keys(key: TrialIdKey): Promise<string[]> {
    const count = await this.page.count(t(key));
    const all: string[] = [];
    for (let at = 0; at < count; at += 1)
      all.push((await this.page.attribute(t(key, { position: at }), "data-testkey")) ?? "");
    return all;
  }

  async none(what: string, ...keys: TrialIdKey[]): Promise<void> {
    for (const key of keys)
      expect(await this.page.count(t(key)), `${what}: no ${trialIds[key]}`).toBe(0);
  }

  async report(id: string): Promise<string> {
    return this.text(await this.keyedTrial("report", id));
  }

  async status(id: string): Promise<string> {
    return this.text([...(await this.keyedTrial("report", id)), { testId: trialIds.reportStatus }]);
  }

  async pick(partKey: string): Promise<void> {
    await this.page.click(await this.keyedTrial("reportPart", partKey));
  }

  async write(words: string): Promise<void> {
    await this.page.fill(t("reportText"), words);
  }

  async sendReport(): Promise<void> {
    await this.page.click(t("reportSend"));
    await this.gone(t("reportForm"), "the report is sent and the form closes");
  }

  async openReport(): Promise<void> {
    await this.page.click(t("reportOpen"));
    await this.shows(t("reportForm"), "the report form opens");
  }

  async home(): Promise<void> {
    await this.nav("ngohome");
    await this.shows(id(testIds.weeklyUpdate), "the NGO's home shows");
```

### Command 25

```bash
cat design/astra/src/ngo-trial/world.ts
```

```text
import type {
  ReportId,
  ReportState,
  TrialCommand,
  TrialReport,
  TrialWorld,
} from "../../../../src/components/ngo-trial/port";

const JUST_NOW = "Just now";
const NOW = "Today 14:05";

const setState = (world: TrialWorld, id: ReportId, state: ReportState): TrialWorld => ({
  ...world,
  reports: world.reports.map((r) => (r.id === id ? { ...r, state } : r)),
});

const stateOf = (world: TrialWorld, id: ReportId) =>
  world.reports.find((r) => r.id === id)?.state.kind;

export function applyTrial(world: TrialWorld, command: TrialCommand, seq: number): TrialWorld {
  if (world.stage !== "ngo_trial") return world;
  switch (command.kind) {
    case "report": {
      if (command.text.trim() === "") return world;
      const sent: TrialReport = {
        id: "n" + seq,
        part: command.part,
        text: command.text.trim(),
        sentAt: JUST_NOW,
        keepTrying: command.keepTrying,
        about: command.about,
        state: { kind: "sent" },
      };
      const rest = world.reports.map((r) =>
        r.id === command.about ? { ...r, state: { kind: "stillNotWorking" } as const } : r,
      );
      const next = { ...world, reports: [sent, ...rest] };
      return command.keepTrying
        ? next
        : {
            ...next,
            stage: "building",
            sentBack: { part: command.part, note: sent.text, at: "just now" },
          };
    }
    case "worksSay":
      return world.works ? world : { ...world, works: { at: NOW } };
    case "worksUndo":
      return { ...world, works: null };
    case "fixWorks":
      return stateOf(world, command.report) === "fixed"
        ? setState(world, command.report, { kind: "worksNow", at: NOW })
        : world;
    case "fixWorksUndo":
      return stateOf(world, command.report) === "worksNow"
        ? setState(world, command.report, { kind: "fixed" })
        : world;
  }
}
```

### Command 26

```bash
cat loop/items/item-637/architecture.md | tail -40
```

```text
  appUrl: string;
  volunteer: string;
  parts: Part[];
  reports: TrialReport[];
  works: { at: string } | null;
  sentBack: { part: PartId | null; note: string } | null;
  tried: boolean;               // false before the first trial
};
export type TrialCommand =
  | { kind: "report"; part: PartId | null; text: string; keepTrying: boolean; about: ReportId | null }
  | { kind: "worksSay" }
  | { kind: "worksUndo" }
  | { kind: "fixWorks"; report: ReportId }
  | { kind: "fixWorksUndo"; report: ReportId };
export type TrialPort = {
  load(): Promise<TrialWorld>;
  act(command: TrialCommand): Promise<TrialWorld>;
};
```

The reducer refuses what the PRD refuses: no report while the stage is `building`, no Undo
outside `ngo_trial`, a send-back only from `ngo_trial`.

## Files

- `src/components/ngo-trial/`: `port.ts`, `testids.ts` (every trial `data-testid` on the canvas
  copy, typed), `view.ts`, `state.tsx` (`TrialProvider`, `useTrial`), `TrialHome.tsx`,
  `ReportForm.tsx`, `Reports.tsx`, `TrialProgress.tsx`, `index.ts`.
- `design/astra/src/ngo-trial/`: `sample.ts` (Harbor Community Kitchen's shift app, Priya,
  six parts, four built, as on the canvas), `world.ts` (pure `(world, command) => world`),
  `fixture-port.ts` with a selection from the URL: `trial=trial|reports|building|sentBack|worked`
  beside `coordinator=ngo`, the canvas `start` prop.
- Shell: `design/astra/src/coordinator/CoordinatorShell.tsx` wraps the screen in
  `TrialProvider` when `trial=` is set.
- Tests: `tests/at/suites/req-026/t-trial.test.ts` and `_trial.ts`, on the coordinator helper
  `_screens.ts` and the shared screen harness, phone only (design decision 1).

## Sizes

Phone only, 390 by 844, as the NGO's coordinator pages are.
```

### Command 27

```bash
rg 'trial|ngo' tests/at/suites/req-026/t-trial.test.ts | head -20
```

```text
import { APP_URL, t, trialScreens, type TrialScreen } from "./_trial.ts";
const withTrial = trialScreens();
atTest("AT-026.43", "the NGO trial card and the building card", UI, {
    await withTrial(ctx, { trial: "trial" }, async (screen) => {
      await screen.shows(t("card"), "the trial card shows on the NGO's home");
      await screen.none("no building card during the trial", "buildingCard");
    await withTrial(ctx, { trial: "building" }, async (screen) => {
      await screen.none("no trial while building", "card", "backNote", "reportOpen");
    await withTrial(ctx, { trial: "sentBack" }, async (screen) => {
      await screen.none("no trial card", "card", "reportOpen", "worksOpen");
    await withTrial(ctx, { trial: "trial" }, async (screen) => {
      await screen.none("the trial is over", "card", "reportOpen", "draft", "followDraft");
    await withTrial(ctx, { trial: "reports" }, async (screen) => {
    await withTrial(ctx, { trial: "reports" }, async (screen) => {
    await withTrial(ctx, { trial: "worked" }, async (screen) => {
      await screen.shows(t("worksUndo"), "Undo lasts for the trial, not for the visit");
    await withTrial(ctx, { trial: "reports" }, async (screen) => {
    await withTrial(ctx, { trial: "reports" }, async (screen) => {
    await withTrial(ctx, { trial: "building", start: "pm" }, async (screen) => {
      const card = await screen.text(id(testIds.ngoProgress));
```

### Command 29

```bash
sed -n '73,95p' tests/at/suites/req-026/_trial.ts
```

```text
  async home(): Promise<void> {
    await this.nav("ngohome");
    await this.shows(id(testIds.weeklyUpdate), "the NGO's home shows");
  }

  async leave(): Promise<void> {
    await this.progress();
    await this.home();
  }

  async progress(): Promise<void> {
    await this.nav("pm");
    await this.shows(t("stage"), "the progress page shows the build stages");
  }
}

function useTrialScreens() {
  const driver = useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop",
  });
  return async function withTrial(
    ctx: AtContext<"req-026", "needs">,
```

### Command 30

```bash
sed -n '48,110p' src/components/ngo-trial/view.ts
```

```text

export const fixesReady = (world: TrialWorld): readonly TrialReport[] =>
  world.stage === "ngo_trial" ? reportOrder(world).filter((r) => r.state.kind === "fixed") : [];

export const fixReadyLabel = (count: number): string =>
  count === 1 ? "1 fix is ready to try again" : `${count} fixes are ready to try again`;

export function openReportsLine(world: TrialWorld): string | null {
  const open = world.reports.filter(isOpen);
  if (open.length === 0) return null;
  const names = open.map((r) => partName(world, r.part)).join(", ");
  return open.length === 1
    ? `1 report is still open: ${names}. Saying it works does not close it.`
    : `${open.length} reports are still open: ${names}. Saying it works does not close them.`;
}

const sentBackPart = (world: TrialWorld): PartId | null =>
  world.stage === "building" && world.sentBack ? world.sentBack.part : null;

export function partProgress(world: TrialWorld, part: Part): string {
  const volunteer = world.volunteer;
  const trial = world.stage === "ngo_trial";
  if (!part.built) return "being built";
  if (sentBackPart(world) === part.id) return `back with ${volunteer} to fix`;
  const open = world.reports.find((r) => r.part === part.id && isOpen(r));
  switch (open?.state.kind) {
    case "sent":
      return "built · you reported a problem";
    case "beingFixed":
      return `built · ${volunteer} is fixing a problem`;
    case "fixed":
      return trial
        ? "built · fixed, try it again"
        : `built · fixed, check it when ${volunteer} sends the app back`;
    default:
      return world.reports.some((r) => r.part === part.id && r.state.kind === "worksNow")
        ? "built · you said it works now"
        : trial
          ? "built · ready to try"
          : "built";
  }
}

export const builtCount = (world: TrialWorld): number =>
  world.parts.filter((p) => p.built && p.id !== sentBackPart(world)).length;

export type StageStep = {
  readonly id: BuildStage;
  readonly name: string;
  readonly now: boolean;
  readonly done: boolean;
};

const STAGES: readonly BuildStage[] = ["building", "ngo_trial", "online", "complete"];

export function stageSteps(world: TrialWorld): readonly StageStep[] {
  const volunteer = world.volunteer;
  const back = world.stage === "building" && world.sentBack !== null;
  const names: Record<BuildStage, string> = {
    building: back ? `Back with ${volunteer} to fix` : `${volunteer} builds a version to try`,
    ngo_trial: "You try it",
    online: "Online for your team",
    complete: "Complete",
```

### Command 31

```bash
rg -n 'focus|scroll|flash|draft' src/components/ngo-trial/TrialHome.tsx
```

```text
5:import { draftStarted, emptyDraft } from "./draft";
7:import { scrollToReport } from "./scroll";
38:  const { flash } = trial.client;
39:  if (!flash) return null;
43:      data-testid={trialIds.flash}
46:      <span className="grow">{flash}</span>
49:        data-testid={trialIds.flashClose}
51:        onClick={() => trial.patch({ flash: "" })}
104:            onClick={() => patch({ editing: slot, flash: "" })}
123:      {draftStarted(client.form, true) &&
126:          trialIds.draft,
128:          trialIds.draftContinue,
129:          trialIds.draftDiscard,
131:      {draftStarted(client.follow, false) &&
148:    if (client.worksOpen) askRef.current?.scrollIntoView({ block: "nearest" });
187:          onClick={() => scrollToReport(ready[0].id)}
239:                flash: `Taken back. ${volunteer} no longer sees that the app works for you.`,
256:              flash: "",
267:            onClick={() => patch({ worksOpen: true, flash: "" })}
305:                  flash: `Sent. ${volunteer} and ai4good see that the app works for you.`,
```

### Command 32

```bash
rg -n 'nav\(|ngohome|menu' tests/at/suites/req-026/_screens.ts | head -20
```

```text
21:export type NavKey = "chat" | "overview" | "questions" | "pm" | "dev" | "memory" | "ngohome";
152:    await this.page.click(id(testIds.menu));
153:    await this.shows(id(testIds.navBackdrop), "the menu opens");
156:  async nav(key: NavKey): Promise<void> {
159:    if (this.phone) await this.gone(id(testIds.navBackdrop), "the menu closes");
170:      await this.gone(id(testIds.navBackdrop), "the menu closes");
188:    else await this.nav("chat");
```

### Command 33

```bash
git diff 3ba8d525 HEAD -- .taskmaster/docs/acceptance/at-req-026.md | cut -c1-100
```

```text
diff --git a/.taskmaster/docs/acceptance/at-req-026.md b/.taskmaster/docs/acceptance/at-req-026.md
index e00f507c..bd941ce4 100644
--- a/.taskmaster/docs/acceptance/at-req-026.md
+++ b/.taskmaster/docs/acceptance/at-req-026.md
@@ -78,7 +78,7 @@ The volunteer's desktop and phone views and the NGO's phone view of the project
 The NGO's phone view while the build stage is NGO trial (REQ-005.5, d128). Each test names the `dat
 
 - **AT-026.43 (P0)** — Given a project whose build stage is `ngo_trial`, When the NGO opens its c
-- **AT-026.44 (P0)** — Given the trial card, When the NGO reports a problem (`trial-report-form`)
+- **AT-026.44 (P0)** — Given the trial card, When the NGO reports a problem (`trial-report-form`)
 - **AT-026.45 (P0)** — Given the trial card, When the NGO presses "This works for us", Then a que
 - **AT-026.46 (P0)** — Given the NGO's reports (`trial-reports`, `trial-report`), When the page o
 - **AT-026.47 (P0)** — Given the NGO's progress page of AT-026.41, which keeps its percentage, co
```

### Command 34

```bash
sed -n '150,161p' tests/at/suites/req-026/_screens.ts
```

```text
    if (!this.phone) return;
    if ((await this.page.count(id(testIds.navBackdrop))) > 0) return;
    await this.page.click(id(testIds.menu));
    await this.shows(id(testIds.navBackdrop), "the menu opens");
  }

  async nav(key: NavKey): Promise<void> {
    await this.openMenu();
    await this.page.click(id(`nav-${key}` as TestId));
    if (this.phone) await this.gone(id(testIds.navBackdrop), "the menu closes");
  }
```

### Command 35

```bash
sed -n '80,84p' .taskmaster/docs/acceptance/at-req-026.md
```

```text
- **AT-026.43 (P0)** — Given a project whose build stage is `ngo_trial`, When the NGO opens its coordinator home, Then the trial card (`ngo-trial-card`) says the app is with the NGO to try and not online (`trial-stage-line`), "Try your app" (`trial-try`) opens the app's address in a new tab and says so on the page (`trial-opened`), the built parts are listed (`trial-part`) with the parts not yet built named, and "This doesn't work" (`trial-report-open`) and "This works for us" (`trial-works-open`) are offered with a line that neither puts the app online (`trial-not-online`); When the build stage is `building`, Then no trial card shows and the building card (`trial-building-card`) says the volunteer sends the app when it is ready to try, or, after the NGO sent it back, repeats the NGO's note (`trial-back-note`).
- **AT-026.44 (P0)** — Given the trial card, When the NGO reports a problem (`trial-report-form`), Then "Send to Priya" (`trial-report-send`) stays disabled and says what is missing (`trial-report-missing`) until one part or "Something else" is picked (`trial-report-part`) and what happened is typed (`trial-report-text`); When the NGO keeps trying (`trial-report-keep`), Then the report reaches the assigned volunteer, shows under the NGO's reports as sent, and the stage stays `ngo_trial`; When the NGO says its team cannot use the app until it is fixed (`trial-report-blocks`, which says beforehand that the app goes back to the volunteer, and the send button then reads "Send the app back to Priya"), Then the NGO admin's `ngo_trial` → `building` move is recorded with the report as its note, and the home shows the building card, while an earlier "This works for us" statement stays on record; an unsent report survives leaving the page and shows on the home page with Continue and Discard (`trial-draft`, `trial-follow-draft` for an unsent check of a fix), whose Discard also asks first when something is typed, a new report never replaces an unsent check of a fix, Discard (`trial-report-cancel`) asks first when something is typed (`trial-discard-ask`) and then drops the open report and sends nothing, marking a fix as working drops an unsent check of that fix, and no report can be sent or continued while the stage is `building`.
- **AT-026.45 (P0)** — Given the trial card, When the NGO presses "This works for us", Then a question (`trial-works-ask`) says who sees the answer, that it does not put the app online, and which reports are still open (`trial-works-open-reports`); When the NGO confirms (`trial-works-confirm`), Then the statement is recorded with its time for the volunteer and platform admins and shown (`trial-works-done`), the build stage stays `ngo_trial`, the NGO can still report a problem, and Undo (`trial-works-undo`) removes the statement while the build stage is `ngo_trial`; "Not yet" (`trial-works-cancel`) records nothing.
- **AT-026.46 (P0)** — Given the NGO's reports (`trial-reports`, `trial-report`), When the page opens, Then fixes waiting for the NGO's check come first, and each report shows its part, its text, its time and its state (`trial-report-status`): sent, being fixed, fixed and waiting for the NGO's check, works now, still not working, or not changed with the volunteer's reason; a link near the top (`trial-fix-ready`) counts the fixes waiting for a check and moves to the first of them; during `building` a fixed report says it can be checked when the app comes back; on a fixed report during the trial, "Try your app" (`trial-fixed-try`) says beside it that the app opened, "<part> works now" (`trial-fixed-ok`) records that with Undo (`trial-fixed-undo`) while the build stage is `ngo_trial`, and Undo brings back an unsent check of that fix, and "Still not working" (`trial-fixed-again`) opens a report about that fix that keeps its part (`trial-report-fixed-part`, `trial-report-about`), marks the old report as still not working when sent, and returns to the old report on Discard (`trial-report-cancel`); a report just marked "works now" stays first while its Undo applies.
- **AT-026.47 (P0)** — Given the NGO's progress page of AT-026.41, which keeps its percentage, counts, answers owed and weekly steps, When it opens after the PRD closed, Then it adds the four build stages (`trial-stage`, `trial-stage-step`) show which one is now and which are done, the parts built are counted against all the project's parts, and each part says whether it is built, ready to try, reported, being fixed, fixed, back with the volunteer to fix, or still being built; after the NGO sent the app back, the page says which part went back and that it is not counted as built (`trial-progress-back`), or, when the report named no part, repeats the NGO's note; before the first trial the page says that the volunteer checks the built parts before sending the app (`trial-progress-pretrial`).
```

### Command 36

```bash
cat src/components/ngo-trial/TrialHome.tsx | head -42
```

```text
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportForm } from "./ReportForm";
import { draftStarted, emptyDraft } from "./draft";
import { Reports } from "./Reports";
import { scrollToReport } from "./scroll";
import { useTrial, type Slot, type Trial } from "./state";
import { trialIds } from "./testids";
import { fixesReady, fixReadyLabel, openReportsLine, partName } from "./view";

export function TrialHome({ onSeeProgress }: { onSeeProgress: () => void }) {
  const trial = useTrial();
  const patch = trial?.patch;
  useEffect(() => () => patch?.({ editing: null, askDiscard: false, worksOpen: false }), [patch]);
  if (!trial) return null;
  const { world, client } = trial;
  const isTrial = world.stage === "ngo_trial";
  if (client.editing && isTrial)
    return (
      <>
        <Flash trial={trial} />
        <ReportForm slot={client.editing} />
      </>
    );
  return (
    <>
      <Flash trial={trial} />
      {isTrial && <DraftStrips trial={trial} />}
      {isTrial && <TrialCard trial={trial} onSeeProgress={onSeeProgress} />}
      {world.stage === "building" && <BuildingCard trial={trial} onSeeProgress={onSeeProgress} />}
      <Reports />
    </>
  );
}

function Flash({ trial }: { trial: Trial }) {
  const { flash } = trial.client;
  if (!flash) return null;
  return (
    <div
      role="status"
```

### Command 37

```bash
rg 'ngoProgressQuestions|navItem' src/components/coordinator/testids.ts
```

```text
  ngoProgressQuestions: "ngo-progress-questions",
```

### Command 44

```bash
pgrep -af '^.*node .*vite .*--port 4597$'
```

```text
10152 node /home/user/ai4good/.claude/worktrees/item-637-adv-codex/node_modules/.bin/vite --config design/astra/vite.config.ts --configLoader native --port 4597
```

### Command 45

```bash
git status --short --branch
```

```text
## HEAD (no branch)
```

### Command 46

```bash
kill -TERM 10152
```

```text
(no output)
```
