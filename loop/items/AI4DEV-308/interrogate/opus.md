# Opus interrogation: AI4DEV-308 (project page wired to real data)

Worktree: /home/user/ai4good/.claude/worktrees/AI4DEV-308-interrogate-opus (HEAD 1a0b907). Repro scripts are in repro-opus/ there (untracked, nothing staged or committed). App ran on port 4611. The integration tier was not run.

## Findings

### 1. A Google or GitHub sign-in started from the project page does not come back to the page (medium)
The sign-in dialog on the project page says "Sign in and come back", and the port note says "After you sign in, you come back to this project page." The return target only exists as `?return=` on /sign-in. `src/routes/sign-in.tsx` still builds the auth port with `redirectTo: ${origin}/sign-in` with no return target. So OAuth (and email links: sign-up confirmation, resend, reset) send the browser back to a /sign-in URL that does not carry it, and the person lands on home. Password sign-in works. GitHub is a normal volunteer sign-in path.

Command 1 (the OAuth redirect the app requests):
`cd repro-opus && NODE_PATH=/opt/node22/lib/node_modules node signin.cjs github`
```
buttons: ["Public projects","Sign in","Read the full brief"]
after first click http://127.0.0.1:4611/projects/57b9…/ee0a… ["Sign in and come back","Cancel"]
sign-in url: http://127.0.0.1:4611/sign-in?return=%2Fprojects%2F57b9…%2Fee0a…
authorize redirect_to = http://127.0.0.1:4611/sign-in
```
Command 2 (where a signed-in browser goes when it arrives at that redirect_to):
`cd repro-opus && NODE_PATH=/opt/node22/lib/node_modules node oauth-return.cjs`
```
password sign-in with return landed: /projects/57b9…/ee0a…
signed-in browser arriving at the OAuth redirect_to /sign-in landed: /sign-in?step=home
```
Required: redirect_to carries the return target (for example `/sign-in?return=/projects/<org>/<project>`), so the OAuth return lands on the project page, as password sign-in does.

### 2. The page seed moves the fixture files away from earlier seeded projects (low, test harness)
`seedProject` in tests/at/suites/req-010/_page-seed.ts deletes the fixed fixture file ids before it inserts them. Each new seed therefore takes the files from every project seeded before it, including one seeded by another session on the shared stack. The verify script `prepare-project-page.ts` uses this seed, so a second run empties the first page's file list. In my run, other sessions seeding at the same time also emptied my projects' file lists.
Command:
`A=$(bun .claude/skills/verify-ai4good/scripts/prepare-project-page.ts prd | jq -r .path | cut -d/ -f4); …count…; B=$(bun … design …); …count A again`
```
first seed project 137d9cb6-… files: 2
second seed project 511676a7-… files: 2
first seed project 137d9cb6-… files now: 0
```
Required: every seeded project keeps its own files, for example with fresh file ids per seed. The AT-010.24 check "no file Open control" also passes trivially when no file is present.

## Problems the base already has (one line each)
- A platform admin cannot sign in on /sign-in ("This account does not sign in on this page."), with or without `?return=`, so the project page's "Sign in and come back" cannot work for them (`node admin.cjs`).
- project-file (viewer_may_read_project_files) admits any org member, including role 'member'. The page gives Open only to the org admin. No write path creates a 'member' row today, so I did not run this.

## Checks that held (commands and outputs)
- `bun repro-opus/seed.ts`: seeded one cast and three projects (looking, prd, design) in org 57b9623d. Note: other sessions re-seed the same emails at the same time, so probe scripts look up each account's current email by account id.
- `ANON=… bun repro-opus/probe.ts <stage>` for looking, prd and design, viewers public, no-role, unassigned-volunteer, other-ngo-admin, platform-admin, volunteer and ngo-admin:
  - public, no-role, other-ngo-admin: viewer=public, canOpen=false, ws=null. unassigned-volunteer: viewer=volunteer, canOpen=false, ws=null.
  - platform-admin: canOpen=true, ws=null.
  - prd stage, volunteer and ngo-admin: canOpen=true, ws={prd open 4/9, waiting {count 2, oldestAskedAt 2 days ago}, design locked}.
  - design stage: prd {closed, closedAt 2026-12-09T16:00:00Z}, design {open, 0/0, waiting null}.
  - looking stage: ngo-admin ws {prd not-started, design locked}; volunteer gets none.
  - publicSame=true for every viewer in every stage (page minus workspaces and canOpenFiles compared as JSON).
- `bun repro-opus/probe.ts prd full`: the full outsider answer has no adminName, no email, no waiting data, no workspaces; canOpenFiles=false.
- `bun repro-opus/file.ts` (project-file with a probe file id): public 401; no-role, unassigned-volunteer, other-ngo-admin 404 "no such thing is visible to this caller"; platform-admin, volunteer, ngo-admin pass authorization (502 only because the probe row has no stored blob).
- Sign-in return (`node signin.cjs pw …`): a local project path lands on the project page; `//evil.example/x` and `/\evil.example` land on /home; `/%09/evil.example/x` lands on same-origin `/evil.example/x`. No off-site navigation.
- Edge cases with curl: a garbage bearer token gives the public answer (200, viewer public); a wrong organizationId or unknown projectId gives 404 "no such project page is public"; a non-uuid gives 400; a draft project gives 404; OPTIONS preflight 200 with Access-Control-Allow-Origin *.
- Trigger, in a rolled-back psql transaction: a name change and a same-volunteer update keep volunteer_assigned_at; an unassign sets it to null.
- UI on the real route (`node ui.cjs <stage> <viewers>`):
  - prd stage: ngo-admin sees workspaces, waiting jump, "Waiting for you", "Answer Maya's 2 questions", files advice and file Open. The volunteer sees "Now" and "Open the PRD workspace", with no waiting jump. Public, unassigned-volunteer and other-ngo-admin see no workspaces, no waiting jump and no file Open.
  - design stage: requirements-list for all; PRD "Closed".
  - looking stage: ngo-admin "Not started"; volunteer no panel.
- `bun run at:verify req-010 --tier loop --expect`: AT-010.24 to .32 green; "32 P0: 11 green, 21 red, 0 missing"; matches tests/at/expected/req-010.json exactly.
