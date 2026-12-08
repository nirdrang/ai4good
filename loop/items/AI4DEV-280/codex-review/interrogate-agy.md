# Interrogation Report — AI4DEV-280 (sign-in screen build)

Scope: `git diff origin/main...HEAD -- src design tests` in `/home/user/ai4good/.claude/worktrees/interrogate-agy`.

All 7 findings below were reproduced against the real code in this worktree.

---

## Findings

### 1. `SignInStep` never renders `draft.failure`, silently swallowing `AuthPort` refusals from Google/GitHub sign-in and sign-in resend

`src/components/sign-in/AuthScreen.tsx` routes `signInWith` (`port.continueWith(provider, null)`) through `call(...)` and `resendFromSignIn` (`port.resendConfirmation(email)`) through `mail(...)`. On any non-`too-soon` refusal (such as `{ kind: "unavailable", message }`), both helpers dispatch `{ type: "failed", message }` into `draft.failure`. Unlike every other step view, `src/components/sign-in/SignInStep.tsx` does not render `<Failure message={draft.failure} />`, so the failure is completely invisible.

**Command** (run from worktree root; bundles `src/components/sign-in/index.ts` and mounts `AuthScreen` in Chromium with an `AuthPort` returning `{ ok: false, refusal: { kind: "unavailable", message } }`):

```bash
node --input-type=module -e '
import { execFileSync } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const entry = join(process.cwd(), ".auth-probe-entry.tsx");
const out = join(process.cwd(), ".auth-probe-bundle.js");
try {
  writeFileSync(entry, `
import React, { useState, useCallback } from "react";
import { createRoot } from "react-dom/client";
import { AuthScreen, type AuthPort, type AuthSession, type Step } from "./src/components/sign-in/index.ts";
function Harness({ scenario }: { scenario: string }) {
  const [step, setStep] = useState<Step>("sign-in");
  const [port] = useState<AuthPort>(() => ({
    async session() { return { kind: "signed-out" } as AuthSession; },
    subscribe() { return () => {}; },
    async signUp() { return { ok: false, refusal: { kind: "unavailable", message: "Auth service unavailable." } }; },
    async resendConfirmation() { return { ok: false, refusal: { kind: "unavailable", message: "Email service unavailable." } }; },
    async signIn() {
      if (scenario === "signin-resend-unavailable") return { ok: false, refusal: { kind: "unconfirmed", email: "dana@harborkitchen.org" } };
      return { ok: false, refusal: { kind: "unavailable", message: "Sign-in unavailable." } };
    },
    async continueWith() { return { ok: false, refusal: { kind: "unavailable", message: "Google sign-in is temporarily unavailable." } }; },
    async linkGithub() { return { ok: false, refusal: { kind: "unavailable", message: "Unavailable" } }; },
    async finishNgo() { return { ok: false, refusal: { kind: "unavailable", message: "Unavailable" } }; },
    async finishVolunteer() { return { ok: false, refusal: { kind: "unavailable", message: "Unavailable" } }; },
    async finishLater() { return { ok: true, value: undefined }; },
    async requestReset() { return { ok: true, value: undefined }; },
    async saveNewPassword() { return { ok: false, refusal: { kind: "unavailable", message: "Unavailable" } }; },
    async signOut() { return { ok: true, value: undefined }; },
  }));
  const navigate = useCallback((next: Step) => setStep(next), []);
  const onSignedIn = useCallback(() => setStep("home"), []);
  return <AuthScreen port={port} step={step} navigate={navigate} back={null} onSignedIn={onSignedIn} />;
}
(window as any).__mount = (scenario: string) => { createRoot(document.getElementById("root")!).render(<Harness scenario={scenario} />); };
`);
  execFileSync("bun", ["build", entry, "--outfile", out, "--target", "browser"], { cwd: process.cwd(), stdio: "pipe" });
  const browser = await chromium.launch({ headless: true });
  for (const scenario of ["signin-oauth-unavailable", "signin-resend-unavailable"]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.setContent("<!doctype html><html><body><div id=\"root\"></div></body></html>");
    await page.addScriptTag({ path: out });
    await page.evaluate((s) => window.__mount(s), scenario);
    await page.waitForTimeout(100);
    if (scenario === "signin-oauth-unavailable") {
      await page.getByTestId("signin-google").click();
      await page.waitForTimeout(100);
      const body = await page.locator("body").innerText();
      console.log("PORT PROBE:", scenario, "=>", JSON.stringify({ showsErrorText: body.includes("Google sign-in is temporarily unavailable."), alertCount: await page.locator("[role=alert]").count() }));
    } else {
      await page.getByTestId("signin-email").fill("dana@harborkitchen.org");
      await page.getByTestId("signin-password").fill("Harbor-2026");
      await page.getByTestId("signin-submit").click();
      await page.getByTestId("signin-resend-confirmation").waitFor();
      await page.getByTestId("signin-resend-confirmation").click();
      await page.waitForTimeout(100);
      const body = await page.locator("body").innerText();
      console.log("PORT PROBE:", scenario, "=>", JSON.stringify({ showsEmailUnavailableError: body.includes("Email service unavailable."), stillOnSignIn: await page.getByTestId("signin-form").isVisible() }));
    }
    await ctx.close();
  }
  await browser.close();
} finally {
  rmSync(entry, { force: true });
  rmSync(out, { force: true });
}
'
```

**Observed output:**

```text
PORT PROBE: signin-oauth-unavailable => {"showsErrorText":false,"alertCount":0}
PORT PROBE: signin-resend-unavailable => {"showsEmailUnavailableError":false,"stillOnSignIn":true}
```

**Output the intent requires:**

`AuthPort` (`src/components/sign-in/port.ts`) defines `{ kind: "unavailable"; message: string }` so screen wiring can swap the transport without touching the components (`loop/items/AI4DEV-280/design.md`). `SignInStep` must render the refusal alert so `showsErrorText: true` (`alertCount >= 1`) for failed `continueWith` and `showsEmailUnavailableError: true` for failed `resendConfirmation`.

---

### 2. `AuthScreen.signUp` fails to open `check-email` on a `too-soon` refusal unless `AuthPort.signUp` mutates `session` on refusal

In `src/components/sign-in/AuthScreen.tsx:200-213`, when `port.signUp(...)` returns `{ ok: false, refusal: { kind: "too-soon", retryInSeconds: 45 } }`, `AuthScreen` calls `await port.session()` and adopts that session before calling `go("check-email", { resent: false, confirmWait })`. This only works against `auth-fixture-world.ts` because the fixture secretly mutates `session` to `awaiting-confirmation` even when returning `{ ok: false, refusal: { kind: "too-soon" } }`. Against any `AuthPort` that leaves `session` as `{ kind: "signed-out" }` on a refused `signUp`, `resolveStep("check-email", { session: { kind: "signed-out" }, ... })` immediately redirects back to `"sign-up"`, leaving the user on `sign-up` with no error, no countdown, and no `check-email` screen.

**Command** (same `AuthScreen` + custom `AuthPort` probe with `signUp` returning `{ ok: false, refusal: { kind: "too-soon", retryInSeconds: 45 } }` and `session()` remaining `{ kind: "signed-out" }`):

```bash
# Run in the same port-probe harness above with scenario = "signup-too-soon":
# signUp() => { ok: false, refusal: { kind: "too-soon", retryInSeconds: 45 } }, session() => { kind: "signed-out" }
```

**Observed output:**

```text
PORT PROBE: signup-too-soon => {"onCheckEmail":false,"onSignUp":true,"mentionsCountdownOrWait":false,"alertCount":0}
```

**Output the intent requires:**

Per `loop/items/AI4DEV-280/round-2-fixes.md` item 1 ("A form submit refused with too-soon (sign-up again, reset again) still opens its 'Check your email' step, since a link is already on its way, with the countdown running") and `loop/items/AI4DEV-280/design.md` (screen wiring swaps the transport without touching components): `onCheckEmail: true`, `onSignUp: false`, and `mentionsCountdownOrWait: true` (showing the 45-second wait on `check-email`), without relying on a refused `port.signUp` call mutating `port.session()`.

---

### 3. `refusedPassword` is never cleared, falsely rejecting valid passwords on later resets

`src/components/sign-in/draft.ts` stores `refusedPassword` when `saveNewPassword` returns `same-password`, and `src/components/sign-in/ResetSteps.tsx:136` flags `draft.password === draft.refusedPassword` as `SAME_PASSWORD`. Neither `saveNewPassword` success (`AuthScreen.tsx:366`) nor `arrive` (`draft.ts:129-147`) clears `refusedPassword`. After Dana gets a `same-password` refusal on `Harbor-2026` and saves `Harbor-2027`, opening a reset for Sam (`sam.rivera@gmail.com`, whose password is `Rivera-2026`) and typing `Harbor-2026` immediately marks `new-password` invalid with `"Choose a password different from your current one."` before Sam even submits.

**Command** (against `design/astra/dist` served on `127.0.0.1:4173`):

```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const BASE = "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/?scenario=forgot&pace=test#auth/forgot`);
await page.getByTestId("forgot-email").fill("dana@harborkitchen.org");
await page.getByTestId("forgot-submit").click();
await page.getByTestId("preview-reset-link").click();
await page.getByTestId("new-password").fill("Harbor-2026");
await page.getByTestId("new-password-submit").click();
await page.waitForTimeout(100);
const err1 = await page.getByTestId("new-password-form").innerText();
await page.getByTestId("new-password").fill("Harbor-2027");
await page.getByTestId("new-password-submit").click();
await page.getByTestId("signin-form").waitFor();
await page.getByTestId("forgot-password").click();
await page.getByTestId("forgot-email").fill("sam.rivera@gmail.com");
await page.getByTestId("forgot-submit").click();
await page.getByTestId("preview-reset-link").click();
await page.getByTestId("new-password").fill("Harbor-2026");
const invalidBeforeSubmit = await page.getByTestId("new-password").getAttribute("aria-invalid");
const formTextBeforeSubmit = await page.getByTestId("new-password-form").innerText();
console.log("TEST: 2A-refusedPassword-leaks-across-resets =>", JSON.stringify({
  danaSawSamePw: err1.includes("Choose a password different from your current one."),
  samInvalidBeforeSubmit: invalidBeforeSubmit,
  samShowsSamePwErrorBeforeSubmit: formTextBeforeSubmit.includes("Choose a password different from your current one."),
}));
await browser.close();
'
```

**Observed output:**

```text
TEST: 2A-refusedPassword-leaks-across-resets => {"danaSawSamePw":true,"samInvalidBeforeSubmit":"true","samShowsSamePwErrorBeforeSubmit":true}
```

**Output the intent requires:**

Per `loop/items/AI4DEV-280/round-1-fixes.md` item 4, `"Choose a password different from your current one."` is shown only when the auth service refuses the current password. On a new reset session, `samInvalidBeforeSubmit: "false"` and `samShowsSamePwErrorBeforeSubmit: false`.

---

### 4. Saving a new password does not populate `signin-email` from `session.email`, leaving `signin-email` blank (or wrong) while focusing `signin-password`

In `src/components/sign-in/AuthScreen.tsx:364-368`, when `saveNewPassword` succeeds it sets `pendingFocus.current = "#signin-password"` and navigates to `sign-in` with `"Password changed. Enter your new password below."`, but it does not copy `session.email` into `draft.email`. If `draft.email` was cleared (e.g., via `Create an account`, or opening a reset link in a fresh tab) or changed before opening the reset link, `ResetStep` shows `For dana@harborkitchen.org.` from `session.email`, then after saving lands on `sign-in` with focus in `signin-password` while `signin-email` is empty.

**Command** (against `design/astra/dist` served on `127.0.0.1:4173`):

```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const BASE = "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${BASE}/?scenario=forgot&pace=test#auth/forgot`);
await page.getByTestId("forgot-email").fill("dana@harborkitchen.org");
await page.getByTestId("forgot-submit").click();
await page.getByTestId("reset-sent-to-sign-in").click();
await page.getByTestId("to-sign-up").click();
await page.getByTestId("preview-reset-link").click();
const resetText = await page.getByTestId("new-password-form").innerText();
await page.getByTestId("new-password").fill("Harbor-2027");
await page.getByTestId("new-password-submit").click();
await page.getByTestId("signin-notice").waitFor();
const emailVal = await page.getByTestId("signin-email").inputValue();
const activeId = await page.evaluate(() => document.activeElement?.id);
console.log("TEST: 2B-reset-lands-on-signin-with-wrong-email =>", JSON.stringify({
  resetTextHasDana: resetText.includes("dana@harborkitchen.org"),
  emailValAfterReset: emailVal,
  activeId,
}));
await browser.close();
'
```

**Observed output:**

```text
TEST: 2B-reset-lands-on-signin-with-wrong-email => {"resetTextHasDana":true,"emailValAfterReset":"","activeId":"signin-password"}
```

**Output the intent requires:**

Per `design/canvas/sign-in/review.md` round 3 and `AT-001.48`, sign-in after a password reset puts the cursor straight into `signin-password` so the user can enter their new password and sign in for that account: `emailValAfterReset: "dana@harborkitchen.org"` with `activeId: "signin-password"`.

---

### 5. In-flight auth requests ignore step navigation (link clicks and browser Back), yanking the user off the new screen and leaking `pendingFocus`

`src/components/sign-in/AuthScreen.tsx:147-153` (`answer`) drops stale responses only when `version.current` changes — which only happens in `adopt()` when the *session* changes, never when the user navigates to another step via browser Back or any navigation button that stays enabled while `busy` (`header-sign-in`, `intro-sign-in`, `change-email`, `forgot-password`, `to-sign-up`, `forgot-to-sign-in`, `reset-sent-to-sign-in`). When a call finishes after navigation, it hijacks the user's current route — or, on a wrong-password refusal after navigating to `forgot`, sets `pendingFocus.current = "#signin-password"` which is never cleared on `forgot` (`AuthScreen.tsx:137`) and steals focus from `h1` the next time `sign-in` opens.

**Command** (against `design/astra/dist` served on `127.0.0.1:4173` with `pace=demo`):

```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const BASE = "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });

// 1A: Pending signUp yanks user off sign-in
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=sign-up&pace=demo#auth/sign-up`);
  await page.getByTestId("type-ngo").click();
  await page.getByTestId("signup-email").fill("alice@example.org");
  await page.getByTestId("signup-password").fill("Password-1");
  await page.getByTestId("signup-submit").click();
  await page.getByTestId("intro-sign-in").click();
  const hashRightAfter = await page.evaluate(() => location.hash);
  const onSignInRightAfter = await page.getByTestId("signin-form").isVisible();
  await page.waitForTimeout(1000);
  console.log("TEST: 1A-pending-signup-yanks-from-signin =>", JSON.stringify({
    hashRightAfter, onSignInRightAfter,
    hashLater: await page.evaluate(() => location.hash),
    onCheckEmailLater: await page.getByTestId("check-email").isVisible(),
  }));
  await ctx.close();
}

// 1B: Pending signIn yanks user off forgot-password
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=sign-in&pace=demo#auth/sign-in`);
  await page.getByTestId("signin-email").fill("dana@harborkitchen.org");
  await page.getByTestId("signin-password").fill("Harbor-2026");
  await page.getByTestId("signin-submit").click();
  await page.getByTestId("forgot-password").click();
  const hashRightAfter = await page.evaluate(() => location.hash);
  await page.waitForTimeout(1000);
  console.log("TEST: 1B-pending-signin-yanks-from-forgot =>", JSON.stringify({
    hashRightAfter,
    hashLater: await page.evaluate(() => location.hash),
    onHome: await page.getByTestId("signed-in-home").isVisible(),
  }));
  await ctx.close();
}

// 1C: Pending forgot-submit yanks user off sign-in
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=forgot&pace=demo#auth/forgot`);
  await page.getByTestId("forgot-email").fill("dana@harborkitchen.org");
  await page.getByTestId("forgot-submit").click();
  await page.getByTestId("forgot-to-sign-in").click();
  const hashRightAfter = await page.evaluate(() => location.hash);
  await page.waitForTimeout(1000);
  console.log("TEST: 1C-pending-forgot-yanks-from-signin =>", JSON.stringify({
    hashRightAfter,
    hashLater: await page.evaluate(() => location.hash),
    onResetSent: await page.getByTestId("reset-sent").isVisible(),
  }));
  await ctx.close();
}

// 1D: Pending wrong-password refusal leaks pendingFocus="#signin-password" across forgot -> sign-in
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=sign-in&pace=demo#auth/sign-in`);
  await page.getByTestId("signin-email").fill("dana@harborkitchen.org");
  await page.getByTestId("signin-password").fill("Wrong-Pass-1");
  await page.getByTestId("signin-submit").click();
  await page.getByTestId("forgot-password").click();
  await page.waitForTimeout(1000);
  const hashOnForgot = await page.evaluate(() => location.hash);
  await page.getByTestId("forgot-to-sign-in").click();
  await page.waitForTimeout(100);
  const activeTag = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    id: document.activeElement?.id,
    testId: document.activeElement?.getAttribute("data-testid"),
  }));
  console.log("TEST: 1D-pending-signin-wrongpw-to-forgot =>", JSON.stringify({ hashOnForgot, activeTag }));
  await ctx.close();
}

// Browser Back while signIn is pending
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?scenario=sign-in&pace=demo#auth/sign-up`);
  await page.getByTestId("intro-sign-in").click();
  await page.getByTestId("signin-email").fill("dana@harborkitchen.org");
  await page.getByTestId("signin-password").fill("Harbor-2026");
  await page.getByTestId("signin-submit").click();
  await page.goBack();
  const hashAfterBack = await page.evaluate(() => location.hash);
  await page.waitForTimeout(900);
  console.log("BACK DURING BUSY:", JSON.stringify({
    hashAfterBack,
    hashLater: await page.evaluate(() => location.hash),
    onHome: await page.getByTestId("signed-in-home").isVisible(),
  }));
  await ctx.close();
}

await browser.close();
'
```

**Observed output:**

```text
TEST: 1A-pending-signup-yanks-from-signin => {"hashRightAfter":"#auth/sign-in","onSignInRightAfter":true,"hashLater":"#auth/check-email","onCheckEmailLater":true}
TEST: 1B-pending-signin-yanks-from-forgot => {"hashRightAfter":"#auth/forgot","hashLater":"#auth/home","onHome":true}
TEST: 1C-pending-forgot-yanks-from-signin => {"hashRightAfter":"#auth/sign-in","hashLater":"#auth/forgot-sent","onResetSent":true}
TEST: 1D-pending-signin-wrongpw-to-forgot => {"hashOnForgot":"#auth/forgot","activeTag":{"tag":"INPUT","id":"signin-password","testId":"signin-password"}}
BACK DURING BUSY: {"hashAfterBack":"#auth/sign-up","hashLater":"#auth/home","onHome":true}
```

**Output the intent requires:**

Once the user navigates away from a step (or while a call is in flight, if navigation controls are disabled and browser Back invalidates the in-flight call), a stale response must not hijack the active screen or leave stale `pendingFocus`:
- `1A`: `hashLater: "#auth/sign-in"`, `onCheckEmailLater: false` (or `intro-sign-in` disabled while `busy`).
- `1B`: `hashLater: "#auth/forgot"`, `onHome: false` (or `forgot-password` disabled while `busy`).
- `1C`: `hashLater: "#auth/sign-in"`, `onResetSent: false` (or `forgot-to-sign-in` disabled while `busy`).
- `1D`: `activeTag.tag: "H1"` on arriving at `sign-in` from `forgot`.
- `BACK DURING BUSY`: `hashLater: "#auth/sign-up"`, `onHome: false`.

---

### 6. Failed submit from a port refusal (`unavailable`) leaves a shown password visible on `SignUpStep` and `ResetStep`

`src/components/sign-in/draft.ts:118-119` handles `{ type: "failed", message }` as `{ ...draft, busy: null, failure: event.message }` without clearing `showPassword`. When a user toggles Show password and submits `sign-up` or `reset`, and the port refuses with `unavailable`, the password remains plaintext (`type="text"`).

**Command** (same `AuthScreen` + custom `AuthPort` probe where `signUp` and `saveNewPassword` return `{ ok: false, refusal: { kind: "unavailable", message } }`):

```bash
# Scenarios "signup-unavailable" and "reset-unavailable" in the custom AuthPort probe:
# Fill valid input, click *-password-toggle (type becomes "text"), submit, check type after refusal.
```

**Observed output:**

```text
PORT PROBE: signup-unavailable => {"typeBefore":"text","typeAfter":"text","alertText":"Auth service unavailable."}
PORT PROBE: reset-unavailable => {"typeBefore":"text","typeAfter":"text","alertText":"Reset service unavailable."}
```

**Output the intent requires:**

Per `loop/items/AI4DEV-280/design.md` ("a failed submit hides the password") and `AT-001.49` ("Given any password field, Then its Show and Hide control works by keyboard and a failed submit hides the password again"): `typeAfter: "password"` on both `signup-unavailable` and `reset-unavailable`.

---

### 7. `passwordProblem` counts Unicode code points (`Array.from`), accepting passwords with fewer than 8 visible grapheme clusters

`src/components/sign-in/model.ts:66` uses `Array.from(password).length`. While `loop/items/AI4DEV-280/design.md` line 45 and `Main.dc.html` line 490 explicitly wrote `Array.from` (which fixes surrogate-pair emojis like `🙂` in `AT-001.42`), the stated intent (`AT-001.42`: *"fewer than 8 characters (counted as the person sees them)"*) is still violated for multi-code-point grapheme clusters such as combining diacritics (`"a\u0301b\u0301c\u0301d\u0301"`, 4 visible characters) and ZWJ emojis (`"👨‍👩‍👧‍👦a"`, 2 visible characters).

**Command** (against `design/astra/dist` served on `127.0.0.1:4173`):

```bash
node --input-type=module -e '
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const BASE = "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();

await page.goto(`${BASE}/?scenario=sign-up&pace=test#auth/sign-up`);
await page.getByTestId("type-ngo").click();
await page.getByTestId("signup-email").fill("grapheme@example.org");
const combining4 = "a\u0301b\u0301c\u0301d\u0301";
await page.getByTestId("signup-password").fill(combining4);
await page.getByTestId("signup-submit").click();
await page.waitForTimeout(200);
const accepted4Combining = await page.getByTestId("check-email").isVisible();

await page.goto(`${BASE}/?scenario=sign-up&pace=test#auth/sign-up`);
await page.getByTestId("type-ngo").click();
await page.getByTestId("signup-email").fill("zwj@example.org");
const zwj2 = "👨‍👩‍👧‍👦a";
await page.getByTestId("signup-password").fill(zwj2);
await page.getByTestId("signup-submit").click();
await page.waitForTimeout(200);
const accepted2Zwj = await page.getByTestId("check-email").isVisible();

console.log("TEST: 3H-password-grapheme-clusters =>", JSON.stringify({
  combining4CodePoints: Array.from(combining4).length,
  accepted4Combining,
  zwj2CodePoints: Array.from(zwj2).length,
  accepted2Zwj,
}));
await browser.close();
'
```

**Observed output:**

```text
TEST: 3H-password-grapheme-clusters => {"combining4CodePoints":8,"accepted4Combining":true,"zwj2CodePoints":8,"accepted2Zwj":true}
```

**Output the intent requires:**

If passwords are counted as the person sees them (`Intl.Segmenter(undefined, { granularity: "grapheme" })`), `accepted4Combining: false` (reporting 4 characters) and `accepted2Zwj: false` (reporting 2 characters). (Note: `design.md` line 45 and `Main.dc.html` line 490 currently specify `Array.from`, so if code-point counting is intentional, the spec wording and implementation already agree on `Array.from`.)

---

## Commands Run and Outputs

1. **`ls -la loop/items/AI4DEV-280/ && git diff --stat origin/main...HEAD -- src design tests`**
   - Exit 0: 27 files changed, 3663 insertions(+), 27 deletions(-).

2. **`bun run typecheck && bun run design:astra:check && bun run at:check && bun run at:selftest`**
   - Exit 2 at `bun run at:check` (missing requirement arg). Before stopping:
     - `bun run typecheck`: `typecheck OK: all four projects clean`
     - `bun run design:astra:check`: exit 0 (clean).

3. **`bun run at:check req-001 && bun run at:selftest && bun run at:verify req-001 --tier loop --expect`**
   - Exit 0:
     - `at:check req-001`: `RESULT: 46 P0 ids in bijection`
     - `at:selftest`: `Test Files 53 passed | 8 skipped (61)`, `Tests 678 passed | 70 skipped (748)` (includes `harness/auth-fixture-world.selftest.ts`).
     - `at:verify req-001 --tier loop --expect`: `46 P0: 41 green, 5 red, 0 missing`, `EXPECTED: the run matches tests/at/expected/req-001.json exactly (41 declared green, 5 declared red)` — AT-001.42 through AT-001.49 all `green`.

4. **`bun run design:astra:build`**
   - Exit 0: `✓ 2033 modules transformed.`, `✓ built in 6.34s`.

5. **`python3 -m http.server 4173 --bind 127.0.0.1 --directory design/astra/dist`** (background daemon, stopped before finishing)
   - `Serving HTTP on 127.0.0.1 port 4173 (http://127.0.0.1:4173/) ...`

6. **Playwright Batch 1 (pending-call navigation races, `refusedPassword` leak, reset email handoff, radio label click + keyboard arrow)**
   - Exit 0:
     - `1A-pending-signup-yanks-from-signin => {"hashRightAfter":"#auth/sign-in","onSignInRightAfter":true,"hashLater":"#auth/check-email","onCheckEmailLater":true}` (Finding 5)
     - `1B-pending-signin-yanks-from-forgot => {"hashRightAfter":"#auth/forgot","hashLater":"#auth/home","onHome":true}` (Finding 5)
     - `1C-pending-forgot-yanks-from-signin => {"hashRightAfter":"#auth/sign-in","hashLater":"#auth/forgot-sent","onResetSent":true}` (Finding 5)
     - `1D-pending-signin-wrongpw-to-forgot => {"hashOnForgot":"#auth/forgot","activeTag":{"tag":"INPUT","id":"signin-password","testId":"signin-password"}}` (Finding 5)
     - `2A-refusedPassword-leaks-across-resets => {"danaSawSamePw":true,"samInvalidBeforeSubmit":"true","samShowsSamePwErrorBeforeSubmit":true}` (Finding 3)
     - `2B-reset-lands-on-signin-with-wrong-email => {"resetTextHasDana":true,"emailValAfterReset":"","activeId":"signin-password"}` (Finding 4)
     - `4A-radio-click-label-then-keyboard-arrow => {"activeAfterClick":{"tag":"BUTTON","role":"radio","value":"ngo"},"activeAfterArrow":{"tag":"BUTTON","role":"radio","value":"volunteer","checked":"true"},"volChecked":"true","ngoChecked":"false"}` (Pass)

7. **Playwright Batch 2 (layout, horizontal overflow, preview-box overlap, button text clipping, >= 44px hit targets across 320px, 390px, 768px, 1024px, 1280px for all steps)**
   - Exit 0: `docOverflow: false`, `overlap: null`, no button text clipping, and all visible controls >= 44px across all 12 screen states and all 5 viewports (only Radix's hidden 20x20 bubble `<input>` elements inside `<label>` were < 44px).

8. **Playwright Batch 3 (illegal URLs, browser Back after sign-out/sign-in/finish-later, sign-in tab order, existing-email sign-up + resend, grapheme clusters)**
   - Exit 0:
     - `3A-illegal-urls-signed-out => {"check-email":"#auth/sign-up","finish":"#auth/sign-in","forgot-sent":"#auth/forgot","reset":"#auth/forgot","home":"#auth/sign-in"}` (Pass)
     - `3B-illegal-urls-unfinished => {"sign-up":"#auth/finish","check-email":"#auth/finish","sign-in":"#auth/finish","forgot":"#auth/finish","forgot-sent":"#auth/finish","reset":"#auth/finish","home":"#auth/finish"}` (Pass)
     - `3C-back-after-sign-out => {"hLenBeforeSignOut":3,"urlAfterBack1":"http://127.0.0.1:4173/?scenario=sign-in&pace=test#auth/sign-in","visibleSignIn":true,"visibleHome":0}` (Pass)
     - `3D-back-while-signed-in => {"hash1":"#auth/home","homeVisible1":true,"url2":"about:blank"}` (Pass)
     - `3E-signin-tab-order => ["signin-email","signin-password","signin-password-toggle","forgot-password","signin-submit","to-sign-up"]` (Pass)
     - `3F-signup-existing-email-resend => originalPasswordStillWorks: true`, preview box explains account already exists (Pass)
     - `3G-finish-later-then-back => {"hasAuthBack":0,"hashAfterBack1":"#auth/sign-in","onSignIn1":true,"hashAfterBack2":"#auth/sign-up","onSignUp2":true}` (Pass)
     - `3H-password-grapheme-clusters => {"combining4CodePoints":8,"accepted4Combining":true,"zwj2CodePoints":8,"accepted2Zwj":true}` (Finding 7)

9. **Playwright Batch 4 (`AuthScreen` mounted directly against a custom `AuthPort`)**
   - Exit 0:
     - `signin-oauth-unavailable => {"showsErrorText":false,"alertCount":0}` (Finding 1)
     - `signin-resend-unavailable => {"showsEmailUnavailableError":false,"stillOnSignIn":true}` (Finding 1)
     - `signup-too-soon => {"onCheckEmail":false,"onSignUp":true,"mentionsCountdownOrWait":false,"alertCount":0}` (Finding 2)
     - `signup-unavailable => {"typeBefore":"text","typeAfter":"text","alertText":"Auth service unavailable."}` (Finding 6)
     - `reset-unavailable => {"typeBefore":"text","typeAfter":"text","alertText":"Reset service unavailable."}` (Finding 6)

10. **`AT_TIER=integration bunx vitest run --root tests/at --config vitest.config.ts suites/req-001/g-sign-in-screens.test.ts`**
    - Exit 1 (expected): all 8 tests (`AT-001.42` through `AT-001.49`) threw `AtPending: AT-001.4N PENDING [sut-missing] — screen wiring connects the sign-in screens to the backend` in 18ms without starting Vite or Chromium.

11. **`bunx eslint src/components/sign-in src/components/ui/radio-group.tsx design/astra/src/AuthShell.tsx design/astra/src/auth-fixture-world.ts design/astra/src/App.tsx`**
    - Exit 1: 4 `prettier/prettier` formatting errors (3 pre-existing in `design/astra/src/App.tsx`, 1 on `src/components/sign-in/AuthScreen.tsx:366`; no lint rule errors).

12. **`grep -rnE 'supabase|createClient|style=|preview-confirm|preview-reset|Design preview|harborkitchen|samrivera|sam\.rivera' src/components/sign-in/`**
    - Exit 0: only `src/components/sign-in/model.ts:1:import { ACKNOWLEDGMENT_IDENTITY_COPY } from "../../../supabase/functions/_shared/acknowledgment-copy.ts";` (no DB calls, no inline styles, no sample/preview data).

13. **Playwright Batch 5 (`RadioGroup` arrow keys + browser Back during pending `signIn`)**
    - Exit 0:
      - `RADIO KEYS: [{"key":"ArrowRight","ngo":"false","vol":"true"},{"key":"ArrowLeft","ngo":"true","vol":"false"},{"key":"ArrowDown","ngo":"false","vol":"true"},{"key":"ArrowUp","ngo":"true","vol":"false"}]` (Pass)
      - `BACK DURING BUSY: {"hashAfterBack":"#auth/sign-up","hashLater":"#auth/home","onHome":true}` (Finding 5)

14. **`git status --short`**
    - Exit 0, empty output (worktree clean).
