Four confirmed findings were reproduced against the running sample-data shell on port 4322. Baseline `bun run typecheck` and `bun run at:verify req-014 --tier loop --expect` both pass, and no direct database calls exist in the volunteer home files.

---

### Finding 1: `signed-out` history entries break the profile Discard dialog (leaves it stuck open) and cause Save profile to bounce back into the profile editor

- **Where:** [navigation.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/src/components/volunteer-home/navigation.ts#L248-L258) (`signed-out` pushes a history entry while `popped` ignores `"signed-out"`), [VolunteerHomeScreen.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/src/components/volunteer-home/VolunteerHomeScreen.tsx#L101-L136) (`at.current` advances onto `"signed-out"` and `move.how === "return"` calls `history.back()`).
- **Exact command** (run while `bunx vite --config design/astra/vite.config.ts --configLoader native --host 127.0.0.1 --port 4322` is running):
```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const BASE = "http://127.0.0.1:4322";
const browser = await chromium.launch({ headless: true });

// Repro 1a: Back onto signed-out entry while dirty leaves Discard dialog stuck open
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=prd#volunteer-home`);
  await page.getByTestId("home-heading").waitFor();
  await page.getByTestId("account-button").click();
  await page.getByTestId("account-sign-out").click();
  await page.getByTestId("signed-out-sign-in").waitFor();
  await page.getByTestId("signed-out-sign-in").click();
  await page.getByTestId("home-heading").waitFor();
  await page.goBack();
  await page.waitForTimeout(150);
  await page.getByTestId("profile-edit").click();
  await page.getByTestId("profile-form").waitFor();
  await page.getByTestId("profile-form-bio").fill("Unsaved edit");
  await page.goBack();
  await page.getByTestId("profile-form-discard").waitFor();
  await page.getByTestId("profile-form-discard-yes").click();
  await page.waitForTimeout(300);
  console.log("1a Back->signed-out->Discard:", {
    discardStillOpen: await page.getByTestId("profile-form-discard").count(),
    formStillOpen: await page.getByTestId("profile-form").count(),
    homeShown: await page.getByTestId("home-heading").count(),
    bioValue: await page.getByTestId("profile-form-bio").inputValue(),
  });
  await ctx.close();
}

// Repro 1b: Forward onto signed-out entry then Save bounces back into profile editor
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=profile#volunteer-home`);
  await page.getByTestId("profile-form").waitFor();
  await page.getByTestId("account-button").click();
  await page.getByTestId("account-sign-out").click();
  await page.getByTestId("signed-out-sign-in").waitFor();
  await page.getByTestId("signed-out-sign-in").click();
  await page.getByTestId("home-heading").waitFor();
  await page.goBack();
  await page.waitForTimeout(150);
  await page.goBack();
  await page.getByTestId("profile-form").waitFor();
  await page.goForward();
  await page.waitForTimeout(150);
  await page.getByTestId("profile-form-bio").fill("Saved bio bounced");
  await page.getByTestId("profile-form-save").click();
  await page.waitForTimeout(600);
  console.log("1b Forward->signed-out->Save:", {
    formStillOpen: await page.getByTestId("profile-form").count(),
    homeShown: await page.getByTestId("home-heading").count(),
    bannerShown: await page.getByTestId("home-banner").count(),
    bioInForm: await page.getByTestId("profile-form-bio").inputValue(),
  });
  await ctx.close();
}

await browser.close();
'
```
- **Output printed:**
```text
1a Back->signed-out->Discard: {
  discardStillOpen: 1,
  formStillOpen: 1,
  homeShown: 0,
  bioValue: 'Unsaved edit'
}
1b Forward->signed-out->Save: {
  formStillOpen: 1,
  homeShown: 0,
  bannerShown: 0,
  bioInForm: 'Saved bio bounced'
}
```
- **Output the intent requires:**
  - In `1a` (AT-014.15): pressing `profile-form-discard-yes` closes `profile-form-discard` (`discardStillOpen: 0`), drops the unsaved edit, and leaves the profile editor (`formStillOpen: 0, homeShown: 1`).
  - In `1b` (AT-014.14): pressing `profile-form-save` returns to the home (`formStillOpen: 0, homeShown: 1`) with `home-banner` saying `"Your profile is saved."` (`bannerShown: 1`).

---

### Finding 2: Leaving/discarding or editing while `saveProfile` is in flight corrupts navigation and state (yanks user back into the editor and silently drops edits)

- **Where:** [VolunteerHomeScreen.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/src/components/volunteer-home/VolunteerHomeScreen.tsx#L197-L210) (`save()` has no in-flight cancellation/generation check), [navigation.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/src/components/volunteer-home/navigation.ts#L234-L240) (`saved` unconditionally runs `goTo("home", "return")`), [ProfileEditor.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/src/components/volunteer-home/ProfileEditor.tsx#L281-L318) (inputs and Cancel remain active during `form.saving`).
- **Exact command** (run while dev server on 4322 is running):
```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const BASE = "http://127.0.0.1:4322";
const browser = await chromium.launch({ headless: true });

// Repro 2a (default test pace = 300ms): Cancel -> Discard while save is in flight
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=prd#volunteer-home`);
  await page.getByTestId("home-heading").waitFor();
  await page.getByTestId("profile-edit").click();
  await page.getByTestId("profile-form").waitFor();
  await page.getByTestId("profile-form-bio").fill("Bio saved while discarded");
  await page.getByTestId("profile-form-save").click();
  await page.getByTestId("profile-form-cancel").click();
  await page.getByTestId("profile-form-discard").waitFor();
  await page.getByTestId("profile-form-discard-yes").click();
  await page.getByTestId("home-heading").waitFor();
  const rightAfterDiscard = {
    homeShown: await page.getByTestId("home-heading").count(),
    bioOnCard: await page.getByTestId("profile-bio").innerText(),
  };
  await page.waitForTimeout(500);
  const afterSaveResolves = {
    homeShown: await page.getByTestId("home-heading").count(),
    formShown: await page.getByTestId("profile-form").count(),
    bioInForm: (await page.getByTestId("profile-form-bio").count()) ? await page.getByTestId("profile-form-bio").inputValue() : null,
  };
  console.log("2a Discard during save (default test pace):", { rightAfterDiscard, afterSaveResolves });
  await ctx.close();
}

// Repro 2b: Edit bio while save is in flight -> edit silently dropped
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=prd&pace=demo#volunteer-home`);
  await page.getByTestId("home-heading").waitFor();
  await page.getByTestId("profile-edit").click();
  await page.getByTestId("profile-form").waitFor();
  await page.getByTestId("profile-form-bio").fill("First bio");
  await page.getByTestId("profile-form-save").click();
  await page.getByTestId("profile-form-bio").fill("Second bio typed while saving");
  await page.waitForTimeout(1000);
  console.log("2b Edit during save:", {
    banner: await page.getByTestId("home-banner").innerText(),
    bioOnCard: await page.getByTestId("profile-bio").innerText(),
  });
  await ctx.close();
}

await browser.close();
'
```
- **Output printed:**
```text
2a Discard during save (default test pace): {
  rightAfterDiscard: {
    homeShown: 1,
    bioOnCard: 'Front-end developer in Lisbon. I like small tools that save busy people time.'
  },
  afterSaveResolves: {
    homeShown: 0,
    formShown: 1,
    bioInForm: 'Bio saved while discarded'
  }
}
2b Edit during save: { banner: 'Your profile is saved.', bioOnCard: 'First bio' }
```
- **Output the intent requires:**
  - In `2a` (AT-014.15): while saving, either leaving/discarding is blocked until save finishes, or an already-left screen is never yanked back into `profile-form` (`homeShown: 1, formShown: 0`).
  - In `2b` (AT-014.14 / AT-014.15): fields should not accept new edits that get silently dropped on save completion — either inputs are locked while saving, or edits made after clicking Save are not silently discarded when the earlier request resolves.

---

### Finding 3: Unsaved profile edits are silently lost without asking on browser history navigation (`popstate`) to any non-`volunteerHome` entry

- **Where:** [VolunteerHomeScreen.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/src/components/volunteer-home/VolunteerHomeScreen.tsx#L109-L111) (`const target = pageOf(event.state); if (!target) return;` skips the dirty guard whenever `event.state` belongs to another route in the shell or a `VolunteerHomeShell` outside placeholder).
- **Exact command** (run while dev server on 4322 is running):
```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const BASE = "http://127.0.0.1:4322";
const browser = await chromium.launch({ headless: true });

// Repro 3a: Browser Back from dirty profile to prior same-document shell route (#dashboard)
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=profile#dashboard`);
  await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = "volunteer-home"; });
  await page.getByTestId("profile-form").waitFor();
  await page.getByTestId("profile-form-bio").fill("Unsaved edit");
  await page.goBack();
  await page.waitForTimeout(300);
  console.log("3a Back to #dashboard when dirty:", {
    hash: await page.evaluate(() => location.hash),
    discardOpen: await page.getByTestId("profile-form-discard").count(),
    formStillOpen: await page.getByTestId("profile-form").count(),
  });
  await ctx.close();
}

// Repro 3b: Multi-step Forward jump from dirty profile to VolunteerHomeShell outside placeholder
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=prd#volunteer-home`);
  await page.getByTestId("home-heading").waitFor();
  await page.getByTestId("profile-edit").click();
  await page.getByTestId("profile-form").waitFor();
  await page.getByTestId("profile-form-cancel").click();
  await page.getByTestId("home-heading").waitFor();
  await page.getByTestId("project-open-prd").click();
  await page.getByTestId("next-screen").waitFor();
  await page.getByTestId("next-screen-back").click();
  await page.getByTestId("home-heading").waitFor();
  await page.goBack();
  await page.getByTestId("profile-form").waitFor();
  await page.getByTestId("profile-form-bio").fill("Unsaved edit");
  await page.evaluate(() => history.go(2));
  await page.waitForTimeout(300);
  console.log("3b history.go(2) to PRD placeholder when dirty:", {
    nextScreenShown: await page.getByTestId("next-screen").count(),
    discardOpen: await page.getByTestId("profile-form-discard").count(),
    formStillOpen: await page.getByTestId("profile-form").count(),
  });
  await ctx.close();
}

await browser.close();
'
```
- **Output printed:**
```text
3a Back to #dashboard when dirty: { hash: '#dashboard', discardOpen: 0, formStillOpen: 0 }
3b history.go(2) to PRD placeholder when dirty: { nextScreenShown: 1, discardOpen: 0, formStillOpen: 0 }
```
- **Output the intent requires:** Unsaved profile edits are never discarded without asking on browser Back or Forward (AT-014.15 / intent): both navigations must hold the user on `profile-form` (`formStillOpen: 1`) and open `profile-form-discard` (`discardOpen: 1`) before leaving.

---

### Finding 4: Browser Forward after accepting an invitation re-opens the stale Invitation placeholder and allows declining an already-accepted project

- **Where:** [VolunteerHomeShell.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/design/astra/src/VolunteerHomeShell.tsx#L148-L156) (`popstate` renders stale `volunteerHomeOutside` even after the invitation was answered) and [volunteer-home-fixture-port.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-agy/design/astra/src/volunteer-home-fixture-port.ts#L91-L94) (`decline()` sets `notice = "declined"` without checking whether an invitation is still open).
- **Exact command** (run while dev server on 4322 is running):
```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const BASE = "http://127.0.0.1:4322";
const browser = await chromium.launch({ headless: true });

// Repro 4: Forward after accepting an invitation re-opens stale invitation placeholder -> Decline produces contradictory state
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/?scenario=invited#volunteer-home`);
await page.getByTestId("invitation-open").click();
await page.getByTestId("next-screen-accept").click();
await page.getByTestId("project-card").waitFor();
await page.goForward();
await page.getByTestId("next-screen-decline").waitFor();
await page.getByTestId("next-screen-decline").click();
await page.getByTestId("home-heading").waitFor();
console.log("4 Forward after accept -> decline:", {
  banner: await page.getByTestId("home-banner").innerText(),
  projectCardCount: await page.getByTestId("project-card").count(),
  homeEmptyCount: await page.getByTestId("home-empty").count(),
});
await ctx.close();
await browser.close();
'
```
- **Output printed:**
```text
4 Forward after accept -> decline: {
  banner: 'You declined the invitation. ai4good will look for another match for you.',
  projectCardCount: 1,
  homeEmptyCount: 0
}
```
- **Output the intent requires:** After an invitation is accepted, the volunteer cannot decline it via a stale Forward entry and never sees a `"You declined the invitation..."` banner alongside an active `project-card` (AT-014.09: either the project is accepted with no invitation remaining, or declined with neither card shown and `home-empty` visible).

---

### Commands run and outputs

1. `git diff origin/main...HEAD --stat`
   - Exit 0: 34 files changed, 3801 insertions(+), 64 deletions(-).
2. `bun run typecheck`
   - Exit 0: `typecheck OK: all four projects clean`.
3. `bun run at:verify req-014 --tier loop --expect`
   - Exit 0: `16 P0: 9 green, 7 red, 0 missing`; `AT-014.08` through `AT-014.16` green; `AT-014.01` through `AT-014.07` red (`AtPending`); matched `tests/at/expected/req-014.json` exactly.
4. `bunx vite --config design/astra/vite.config.ts --configLoader native --host 127.0.0.1 --port 4322` (started as daemon, later stopped)
   - `VITE v7.3.2 ready in 191 ms` at `http://127.0.0.1:4322/`.
5. Exploratory Playwright probes 1–7 (`node --input-type=module` against `http://127.0.0.1:4322`)
   - Exit 0:
     - `PROBE 1A (Forward to signed-out -> Discard): { discardStillOpen: 1, formStillOpen: 1, homeShown: 0, signedOutShown: 0, bioValue: 'Unsaved edit 1A' }`
     - `PROBE 1B (Back to signed-out -> Discard): { discardStillOpen: 1, formStillOpen: 1, homeShown: 0, signedOutShown: 0, bioValue: 'Unsaved edit 1B' }`
     - `PROBE 2A (Discard during save): { rightAfterDiscard: { homeShown: 1, formShown: 0, bioOnCard: 'Front-end developer in Lisbon. I like small tools that save busy people time.' }, afterSaveResolves: { homeShown: 0, formShown: 1, banner: null, bioInForm: 'Bio saved while discarded', bioOnCard: null } }`
     - `PROBE 2B (Edit during save): { homeShown: 1, banner: 'Your profile is saved.', bioOnCard: 'First bio' }`
     - `PROBE 3 (Dialogs click outside & focus): { accOutside: { open: 0, activeTestId: 'account-button' }, accClickSelf: { open: 0, activeTestId: 'account-button' }, discardOutside: { open: 0, bioValue: 'Dirty', activeTestId: 'profile-form-bio' }, discardHeaderHomeKeep: { activeTestId: 'profile-form-bio' } }`
     - `PROBE 4 (Keyboard typing in hours): { after25: '2.5', afterNeg3: '-3', after1e1: '1e1', after6dot: '6' }`
     - `PROBE 5 (Back to #dashboard when dirty): { hash: '#dashboard', formStillOpen: 0, discardOpen: 0 }`
     - `PROBE 6 (beforeunload when dirty): { dialogs: [ 'beforeunload' ], bioStillThere: 'Dirty for unload' }`
     - `PROBE 7 (Forward after accept -> decline): { reOpened: 1, afterDecline: { banner: 'You declined the invitation. ai4good will look for another match for you.', projectCardCount: 1, homeEmptyCount: 0 } }`
6. Exploratory Playwright probes 8B & 12 (`node --input-type=module`, timed out on same-URL `page.goto` in probe 9 before split)
   - `PROBE 12 (Save after signed-out forward): { formStillOpen: 1, homeShown: 0, bannerShown: 0, bioInForm: 'Saved bio bounced' }`
   - `PROBE 8B (Sign out + Discard during save, then sign in): { bioOnCard: 'Bio during signout' }`
7. `git diff origin/main...HEAD -- design/astra/src/App.tsx design/astra/src/components.tsx design/astra/src/styles.css design/astra/src/tailwind.css tests/at/harness/screen.ts tests/at/harness/screen-host.mjs tests/at/suites/req-014/_bind.ts tests/at/suites/req-014/_fixture.ts tests/at/suites/req-014/z-pending.test.ts tests/at/expected/req-014.json`
   - Exit 0: inspected all hunks on modified files.
8. Exploratory Playwright probes 9–11 (separate contexts on `http://127.0.0.1:4322`)
   - Exit 0:
     - `PROBE 9A (Phone touch dialogs): { phoneAccTapOutside: { open: 0, activeTestId: 'account-button' }, phoneAccEscapeAfterText: { open: 0, activeTestId: 'account-button' }, phoneDiscardTapOutside: { open: 0, bio: 'Dirty phone', activeTestId: 'profile-back' } }`
     - `PROBE 9B`: `scrollWidth: 390, innerWidth: 390` across all 7 scenarios and 40-char unbroken skill; `project-unread-badge` measured `137x32` (matches `min-height:32px` in `design/canvas/volunteer-home/project/Main.dc.html`).
     - `PROBE 10 (Read answers after PRD close): { afterClose: '2 new answers you have not read · 2 questions not answered before the PRD closed. 2 of 4 answered.', hasReadBtn: 1, afterRead: 'No unread answers · 2 questions not answered before the PRD closed. 2 of 4 answered.' }`
     - `PROBE 11 (Account open on dirty profile -> click outside): { note: 'You have unsaved profile changes. We ask before anything discards them.', accountOpen: 0, discardOpen: 0, bio: 'Dirty', activeTestId: 'account-button' }`
9. Multi-step dirty history jump probe (`history.go(2)` to PRD placeholder)
   - Exit 0: `PROBE (Dirty profile -> history.go(2) to PRD placeholder): { nextScreenShown: 1, discardOpen: 0, formStillOpen: 0 }`; `After returning back: { homeShown: 0, formShown: 1, bioInForm: 'Front-end developer in Lisbon. I like small tools that save busy people time.' }`.
10. `grep -rn "supabase\|createClient\|from(" src/components/volunteer-home/ design/astra/src/VolunteerHomeShell.tsx design/astra/src/volunteer-home-*.ts || echo "No DB imports found"`
    - Exit 0: `No DB imports found`.
11. `ls -la design/canvas/volunteer-home/project/`, `grep -n -C 8 "project-unread-badge" design/canvas/volunteer-home/project/Main.dc.html`, and `data-testid` diff between `Main.dc.html` and `src/components/volunteer-home/testids.ts` (followed by `rm -f` of the temporary diff lists)
    - Exit 0: confirmed `project-unread-badge` uses `min-height:32px` in canvas and all screen `data-testid` handles match.
12. Account focus / body `pointer-events` / hours `badInput` probe (`node --input-type=module`)
    - Exit 0:
      - `CHECK 3/4/7: { afterAccountWork: { scrollBefore: 729, scrollAfter: 0, activeTestId: 'home-heading', bodyPointerEvents: 'auto' }, afterDiscardKeepFromAccount: { activeTestId: 'profile-form-bio', bodyPointerEvents: 'auto', canEditBio: true } }`
      - `CHECK 8 (typing 6e then Save): { after6e: '', dirtyAfter6e: true, homeShown: 0, errorSummary: 'Fix 1 problem before you save:\nHours a week: Enter a whole number of hours from 1 to 40.' }`
13. Standalone repros for Findings 1, 2, 3, and 4
    - Exit 0: exact commands and outputs reported in Findings 1–4 above.
14. Stopped Vite dev server on 4322 and ran `git status --short`
    - Exit 0: no output (worktree clean).