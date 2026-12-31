# AT-REQ-001 — User Authentication & Org Membership

Source: prd-mvp.md REQ-001 (+ Promise §9 acknowledgment cadence; NFR Security/audit). Dependencies: none.

**Boundary note [cx]:** REQ-001 owns *identity capture* on acknowledgments. The acknowledgment **content gates** (first-funding/match-acceptance copy and non-reuse, Promise §9) are tested in AT-REQ-006; the volunteer first-match-consent disclaimer in AT-REQ-007; time-bounded file links + current-membership checks in AT-REQ-032.

## A. Signup & sign-in

- **AT-001.01 (P0)** — Given a visitor, When they sign up as an NGO via email/password, Then an account with global type `NGO` is created, an org membership with the `admin` role is created for their NGO, and the ToS + Platform Promise acknowledgment is required and recorded (timestamp, IP, text version) before any project creation is possible; a later sign-in with the same email/password succeeds. [cx]
- **AT-001.02 (P0)** — Given a visitor, When they sign up via GitHub OAuth as a volunteer, Then an account with global type `volunteer` is created, the GitHub identity is linked to it, and a later sign-in via GitHub returns to the same account. [cx]
- **AT-001.03 (P0)** — Given a visitor, When they sign up via Google as either account type, Then the account is created and sign-in via Google succeeds on return visits.
- **AT-001.04 (P0)** — Given a visitor completing volunteer signup by email or Google (no GitHub identity yet), When they attempt to finish signup without linking a GitHub account, Then completion is blocked with the GitHub-link requirement stated; linking completes signup.
- **AT-001.05 (P0)** — Given a volunteer signup where GitHub is linked, When the link completes, Then volunteer GitHub onboarding fires [cross: REQ-007]: the linked handle AND the imported public stats (top languages, repository count, contribution summary) are observably populated on the profile — a queued-but-empty import fails this test. [cx]
- **AT-001.41 (P0)** — Given a completed volunteer account whose GitHub identity is linked, When the volunteer attempts to unlink that GitHub identity, Then the attempt is refused and the GitHub identity stays linked. [d91]
- **AT-001.06 (P0)** — Given an existing account of type `volunteer`, When it attempts an NGO-only action (create an org profile / project need), Then the action is rejected — one account holds exactly one global type; the NGO path requires a separate account.
- **AT-001.07 (P0)** — Given a provisioned `platform admin` account, When it signs in, Then it authenticates and carries the `platform admin` global type; the public signup surfaces offer only NGO/volunteer. [cx r2: verify the type exists + authenticates, rather than only asserting an unstated no-signup rule]
- **AT-001.08 [retired — cx: the PRD defines no identity-collision/linking policy; re-add if the PRD ever specifies one]**

## B. Email verification

- **AT-001.09 (P0)** — Given a fresh email/password signup of EITHER account type that can register by email (NGO and volunteer), When the account is created, Then it is email-unverified until the emailed verification link is used; using it flips the account to verified. [cx r2: parameterized over account types]
- **AT-001.10 (P0)** — Given an unverified NGO account, When it attempts to send any Discovery message, Then the attempt is blocked with verification named as the remedy [cross: REQ-002/004].
- **AT-001.11 [retired — cx r2: verification-link expiry/single-use/resend semantics are not stated in REQ-001]**
- **AT-001.38 (P0)** — Given a registered email/password account, When sign-in is attempted with the correct email but an incorrect password, Then it is rejected and no authenticated session is created. [cx r2: wrong-password negative path]

## C. Sessions & password reset

- **AT-001.12 (P0)** — Given a signed-in user, When their session expires or is revoked, Then access ends: the next request requires re-authentication (no stale-session writes) [NFR Security].
- **AT-001.13 (P0)** — Given an active session, When the user works continuously, Then the session refreshes automatically without forced re-login mid-work.
- **AT-001.14 (P0)** — Given a user who requests a password reset, When they complete the emailed reset flow, Then the new password works and the old one does not. [cx: audit claim dropped — password resets are not in the PRD's audit list]
- **AT-001.15 [retired — cx r2: reset-link expiry/single-use semantics are not stated in REQ-001]**

## D. Two-layer authorization & multi-NGO

- **AT-001.16 (P0)** — Given an NGO-type user, When they belong to two different NGOs, Then membership and role are held per-NGO, and acting in NGO A never grants access to NGO B's data.
- **AT-001.36 (P0)** — Given an account that is `admin` in NGO A and `member` in NGO B, When it performs an admin-only NGO-side action, Then it succeeds in A but is rejected in B — "NGO admin" means the admin role *in that NGO*. [cx r2: exercises the `member` role + role-dependent authz]
- **AT-001.37 (P0)** — Given a volunteer account, When any path attempts to grant it a per-NGO role, Then it is rejected — per-NGO roles are NGO accounts only. [cx r2: NGO-accounts-only restriction]
- **AT-001.17 (P0)** — Given v1 single-seat NGO, When the NGO account attempts to invite or add a second member to its org, Then no such capability exists (UI absent; API rejects).
- **AT-001.18 (P0)** — Given the single NGO account with each action's own preconditions met (vetted for funding, valid lifecycle state, an active match where required [cross: REQ-002/005.5]), When it performs each NGO-side action (funding, acknowledgment, scope edit, volunteer offboarding), Then all succeed under the one account — no action requires a second seat. [cx]
- **AT-001.19 (P0)** — Given any acknowledgment moment, When the acknowledgment is submitted, Then the record captures the acting person's name, title, and authority attestation. [cx r2: non-reuse conjunct removed — owned by AT-REQ-006]
- **AT-001.39 (P0)** — Given an acknowledgment submitted with any one of name / title / authority attestation omitted, When submitted, Then it is rejected and no acknowledgment record is created. [cx r2: the "every acknowledgment captures" guard, negative path]
- **AT-001.20 (P0)** — Given acknowledgment copy, When displayed, Then shared credentials are stated as prohibited and an org email is recommended. [cx: promoted P1→P0 — explicit REQ clause]

## E. Tenant isolation & visibility

> **Resolved [founder, d65]:** the platform admin's role spans all accounts (operations/support), so NGO data is visible to its own account, the assigned volunteer, AND the platform admin. REQ-001 wording updated.

- **AT-001.21 (P0)** — Given NGO A and NGO B, When NGO B's account requests NGO A's non-public data (drafts, ledger, files, thread, dashboard) by UI or direct API/ID probing, Then access is denied and nothing leaks (no existence oracle beyond public surfaces).
- **AT-001.22 (P0)** — Given a volunteer not assigned to a project, When they request that project's non-public data (reference files, thread), Then access is denied; the public project page remains visible [cross: REQ-010].
- **AT-001.23 (P0)** — Given the assigned volunteer of a project, When they request that project's working data (reference files, thread, tasks), Then access succeeds, scoped to that project only.
- **AT-001.40 (P0)** — Given a platform admin, When they request any NGO's or project's data (drafts, ledger, files, thread, dashboard), Then access succeeds — the admin role spans all accounts. [d65]
- **AT-001.24 (P0)** — Given a logged-out visitor, When they browse, Then only public surfaces render (listings, project pages); every authenticated surface redirects to sign-in.

## F. Contact transfer / recovery (audited admin path)

- **AT-001.25 (P0)** — Given an NGO whose contact must change, When a platform admin runs the contact-transfer flow, Then ownership moves to the new account, the old account is deactivated, and all history (projects, ledger, acknowledgments, audit) is preserved and still attributed to the original acting humans.
- **AT-001.26 (P0)** — Given the transfer in AT-001.25, When it completes, Then an audit record captures who performed it, when, and the reason.
- **AT-001.27 (P0)** — Given a lost-access recovery request (original contact unreachable), When the admin recovery path runs, Then it behaves as AT-001.25 (same audited flow). [cx: promoted P1→P0]
- **AT-001.28 (P0)** — Given concierge onboarding, When completed, Then one non-login escalation contact is stored for the NGO. [cx: promoted P1→P0]
- **AT-001.35 (P0)** — Given the contact-transfer/recovery flow, When an NGO user, a volunteer, or an unauthenticated caller attempts to execute it, Then the attempt is rejected — only a platform admin can run it. [cx: added]

## G. Lifecycle state gates writes

- **AT-001.29 (P0)** — Given an enumerated inventory of write endpoints, each with an *active* otherwise-authorized control account of the matching type that succeeds, When a *deactivated* account of that type attempts the same writes, Then every one is rejected — proving the rejection comes from deactivation, not an ordinary role/lifecycle precondition. Covers all global types (NGO, volunteer, platform admin). [cx r2: enumerated surface + active control; dropped the unstated "state visible" claim]
- **AT-001.30 (P0)** — Given a volunteer deactivated under AUP [cross: REQ-007], When deactivation lands, Then platform writes are rejected immediately and the project's virtual keys are revoked [cross: RM-66].
- **AT-001.31 (P0)** — Given a deactivated account, When a platform admin re-enables it, Then otherwise-authorized writes in valid lifecycle states work again (keys re-issued per the documented recovery [cross: REQ-030]); independent gates (terminal project states, vetting, role checks) remain enforced. [cx]
- **AT-001.32 (P0)** — Given a project with an assigned volunteer, When any path attempts to attach a second volunteer to the project, Then it is rejected — single-dev invariant (no collaborator seats).

## H. Audit & abuse controls

- **AT-001.33 (P0)** — Given the audit-mandated events owned here — role changes and contact transfer — When each occurs, Then an append-only audit record exists that cannot be altered or deleted [NFR Security]. [cx: scoped to the PRD's audit list; other listed events (credit, transitions, credentials, webhook provenance) are tested with their owning REQs]
- **AT-001.34 (P0)** — Given the auth flow, When sign-in attempts exceed the configured rate limit, Then further attempts are rejected/throttled while legitimate use within the limit still works [NFR Security rate limits]. [cx: added]

## I. Sign-up and sign-in screens [d107: screen design 2026-11-27]

These tests drive the sign-up, sign-in and reset screens through their `data-testid` handles, at phone size (390 by 844) and at desktop size (1280 by 900). The design copy is `design/canvas/sign-in/project/`.

- **AT-001.42 (P0)** — Given a visitor on the sign-up page, Then `type-ngo` and `type-volunteer` are the only account types (no platform admin), and `header-sign-in` (phone) or `intro-sign-in` (desktop) opens sign-in; When they press `signup-google` before choosing a type, Then only the type error shows, and When they press `signup-submit` with nothing filled in, Then the type error comes first and focus moves to `type-ngo`; When they choose `type-ngo`, Then `ngo-privacy-note` shows above `signup-google`; When they choose `type-volunteer`, Then `volunteer-github-note` says GitHub is required and permanent and `signup-github` comes before `signup-google`; and When the email is malformed or the password has fewer than 8 characters (counted as the person sees them), Then `signup-submit` stays on the page with a message at that field, focus on the first field with a problem, and the typed values kept. [cross: AT-001.07]
- **AT-001.43 (P0)** — Given a valid email sign-up, When it is submitted, Then `check-email` names the address with `resend-email` and `change-email`, and `change-email` returns to the form with the email and password kept; and Given the email is not confirmed yet, When the person signs in with the right password, Then `signin-error` says to confirm the email first and `signin-resend-confirmation` sends the link again. [cross: AT-001.09]
- **AT-001.44 (P0)** — Given a confirmed NGO sign-up, When the finish step opens, Then `finish-ngo-form` shows `finish-org-name`, `finish-full-name`, `finish-title` and `terms-details` before `finish-authority` and `finish-terms`, with no Back to the email step; When `finish-submit` is pressed with any of them empty or unticked, Then nothing is saved and focus moves to the first one; When the organisation name changes after a tick, Then both ticks clear and `consent-reset` says why; `finish-authority` shows the shipped authority statement word for word; and When all are given, Then sign-up completes with the acknowledgment recorded and the organisation profile page opens with the organisation name filled in. [cross: AT-001.01, AT-001.19, AT-001.20]
- **AT-001.45 (P0)** — Given a confirmed volunteer sign-up by email or Google, When the finish step opens, Then `link-github` states what is read and that the link is permanent, and `finish-submit` is absent; the Terms and Platform Promise tick is required; When GitHub is linked, Then `github-linked` shows the handle and `finish-submit` finishes sign-up; and Given a sign-up with `signup-github`, Then GitHub is linked at once. [cross: AT-001.04, AT-001.41]
- **AT-001.46 (P0)** — Given an account whose sign-up is not complete, When it signs in by `signin-submit`, `signin-google` or `signin-github`, Then the finish step opens, not the signed-in pages; When the person presses `finish-later`, Then sign-in opens with `signin-notice`; and Given a sign-up with Google or GitHub, Then the finish step has no `auth-back`.
- **AT-001.47 (P0)** — Given a registered account on the sign-in page, When the password is wrong, Then `signin-error` shows until the next submit, the password field is cleared and hidden, and `signin-email` keeps the email; When the email is malformed, Then the message asks to check the email address, not the password, even with the password empty; and When `forgot-password` is pressed, Then the reset page opens with the email filled in. [cross: AT-001.38]
- **AT-001.48 (P0)** — Given the reset page, When `forgot-submit` is pressed with any well-formed email, Then `reset-sent` gives the same words whether or not an account uses that email, with `reset-resend` (the design board's preview-only box differs by account; the app sends nothing to show); When the reset link is opened, Then `new-password` refuses fewer than 8 characters; and When the new password is saved, Then sign-in opens with `signin-notice` and focus on `signin-password`, the new password works and the old one does not. [cross: AT-001.14, AT-001.21]
- **AT-001.49 (P0)** — Given the sign-up, sign-in and reset screens at phone size, Then every control is at least 44 px high and nothing scrolls sideways; Given any password field, Then its Show and Hide control works by keyboard and a failed submit hides the password again; and Given a signed-in NGO or volunteer, When they press `sign-out`, Then the sign-in page opens and the signed-in pages need sign-in again. [cross: AT-001.12]
- **AT-001.50 (P0)** — Given a signed-out visitor on an organisation's public list, When they press `header-sign-in` and sign in, Then the public list opens again, not the default page; Given a signed-out person who opens a planning chat link, Then the real sign-in screen opens with `signin-email`, `signin-password`, `signin-submit`, `signin-google`, `signin-github` and `forgot-password`, and When they sign in, Then the same planning chat opens, at the same section; Given an NGO whose organisation profile is unfinished, When it signs in from the public list, Then the profile opens first and When it is saved, Then the public list opens; and Given a return address that is off-site or protocol-relative, When the person signs in, Then it is ignored and the default page opens. [cross: AT-001.24]
- **AT-001.51 (P0)** — Given a signed-in volunteer, or the admin of a different organisation, When they open an organisation's public list, Then the list shows with no `header-sign-in`; the header names the volunteer role or their own organisation, `intake-back` opens their own page (the volunteer home or Your projects) and browser Back returns to the list; a card of their own organisation is marked "Your project"; and When they sign out from Settings, Then the list stays open with `header-sign-in`. [cross: AT-001.24, AT-001.50]
- **AT-001.53 (P0)** — Given an NGO admin with unsaved edits on `org-profile-form`, When the session ends and they press `org-profile-save`, or they sign out in another tab, Then the signed-out page replaces the form; When the same person signs in again in that tab, Then the form opens with the edits still there and can be saved; When a different account signs in instead, Then it sees none of those edits; When the person signs out in the tab with the edits (`account-sign-out`), Then the edits are discarded; and the unsaved edits of a volunteer on `profile-form` survive a sign-out in another tab in the same way. [cross: AT-001.12, AT-001.50, AT-007.55]
- **AT-001.54 (P0)** — Given signed-in pages open in several tabs (Your projects, the organisation profile, the volunteer home and profile, a project page, the public list), When the person signs out in one tab, Then every other tab drops its signed-in content without a reload: a private page shows `signed-out-sign-in`, the project page shows its public view with `signed-out-notice`, and the public list has no `account-button`. [cross: AT-001.49, AT-001.51]
- **AT-001.55 (P0)** — Given an NGO account, When it opens the volunteer home, the volunteer profile or an invitation link, Then `volunteers-only` says that the page is for volunteers and names the organisation that is signed in, and `volunteers-only-home` opens Your projects. [cross: AT-001.06, AT-001.50]
- **AT-001.56 (P0)** — Given an NGO admin with unsaved changes to a posted project's card, When the session ends and they press `card-edit-save`, or they sign out in another tab, Then `sign-in-again` replaces the editor; When the same person signs in again in that tab, Then the editor opens with the changes still there and can be saved; When a different account signs in instead, Then it sees none of those changes; and Given a new project draft, When the session ends while the person types, Then after they sign in again in that tab the form opens with all of the text and saves it, and a draft that they cleared stays cleared. [cross: AT-001.53]
- **AT-001.57 (P0)** — Given a volunteer account, When it opens the organisation home or the organisation profile, Then `organisations-only` says that the page is for organisations and names the person who is signed in, and `organisations-only-home` opens the volunteer home. [cross: AT-001.55]
- **AT-001.58 (P0)** — Given a volunteer with unsaved edits on `profile-form`, When the session ends and they press `profile-form-save`, Then `signed-out-sign-in` replaces the form; and When the same volunteer signs in again in that tab, Then the form opens with the edits still there and can be saved. [cross: AT-001.53]

## Coverage map

| REQ-001 clause | Tests |
|---|---|
| Two-layer authz (global type + per-NGO admin/member; "NGO admin" = admin in that NGO) | 01, 06, 07, 16, 36, 37 |
| Multi-NGO membership; volunteers individual (no per-NGO role) | 16, 36, 37 |
| Sign-in: email/password, GitHub, Google (signup + return sign-in) | 01–03 |
| GitHub link mandatory at volunteer signup → REQ-007 onboarding; the link is permanent after signup | 04, 05, 41 |
| Single-seat NGO + guards (attestation, shared-credential ban, transfer/recovery, escalation contact) | 17–20, 25–28, 35 |
| Single-dev projects | 32 |
| NGO data visible to own account + assigned volunteer + platform admin (spans all) | 21–24, 40 |
| Password reset, email verification (all account types), session management, wrong-password reject | 09, 10, 12–14, 38 |
| Lifecycle state gates every write (enumerated, all types) | 29–31 |
| Audit owned here (role changes, contact transfer) | 26, 33 |
| Auth rate limits (NFR) | 34 |
| The sign-up, sign-in and reset screens: account type first, confirm before sign-in, finish steps, finish later, wrong password, reset with no account oracle, phone and keyboard use [d107] | 42–50 |
| Public surfaces stay readable for every signed-in person | 51 |
| A session that ends on an open page: unsaved edits stay for the same person, every tab drops its signed-in content | 53, 54, 56, 58 |
| An NGO account on a volunteer page, a volunteer account on an organisation page | 55, 57 |
