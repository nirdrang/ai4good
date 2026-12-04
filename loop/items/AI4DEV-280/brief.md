# Brief for AI4DEV-280 (sign-in screen build)

Chain: AI4PM-19 (authentication and org membership) > AI4DEV-50 (authentication: dev root) > AI4DEV-52 (verification, sessions, reset) > AI4DEV-280 (sign-in screen build)
Branch: claude/project-thread-y2mne8 (cloud project thread; the Linear branch name is nirdrang/ai4dev-280-screen-build-sign-up-and-sign-in, and the pull request links the item with one line `Closes AI4DEV-280`)
Design input: design/canvas/sign-in/project/ (canvas version 10) and design/canvas/sign-in/review.md, merged in PR #120 (9c2597e). Decision d107. The round 5 hints the review record leaves for screen build are in scope.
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

NGOs sign up (email-verified) and complete an org profile. v1 trust is a founder-vetted flag applied during concierge onboarding; the verification machinery is deferred (→ RM-6). Two tiers:

1. **Unverified** — email-verified, the Discovery access floor. May draft projects and use an enrolled project's daily allowance or paid fuel. Cannot publish.
2. **Vetted** — one audited admin action at concierge onboarding. May publish and fund. The default for admitted pilot NGOs. Vetting raises the daily Discovery grant from 10 to 30 free turns.

Item text:
The screen build stage of the Sign-up and sign-in screen, for REQ-001. poteto-mode runs this item, with its feature playbook and these steps.

1. Read the canvas copy in design/canvas/sign-in/project/ and the review record design/canvas/sign-in/review.md. Serve the copy locally and use every board once, as .claude/skills/ui-design/codex-review.md says.
2. Build the real components in src/components/sign-in/, with the app's own UI stack: the code that ships, not a mock. That means TanStack Start routes, shadcn/ui components, Tailwind with the tokens in src/styles.css, and the Vercel AI SDK (`useChat` from `@ai-sdk/react`) for chat. Only the data is a mock: sample data comes through a fixture transport, which stands where the edge functions will be. Match the canvas copy board by board, and build any viewport that the review record moves to this stage. The canvas copy is a specification of what the screen shows and does, not source to paste: rebuild each part in the app's stack, and carry over no canvas comment, class name, inline style, or fixture shortcut. Copy only the data-testid handles.
3. Put only the sample-data transport and the sample data in design/astra/. The shell there imports the real components. No screen logic lives in design/astra/.
4. The UI never calls the database directly. It reads and writes through the transport, which becomes an edge function in screen wiring.
5. Bind the screen tests to the data-testid handles on the canvas copy, so that the same test file runs on the sample-data shell and on the real route.
6. Run `bun run at:verify REQ-001 --tier loop --expect` until the screen's pending acceptance tests are green at the loop tier.
7. Run the Codex review on the running sample-data shell, with the prompt, the model, and the command in .claude/skills/ui-design/codex-review.md and the persona and tasks in the review record. Start Codex directly, not through provider dispatch. Fix each interaction that does not work, and run both checks again until the tests are green and the review ends with ALL WORKS. Bring the usability hints to the founder.
8. Run the comment audit over the diff and also over each file under src/ that the screen imports and this diff does not change. A comment that an earlier stage left in such a file is in scope.

Done when: the pending acceptance tests are green at the loop tier, the Codex review ends with ALL WORKS, and the founder has answered each usability hint.

Acceptance tests: tests/at/suites/req-001/g-sign-in-screens.test.ts (AT-001.42 to AT-001.49, pending stubs today), loop tier, `bun run at:verify REQ-001 --tier loop --expect`.
Out of scope: screen wiring (the sibling wiring leaf): edge functions, the 8-character minimum in supabase/config.toml, the complete-signup change for volunteers, real Google and GitHub sign-in. Google OAuth credentials exist only on the founder's PC.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no item id in the pull request title or body except the one closes-line. Before the pull request run deslop, the comment audit and interrogate. Merge only when CI is green on the exact head and the founder says "merge". Then close as the controller's Closing section says (the board part is `/controller done AI4DEV-280`).

## Cloud facts
- Codex and agy are not signed in at thread start; sign them in by the session banner's rule when a lane needs them.
- Use this thread's own dev server and browser for checks; start no Vercel Sandbox viewer unless the founder asks.
- Unit gates and founder questions go on decision cards; AskUserQuestion does not reach the founder from a project thread.
