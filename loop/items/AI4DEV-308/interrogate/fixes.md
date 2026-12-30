# Fixes for the adversarial review of the project page wiring

Branch `claude/project-thread-uxcd7a`, base `1a0b907`. The repro scripts are in `repro/` next to
this file. Run them from the repository root, with the local stack up and the app served on port
4720 against it:

```
eval "$(bunx supabase status -o env | grep -E '^(API_URL|ANON_KEY)=')"
VITE_SUPABASE_URL="$API_URL" VITE_SUPABASE_PUBLISHABLE_KEY="$ANON_KEY" bunx vite --host 127.0.0.1 --port 4720 --strictPort &
bun loop/items/AI4DEV-308/interrogate/repro/seed.ts
```

`seed.ts` seeds one cast and three projects (PRD open with two waiting questions, PRD closed, PRD
open with no questions) into `repro/seed.json`. The browser probes are
`NODE_PATH=/opt/node22/lib/node_modules node loop/items/AI4DEV-308/interrogate/repro/ui.cjs <probe>`;
the API probes are `bun loop/items/AI4DEV-308/interrogate/repro/api.ts <mode>`. Every "before" was
captured at `1a0b907` (sign-in Back probe: with the sign-in change stashed), every "after" at the
fixing commit.

## A. OAuth and email links lose the return target (fixed, `da3be56`)

Command: `ui.cjs oauth`

Before:
```
github redirect_to=/sign-in project return preserved=false
google redirect_to=/sign-in project return preserved=false
```
After:
```
github redirect_to=/sign-in?return=%2Fprojects%2F<org>%2F<project> project return preserved=true
google redirect_to=/sign-in?return=%2Fprojects%2F<org>%2F<project> project return preserved=true
signed-in browser arriving at /sign-in?return=<project> lands on project=true
```
The same `redirectTo` feeds sign-up confirmation, resend and password reset. Locally
`additional_redirect_urls` allows `http://127.0.0.1:*/**`; a hosted project's redirect list must
allow `/sign-in` with a query string.

## B. Return validation accepts control characters and /sign-in (fixed, `da3be56`)

Command: `ui.cjs returns` (password sign-in as the NGO admin with each `?return=`)

Before:
```
tab            landed=/evil.example/pwn body="404 Page not found The page you're looki"
lf             landed=/evil.example/pwn body="404 Page not found The page you're looki"
cr             landed=/evil.example/pwn body="404 Page not found The page you're looki"
tab-backslash  landed=/evil.example/pwn body="404 Page not found The page you're looki"
double-slash   landed=/home
self-return    landed=/sign-in
project        landed=/projects/<org>/<project>
```
After:
```
tab            landed=/home
lf             landed=/home
cr             landed=/home
tab-backslash  landed=/home
double-slash   landed=/home
self-return    landed=/home
project        landed=/projects/<org>/<project>
```

## C. Browser Back after a return sign-in loops (fixed, `da3be56`)

Command: `ui.cjs back` (open `/`, then the project page, sign in from it, press Back twice)

Before:
```
after browser Back 1: /projects/<org>/<project>
after browser Back 2: /projects/<org>/<project>
```
After:
```
after browser Back 1: /projects/<org>/<project>
after browser Back 2: /
```
The first Back is the project page entry from before sign-in; the `/sign-in` entry is replaced.

## D. A deactivated account keeps its private parts (fixed, `6bfdd43`)

Command: `api.ts deactivated` (token taken while active, then `accounts.lifecycle = 'deactivated'`)

Before:
```
DEACTIVATED ngo-admin       viewer=ngo-admin canOpenFiles=true workspaces=ngo-admin
DEACTIVATED volunteer       viewer=volunteer canOpenFiles=true workspaces=volunteer
DEACTIVATED platform-admin  viewer=platform-admin canOpenFiles=true workspaces=null
```
After:
```
DEACTIVATED ngo-admin       viewer=public canOpenFiles=false workspaces=null
DEACTIVATED volunteer       viewer=public canOpenFiles=false workspaces=null
DEACTIVATED platform-admin  viewer=public canOpenFiles=false workspaces=null
```
Not fixed: `viewer_may_read_project_files` (migration `20261117120000`, before this branch) still
lets a deactivated account download through `project-file`. The fix redefines the whole function
with a lifecycle check on three paths, not one line, so it is reported, not built.

## E. An unassigned volunteer gets viewer=volunteer (not changed)

Command: `api.ts viewers`
```
unassigned-volunteer   viewer=volunteer canOpenFiles=false workspaces=null
```
Left as is. `viewer` only picks the header label and the nav; every private part follows the role
(no workspaces, no file Open, download 404). The approved sample-data port maps an unassigned
volunteer to `volunteer` on purpose (`design/astra/src/project-page-fixture-port.ts`, `viewerOf`),
and the verify feature map documents it ("Any other volunteer account: `volunteer`"). Returning
`public` would label a signed-in volunteer "Public project" and drop their "Your work" link. Say
the word and it is a one-line change in `viewerOf` in `supabase/functions/_shared/project-page.ts`
plus the fixture port.

## F. The waiting age counts from the intro message (fixed, `e763a6e`)

Command: `api.ts question-age` (rolled back: a suggested question whose intro message is 8 days
old, posted now with `prd_question_post`)

Before:
```
just posted (question drafted 8 days ago): waitingCount=1 displayed age=8 days ago
```
After:
```
just posted (question drafted 8 days ago): waitingCount=1 displayed age=earlier today
```
No posted time existed, so `prd_questions.posted_at` is new: a trigger sets it when the status
becomes `posted`, and old rows take their intro message time. The page seed sets it on the
questions it inserts as posted; the seeded oldest stays "2 days ago".

## G. The brief opens the NGO's destination in the public preview (fixed, `a438720`)

Command: `ui.cjs preview`

Before:
```
NGO own view brief: path=discovery hash=#review
NGO public-preview brief: path=discovery hash=#review brief placeholder=false
signed-out brief: path=projects brief placeholder=true
```
After:
```
NGO own view brief: path=discovery hash=#review
NGO public-preview brief: path=projects hash= brief placeholder=true
signed-out brief: path=projects brief placeholder=true
```

## H. "Public projects" 404s for a signed-in non-member (fixed with a fallback, `a438720`)

Command: `ui.cjs publicList` (desktop nav, phone header Back)

Before:
```
signed-out       desktop url=/projects/<org>?view=list outcome=public list
ngo-admin        desktop url=/projects/<org>?view=list outcome=public list
other-ngo-admin  desktop failed=["404 /functions/v1/project-intake",...] outcome=ERROR
platform-admin   desktop failed=["404 /functions/v1/project-intake",...] outcome=ERROR
no-role          desktop failed=["404 /functions/v1/project-intake",...] outcome=ERROR
other-ngo-admin  phone   failed=["404 /functions/v1/project-intake",...] outcome=ERROR
platform-admin   phone   failed=["404 /functions/v1/project-intake",...] outcome=ERROR
```
After:
```
signed-out       desktop url=/projects/<org>?view=list outcome=public list
ngo-admin        desktop url=/projects/<org>?view=list outcome=public list
other-ngo-admin  desktop url=/projects/<org>/<project> failed=[] outcome=placeholder
platform-admin   desktop url=/projects/<org>/<project> failed=[] outcome=placeholder
no-role          desktop url=/projects/<org>/<project> failed=[] outcome=placeholder
other-ngo-admin  phone   url=/projects/<org>/<project> failed=[] outcome=placeholder
platform-admin   phone   url=/projects/<org>/<project> failed=[] outcome=placeholder
```
No public list exists outside an organisation: the only list is the intake screen at
`/projects/<org>?view=list`, and it loads `project-intake`, which answers 404 to a signed-in
non-member. The smallest correct fix keeps the real list for the organisation's admin and a
signed-out visitor and gives everyone else the screen's "Public projects" placeholder. A list for
every signed-in person needs an organisation-free route over `public-projects`.

## I. Moving between two project pages keeps the old project (fixed, `a438720`)

Command: `ui.cjs spa`

Before:
```
url=second project first title="Volunteer shift scheduling" title now="Volunteer shift scheduling" stale=true
```
After:
```
url=second project first title="Volunteer shift scheduling" title now="Second Closed Project" stale=false
```

## J. The page seed empties earlier projects' files (fixed, `c79a01f`)

Command: `bun loop/items/AI4DEV-308/interrogate/repro/files.ts`

Before:
```
first seeded project files: 2
second seeded project files: 2
first seeded project files now: 0
```
After:
```
first seeded project files: 2
second seeded project files: 2
first seeded project files now: 2
```
The screen assertions still name the fixture ids; the integration world maps them onto each
project's seeded ids (`withSeededFiles` in `tests/at/suites/req-010/_screen.ts`).
