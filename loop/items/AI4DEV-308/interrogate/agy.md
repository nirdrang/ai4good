## Findings

### 1. Clicking "Public projects" (or phone Back) breaks with 404 for every signed-in non-member

In [src/routes/projects/$organizationId_.$projectId.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/src/routes/projects/$organizationId_.$projectId.tsx#L62-L68), `realRoute("public-list")` navigates to `/projects/$organizationId?view=list` using the viewed project's `organizationId`. When a signed-in user who does not belong to that organisation (another NGO's admin, a platform admin, or a signed-in user with no role) clicks `Public projects` on desktop (`nav-public-list`) or `Back` on phone (`header-back`), `intakePort({ organizationId }).load()` calls `project-intake` for that foreign `organizationId`, which returns `404`, and the screen renders an error instead of the public project list.

**Command:**
```bash
bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && node .interrogate-probes/ui-probes.mjs .interrogate-probes/seed.json
```
and for phone (`390x844`):
```bash
bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && bun .interrogate-probes/deactivated-prd-probe.ts .interrogate-probes/seed.json && node .interrogate-probes/extra-probes.mjs .interrogate-probes/seed.json
```

**Output printed:**
```text
=== PROBE D: Clicking 'Public projects' for different viewers ===
public           url=http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938?view=list | failedReqs=[] | body="ai4good Not signed in Public projects Sign in Projects looking for help Charities' needs on ai4good, newest first. New request means the charity has just described its need and is shaping a brief with our AI. Open for volunteers means the brief is ready. New r"
other-ngo-admin  url=http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938?view=list | failedReqs=["404 /functions/v1/project-intake","404 /functions/v1/project-intake"] | body="ai4good Not signed in Public projects This is not available right now. Try again in a minute."
platform-admin   url=http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938?view=list | failedReqs=["404 /functions/v1/project-intake","404 /functions/v1/project-intake"] | body="ai4good Not signed in Public projects This is not available right now. Try again in a minute."
no-role          url=http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938?view=list | failedReqs=["404 /functions/v1/project-intake","404 /functions/v1/project-intake"] | body="ai4good Not signed in Public projects This is not available right now. Try again in a minute."

=== EXTRA 3: Phone header Back ('Public projects') for signed-in non-members ===
other-ngo-admin  aria="Back to Public projects" url=http://127.0.0.1:5193/projects/92aee850-e68c-47ba-9839-956d01383d83?view=list failed=["404 /functions/v1/project-intake","404 /functions/v1/project-intake"] body="ai4good Not signed in This is not available right now. Try again in a minute."
platform-admin   aria="Back to Public projects" url=http://127.0.0.1:5193/projects/92aee850-e68c-47ba-9839-956d01383d83?view=list failed=["404 /functions/v1/project-intake","404 /functions/v1/project-intake"] body="ai4good Not signed in This is not available right now. Try again in a minute."
no-role          aria="Back to Public projects" url=http://127.0.0.1:5193/projects/92aee850-e68c-47ba-9839-956d01383d83?view=list failed=["404 /functions/v1/project-intake","404 /functions/v1/project-intake"] body="ai4good Not signed in This is not available right now. Try again in a minute."
```

**Output the intent requires:**
Per AT-010.32, `Public projects` (desktop nav and phone header Back) must open the public projects list (`"Projects looking for help"`) cleanly without a `404` or error state for every viewer who sees that link, including signed-in platform admins, other NGO admins, and signed-in users with no role on the project.

---

### 2. Deactivated accounts still receive private workspace data and file-open permission from `project-page`

In [supabase/migrations/20261217120000_project_page.sql](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/supabase/migrations/20261217120000_project_page.sql#L63-L80), `public.project_page` joins `public.accounts` without checking `a.lifecycle = 'active'` (unlike `public.prd_role`). When an NGO admin, assigned volunteer, or platform admin is deactivated (`accounts.lifecycle = 'deactivated'`), `prd-snapshot` rejects them with `409 account-deactivated`, while `project-page` still returns their privileged `viewer`, `canOpenFiles: true`, and full private `workspaces` payload (waiting question count, oldest question timestamp, agreed topic count, and admin name).

**Command:**
```bash
bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && bun .interrogate-probes/deactivated-prd-probe.ts .interrogate-probes/seed.json
```

**Output printed:**
```text
DEACTIVATED ngo-admin       | project-page: status=200 viewer=ngo-admin canOpenFiles=true workspaces={"state":"open","topicsAgreed":4,"topicsTotal":9,"waiting":{"count":2,"oldestAskedAt":"2026-12-15T05:59:38.666896+00:00"}} | prd-snapshot: status=409 ({"ok":false,"kind":"account-deactivated","reason":"this account is deactivated, ) | project-file: status=200 len=38
DEACTIVATED volunteer       | project-page: status=200 viewer=volunteer canOpenFiles=true workspaces={"state":"open","topicsAgreed":4,"topicsTotal":9,"waiting":{"count":2,"oldestAskedAt":"2026-12-15T05:59:38.666896+00:00"}} | prd-snapshot: status=409 ({"ok":false,"kind":"account-deactivated","reason":"this account is deactivated, ) | project-file: status=200 len=38
DEACTIVATED platform-admin  | project-page: status=200 viewer=platform-admin canOpenFiles=true workspaces=null | prd-snapshot: status=409 ({"ok":false,"kind":"account-deactivated","reason":"this account is deactivated, ) | project-file: status=200 len=38
```

**Output the intent requires:**
A deactivated account should not receive private workspace data (`workspaces: null`) or `canOpenFiles: true` from `project-page` (they should be treated as a public viewer, matching `prd_role` requiring `a.lifecycle = 'active'`).

*(Base problem in one line: `viewer_may_read_project_files` in [20261117120000_project_file_readers.sql](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/supabase/migrations/20261117120000_project_file_readers.sql#L1-L9) already allows deactivated accounts to download files via `project-file`.)*

---

### 3. Signing in via `?return=` traps the browser Back button in a redirect loop

In [src/routes/sign-in.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/src/routes/sign-in.tsx#L91), `onSignedIn` calls `router.history.push(returnTo)` instead of replacing the `/sign-in?return=...` history entry (ignoring `opts.replace`). Pressing browser Back after returning to the project page lands on `/sign-in?return=...`, where `AuthScreen` immediately sees the active session and calls `onSignedIn`, pushing `/projects/...` again. Repeated Back presses never escape the project page.

**Command:**
```bash
bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && node .interrogate-probes/ui-probes.mjs .interrogate-probes/seed.json
```

**Output printed:**
```text
=== PROBE B: Sign-in ?return= and browser Back trap ===
At sign-in URL: http://127.0.0.1:5193/sign-in?return=%2Fprojects%2Fe86338e2-f0eb-46f8-b1ee-7e2bf38c8938%2Fe6779f06-2422-4990-a7cd-b972a006c1a2
Returned to project URL: http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938/e6779f06-2422-4990-a7cd-b972a006c1a2 workspaces visible: 1
After 1st goBack(): http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938/e6779f06-2422-4990-a7cd-b972a006c1a2
After 2nd goBack(): http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938/e6779f06-2422-4990-a7cd-b972a006c1a2
```

**Output the intent requires:**
Returning to the project page after sign-in should replace the `/sign-in?return=...` history entry (`router.history.replace(returnTo)` when appropriate), so pressing browser Back does not bounce back through `/sign-in` into an infinite loop.

---

### 4. `ProjectPage` keeps a stale `port` in `useState` when navigating between two project pages

In [src/routes/projects/$organizationId_.$projectId.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/src/routes/projects/$organizationId_.$projectId.tsx#L22-L29), `port` is created inside `useState(() => projectPagePort({ organizationId, projectId, ... }))` instead of `useMemo(..., [organizationId, projectId])` (unlike [src/routes/prd/$organizationId.$projectId.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/src/routes/prd/$organizationId.$projectId.tsx#L22)). When client-side navigation changes the route params from one project to another on `/projects/$organizationId_/$projectId`, the URL changes to the second project while the screen keeps showing the first project's title and data.

**Command:**
```bash
bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && node .interrogate-probes/ui-probes.mjs .interrogate-probes/seed.json
```

**Output printed:**
```text
=== PROBE G: Stale port on project-to-project SPA navigation ===
{
  urlNow: 'http://127.0.0.1:5193/projects/e86338e2-f0eb-46f8-b1ee-7e2bf38c8938/6d903c8f-b087-4a6c-87c7-1f24960f21f3',
  title1: 'Volunteer shift scheduling',
  titleAfterSpa: 'Volunteer shift scheduling',
  staleBug: true
}
```

**Output the intent requires:**
When the route params change to the second project (`6d903c8f-...`), `port` must reload for the new `organizationId`/`projectId` and render `titleAfterSpa: 'Second Closed Project'`.

---

### 5. `sign-in` `?return=` validation accepts control characters (`%09`/`%0a`/`%0d`) and `/sign-in` self-return (rendering a blank screen)

In [src/routes/sign-in.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/src/routes/sign-in.tsx#L31), `isLocalPath = (path: string) => /^\/(?![/\\])/.test(path)`:
1. Accepts `/%09/evil.example/pwn`, `/%0a/evil.example/pwn`, `/%0d/evil.example/pwn`, and `/%09%5cevil.example/pwn` (ASCII tab/LF/CR between `/` and `/` or `\`, which WHATWG `new URL()` strips to `//evil.example/pwn`). In TanStack Router, `router.history.push` stays on the same origin and lands on a 404 path (`/evil.example/pwn`) instead of rejecting the malformed `return` and going to `/home`.
2. Accepts `/sign-in` (`?return=%2Fsign-in`), which pushes `/sign-in` on the mounted `SignInPage` while `leaving.current` remains `true`, leaving the signed-in user stuck on `/sign-in` with a completely empty `<main>`.

**Command:**
```bash
bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && node .interrogate-probes/ui-probes.mjs .interrogate-probes/seed.json
```
and:
```bash
node -e '
const fs = require("fs");
const { createRequire } = require("module");
const load = createRequire(process.cwd() + "/package.json");
const { chromium } = load("playwright-core");
const data = JSON.parse(fs.readFileSync(".interrogate-probes/seed.json", "utf8"));
const APP = "http://127.0.0.1:5193";
const prdPath = `/projects/${data.organizationId}/${data.prdProjectId}`;
(async () => {
  const browser = await chromium.launch({ headless: true });
  for (const [label, url, email] of [
    ["other-ngo-admin", `${APP}/sign-in?return=${encodeURIComponent(prdPath)}`, data.emails["other-ngo-admin"]],
    ["platform-admin", `${APP}/sign-in?return=${encodeURIComponent(prdPath)}`, data.emails["platform-admin"]],
    ["self-return", `${APP}/sign-in?return=%2Fsign-in`, data.emails["ngo-admin"]],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "networkidle" });
    await page.fill("#signin-email", email);
    await page.fill("#signin-password", data.password);
    await page.click("[data-testid=\"signin-submit\"]");
    await page.waitForTimeout(2000);
    const mainText = (await page.locator("main").innerText()).replace(/\s+/g, " ");
    console.log(label, "URL:", page.url(), "MAIN:", mainText);
    await ctx.close();
  }
  await browser.close();
})();
'
```

**Output printed:**
```text
=== PROBE A: isLocalPath / open redirect / control chars ===
https-external         loadUrl=http://127.0.0.1:5193/sign-in?return=https%3A%2F%2Fevil.example%2Fpwn | afterSignIn=http://127.0.0.1:5193/home | errors=[]
double-slash           loadUrl=http://127.0.0.1:5193/sign-in?return=%2F%2Fevil.example%2Fpwn | afterSignIn=http://127.0.0.1:5193/home | errors=[]
slash-backslash        loadUrl=http://127.0.0.1:5193/sign-in?return=%2F%5Cevil.example%2Fpwn | afterSignIn=http://127.0.0.1:5193/home | errors=[]
slash-tab-slash        loadUrl=http://127.0.0.1:5193/sign-in?return=/%09/evil.example/pwn | afterSignIn=http://127.0.0.1:5193/evil.example/pwn | errors=[]
slash-lf-slash         loadUrl=http://127.0.0.1:5193/sign-in?return=/%0a/evil.example/pwn | afterSignIn=http://127.0.0.1:5193/evil.example/pwn | errors=[]
slash-cr-slash         loadUrl=http://127.0.0.1:5193/sign-in?return=/%0d/evil.example/pwn | afterSignIn=http://127.0.0.1:5193/evil.example/pwn | errors=[]
slash-tab-backslash    loadUrl=http://127.0.0.1:5193/sign-in?return=/%09%5cevil.example/pwn | afterSignIn=http://127.0.0.1:5193/evil.example/pwn | errors=[]
```
```text
self-return URL: http://127.0.0.1:5193/sign-in MAIN: 
```

**Output the intent requires:**
Invalid return targets containing control characters or pointing back to `/sign-in` should be rejected by `isLocalPath` (or validated via `new URL(path, origin)` checking same-origin and no control chars / non-`/sign-in` pathname), falling back to the normal signed-in destination (`/home`).

---

### 6. OAuth sign-in from the project page drops `?return=`

In [src/routes/sign-in.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/src/routes/sign-in.tsx#L49-L51), `authPort` hardcodes `redirectTo: `${window.location.origin}/sign-in`` without forwarding `returnTo`. When a visitor clicks Sign in -> "Sign in and come back" (which promises *"After you sign in, you come back to this project page."*) and chooses Google or GitHub, Supabase receives `redirect_to` without `?return=`, so OAuth sign-in never returns to the project page. (Noted in [project-page-screen.md](file:///home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-agy/.claude/skills/verify-ai4good/features/project-page-screen.md#L63-L64) as a gotcha, though the UI copy on the project page still promises returning.)

**Command:**
```bash
bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && node .interrogate-probes/ui-probes.mjs .interrogate-probes/seed.json
```

**Output printed:**
```text
=== PROBE C: OAuth redirect_to when coming from project page ===
OAuth authorize URL: http://127.0.0.1:44321/auth/v1/authorize?provider=google&redirect_to=http%3A%2F%2F127.0.0.1%3A5193%2Fsign-in
```

**Output the intent requires:**
`redirect_to` should include `?return=<encoded project path>` (e.g. `http://127.0.0.1:5193/sign-in?return=%2Fprojects%2F...`) so OAuth and email-link sign-ins also come back to the project page.

---

## Commands Run and Outputs

Repro scripts are kept untracked in `.interrogate-probes/` inside this worktree (`api-probes.ts`, `seed-for-ui.ts`, `ui-probes.mjs`, `extra-probes.mjs`, `deactivated-prd-probe.ts`, `seed.json`).

1. **`git log --oneline --no-merges 5651fac..HEAD && echo "---STAT---" && git diff --stat 5651fac...HEAD`** — Exited 0; confirmed commits `638b3d2` through `551ac5b` and 53 changed files.
2. **`cd /home/user/ai4good && bunx supabase status -o env`** — Exited 0; local API at `http://127.0.0.1:44321`, DB at `127.0.0.1:44322`, anon and service keys confirmed.
3. **`curl -s -i -X POST http://127.0.0.1:44321/functions/v1/project-page -H "Content-Type: application/json" -d '{}' | head -n 20`** — Exited 0; `HTTP/1.1 400 Bad Request`, `{"ok":false,"reason":"a project page must name its organisation and project as uuids"}`.
4. **`bun .claude/skills/verify-ai4good/scripts/prepare-project-page.ts prd`** — Exited 0; seeded `/projects/17de534e-876c-4e38-a00f-f40e5de51752/390e9626-5f4b-48ca-8bf3-e028767e9876` and printed cast emails.
5. **`bun run at:verify req-010 --tier loop`** — Exited 1 (without `--expect`); `AT-010.04`, `AT-010.05`, and `AT-010.24` through `AT-010.32` all `green` (11 green, 21 pre-existing pending `sut-missing`).
6. **`VITE_SUPABASE_URL="http://127.0.0.1:44321" VITE_SUPABASE_PUBLISHABLE_KEY="<ANON_KEY>" bunx vite --host 127.0.0.1 --port 5193 --strictPort`** — Started Vite dev server on `http://127.0.0.1:5193/` (stopped after probes finished).
7. **`bun .interrogate-probes/api-probes.ts`** — Exited 0:
   - Viewer matrix on PRD project: `anonymous`, `anon-key-bearer`, `garbage-bearer`, `other-ngo-admin`, `no-role`, `ngo-member` all got `200`, `viewer=public`, `canOpenFiles=false`, `workspaces=null`, `samePublic=true`, `leaksDana=false`; `unassigned-volunteer` got `viewer=volunteer`, `canOpenFiles=false`, `workspaces=null`, `samePublic=true`, `leaksDana=false`; `platform-admin` got `viewer=platform-admin`, `canOpenFiles=true`, `workspaces=null`, `samePublic=true`, `leaksDana=false`; `ngo-admin` and assigned `volunteer` got `canOpenFiles=true`, `workspaces` with matching `role`, `samePublic=true`.
   - Design stage (closed PRD): `stage=design`, `reqCount=6` for all viewers; `design: { state: "open", screensSignedOff: 0, screensTotal: 0, waiting: null }` and `prd: { state: "closed", closedAt: "2026-12-09T16:00:00+00:00" }` for participants; `workspaces: null` for anonymous and platform admin.
   - `project-file` ACL matrix: `200` with exact PDF bytes for `ngo-admin`, assigned `volunteer`, `platform-admin`; `401` for anonymous and anon-key bearer; `404` for `unassigned-volunteer`, `other-ngo-admin`, `no-role`, and `ngo-member` of another org.
   - Soft-deleted project: `404` on both `project-page` and `project-file`.
   - Draft project: `404` on `project-page` for both `ngo-admin` and anonymous.
   - Direct RPC calls to `rpc/project_page` and `rpc/person_display_name`: `401`/`403` `permission denied` for `anon`, `ngo-admin`, and `no-role`.
   - Wrong method/body/org: `GET` -> `405`, invalid JSON -> `400`, wrong `organizationId` -> `404`.
   - `projects_volunteer_assigned_at` trigger: `initial: null`, `afterAssign: <timestamp>`, `afterRenameSame: true`, `afterClear: null`.
   - Deactivated accounts: Finding 2 above.
8. **`bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && node .interrogate-probes/ui-probes.mjs .interrogate-probes/seed.json`** — Exited 0:
   - Probes A, B, C, D, G: Findings 1, 3, 4, 5, 6 above.
   - Probe E (real UI file downloads): `ngo-admin`, `volunteer`, and `platform-admin` each downloaded `"Current shift rota (sample).pdf"` with `exactMatch=true`; missing-blob file showed alert `"The file could not be downloaded. Try again."`.
   - Probe F (public preview + Read the full brief as NGO admin): navigated to `/discovery/<org>/<proj>#review`.
   - Probe H (bare edge-case project with no scope/vetting/files/prd_records): `errors: []`, rendered cleanly.
9. **`bun .interrogate-probes/seed-for-ui.ts > .interrogate-probes/seed.json && bun .interrogate-probes/deactivated-prd-probe.ts .interrogate-probes/seed.json && node .interrogate-probes/extra-probes.mjs .interrogate-probes/seed.json`** — Exited 0:
   - Deactivated accounts comparison against `prd-snapshot`: Finding 2 above.
   - Extra 1 (`/sign-in?return=/sign-in`): Finding 5 above.
   - Extra 2 (`volunteer` and `unassigned-volunteer` sign-in via `?return=`): both returned cleanly to `/projects/<org>/<proj>`.
   - Extra 3 (phone header Back for signed-in non-members): Finding 1 above.
   - Extra 4 (sign-out from Account dialog -> `signed-out-notice`, `workspaces=0`, clicking `Public projects` while signed out): opened public list cleanly.
10. **Inline `node -e` Playwright check for `other-ngo-admin`, `platform-admin`, and `self-return` on `/sign-in?return=...`** — Exited 0: `other-ngo-admin` returned cleanly to `/projects/<org>/<proj>`; `platform-admin` showed `"This account does not sign in on this page."`; `self-return` stuck on `/sign-in` with empty `<main>` (Finding 5).
11. **`git status -s && git diff --stat`** — Exited 0; only untracked `?? .interrogate-probes/`, no tracked changes or staged files.