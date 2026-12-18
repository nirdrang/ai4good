# Brief for AI4DEV-312 (duplicate migration version check)

Chain: AI4PM-19 (authentication and org membership) > AI4DEV-50 (auth dev root) > AI4DEV-312 (duplicate migration version check)
Branch: claude/project-thread-wzf1iy (cloud thread branch; the board branch name is nirdrang/ai4dev-312-ci-rejects-two-migrations-with-the-same)
PRD slice: none. This is test-harness work, not a product contract change.
Item text: Two migrations with the same version broke main twice: version 20261208120000 (found on 2026-12-09) and version 20261211120000 (fixed on 2026-12-12). A fresh local stack then stops on the second insert into the migration history, so no integration run can start. CI runs only the loop tier. That tier never applies migrations, so CI did not catch either break. Fix: a harness selftest, which CI already runs, fails when two files in `supabase/migrations/` share one 14-digit version. Its message names the version and both files. Done when: the selftest is green on main, and it fails on a tree with a duplicate version.
Acceptance tests: none with an id. The check is a harness selftest under tests/at/harness/ (CLAUDE.md: a test with no id lives there), run by `bun run at:selftest` in CI.

## The ask
Run this item in poteto-mode and open one pull request from this branch. In the pull request title and body, name no item id except this branch's own. Merge only when CI is green on the exact head and the founder says "merge".
