**I found nine board defects, two conflicts in the written requirements, and one gap in acceptance coverage.** The most serious defect lets Priya accept a request as a new version and then decline the same request. Another lets Maya start a change through an old chat button after Priya has locked the screen.

Three checks passed or produced only the known failures. **The loop verification did not run any tests.** Vite failed while writing its temporary configuration to read-only `node_modules`. The clone was clean after the review.

## Board findings

The numbers below follow the Playwright command in the reproduction section. I shortened the printed output to the lines that prove each finding.

### 1. Priya can accept and decline the same request

`VolRequest` → Decline → type a reason → choose the first scope option → Accept → send the pending reason. The decline handler overwrites the decision after acceptance has already created version 2 and added scope. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:441)

**Printed**

```text
You accepted Maya’s request as Shift details v2. Maya is asked to look again.
“Bring a friend” is now a requirement in the kitchen’s plan (must have).
You declined Maya’s request. She sees your reason: “Out of scope”
```

**Required by AT-036.24 (request decisions)** — One decision. After acceptance, the decline composer should close or reject the stale submission. Maya should see the accepted request and the version to review.

### 2. An old chat answer bypasses the lock after sign-off

On `NgoFirst`, Maya asks to bring a friend. While the AI waits for clarification, she can say “Looks right” and Priya can approve. The old answer button still creates a change request and offers Send to Priya. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:508)

**Printed**

```text
It is locked, so it stays as you see it | Should a friend take one of the places?
Send to Priya | … Your “Looks right” is taken back until this is settled.
Approved, being built | Priya approved this screen | It is locked, so it stays as you see it
```

**Required by AT-036.28 (changes after approval)** — The approved version and approval stay in place. A late answer can lead to a problem report. Only Priya can start the next draft. The board should never tell Maya her approval was withdrawn while showing the same screen as approved.

### 3. List Retry draws a failed screen without credit

On `VolDrafting`, I retried My shifts from the list and finished both pending drawings before adding credit. The same retry from the individual screen correctly waited. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:732)

**Printed**

```text
25% of the steps done: 3 of 4 drafted, 0 OK by Maya, 0 signed off
Waiting for credit
The project has no credit left.

Individual screen retry: This screen waits for credit
```

**Required by AT-036.27 (credit waits)** — My shifts must wait for credit from either entry point. After the already running drawing finishes, the list should show **2 of 4 drafted** until credit arrives.

### 4. Maya gets a new drawing while the project has no credit

On `NgoNoCredit`, I opened My shifts and sent “Make this button blue”. The no-credit branch calls the same code that creates and displays a picture. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:479)

**Printed**

```text
Approved, waits for credit | Send to Priya
Priya reads your words and the picture above.
I wrote your request and drew an example of it.
The kitchen adds credit
```

**Required by AT-036.27 (credit waits)** — Maya can send the words. The picture waits for credit. The board should say that drawing is waiting and omit the claim that it already drew an example.

### 5. Two controls bypass the duplicate screen name check

On `VolReady`, I removed Shift details, added a new screen with that name, then restored the old screen. On `VolList`, I added Cancel a shift by hand, then used the coverage action to draft it again. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:743)

**Printed**

```text
[ 'Find a shift', 'Shift details', 'My shifts', 'Sign in', 'Shift details' ]
[ 'Find a shift', 'Shift details', 'My shifts', 'Sign in',
  'Cancel a shift', 'Cancel a shift' ]
```

**Required by AT-036.19 (screen inventory)** — Each name should occur once. Restore and coverage drafting should detect the existing name and explain the conflict before adding another screen.

### 6. Accepting Maya’s request skips the AI test users

On `VolRequest`, I accepted the request, waited 1.9 seconds, confirmed a second change, and waited another 1.9 seconds. The ordinary confirmation schedules a report after 1.4 seconds. The request acceptance path creates a version and schedules no report. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:405)

**Printed**

```text
You accepted Maya’s request as Shift details v2.
You confirmed Shift details v3.
They tapped through v3 and every button worked. …
```

**Required by requirement 036 (AI test users) and AT-036.22 (version testing)** — Both `They tapped through v2 …` and `They tapped through v3 …` should appear. The requirement applies after each version.

### 7. Dropping the displayed request also deletes a separate chat draft

On `NgoFirst`, I typed a chat message, switched to Ask for a change, typed another message, and tapped Looks right. The warning quoted only the second message. Dropping it cleared both composers. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:676)

**Printed**

```text
You wrote something and did not send it
“Drop this second one”
Keep writing
Drop it, the screen looks right
chat after drop ""
```

**Required by AT-036.20 and AT-036.23 (unsent text)** — `chat after drop "Keep my first message"`. If approval requires discarding both messages, Maya must see both before deciding.

### 8. Reload loses unsent text

On `NgoFirst`, I typed into the composer and reloaded the page.

**Printed**

```text
before Please use blue
after ""
```

**Required by AT-036.20 (draft preservation)** — `after "Please use blue"`. The case explicitly includes reload.

### 9. The no-screen route has no board state or confirmation

`VolReady` let me remove three of four screens. On the last one, the remove control disappeared. The board starts with four screens and requires more than one for removal. I found no empty-list confirmation in the board logic. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:228) [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:818)

**Printed**

```text
screens 1 remove 0
228 … order: ['find', 'details', 'mine', 'signin']
818 canRemove: !s.signed && m.order.length > 1 && !m.removing
no screen controls []
```

**Required by AT-036.19 (empty inventory)** — A board state showing zero screens, Add a screen, and a way to confirm that none are needed. Confirmation must count as the last sign-off. The written trigger also differs. The requirement says the PRD names no screen. The case says the PRD has no technical scope. A PRD can contain technical work without a user interface. [Requirement 036](/tmp/int/codex/.taskmaster/docs/requirements/req-036.md:62) [Acceptance case](/tmp/int/codex/.taskmaster/docs/acceptance/at-req-036.md:57)

## Other conflicts and missing coverage

### 10. The accepted friend request can record the opposite criterion

I chose “No, friends are extra” on `NgoFirst`, sent the request, and ran Priya’s acceptance. The volunteer’s acceptance handler uses one fixed criterion for every friend request, regardless of the answer. [Main.dc.html](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:410)

**Printed by Playwright and the source check**

```text
Your friend does not use up a place.
207 const FRIENDCRIT = 'A volunteer can bring a friend, and the friend takes one more place.';
410 … concat([r.scope ? FRIENDCRIT : r.text])
```

**Required by AT-036.24 (recording new scope)** — If Priya accepts this choice as new scope, the criterion must say the friend **does not use up a place**. The preview and the plan must agree.

### 11. The planning package is specified both as a one-time write and as a rewrite

**Printed by the document check**

```text
44 The planning package is written once after the last screen sign-off …
60 When a screen is reopened, the job waits, and it runs again after the last sign-off.
68 The next last sign-off writes the plan again from the current versions, with no duplicate items.
```

**Required by AT-036.30 (reopening the plan)** — Write once per accepted set of versions. After reopening and signing off again, update the plan from the current versions while retaining existing items. The unqualified “once” in the requirement conflicts with the rerun. [Requirement 036](/tmp/int/codex/.taskmaster/docs/requirements/req-036.md:44) [Acceptance case](/tmp/int/codex/.taskmaster/docs/acceptance/at-req-036.md:68)

### 12. No case checks the three equal progress steps

**Printed by Playwright and the document check**

```text
42% of the steps done: 4 of 4 drafted, 1 OK by Maya, 0 signed off
60 Each screen has three equal steps: drawn, "Looks right", and signed off.
progress assertions []
```

**Required coverage** — Assert that `VolReady` shows **42%** for five completed steps out of twelve. A request on the one approved screen should return it to drawn and show **33%**. The board calculates the percentage, and the new cases omit that calculation. [Board calculation](/tmp/int/codex/design/canvas/ui-design/project/Main.dc.html:696) [Progress requirement](/tmp/int/codex/.taskmaster/docs/requirements/req-036.md:60)

## Checks and command log

| Command | Shortened output | Required result |
|---|---|---|
| `pwsh -File loop/assemble-pure.ps1 -Check` | `VERIFY OK 29 REQ headings … CHECK OK assembly reproduces prd-mvp.md exactly` | Passed |
| `pwsh -File loop/decomp/check-tree.ps1` | `req-001 missing=[50 51]` · `req-004 missing=[75 82 83] extra=[12 13 15 80]` · `req-007 missing=[45 46]` · `GRAPH OK … 29 nodes` · `RESULT: 3 FAILURE(S)` | Only the three known failures. Requirements 010, 026 and 036 passed with 35, 42 and 31 cases. |
| `bun run at:check req-036` | `31 P0 in the acceptance file, 31 registered in the suite` · `RESULT: 31 P0 ids in bijection` | Passed |
| `bun run at:verify req-036 --tier loop --expect` | `EROFS: read-only file system, open '/tmp/int/codex/node_modules/.vite-temp/vitest.config.ts.timestamp-….mjs'` · `vitest produced no report (exit 1)` · `exited with code 4` | Vitest should produce a report matching the expected manifest. **Unverified due to the read-only dependency directory.** |
| `git diff --stat 5d16a8d1f137b6045c8184489ad33137c9b886b4 HEAD` | `55 files changed, 2761 insertions(+), 200 deletions(-)` | Reviewed the requested range |
| `git diff -U0 5d16a8d1 HEAD -- .taskmaster/docs/prd-mvp.md \| rg "^-"` | Removed the old turn-based design section and the earlier workspace, sign-off and planning wording. | No unrelated PRD rollback found |
| `git diff 5d16a8d1 HEAD -- design/astra/screens.json` | UI Design points to the canvas copy and review | Examined the changed screen entry |
| `git rev-parse 5d16a8d1 HEAD` | `5d16a8d1f137b6045c8184489ad33137c9b886b4` · `b5ac471a305105f7c1c8287f942e6b3abb0e2f9f` | Base and reviewed head identified |
| `git status -sb` and `git status --short` | Branch `claude/project-thread-bg6760`, final short status empty | Clean clone |
| `cat .claude/pstack-models.md` | `defaults: 3` and project model assignments | Read project instructions |
| `curl -sS http://127.0.0.1:4390/VolReady.dc.html \| head -c 500` | `Ready to sign off`, `start="ready"` | Board served correctly |

I also ran `git diff --check 5d16a8d1 HEAD | head -10`. It printed trailing whitespace at `Main.dc.html:815`. I excluded it from the findings as requested.

### Exact Playwright command

This reruns the board findings in report order, with the friend decision and progress checks at the end. I also ran the same interactions separately with full page text and button IDs while isolating the failures. Those probes showed the request controls, the four initial screens, the 44-pixel controls on `VolReady`, and the output quoted above.

```bash
node <<'JS'
const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{
const b=await chromium.launch({args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844}});
const go=async n=>{
 await p.goto('http://127.0.0.1:4390/'+n+'.dc.html',{waitUntil:'domcontentloaded'});
 await wait(450);
};
const wait=n=>p.waitForTimeout(n), t=k=>p.getByTestId('design-'+k);
const click=async(...keys)=>{for(const k of keys)await t(k).first().click()};
const fill=s=>t('composer-input').fill(s), play=s=>p.getByText(s,{exact:true}).click();
const lines=async re=>console.log((await p.locator('body').innerText()).split('\n').filter(x=>re.test(x)).join(' | '));
const add=async name=>{
 await click('screen-add');await t('screen-add-name').fill(name);
 await click('screen-add-save');await wait(1850);
};
const names=async()=>console.log((await t('screen-item').allInnerTexts()).map(x=>x.split('\n')[1]));
try{
await go('VolRequest');
await click('request-decline');await fill('Out of scope');
await click('scope-choice','request-accept','composer-send');
await lines(/You accepted|You declined/);
await go('NgoFirst');await click('welcome-close');await t('screen-badge').nth(1).click();
await click('request-change');await fill('Bring a friend');await click('composer-send','looks-right');
await play('Priya approves');await lines(/locked|Should a friend/);
await play('No, friends are extra');await lines(/taken back|Send to Priya/);
await click('request-send');await lines(/Approved|Waiting for Priya|Sent\.|Priya approved|locked/);
await go('VolDrafting');await click('draft-retry');
await play('The next draft finishes');await play('The next draft finishes');
await lines(/drafted|no credit|Waiting for credit/);
await go('NgoNoCredit');await t('screen-badge').nth(2).click();
await fill('Make this button blue');await click('composer-send');
await lines(/credit|drew an example|Send to Priya/);
await go('VolReady');await click('details-toggle','screen-remove','screen-remove-confirm');
await add('Shift details');await click('coverage-restore');await names();
await go('VolList');await add('Cancel a shift');await click('coverage-add');await names();
await go('VolRequest');await click('scope-choice','request-accept');await wait(1900);
await fill('Add another button');await click('composer-send','draft-confirm');await wait(1900);
await lines(/You accepted|You confirmed|tapped through/);
await go('NgoFirst');await click('welcome-close');await fill('Keep my first message');
await click('request-change');await fill('Drop this second one');await click('looks-right');
console.log(await t('look-unsent').innerText());
await click('unsent-drop');console.log('chat after drop',JSON.stringify(await t('composer-input').inputValue()));
await go('VolReady');
for(let i=0;i<3;i++)await click('details-toggle','screen-remove','screen-remove-confirm','screen-item');
await click('details-toggle');console.log('screens',await t('screen-badge').count(),'remove',await t('screen-remove').count());
await go('NgoFirst');await click('welcome-close');await fill('Please use blue');
console.log('before',await t('composer-input').inputValue());
await p.reload({waitUntil:'domcontentloaded'});console.log('after',JSON.stringify(await t('composer-input').inputValue()));
await go('VolDrafting');await t('screen-item').nth(2).click();await click('draft-retry');
await lines(/credit|drawing|waits/);
await go('VolReady');await click('screen-list-open');await lines(/steps done/);
await go('NgoFirst');await click('welcome-close');await t('screen-badge').nth(1).click();
await fill('Bring a friend');await click('composer-send');await play('No, friends are extra');await click('request-send');await play('Priya makes your change');
await lines(/does not use up/);
}finally{await b.close()}
})();
JS
```

### Exact document and source checks

I used `rg` and `sed` to inspect the individual handlers, cases, contract, review record, change order, requirements, and test runner. The following commands reproduce the comparisons behind the findings.

```bash
python - <<'PY'
import re
a=open('.taskmaster/docs/acceptance/at-req-036.md').read().splitlines()
m=open('design/canvas/ui-design/project/Main.dc.html').read().splitlines()
r=open('.taskmaster/docs/requirements/req-036.md').read().splitlines()
for n in (44,60,62): print(n,r[n-1])
for n in (57,68):print(n,a[n-1][-255:])
for n in (207,228,410,818):print(n,m[n-1][:190])
print('progress assertions',re.findall('percent|%|three equal|three steps', ' '.join(a[56:69])))
print('friend branches',[l.strip()[:135] for l in m if 'friend:' in l and 'how' in l])
print('no screen controls', sorted(set(re.findall('design-[a-z-]*(?:empty|none|no-screen)[a-z-]*',' '.join(m)))))
PY
```

This printed the excerpts in findings 9–12, both friend choices, `progress assertions []`, and `no screen controls []`.

```bash
python - <<'PY'
import subprocess as s, re, json, collections
base='5d16a8d1f137b6045c8184489ad33137c9b886b4'
for f in ['loop/state/decisions.jsonl','.taskmaster/docs/acceptance/at-req-026.md','.taskmaster/docs/acceptance/at-req-036.md']:
 def ids(x):
  return collections.Counter([json.loads(l)['id'] for l in x.splitlines() if l] if f.endswith('jsonl') else re.findall(r'^- \*\*(AT-[\d.]+)',x,re.M))
 a,b=ids(s.check_output(['git','show',base+':'+f]).decode()),ids(open(f).read())
 print(f,'lost',list(a-b),'added',list(b-a),'duplicates',[k for k in b if b[k]>1])
a=open(f).read()
m=open('design/canvas/ui-design/project/Main.dc.html').read()
print('missing',set(re.findall(r'`([a-z-]+)`',a[a.index('AT-036.19'):]))-set(re.findall(r'design-[a-z-]+|preview-[a-z-]+|planning-package[-a-z]*',m)))
for l in s.check_output(['git','diff','-U0',base,'HEAD','--','.taskmaster/docs/prd-mvp.md']).decode().splitlines():
 if l.startswith('@@'):print(l.split('@@')[1])
for n,l in enumerate(open('.taskmaster/docs/requirements/req-036.md'),1):
 if n in [44,60,62]:print(n,l.strip())
for l in a.splitlines():
 if 'AT-036.19 (P0)' in l or 'AT-036.30 (P0)' in l:print(l[-300:])
PY
```

**Printed, shortened**

```text
decisions.jsonl lost [] added ['d132'] duplicates []
at-req-026.md lost [] added [] duplicates []
at-req-036.md lost [] added ['AT-036.19', …, 'AT-036.31'] duplicates []
missing set()
-360 +360
-493 +493
-497 +497
-509 +509
-629 +629
-647,19 +647,29
```

The decision and acceptance ID changes match the intended additions. Every test ID named in the new cases appears in the board source. The PRD diff touched the six expected sections. The pending cases and failed Vitest startup leave backend authorization, simultaneous sign-off, billing, and build deduplication unverified.