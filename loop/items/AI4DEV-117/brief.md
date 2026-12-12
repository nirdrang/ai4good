# Brief for AI4DEV-117 (pilot admin script)

Chain: AI4PM-22 (NGO profile and vetting) > AI4DEV-99 (vetting dev root) > AI4DEV-104 (what vetting gates, public claims) > AI4DEV-117 (pilot admin script)
Branch: claude/project-thread-727apa (cloud session branch; Linear's own name is nirdrang/ai4dev-117-pilot-admin-platform-admin-account-and, so the pull request body carries one line `Closes AI4DEV-117`)
PRD slice: loop/out/pure-s3-req-001-006.md, lines 17-40, verbatim:

#### REQ-002: NGO Organization Profile & Founder Vetting

NGOs sign up (email-verified) and complete an org profile. v1 trust is a vetted flag, shown as "Vetted by ai4good": during concierge onboarding the ai4good team checks the organisation's registration details, not by a call, and records the result with the audited vet action. The automated verification machinery is deferred (→ RM-6). Two tiers:

1. **Unverified** — email-verified, the Discovery access floor. May draft projects and use an enrolled project's daily allowance or paid fuel. Cannot publish.
2. **Vetted** — one audited admin action at concierge onboarding, after the ai4good team checks the organisation's registration details. In v1 that check is manual: the vet action records the evidence type, and there is no automated KYC workflow. May publish and fund. The default for admitted pilot NGOs. Vetting raises the daily Discovery grant from 10 to 30 free turns.

- Sign-up creates the NGO account and the organisation with its name (REQ-001). The NGO admin then finishes the profile: the mission and the country are required, the website and the logo are optional. The name has at most 120 characters and the mission at most 600. The logo is a PNG, JPEG or WebP image of any size; before it is saved, the browser shrinks it to at most 512 px on its longest side and stores it as a PNG or WebP image under 2 MB. Without a logo the organisation's initials show. The admin edits all five fields later.
- The organisation's name, mission, country, website and logo show beside each project the NGO posts. The admin's own name and email stay private.
- After sign-in, an NGO admin whose profile is not finished opens the profile page. Otherwise the admin opens Your projects: the organisation, its vetting state, and its projects, each with its stage (draft, Discovery chat in progress, brief ready, or not a fit) and the next action (screen design 2026-11-28). The pilot NGO is the single admin account; members come after the pilot (founder 2026-11-28).
- The profile's mission text is one input the Discovery pass reads to generate cause labels (REQ-004); there is no separate cause-category field or admin taxonomy surface here.
- Email verification precedes any Discovery message; vetting gates publishing, never Discovery.
- **The vetting action is audited:** it records who vetted and when, the NGO legal/display name, a public reference link, the contact's name + title + authority attestation, the evidence type, and a note; unvet/revoke exists; vet/unvet emits the verification-outcome notification through the normal event path (REQ-016).
- **Evidence rule (PII-minimizing):** public evidence is preferred (registry, website, EIN); emailed registration documents have only their metadata recorded and the copy deleted after vetting; no sensitive personal identity documents in v1; nothing may imply a document review that did not occur.
- **No public "verified" claim in v1** — the flag may show only as "Vetted by ai4good" (→ RM-6).
- **Pilot enrollment:** the initial cohort contains at most 20 NGOs, with one sponsored project per NGO. Each enrolled project receives 10 free turns per UTC day, or 30 when its NGO is vetted. There is no lifetime turn cap. Enrollment records the NGO and project. Additional projects receive no new grant. Vetting raises the daily grant from 10 to 30 without resetting consumed turns. Re-vetting, project recreation, or reopening Discovery never resets consumed turns or creates another sponsorship.
- Only vetted NGOs publish; an unvetted NGO may reach `scoped` with publishing disabled.
- The daily allowance resets at 00:00 UTC without rollover to 10 free turns, or 30 when the NGO is vetted. Free capacity is the daily grant minus turns used today. Existing v1 membership remains single-seat; future members share the sponsored project's daily allowance.
- A paid "Discovery wallet" is excluded in v1 and v1.5 (→ RM-6).

Dependencies: REQ-001.

---


Item text (board description, current scope only; the older scope blocks below it on the board are overridden):

> **Current scope, board scrub 2026-12-09 (overrides the text below).** Nir picked "All recommendations" on the scrub card, which restates this item as the pilot plan's admin script: one script creates the platform admin account and vets a named NGO, writing the audited vet action and its sponsored project. AT-002.28 stays green. AT-002.23 (the public claim rule) is out of this item's scope: it needs the public listing screens (REQ-011), which have no dev tree yet. The block on the publish-flow wiring is removed.

Acceptance tests: tests/at/suites/req-002/e-gates.test.ts (AT-002.28 must stay green at loop and integration tiers). AT-002.23 in tests/at/suites/req-002/f-public-claims.test.ts is out of scope.

Facts found at pickup (controller, for the lead to verify):
- The vet action exists: edge function `supabase/functions/set-organization-vetting` over `public.set_organization_vetting`, logic in `supabase/functions/_shared/org-vetting.ts` (evidence types, body keys).
- A platform admin is provisioned only by an operator (signup refuses `platform_admin`). The test harness does it in `tests/at/suites/req-001/_live.ts` `provisionPlatformAdmin`: auth admin create user, then insert `public.accounts (id, account_type='platform_admin')`.
- `scripts/preview-seed.ts` is the existing operator-script pattern (env vars, REST + edge calls with the service key).
- No migration names a sponsorship or enrollment table; find where "sponsored project" lives today before building anything for it.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message. Each message is one
step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is,
which files use something, what a value is. Write it as facts to locate, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the pull request title and body, name no item id except this branch's own.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait for CI to be green on the exact head of the pull request, and for the founder to
   say "merge". Both, never one.
2. Hand the git mechanics to the `mechanical` agent with exact commands. You decide, it
   types: merge with squash. The merge closes the item on the board through the
   pull request link. Never touch the board yourself. Delete no branch and no worktree.
3. Invoke `/controller done AI4DEV-117`. That skill does the board steering.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- The script itself is run against the local stack and its result read back from the database.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it. Cloud notes: dockerd, `bunx supabase functions serve
  --env-file supabase/functions/.env` with the CA bundle lines.
- codex and agy need sign-in once per fresh VM. The session banner says when.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify req-002 --tier integration --expect` as a background shell command that
  writes to a file. Read back only the exit code and the green and red counts.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
