---
name: verify-ai4good
description: Drive the real ai4good surface on the local Supabase stack (auth, edge functions, database, mail catcher on the 44321 block) and capture evidence. Use it whenever an item must prove behavior on the running app, not in the acceptance suite.
---

# verify-ai4good

The real Discovery route `/discovery/:organizationId/:projectId` mounts the shared Discovery screen and review behind an edge-function port. Its live recipe is [features/discovery-screen.md](features/discovery-screen.md), driven by `scripts/drive-discovery-screen.ts` on desktop and phone. Setup uses email signup and confirmation, NGO completion, then project need start and submit. The screen calls conversation, message, brief, file and allowance functions; it never accesses the database directly. The retained scope entry belongs to the PRD step and requires a confirmed Discovery revision.

The real intake route `/projects/:organizationId` mounts the intake screen ("New request") behind an edge-function port. Its recipe is [features/intake-screen.md](features/intake-screen.md); `scripts/prepare-intake-page.ts` prepares a signed-up NGO admin for it.

The real organisation home route `/home` mounts the profile form and Your projects behind an edge-function port; an NGO sign-in lands there. Its recipe is [features/org-home-screen.md](features/org-home-screen.md).

The real project page route `/projects/:organizationId/:projectId` mounts the project page behind the `project-page` edge function, for any viewer, signed in or not. Its recipe is [features/project-page-screen.md](features/project-page-screen.md); `scripts/prepare-project-page.ts` seeds the cast and one project at a stage.

The real PRD route `/prd/:organizationId/:projectId` mounts the PRD workspace behind an edge-function port. The assigned volunteer, the Dev, writes. The NGO administrator reads along and answers questions in side chats. Its live recipe is [features/prd-screen.md](features/prd-screen.md), driven by `scripts/drive-prd-screen.ts` on desktop and phone.

The real invitation route `/invitations/:matchId` mounts the volunteer invitation screen behind an edge-function port (`volunteer-invitation` read, `answer-match` writes). Its live recipe is [features/volunteer-invitation-screen.md](features/volunteer-invitation-screen.md), driven by `scripts/drive-invitation-screen.ts` on desktop and phone. No provider key is needed; the linked GitHub identity and the confirmed brief are operator SQL, named in the transcript.

The real volunteer home route `/volunteer` mounts the volunteer home screen behind an edge-function port (`volunteer-home` read, `set-volunteer-profile` save); a volunteer sign-in lands there. Its live recipe is [features/volunteer-home-screen.md](features/volunteer-home-screen.md), driven by `scripts/drive-volunteer-home-screen.ts` on desktop and phone.

NGO credit has no route of its own: it sits in the NGO admin's Settings on every signed-in screen, behind an edge-function port (`ngo-credit` read, `move-project-credit` writes). Its live recipe is [features/credit-screen.md](features/credit-screen.md), driven by `scripts/drive-credit-screen.ts` on desktop and phone.

All model calls go through `discoveryModelPort()`, except file reads, which always use OpenAI Responses through `fileReadModelPort()` with `OPENAI_API_KEY` and `FILE_READ_MODEL`. `DISCOVERY_PROVIDER` selects Anthropic, OpenAI-compatible Chat Completions, or OpenAI Responses. The chosen adapter reads its model and credential settings from `supabase/functions/.env`. Never print or commit those settings. The write-route registry remains the authority for admission. Acceptance execution and the live screen drive are separate checks.

**One stack per machine.** The stack on the 44321 block is THE stack, the one
`supabase/config.toml` describes; the slot pool is parked (founder, 2026-08-29 and 2026-09-01).
Never start a second one, and never drive a stack you cannot identify (Doctor below). An
integration run of the acceptance suite resets this stack; do not drive while one runs, and
run one drive at a time.

## Launch

From the repo root (or a worktree — the stack is shared; config identity is
`project_id = "poancmeitlmxejofwzuu"` in [`supabase/config.toml`](../../../supabase/config.toml)):

```
bun run db:start        # bunx supabase start — idempotent when already up
bun run db:reset        # apply migrations to a known-clean state; run before evidence-grade drives
```

Ready when `http://127.0.0.1:44321/auth/v1/health` answers 200. First start takes one to two
minutes. `db:reset` warns that `supabase/seed.sql` does not exist; that is fine, migrations
are the state.

The started stack serves the edge functions itself at
`http://127.0.0.1:44321/functions/v1/<name>` (measured 2026-08-31: an unauthenticated POST
answers 401 from the JWT gate). `bunx supabase functions serve` is only needed for hot-reload
work on function code, and it must run from the same checkout you are verifying — a stale
mount serves somebody else's code.

## Doctor

Run this read-only check first whenever anything looks off:

```powershell
Invoke-RestMethod http://127.0.0.1:44321/auth/v1/health          # answers => stack up
bunx supabase status -o json                                     # API_URL must be http://127.0.0.1:44321
docker ps --format '{{.Names}}' | Select-String poancmeitlmxejofwzuu   # containers owned by THIS config
docker inspect supabase_edge_runtime_poancmeitlmxejofwzuu --format "{{json .Mounts}}"
```

The edge runtime container must mount THIS checkout's `supabase/functions`. The inspect
command lists the source path. If it names a directory that no longer exists (a removed
worktree) or another checkout, the deployed functions are stale or gone and every
completion refuses. The fix is `bun run db:stop` then `bun run db:start` from your
checkout. Measured 2026-09-02 on this item: the container mounted the previous item's
removed worktree and the integration tier reported 34 reds with the stack otherwise
healthy.

The shipped drive runs these Doctor checks itself: (a) auth health, (a2) the catcher's
own identification, (a3) the edge runtime mount against this checkout. Keep the commands
above for a custom drive.

If `status` names other ports, or the containers on 44321 carry a different suffix, stop and
report — do not drive. Leftover `ai4good-slot-1` / `ai4good-slot-2` containers (45xxx/46xxx)
are corpses of the deleted slot pool, not this stack; ignore them, never drive them.

## Drive

The HTTP and mail helpers live in
[`tests/at/harness/live-stack.ts`](../../../tests/at/harness/live-stack.ts); the stack
coordinates come from `stackFromLocalStatus` in
[`tests/at/harness/local-stack.ts`](../../../tests/at/harness/local-stack.ts), read from
`bunx supabase status -o json` at run time — never hardcode or commit them. The acceptance
suite's integration adapter uses the same modules.

**NEVER PASTE `db:start` OUTPUT INTO A COMMITTED FILE.** `bunx supabase start` prints every key
of the local stack, including `SECRET_KEY` (`sb_secret_...`) and `JWT_SECRET`. They are the
CLI's fixed demo values, the same on every machine and useless off `127.0.0.1`, but GitHub push
protection reads them as secrets and REFUSES THE WHOLE PUSH — measured on 2026-09-06, when five
lane reports quoted that output as evidence the stack came up and the item's branch could not
reach the remote at all. Record the stack's readiness instead: the exit code, the timestamps,
the migration count, and `GET /auth/v1/health` answering 200. A report or transcript that must
name a key writes `sb_secret_REDACTED`. The same string already sits on `main` in three earlier
items, so the block fires on new occurrences only.

The shipped drives cover the map between them; run them from the repo root, one at a time,
each with an optional evidence directory as its only argument:

```
bun .claude/skills/verify-ai4good/scripts/drive-ngo-signup.ts [outDir]       # signup, confirmation, NGO completion
bun .claude/skills/verify-ai4good/scripts/drive-vetting.ts [outDir]          # profile, allowance, admin vetting, unvet
bun .claude/skills/verify-ai4good/scripts/drive-need-intake.ts [outDir]      # need start, save, submit, snapshot
bun .claude/skills/verify-ai4good/scripts/drive-access-and-admin.ts [outDir] # volunteer gate, organisations, tenant reads, admin operations
bun .claude/skills/verify-ai4good/scripts/drive-discovery-refusals.ts [outDir] # Discovery read, refusals, scope refusals, the switch; no provider key
bun .claude/skills/verify-ai4good/scripts/drive-discovery-screen.ts [outDir] # wired screen, desktop and phone
bun .claude/skills/verify-ai4good/scripts/drive-sign-in-screen.ts [outDir]   # wired /sign-in: signup, confirm, finish, reset, volunteer, sign out; desktop and phone
bun .claude/skills/verify-ai4good/scripts/drive-intake-screen.ts [outDir]    # wired intake screen: draft, post, edit, delete; NEEDS the provider key
bun .claude/skills/verify-ai4good/scripts/drive-org-home-screen.ts [outDir]  # wired /home: profile, Your projects, next screens, Back, vetting, sign out; NEEDS the provider key
bun .claude/skills/verify-ai4good/scripts/prepare-project-page.ts <looking|prd|design>  # seeds the project page cast and one project; prints the path and sign-in emails
bun .claude/skills/verify-ai4good/scripts/drive-discovery.ts [outDir]        # Discovery sends, stream, cancel, switch, fuel, drain; NEEDS the provider key
bun .claude/skills/verify-ai4good/scripts/drive-prd-screen.ts [outDir]   # PRD workspace, desktop and phone; NEEDS the provider key and GitHub
bun .claude/skills/verify-ai4good/scripts/drive-invitation-screen.ts [outDir] # wired /invitations: accept, decline, expired, not-found; desktop and phone
bun .claude/skills/verify-ai4good/scripts/drive-credit-screen.ts [outDir]    # wired credit in Settings: add, lost answer, move back, second NGO; desktop and phone
```

`drive-discovery.ts` spends real provider credits. Run it only when
`supabase/functions/.env` holds `ANTHROPIC_API_KEY`; otherwise run
`drive-discovery-refusals.ts`.

The recipe the first one implements, for custom drives. `live-stack.ts` sends this protocol:

1. `POST {API}/auth/v1/signup` with `{email, password}`. Every Auth post sends
   `Authorization: Bearer <ANON_KEY>` and `apikey: <ANON_KEY>`. Confirmations are ON:
   expect a user and NO session.
2. Fetch the confirmation mail from Mailpit: `GET /api/v1/search?query=to:<address>&limit=50`,
   then `GET /api/v1/message/{ID}/raw`. Decode quoted-printable, keep `/auth/v1/verify` links
   whose `type=` matches the kind (`signup` or `recovery`). Poll for 20 seconds at 250 ms.
3. `GET` that link with redirects disabled; a 3xx redirect to the site URL means confirmed.
4. `POST {API}/auth/v1/token?grant_type=password` → `access_token`. That token lives
   `[auth] jwt_expiry` seconds (currently 120), so call step 5 promptly or sign in again before
   a long drive.
5. Call an edge function with `Authorization: Bearer <access_token>` and `apikey: <ANON_KEY>`.
   `complete-signup` needs: `accountType`, `organizationName` (NGO only),
   `acknowledgmentTextVersion`, `signerName`, `signerTitle`, and `authorityAttestation` equal,
   word for word, to `ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement` in
   [`supabase/functions/_shared/acknowledgment-copy.ts`](../../../supabase/functions/_shared/acknowledgment-copy.ts)
   — import it, do not retype it.
6. Read the rows back directly from Postgres over `DB_URL` (from the status JSON), with
   Bun's `SQL` or `psql`. Do NOT read them over REST with the service-role key: the
   migrations grant `service_role` SELECT on some tables only, and `organizations` and
   `acknowledgments` answer 403 (measured 2026-08-31), and `audit_events` has every grant
   revoked from every key. Tables: `accounts`, `organizations`, `org_memberships`,
   `acknowledgments`, `volunteer_profiles`, `projects`, `audit_events`,
   `org_escalation_contacts`, `org_vetting`, `discovery_spend`, `need_intakes`,
   `notification_events`, `notification_deliveries`, `discovery_turns`, `discovery_scopes`,
   `cause_labels`, `prd_records`, `prd_sections`, `prd_chats`, `prd_messages`, `prd_drafts`,
   `prd_turns`, `prd_git_ops`, `prd_ledger_entries`, `prd_provider_events`,
   `prd_closes`, `prd_close_points`, `volunteer_matches`, `volunteer_match_events`,
   `volunteer_terms_versions`. The audit table is append-only by
   trigger: an update, delete or truncate raises SQLSTATE 42501.

Per-feature recipes and refusal cases are in [`features/`](features/README.md).

## Evidence

Default location: `loop/verify-evidence/<yyyyMMdd-HHmmss>/transcript.json` (the helper writes
it; pass `outDir` to redirect, e.g. into `loop/items/<item>/artifacts/`). Standards:

- Exercise the real user path. No admin-API user minting, no `--no-verify-jwt`, no direct DB
  writes to set up what the surface can produce itself. Two states have no product path and
  are set up by the operator, and the transcript says so where it happens: a platform
  administrator (`complete-signup` refuses the type by design and no seed exists, so the
  account row is `insert into public.accounts (id, account_type) values (<auth user id>,
  'platform_admin')` over `DB_URL`; the auth user itself may come from product signup or the
  admin users API), and a project with no need row (needed to reach the public project page,
  since every product-created project starts with a draft need). Volunteer seating on a
  project is operator SQL too, and a linked GitHub identity cannot be produced at all, so the
  volunteer happy path stays unproved live. For the same reason a PRD drive makes its Dev with
  two operator inserts after product email signup and confirmation: the volunteer `accounts`
  row and the `platform_tos_and_promise` acknowledgment row (founder, 2026-11-17). PRD replies
  spend project credit, which has no product path either: no edge function grants or moves
  it, so a drive calls `grant_platform_credit` as a platform administrator and
  `allocate_project_credit` as the NGO admin with the service role, and the transcript names
  both.
- Capture the action AND the resulting state: the HTTP request/response pair and the rows
  read back, not just a final 200.
- REDACT before writing. Any value under a credential-shaped key (`token|secret|password|
  apikey|jwt|otp`), any JWT-shaped substring, and every query value in a redirect Location.
  GitHub push protection has already refused one transcript in this repo.

## Cleanup

Kill what you started, nothing else. If the stack was already up when you began, leave it up.
If you started it this run: `bun run db:stop` (stops only containers of this project id).
Test users and rows your drive created stay until the next `db:reset`; that is acceptable on
this stack. Evidence is never cleanup's to delete — `loop/verify-evidence/` survives.

## Helpers

The drives run with `bun` from the repo root. The optional first argument is the evidence
directory, resolved against the repo root. Exit 0 with every check PASS, exit 1 otherwise; the
redacted `transcript.json` is written either way. Each one runs the Doctor checks first and
stops with exit 1 when the stack is down, the mail catcher is unreachable, or the edge runtime
mounts another checkout. Check (a3) shells out to `docker inspect`, so the Docker CLI must be
on PATH.

- [`scripts/drive-ngo-signup.ts`](scripts/drive-ngo-signup.ts) — email signup, the
  confirmation link, sign-in, `complete-signup` as an NGO, and the four product rows read back.
- [`scripts/drive-vetting.ts`](scripts/drive-vetting.ts) — past NGO signup: the five-field
  profile, an allowance read and debit, a platform administrator (admin users API plus the
  operator insert), vet, the vetted grant, unvet, and three refusals.
- [`scripts/drive-need-intake.ts`](scripts/drive-need-intake.ts) — the need's start, save,
  the refused attach, Tier-2 classification, submit, the audit snapshot, and the public page's 404 for a
  need in progress.
- [`scripts/drive-access-and-admin.ts`](scripts/drive-access-and-admin.ts) — the volunteer
  GitHub gate refusals, create and update organisation with their refusals, the three tenant
  reads including the byte-identical 404s and the token-free public page, the catalog posture,
  and the three admin operations with their audit rows and the append-only proof.
- [`scripts/drive-discovery-refusals.ts`](scripts/drive-discovery-refusals.ts) — past NGO
  signup and a submitted need: the conversation read and its 404, the `discovery-message`
  refusals decided before any model call, the `discovery-scope` refusals and label
  pass-through, and the platform-admin Discovery switch with its audit rows. No provider key.
- [`scripts/drive-discovery.ts`](scripts/drive-discovery.ts) — past NGO signup: a JSON send, a
  streamed send, a cancelled send, the conversation read, the Discovery switch, a funded
  project with no fuel, and a drained allowance. Needs the provider key and spends credits.
- [`scripts/prepare-chat-page.ts`](scripts/prepare-chat-page.ts) — email signup, confirmation,
  NGO completion, a submitted need, and the chat page URL printed as JSON; `--drain` spends
  the daily grant through JSON sends until the zero-credit refusal.
- [`scripts/prepare-prd-screen.ts`](scripts/prepare-prd-screen.ts) — the Discovery setup above,
  one confirmed Discovery revision, the Dev, a PRD fund credit, `prd-open`, and the PRD page
  URL printed as JSON. `--delete` followed by a repository name deletes that one repository.
- [`scripts/drive-prd-screen.ts`](scripts/drive-prd-screen.ts) — the wired PRD workspace on
  desktop and phone: one main-chat reply, a draft that survives reload, the read-only NGO
  view, Close anyway, five refusals, and the phone tabs. Needs the provider key and GitHub.
- [`scripts/drive-invitation-screen.ts`](scripts/drive-invitation-screen.ts) — the wired
  invitation screen on desktop and phone: the brief with files locked, accept through the terms
  dialog, decline with a reason, an expired match, and the 404 for another account, with the
  match, acknowledgment and event rows read back.
- [`scripts/drive-credit-screen.ts`](scripts/drive-credit-screen.ts) — NGO credit in Settings on
  desktop and phone: add, Back, reload, a lost answer, a result on another screen, move all back,
  and a second NGO on the same page, with the ledger and order rows read back.
