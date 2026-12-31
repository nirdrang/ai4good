# Feature map

One file per user-facing feature. Each answers, from the user's point of view, four questions.
What is it. How to reach it. How to drive it with the HTTP harness. What observable end state
proves it works. This map is the maintained verification source. A proof that drives one
convenient entry point is incomplete when the map lists others. Keep it honest with
`/pstack:maintain-verification-skill` as the app changes.

## Shared mechanics

Every write route (a row of `WRITE_ROUTES` in `supabase/functions/_shared/write-routes.ts`,
23 today) runs the same pipeline (`writeRoute` in `supabase/functions/_shared/edge.ts`),
in this order. The reads (`organization-dashboard`, `project-workspace`, `public-project`,
`need-intake`, `discovery-conversation`, `project-intake`, `public-projects`, `account-status`,
`my-organizations`, `project-page`, `ngo-credit`) do not run it. 405 for a method other than POST. 401
when no `Authorization` header reaches the function. 400 for a body that is not a JSON object.
400 `invalid-request` for an organization, account or from id that is not a uuid. Then one
`write_standing` read. Then the gate. The gate answers 502 `refused` when the standing is
unreadable. Then it answers 403 `account-deactivated`. Then 409 `no-account`. Then 403 for the
wrong account type (`not-a-platform-admin` or `not-an-ngo-account`). Then the route's own
decision. Then one RPC as the service role. A database refusal with a five-character SQLSTATE
maps to 409 with `kind` taken from the exception's `DETAIL` (`refused` when the DETAIL is not a
known kind). Any other RPC failure is 502 `refused`. A refusal decided by the gate, the route or
the database has the shape `{ok: false, kind, reason}`. A transport refusal (405, 401, the 400
for the body, and the tenant reads' 404 and 502) has the shape `{ok: false, reason}` with no
`kind`.

A platform administrator has no product path and no seed (`supabase/config.toml` names
`seed.sql`; the file does not exist, and `complete_signup` refuses the type). Obtain one in
two steps. First, an Auth user, either through signup and confirmation or through the admin
users API. The admin users API is `POST /auth/v1/admin/users` with the service-role key and
`email_confirm: true`, as `scripts/drive-vetting.ts` does. Second, the operator insert over
`DB_URL`:
`insert into public.accounts (id, account_type) values ('<auth user id>', 'platform_admin');`.
Then sign in over the password grant like any other caller. This is the one sanctioned bypass
of the evidence standard in `SKILL.md`. The evidence must name it. Project creation goes
through `project-need` `start`, a product path (see `need-intake.md`). Volunteer seating on a
project is still operator SQL (see `project-workspace.md`).

| feature | file |
|---|---|
| Email signup and confirmation | [email-signup-and-confirmation.md](email-signup-and-confirmation.md) |
| NGO signup completion | [ngo-signup-completion.md](ngo-signup-completion.md) |
| Volunteer signup and the GitHub gate | [volunteer-signup-github-gate.md](volunteer-signup-github-gate.md) |
| Create organization (NGO-only action) | [create-organization.md](create-organization.md) |
| Update organization (admin-only rename) | [update-organization.md](update-organization.md) |
| Project need intake (start, autosave, submit, snapshot) | [need-intake.md](need-intake.md) |
| Organization dashboard (member and platform-admin read) | [organization-dashboard.md](organization-dashboard.md) |
| Project workspace (assigned volunteer, member and platform-admin read) | [project-workspace.md](project-workspace.md) |
| Public project page (token-free read) | [public-project.md](public-project.md) |
| Transfer organization contact (admin-only seat repoint) | [transfer-organization-contact.md](transfer-organization-contact.md) |
| Set escalation contact (admin-only upsert) | [set-escalation-contact.md](set-escalation-contact.md) |
| Set account lifecycle (admin-only deactivate and reactivate) | [set-account-lifecycle.md](set-account-lifecycle.md) |
| Set organization profile (name, mission and country required; website and logo optional) | [set-organization-profile.md](set-organization-profile.md) |
| Set organization vetting (admin-only vet and unvet, audited) | [set-organization-vetting.md](set-organization-vetting.md) |
| Discovery allowance (daily credits, read and debit) | [discovery-allowance.md](discovery-allowance.md) |
| Discovery message (count, reserve, reply and settle) | [discovery-message.md](discovery-message.md) |
| Discovery conversation (history, elicitation and today's allowance) | [discovery-conversation.md](discovery-conversation.md) |
| Set organization Discovery (admin per-NGO switch, audited) | [set-organization-discovery.md](set-organization-discovery.md) |
| PRD technical scope (confirmed Discovery source) | [discovery-scope.md](discovery-scope.md) |
| Wired Discovery screen (desktop and phone) | [discovery-screen.md](discovery-screen.md) |
| Discovery brief (edit, suggestion, finish, publish, undo) | [discovery-brief.md](discovery-brief.md) |
| Wired sign-in screen (sign up, confirm, finish, reset, sign out) | [sign-in-screen.md](sign-in-screen.md) |
| Account status (the caller's own account read) | [account-status.md](account-status.md) |
| Wired intake screen (New request, desktop and phone) | [intake-screen.md](intake-screen.md) |
| Project intake read (viewer, draft and posted projects) | [project-intake.md](project-intake.md) |
| Public project list (token-free card list) | [public-projects.md](public-projects.md) |
| Wired organisation home screen (profile and Your projects, desktop and phone) | [org-home-screen.md](org-home-screen.md) |
| My organisations (the caller's own organisations read) | [my-organizations.md](my-organizations.md) |
| Wired project page screen (every viewer, desktop and phone) | [project-page-screen.md](project-page-screen.md) |
| Project page (the page snapshot read, anonymous allowed) | [project-page.md](project-page.md) |
| Wired PRD workspace (desktop and phone) | [prd-screen.md](prd-screen.md) |
| Open the PRD | [prd-open.md](prd-open.md) |
| Read the PRD snapshot | [prd-snapshot.md](prd-snapshot.md) |
| Send a PRD message | [prd-message.md](prd-message.md) |
| Take a PRD action | [prd-action.md](prd-action.md) |
| Save a PRD draft | [prd-draft.md](prd-draft.md) |
| Receive a GitHub push for the PRD | [prd-github-hook.md](prd-github-hook.md) |
| Wired volunteer invitation screen (accept, decline, expired; desktop and phone) | [volunteer-invitation-screen.md](volunteer-invitation-screen.md) |
| Volunteer invitation (the matched volunteer's own invitation read) | [volunteer-invitation-read.md](volunteer-invitation-read.md) |
| Wired volunteer home screen (invitation, project, profile; desktop and phone) | [volunteer-home-screen.md](volunteer-home-screen.md) |
| Volunteer home (the volunteer's own home read) | [volunteer-home-read.md](volunteer-home-read.md) |
| Mark the NGO answers read (assigned volunteer only) | [prd-answers-read.md](prd-answers-read.md) |
| Wired NGO credit in Settings (add, move back; desktop and phone) | [credit-screen.md](credit-screen.md) |
| NGO credit (the admin's own credit read) | [ngo-credit.md](ngo-credit.md) |
| Move project credit (add, move back, settle) | [move-project-credit.md](move-project-credit.md) |

Not mapped yet, deliberately: screens other than Discovery and the PRD workspace, and the Google/GitHub OAuth consent step.
Consent is a human browser step. Configuration well-formedness is checkable; the handshake
is not.
