# Architecture for AI4DEV-306 (volunteer invitation screen wiring)

Goal: the invitation screen built on sample data (src/components/volunteer-invitation/) runs on the real backend, and AT-007.33 to .43 pass at the integration tier.

## What exists (traced 2026-12-18)

- Port: `InvitationPort` in `src/components/volunteer-invitation/port.ts` (load, accept, decline, signIn, signOut). The screen takes only `{ port }`.
- Backend: `volunteer_matches` (states invited, consented, declined), `match_volunteer`, `answer_volunteer_match` (accept and decline, terms acknowledgment, sets `projects.assigned_volunteer_id`), `volunteer_match_events` trigger and `match_log`. Edge functions `match-volunteer`, `answer-match`, `match-log`.
- Missing: any read of a volunteer's own invitation; expiry (no `expired` state, no answer-by); terms content and versions (only the constant `VOLUNTEER_TERMS_VERSION = '1'` as text, while the UI model uses a number); a route in the real app.

## Data shape

1. **Terms are data.** New table `volunteer_terms_versions(version int primary key, published_on date not null, points jsonb not null, change text)`. `points` is the ordered list `{id, text}`. `change` says in words what changed from the previous version, and the changed point ids sit inside it as `changed_point_ids text[]` or a column of their own. The migration seeds version 1 with the point texts of `INVITATION_TERMS` in `design/astra/src/volunteer-invitation-fixture-data.ts`. The current version is the highest row. `VOLUNTEER_TERMS_VERSION` goes away; `answer_volunteer_match` reads the current version itself, and `agreedTermsVersion` becomes an integer end to end.
2. **Expiry is a state.** `volunteer_matches` gets `answer_by timestamptz not null`, set at insert to `created_at + interval '7 days'`, and the state check gains `expired`. One idempotent function `expire_volunteer_matches()` moves every `invited` row whose `answer_by <= now()` to `expired` with `answered_at = answer_by`. The event trigger gets an `expired` branch with a non-empty reason, for example `no answer by <date>` (the reason column is not null). Every reader expires first: the new invitation read and `match_log`. `answer_volunteer_match` refuses an expired match with a named refusal. No cron.
3. **One read for the screen.** SQL function `volunteer_invitation(p_account_id, p_match_id)` plus edge function `volunteer-invitation` (POST `{matchId}`, read route pattern of the other read functions). Only the match's own volunteer may read it; anyone else gets the same not-found answer. It returns the viewer, the invitation (title, NGO name, short name, place, interest date, answer-by, confirmed brief sections and open questions, facts, file count), the current terms, the terms standing (never, current, or outdated with the change text and changed point ids of every version after the agreed one), and the match state. Before consent it never returns the coordinator or the files (REQ-007 consent gate). After consent it returns the coordinator (the NGO person who owns the project; name and role) and the reference files list (id, name, meta) through the same rule `viewer_may_read_project_files` uses. If a field the screen needs has no source in the database, stop and report it; do not invent data.
4. **Real port.** `src/lib/volunteer-invitation-port.ts`, the same pattern as `src/lib/org-home-port.ts` (session token, POST to `/functions/v1/<name>`, 401 maps to signed-out). `accept` and `decline` call `answer-match` and then read again, so the screen shows the server's state.
5. **Route.** `src/routes/invitations/$matchId.tsx`, `ssr: false`, builds the real port for that match. The screen's next-screen placeholders stay as they are.

## Tests

- `tests/at/suites/req-007/_screen.ts` gets an integration world on the req-003 pattern (`appEnv`, `storageState`, password login). One seed per scenario: platform admin, NGO project with a confirmed brief that carries the fixture's brief, facts and files, volunteer with a linked GitHub account, match through `match-volunteer`. `invitation-signed` and `invitation-changed` add terms rows and an earlier acknowledgment so the screen shows what the fixture shows; `invitation-expired` makes the answer-by pass; `invitation-started` accepts through `answer-match`.
- The test bodies stay. Each test runs the same body at both tiers. Values that cannot match the fixture at the integration tier, the dates that depend on today, come from the given instead of the fixture constant. A literal check on the fixture itself stays at the loop tier. Report every test line you change and why.
- At integration, `calls()` reads what the database recorded (acknowledgments, match state, decline reason and note) and returns it in the fixture's call shape.
- `tests/at/expected/req-007.json`: AT-007.33 to .43 green at integration. Leave `c-match-log.test.ts` and AT-007.17 alone; an open pull request changes that test.

## Order

1. Migration and SQL functions, with a repro that expiry, the terms standing and the consent gate hold.
2. Edge function and the real port and route.
3. Integration world, then `bun run at:verify req-007 --tier integration --expect`.

## Lead rulings after the first writer pass (2026-12-18)

- **Terms versions stay text.** `answer-match` keeps accepting a string. `volunteer_terms_versions.version` is text with an ordering column (or `published_on` plus a tiebreak). The port converts between the screen's number and the server's string. `answer_volunteer_match` reads the current version itself. `VOLUNTEER_TERMS_VERSION` stays as the version the migration seeds (`'1'`), because consent and match-log tests use it.
- **Version 1 is the real pilot terms**: the point texts of `INVITATION_TERMS`, `published_on` the migration date, no change text.
- **Screen tests reproduce the fixture's terms by inserting rows** (versions 2 and 3 with the fixture's dates, change text and changed points, and an acknowledgment of version 2 on 18 November 2026 for the changed scenario), and remove those rows when the test ends. Terms rows are global, so the integration tier runs test files one at a time (`fileParallelism: false` for the integration tier only, however at:verify passes it). Integration already shares one database, so this matches what the tier is.
- **NGO short name** uses the same rule the project page uses today (last word of the organization name, lower case; an open pull request asks the founder for a real field). Put the rule in one shared place if the project page's copy is already on main; otherwise write it once here.
- **NGO place** is the organization's country. No city exists.
- **Interest date**: no candidacy is recorded in the pilot, so there is no real date. `Invitation.interestOn` becomes nullable and the screen leaves out "You marked interest on …" when it is null. This is the one screen change allowed. The fixture keeps its date.
- **Coordinator**: the NGO person who signed the NGO acknowledgment (signer name and title), if that row exists for the project's organization. Check it before using it; if it is not there, report.
- **Brief sections and facts**: map from the confirmed brief and the discovery scope. Where a fixture sentence (tier label) needs a mapping, map the enum to the screen's sentence in one table. Report any section that has no source.
