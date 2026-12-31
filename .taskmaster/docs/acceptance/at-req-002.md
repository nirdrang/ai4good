# AT-REQ-002 — NGO Organization Profile & Founder Vetting

Source: prd-mvp.md REQ-002 (+ REQ-004 two-layer money for allowance behavior at its boundary; REQ-016 notification path; REQ-004 cause-taxonomy generation reads the profile's mission text as one input — no new REQ-002-owned test, see AT-REQ-004 §D). Dependencies: REQ-001.

## A. Org profile

- **AT-002.01 (P0)** — Given a signed-up, email-verified NGO account, When it creates the org profile with name, mission, country, website, and logo, Then all fields persist and render on the profile.
- **AT-002.02 (P0)** — Given the org profile, When the NGO's admin edits ALL of name, mission, country, website, and logo, Then every edited value persists; When any other account (other NGO, volunteer, visitor) attempts to edit it, Then the attempt is rejected. [cx r2: exercise all five fields]
- **AT-002.03 [retired — cx: the PRD defines no logo upload constraints; re-add if specified]**

## B. Tiers & the daily Discovery allowance

- **AT-002.04 (P0)** — Given an email-verified NGO with an enrolled project, its daily grant is exactly 10 free turns, or 30 when vetted. Another project or member receives no additional grant. Unvetted NGOs can draft but cannot publish. [d95]
- **AT-002.05 (P0)** — Given no eligible free turn and no available credit, sending is blocked and the draft remains. Show ordinary credit checkout and the next UTC daily reset. Vetting raises an unvetted NGO's daily grant from 10 to 30 without resetting turns already used. [d95]
- **AT-002.26 (P0)** — Given exhausted daily capacity, funding project credit permits paid continuation. Buying credit changes no daily grant or usage. [d95]
- **AT-002.27 (P0)** — Given exhausted daily capacity, the next UTC day restores 10 free turns, or 30 when vetted, without a lifetime cap. [d95]
- **AT-002.06 (P0)** — Given zero, partial, or full daily capacity, the UTC day change resets daily usage exactly once without rollover. The daily grant is 10, or 30 when vetted. [d95]
- **AT-002.07 (P0)** — Given k turns used today, vetting raises the daily grant from 10 to 30 and preserves k. Subsequent UTC days grant 30 while vetted. [d95]
- **AT-002.08 (P0)** — Given an enrolled NGO, unvetting, re-vetting, reopening Discovery, or recreating a project never creates another sponsorship or resets consumed daily turns. Vetting raises the daily grant from 10 to 30. [d95]
- **AT-002.09 [retired — cx r2: remaining-credit visibility is a REQ-004 transparency clause → AT-REQ-004.46]**
- **AT-002.10 (P0)** — Given exhausted Discovery credits, When the NGO follows the paid-continuation path (UI and API), Then it routes to the ordinary project-credit checkout; no separately-purchasable Discovery-credit SKU, wallet, or Discovery-only balance exists — ordinary project/general credit checkout is permitted [cross: REQ-006]. [cx r2: permit credit checkout, forbid only a Discovery wallet]
- **AT-002.25 [retired — cx r2: funded-turn billing/allowance-side is a REQ-004 obligation → AT-REQ-004.04/05/48]**
- **AT-002.31 (P0)** — Given an NGO regardless of vetting status (unverified or vetted), When it funds ordinary project credit, Then funding succeeds — funding is not vetting-gated (only publishing is). [cx r2: resolves the REQ-002-"may fund" vs REQ-006 tension in-suite]

## C. The vetting action & its audit record

- **AT-002.11 (P0)** — Given a platform admin vetting an NGO during concierge onboarding, When the vet action is recorded, Then the audit record captures: who vetted and when; the NGO legal/display name; a public reference link; the contact's name + title + authority attestation; the evidence type; and a note.
- **AT-002.11b (P0)** — Given a vet attempt with any one required audit field absent (name, reference link, attestation, evidence type…), When submitted, Then the vet does not commit and no partial vetted state results. [cx r2: field-omission negative]
- **AT-002.29 (P0)** — Given a vet or unvet request from a non-admin (NGO account, volunteer, or unauthenticated caller), When attempted, Then it is rejected — no tier change and no verification-outcome event. [cx r2: negative authorization path]
- **AT-002.30 (P0)** — Given v1, When the vetting surfaces are inspected, Then only the manual founder vet/unvet path exists — no automated verification/KYC workflow or document-review status transition (the verification machinery is deferred, → RM-6). [cx r2: "verification machinery is deferred"] [d109: vetting is a check of the organisation's registration details by the ai4good team, not a call; in v1 that check is this manual vet action, which records the evidence type, and no automated KYC workflow exists]
- **AT-002.12 (P0)** — Given a vetted NGO, When the admin runs unvet/revoke, Then publishing closes and the action is audit-recorded; project-credit funding is NOT blocked (credit is fundable from draft onward regardless of vetting, REQ-006). [cx: funding-gate claim removed — REQ-006 is the money authority]
- **AT-002.13 (P0)** — Given a vet or unvet action, When it lands, Then the verification-outcome notification is emitted to the NGO through the normal event path [cross: REQ-016] — never a side-channel email.
- **AT-002.14 (P0)** — Given the vetting flow, When performed, Then it is a single audited admin action — no multi-step approval chain exists in v1. [cx: promoted P1→P0 — explicit REQ clause]

## D. Evidence rule (PII-minimizing)

- **AT-002.15 [retired — cx: fully covered by AT-002.11's audit-record field assertions; the "public evidence preferred" clause is procedural guidance without an observable mechanism]**
- **AT-002.16 (P0)** — Given registration documents received by email, When vetting completes, Then only the documents' metadata is recorded and no document content is retrievable afterward. [cx: deletion-audit-event claim dropped — not required by the PRD]
- **AT-002.17 (P0)** — Given an attempt to record sensitive personal identity documents as evidence, When submitted, Then it is refused — no such documents are accepted in v1.
- **AT-002.18 (P0)** — Given a vetting performed with evidence type X (not documents), When the audit record and any NGO-facing/public surface are shown, Then the audit record stores exactly type X, and no surface implies a document review occurred. [cx r2: assert the "no implied doc review" honesty rule, not that every surface must disclose the exact type — which would collide with the "founder-vetted" label] [d109: the label is now "Vetted by ai4good". The screen line "ai4good checks your organisation's registration details" names the check that the manual vet action records, with its evidence type; it claims no document review, and a vet whose evidence type is not documents keeps this test true]

## E. What vetting gates (and what it never gates)

- **AT-002.19 (P0)** — Given an unvetted NGO with a completed scope, When it attempts to publish, Then publishing is blocked (UI and API) while the project may sit at `scoped` indefinitely [cross: REQ-005/005.5].
- **AT-002.20 (P0)** — Given a vetted NGO with a confirmed Discovery document, When it publishes, Then the project is `open` on the marketplace at once [cross: REQ-005/023]. [d96: replaces entering triage]
- **AT-002.28 (P0)** — Given pilot enrollment, concierge onboarding records the audited vet action and sponsored project. At most 20 NGOs enroll, one sponsored project each. Concurrent admissions cannot create a twenty-first sponsorship. Vetting raises the daily grant from 10 to 30 and never creates a second sponsorship. [d95]
- **AT-002.21 (P0)** — Given an unvetted NGO, When it runs Discovery within its allowance, Then Discovery is never blocked by vetting status — vetting gates publishing, never Discovery.
- **AT-002.22 (P0)** — Given an email-unverified NGO, When it attempts any Discovery message, Then it is blocked — email verification precedes Discovery, at every tier.

## F. Public claims

- **AT-002.23 (P0)** — Given every public surface (listings, project pages), When rendered for a vetted NGO, Then no "verified" claim appears anywhere; if the trust flag is surfaced at all, its label is exactly "Vetted by ai4good". [cx: org profile removed from the enumeration — the PRD does not define it as public] [d108: the profile now shows beside each public project, so these surfaces include it] [d109: the label was "founder-vetted"; the founder renamed it on 2026-12-04]
- **AT-002.24 (P1)** — Given public listings in v1, When rendered, Then no verification badge appears on project cards [cross: REQ-007/011 deferral].

## G. Create organization and home screen [d108: screen design 2026-11-28]

These tests drive the organisation profile and Your projects screens through their `data-testid` handles, at phone size (390 by 844) and at desktop size (1280 by 900). The design copy is `design/canvas/org-home/project/`.

- **AT-002.32 (P0)** — Given an NGO admin who finished sign-up and has not finished the profile, When they sign in, Then `org-profile-form` opens with `org-name` filled with the name from sign-up, `org-mission`, `org-country`, `org-website` and `org-logo-input` empty, and `org-public-note` saying which fields are public and that the admin's own name and email stay private; and Given an admin whose profile is finished, When they sign in, Then Your projects opens with `home-heading`.
- **AT-002.33 (P0)** — Given the profile form, Then the name, the mission and the country are marked required; Given the name or mission empty or only spaces, the name over 120 or the mission over 600 characters, no country, or a website that is not a web address (such as `www.bridgelegal` or text with spaces), When the admin presses `org-profile-save`, Then nothing is saved, `org-profile-error-summary` names each problem and takes focus, and each field shows its `org-name-error`, `org-mission-error`, `org-country-error` or `org-website-error`; and Given a valid mission and country with no website and no logo, or a website with a path, a query, a port or a non-Latin domain name, When they save, Then the profile is saved.
- **AT-002.34 (P0)** — Given the profile form, When the admin chooses a PNG, JPEG or WebP image of any size, Then the image is shrunk to at most 512 px on its longest side and stored as a PNG or WebP image under 2 MB, `org-logo-preview` shows it (and, on desktop, `org-card-preview`) and `org-logo-remove` removes it; When they choose another file type, or a file that does not open as an image, Then `org-logo-error` says why and that the image was not added, the logo they had (or the initials) stays, and a save goes ahead with `profile-saved-banner` saying the chosen logo was not added; and Without a logo, the organisation's initials show, in any script. [d109: the founder removed the 2 MB limit on 2026-12-04; an image over 2 MB is now added after it is shrunk, not refused]
- **AT-002.35 (P0)** — Given a valid profile form, When the admin saves, Then `org-profile-save` cannot be pressed again while the save runs; When the first save finishes, Then Your projects opens with `profile-saved-banner`, `org-card` showing the saved name, mission, country and website (on a phone the mission, country and website sit inside `org-details`), `org-vetting` reading "Not vetted yet" or exactly "Vetted by ai4good" [d109], and `projects-empty` with `projects-start-button`. [cross: AT-002.01, AT-002.23]
- **AT-002.36 (P0)** — Given Your projects or the Account dialog, When the admin presses `org-edit` or `account-org-profile`, Then the profile form opens with the saved values; When they save a change, Then the screen they came from, Your projects or another screen, shows `profile-saved-banner`; When they press `org-profile-cancel` or `header-back` after a change, Then `org-profile-cancel-confirm` asks first with focus on `org-profile-cancel-no` and `org-profile-save` hidden until they answer, which keeps the changes and returns focus to the button they pressed, and `org-profile-cancel-yes` leaves without saving; and Without a change, cancel leaves at once. [Once wired, the other screens are the real request form, planning chat and public list, which do not carry this Account dialog, so the Account-dialog edit is checked on Your projects.] [cross: AT-002.02]
- **AT-002.37 (P0)** — Given an admin with a draft, a project in the Discovery chat, a project with a brief ready and a project Discovery declined, When Your projects opens, Then each shows as `project-draft-card` or `project-card` with its `project-stage` and one next action (`project-draft-continue`, `project-continue-discovery`, `project-read-brief` or `project-read-chat`), projects that need the admin come first, the card of a confirmed brief names the next step in the same terms as the project page: publish the brief, and which buttons to press [d126]; for an organisation that is not vetted, nothing to do until the vetting email; once published and until a volunteer accepts, nothing to do until the email about a volunteer; after a change of a published brief, finish the planning chat again; after a volunteer accepts [d130], the card has the project page's stage and names the volunteer: with waiting questions it says how many and `project-answer-questions` opens the requirements, with a brief changed before the requirements started it says to finish the planning chat again and shows no finished-chat date, and otherwise it says that there is nothing to do now and what the volunteer does, and `project-open-page` opens the project page, beside `project-read-brief` when the brief is not published; and the declined project's `project-decline` gives the reason and what to try next; and When the admin goes back from a project, Then Your projects shows at the same scroll position with focus on the button they pressed. [Once wired, the next screens are the real request form, planning chat and public list, and going back is the browser's Back.] [cross: AT-003.20, AT-003.25]
- **AT-002.38 [retired — founder 2026-11-28, "Members can wait post pilot": the pilot NGO is a single admin account, so there is no member view; re-add with the multi-member roadmap item]**
- **AT-002.39 (P0)** — Given the profile and Your projects screens at phone size, Then every control is at least 44 px high and nothing scrolls sideways; Given the Account dialog, When it opens, Then focus moves into it, Tab and Shift+Tab stay inside it, and Escape or `account-close` closes it and returns focus to `account-button`; and When the admin presses `account-sign-out` (with unsaved changes on the profile form, the dialog says so, the button reads "Discard changes and sign out" and focus starts on `account-close`, which reads "Keep editing"), Then the screen is signed out and shows no organisation name; and When they sign in again with `signed-out-sign-in`, Then Your projects opens, or the profile page while the profile is not finished.

## Coverage map

| REQ-002 clause | Tests |
|---|---|
| Profile create/edit (all five fields) | 01, 02 |
| Enrolled project: 10 daily turns, 30 when vetted; unvetted cannot publish | 04, 05, 19 |
| Vetting permits publishing and raises the daily grant from 10 to 30; cohort admission is bounded | 07, 20, 28 |
| Funding not vetting-gated (only publishing is) | 31 |
| Zero-credit remedies actually restore Discovery | 26, 27 |
| Verification machinery deferred (manual vet action after a check of the registration details; no automated KYC) | 30 |
| Email verification precedes any Discovery message | 22 |
| Vetting gates publishing, never Discovery | 19–21 |
| Audited vet action (all fields + field-omission negative + non-admin rejected) + unvet/revoke + notification via REQ-016 | 11, 11b, 12–14, 29 |
| Evidence rule (public preferred → observable as email-docs metadata-only+deleted; no identity docs; evidence-type honesty) | 16–18 |
| No public "verified" claim; "Vetted by ai4good" only | 23, 24 |
| Vetting raises the grant; project recreation preserves daily usage | 07, 08 |
| Daily hard reset, no rollover | 06 |
| No paid Discovery wallet in v1/v1.5 | 10 |
| Funded turns never debit the free allowance | 25 |
| The organisation profile and Your projects screens: first profile after sign-up, field and logo checks, save, edit and cancel, projects by stage, phone and keyboard use [d108] | 32–37, 39 |
