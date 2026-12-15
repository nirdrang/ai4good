# Brief for AI4DEV-309 (live-project check permission)

Chain: AI4PM-19 (authentication and org membership) > AI4DEV-50 (auth dev root) > AI4DEV-309 (live-project check permission)
Branch: claude/project-thread-wzf1iy (cloud thread branch; the board branch name is nirdrang/ai4dev-309-signed-in-users-can-run-the-live-project)
PRD slice: none. This is a bug against the tenant catalog check of REQ-001, not a contract change.
Item text: On main, `bun run at:verify req-001 --tier integration --expect` fails. Four tests that are declared green now fail: AT-001.21, AT-001.22, AT-001.23 and AT-001.40. Signed-in users (the `authenticated` role) can run the database function `viewer_project_is_live`, and the tests expect that client roles cannot. The cause is migration `20261208130000_intake_lifecycle_and_public_cards.sql`. Fix: make the function `security definer` and run it under the policy owner, or add the function to the test's allow-list of functions that client roles may run. CI runs only the loop tier, so it does not catch this.
Acceptance tests: tests/at/suites/req-001/d-tenant-isolation.test.ts (AT-001.21, AT-001.22, AT-001.23, AT-001.40)

## Findings at pickup (2026-12-12)
- The allow-list fix already landed on main in the org-home wiring merge (818cfb4, 2026-12-11 14:58Z): `viewer_project_is_live` is in VIEWER_FUNCTIONS. The report came from a branch cut before that merge.
- On main a fresh stack does not start: `20261211120000_org_home.sql` and `20261211120000_volunteer_matches.sql` share one version, and the second insert into schema_migrations fails. The coordinator asked to rename volunteer_matches to 20261211120001 in this item's pull request.

## The ask
Rename the migration, prove req-001 integration matches its expected file, open one pull request from this branch. Merge only on green CI and the founder's "merge".
