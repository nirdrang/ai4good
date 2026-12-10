# Brief for AI4DEV-61 (sign-in screen wiring)

Chain: AI4PM-19 (authentication and org membership) > AI4DEV-50 (authentication: dev root) > AI4DEV-52 (verification, sessions, reset) > AI4DEV-61 (sign-in screen wiring)
Branch: claude/project-thread-9nkzen (cloud project thread; the Linear branch name is nirdrang/ai4dev-61-screen-wiring-sign-up-and-sign-in-d2lw, and the pull request links the item with one line `Closes AI4DEV-61`)
Earlier stages: design in design/canvas/sign-in/ (PR #120, 9c2597e, decision d107); build in src/components/sign-in/ behind AuthPort (PR #126, d70e858), record in loop/items/AI4DEV-280/.
PRD slice: loop/out/pure-s3-req-001-006.md, lines 1-22, verbatim:

#### REQ-001: User Authentication & Org Membership

Two-layer authorization: a global account type (NGO / volunteer / platform admin) plus a per-NGO role (admin / member, NGO accounts only); "NGO admin" means the admin role in that NGO. NGO users may belong to multiple NGOs; volunteers are individual accounts.

- Sign-in by email/password, GitHub, or Google. A GitHub link is mandatory at volunteer signup; linking runs volunteer GitHub onboarding (REQ-007). Once volunteer signup is complete, that GitHub link is permanent: the volunteer cannot unlink the GitHub identity.
- **Single-seat NGO in v1:** one NGO is one account performing every NGO-side action — funding, acknowledgments, scope edits, volunteer offboarding — without precluding later multi-member support (→ RM-12). Guards: every acknowledgment captures the acting person's name, title, and authority attestation (to bind the NGO, fund non-refundable fuel, accept no-SLA); an org email is preferred and shared credentials are prohibited (acknowledgments are per named human); an audited platform-admin contact-transfer/recovery path moves ownership to a new account, deactivates the old one, and preserves history; one non-login escalation contact is captured at concierge onboarding.
- **Single-dev projects in v1:** one volunteer per project; no collaborator seats or co-volunteers (→ RM-13). (OD-1's "peer volunteer" is a bench reviewer, not a second project member.)
- NGO data is visible only to its own account and the assigned volunteer, plus the platform admin (whose role spans all accounts for operations and support).
- Password reset, email verification, and session management.
- Sign-up starts with the account type, NGO or volunteer; platform admin is never offered. Passwords have at least 8 characters. An email sign-up confirms its email before it can sign in. Sign-up is complete only after its finish step: for an NGO, the organisation name, the signer's name, title and authority, and the ToS + Platform-Promise acceptance; for a volunteer, the GitHub link and the ToS + Platform-Promise acceptance. A sign-in to an account that has not finished returns to that step. A password-reset request gives the same answer whether or not the email has an account (screen design 2026-11-27).
- Lifecycle state (active/deactivated) gates every write (REQ-007 AUP) (→ RM-14).

Dependencies: none.

---

#### REQ-002: NGO Organization Profile & Founder Vetting

NGOs sign up (email-verified) and complete an org profile. v1 trust is a vetted flag, shown as "Vetted by ai4good": during concierge onboarding the ai4good team checks the organisation's registration details, not by a call, and records the result with the audited vet action. The automated verification machinery is deferred (→ RM-6). Two tiers:

1. **Unverified** — email-verified, the Discovery access floor. May draft projects and use an enrolled project's daily allowance or paid fuel. Cannot publish.
2. **Vetted** — one audited admin action at concierge onboarding, after the ai4good team checks the organisation's registration details. In v1 that check is manual: the vet action records the evidence type, and there is no automated KYC workflow. May publish and fund. The default for admitted pilot NGOs. Vetting raises the daily Discovery grant from 10 to 30 free turns.

Item text:
The screen wiring stage of the Sign-up and sign-in screen, for REQ-001. poteto-mode runs this item, with its feature playbook and these steps.

1. Write the edge functions and the migrations the screen needs, on the local database.
2. Replace the sample-data transport with the real one. Do not change the screen components or the screen tests.
3. Run `bun run at:verify REQ-001 --tier integration --expect`. The screen's acceptance tests are in this leaf's `verify:` field, so they must pass here.
4. Teach the verify-ai4good skill the new screen. Add or update one file in .claude/skills/verify-ai4good/features/ for the screen, and one for each new edge function, as features/README.md says. Add a row for each file to the table in features/README.md. If the screen needs prepared data, add a script in .claude/skills/verify-ai4good/scripts/.
5. Use the verify-ai4good skill to drive the real screen through the new feature file, and capture the evidence.
6. Remove or move each test that the screen design stage marked to retire.

Done when: the screen's acceptance tests pass at the integration tier, the verify-ai4good feature map lists the screen, and its evidence is in the pull request.

Restated 2026-11-27 into the three screen stages (founder chose "Three stages, design delegated"). The original leaf text follows.

---

Take the signup, sign-in, verification and reset screens off fixtures and onto real edge functions.

**Adds no acceptance ids.** It re-runs the on-screen subset of D1 and D2 in wired mode, which is the point: the wired pass must be a re-run of the same authored test body, not a rewrite. That is how the harness proves one test can drive two surfaces from a single source.

**Verify:** wired re-run of the ui-tagged P0s from D1 and D2
**Blocked by:** D1.L2, D2.L1, D2.L2
**Manifest:** `loop/decomp/req-001.md`, deliverable D2 leaf LW, revision `0579425`

Manifest row (loop/decomp/req-001.md, D2.LW): wire the auth screens (signup, sign-in, verification, reset) from fixtures to edge functions · verify: AT-001.42,43,44,45,46,47,48,49 [d107] + wired re-run of D1/D2 ui-tagged P0s.

Acceptance tests: tests/at/suites/req-001/g-sign-in-screens.test.ts (AT-001.42 to AT-001.49, green at the loop tier since PR #126) at the integration tier, plus the ui-tagged D1/D2 tests in a-signup-and-signin.test.ts and b-verification-and-sessions.test.ts; `bun run at:verify REQ-001 --tier integration --expect`.

Known gaps for this stage (from the design and build records):
- supabase/config.toml minimum_password_length goes to 8, counted in code points, matching the screen.
- complete-signup asks volunteers for a signer title and an org authority statement; the PRD says a volunteer finishes with the GitHub link and the ToS + Platform-Promise acceptance only. Change it.
- Align the screen's RESEND_WAIT_SECONDS=60 with config.toml.
- Google: a dedicated web OAuth client exists; its id and secret are in .env.local on the founder's PC (SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID / _SECRET), not in the cloud env. Code reads them from env only; ask the founder in the thread if a live Google check needs them here. Never put a secret in code, memory or messages.
- The 12 usability hints in loop/items/AI4DEV-280/usability-hints.md still await the founder; they are not in scope unless the founder rules on them.

Out of scope: organisation and home wiring (the item after this one), anything on main that already fails (one Discovery test expects "Discovery is ready for review").

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no item id in the pull request title or body except the one closes-line. Before the pull request run deslop, the comment audit and interrogate. Merge only when CI is green on the exact head and the founder says "merge". Then close as the controller's Closing section says (the board part is `/controller done AI4DEV-61`).

## Cloud facts
- Codex and agy are not signed in at thread start; sign them in by the session banner's rule when a lane needs them.
- Integration in the cloud: dockerd in background, `bun run db:start`, `bunx supabase functions serve --env-file supabase/functions/.env` (run_in_background) for new functions, the CA-bundle lines in supabase/functions/.env, Vite with `--host 127.0.0.1`.
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer unless the founder asks.
- Unit gates and founder questions go on decision cards; AskUserQuestion does not reach the founder from a project thread.
