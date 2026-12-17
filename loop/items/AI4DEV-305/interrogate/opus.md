# Interrogate report (Opus lane): project page screen build, HEAD 557d41c

Worktree: /home/user/ai4good/.claude/worktrees/AI4DEV-305-interrogate-opus. Repro scripts: `.opus-repro/` (untracked, nothing staged). Preview server: port 4647 (stopped at the end).

## Verdict

The shipped screen works. In every probe I ran, the real behaviour matched the intent: the panel and other private parts show only for the right roles, the preview body is byte-equal to the public page, the locked note works, no control is under 44 px, nothing scrolls sideways, the Account dialog keys work, and sign-out works.

The screen tests do not fully bind to the behaviour. Three classes of real regressions pass all 9 screen tests. Each was proved by mutating the source, confirming the wrong behaviour in the browser, and running the AT.

## Findings

### F1 (high). The rule that every viewer reads the same page is not checked for the repo link, the vetting badge or the status chip. A viewer-gated public field passes AT-010.24 and AT-010.29.

`sharedSections()` compares only title, NGO name, volunteer, size, causes, steps, need, requirements, the files note and the file rows. `project-repo-link`/`project-repo-empty`, `ngo-vetting` and `project-status` are not compared.

Mutation: hide the repo link and "Vetted by ai4good" from everyone except participants (Identity.tsx: `project.repoUrl && view.workspaces`, `project.ngo.vetted && view.workspaces`).

Command:
```
.opus-repro/mutate.sh src/components/project-page/Identity.tsx 's/\{project\.repoUrl \? \(/{project.repoUrl \&\& view.workspaces ? (/; s/\{project\.ngo\.vetted \? \(/{project.ngo.vetted \&\& view.workspaces ? (/' "AT-010"
```
Output:
```
-            {project.ngo.vetted ? (
+            {project.ngo.vetted && view.workspaces ? (
-            {project.repoUrl ? (
+            {project.repoUrl && view.workspaces ? (
      Tests  9 passed (9)
```
Browser confirmation with the mutation built (`node .opus-repro/probe3.cjs`):
```
ngo-prd scrollWidth 462 repoLink 1 repoEmpty 0 vetted 1
public-prd scrollWidth 390 repoLink 0 repoEmpty 1 vetted 0
ngo-prd preview: repoLink 0 repoEmpty 1 vetted 0
```
Required: AT-010.24 ("every other section reads the same for every viewer") and AT-010.29 ("exactly what a logged-out visitor sees") fail when the public page shows "No code yet" to visitors but "Code on GitHub" to participants. The same gap holds for a preview-only change: `publicProjection` setting `repoUrl: null` also passes AT-010.29 (`... 's/return \{ \.\.\.view, canOpenFiles: false, workspaces: null \};/return { ...view, project: { ...view.project, repoUrl: null }, canOpenFiles: false, workspaces: null };/' "AT-010.29"` gives `Tests 1 passed | 8 skipped (9)`). Fix direction: compare the whole `main` text after taking out the allowed private test ids. A probe showed that this comparison is exact today (F-none list below: PREVIEW ... EQUAL).

### F2 (high). AT-010.32 never checks the sideways-scroll rule at the page level, so a 72 px overflow at 390 px passes.

`controlsFit` checks only button and link boxes and five named sections. It does not check `document.documentElement.scrollWidth` or the workspaces panel.

Command:
```
.opus-repro/mutate.sh src/components/project-page/Workspaces.tsx 's/className=\{SMALL\}>\n          \{props\.privateNote\}/className={cn(SMALL, "whitespace-nowrap")}>\n          {props.privateNote}/' "AT-010.32"
```
Output:
```
-        <p data-testid={testIds.workspacesPrivateNote} className={SMALL}>
+        <p data-testid={testIds.workspacesPrivateNote} className={cn(SMALL, "whitespace-nowrap")}>
      Tests  1 passed | 8 skipped (9)
```
Browser confirmation (probe3, mutation built): `ngo-prd scrollWidth 462` at a 390 px viewport.
Required: AT-010.32 fails when the page scrolls sideways at 390 px (scrollWidth must be 390).

### F3 (medium). The 44 px rule is never checked inside the Account dialog or the placeholder dialogs.

`controlsFit` runs only with no dialog open.

Command:
```
.opus-repro/mutate.sh src/components/project-page/Dialogs.tsx 's/onClick=\{props\.onClose\}\n            className=\{ACTION\}/onClick={props.onClose}\n            className={cn(ACTION, "h-8 min-h-0")}/' "AT-010.32"
```
Output:
```
-            className={ACTION}
+            className={cn(ACTION, "h-8 min-h-0")}
      Tests  1 passed | 8 skipped (9)
```
Browser confirmation (probe3): `account-close height 32`.
Required: AT-010.32 fails when a control is 32 px high ("every control is at least 44 px high").

### F4 (medium). The AT-010.30 sample data has every requirement "not-started", so the status words and the must-have count are never checked.

Fixture: `design/astra/src/project-page-fixture-data.ts` lines 64, 69, 74, 79, 84, 89 are all `status: "not-started"`.

Commands and output:
```
.opus-repro/mutate.sh src/components/project-page/model.ts 's/item\.status === "done"\)\.length/item.status !== "not-started").length/' "AT-010.30"
-  const done = must.filter((item) => item.status === "done").length;
+  const done = must.filter((item) => item.status !== "not-started").length;
      Tests  1 passed | 8 skipped (9)

.opus-repro/mutate.sh src/components/project-page/model.ts 's/"in-progress": "In progress",\n  done: "Done",/"in-progress": "Done",\n  done: "Not started",/' "AT-010.30"
-  "in-progress": "In progress",
-  done: "Done",
+  "in-progress": "Done",
+  done: "Not started",
      Tests  1 passed | 8 skipped (9)
```
Required: AT-010.30 says the list shows "its status" and the progress line counts "done must-haves out of all must-haves". A test that counts in-progress as done, or that labels a done item "Not started", should fail. The fixture needs at least one done must-have and one in-progress item.

### F5 (low). AT-010.24 names an unassigned volunteer and another NGO's admin as outsiders. No scenario models either one.

Commands:
```
grep -n "ProjectPageWho =" design/astra/src/project-page-givens.ts
17:export type ProjectPageWho = "ngo-admin" | "volunteer" | "platform-admin" | "public" | "no-role";
```
The test's `OUTSIDERS` is `["public-prd", "public-design", "no-role-design"]`. No fixture viewer is another organisation's admin. `no-role` is a "Volunteer developer" with viewer `public`, which is the nearest stand-in for an unassigned volunteer. Required: the clause "When the same page renders for an unassigned volunteer, another NGO's admin ..." has a scenario of its own, or the AT names `no-role` as the stand-in.

## Things I tried that held (no finding)

- `node .opus-repro/probe1.cjs`: for all 12 scenarios at 390 and 1280, `scrollWidth == clientWidth` (390/1280) and no focusable element under 44 px. Every line: `small []`.
- `node .opus-repro/probe2.cjs`:
  - Preview `main` innerText equals the public page for 5 pairs x 2 widths: all `EQUAL`.
  - Locked UI Design: `locked note shown 1 placeholder 0`; Enter on it: `placeholder 0`.
  - Account dialog at 390 and 1280: buttons 44 px; Tab cycles `account-close, account-sign-out, ...`; Escape closes with focus `account-button`; a click outside closes with focus `account-button`.
  - Sign out (also from preview and after scrolling to 2000): `scrollY 0 focus header-sign-in previewNotice 0 fileOpen 0 ws 0`. Signing in again restores the panel, with focus on `project-title`.
- `node .opus-repro/probe4.cjs`:
  - The waiting jump on phone and desktop focuses `design-workspace-open`, fully below the sticky header.
  - Placeholder buttons are 44 px. Escape returns focus to `file-open-rota`. Sign-in Cancel returns focus to `header-sign-in`.
- Baseline: `AT_TIER=loop AT_REGISTRATION_DIR=$(mktemp -d) bun --no-env-file node_modules/vitest/vitest.mjs run --root $W/tests/at --config $W/tests/at/vitest.config.ts suites/req-010/h-project-page-screen.test.ts` gave `Tests 9 passed (9)`, Duration 35.38s.

## Commands run (in order)

1. `bun run design:astra:build` gave `built in 5.43s`. The preview ran on port 4647 and `curl` returned 200.
2. probe1.cjs: output above.
3. probe2.cjs: output above.
4. Single-AT vitest run (AT-010.30, clean): `Tests 1 passed | 8 skipped (9)`.
5. mutate.sh x7 (F1 twice, F2, F3, F4 twice, plus F1 across all 9 ATs): outputs above. Each run restored the file (`git status` showed only `?? .opus-repro/`).
6. All 4 mutations applied, rebuilt, probe3.cjs run (output above), sources restored, rebuilt clean.
7. probe4.cjs: output above.
8. Full screen file at baseline: 9 passed.

Note: the prompt names ports 4500-4599. I used 4647, as the parent asked, to avoid a collision.
