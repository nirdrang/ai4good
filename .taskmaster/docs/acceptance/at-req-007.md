# AT-REQ-007 — Volunteer Profile & Concierge Matching

Source: requirements/req-007.md (prd-mvp.md REQ-007 + Promise §9 disclaimer re-acceptance). Dependencies: REQ-001, REQ-005, REQ-008.

**Boundary note:** REQ-007 owns the volunteer profile, candidacy, the concierge match log and its consent gates, GitHub-org membership timing, and org removal by cause. The signup-time GitHub-link *gate* is owned by REQ-001 (AT-001.04/05); lifecycle state changes by REQ-005.5; the NGO funding-time acknowledgment by REQ-006; key revocation mechanics by RM-66 — `[cross:]` here.

## A. Profile & dashboard

- **AT-007.01 (P0)** — Given a volunteer whose linked GitHub fixture account holds BOTH public and private activity, When their profile is read, Then top languages, repository count, and contribution summary match the PUBLIC-only expected values — private data never leaks into the import. [cx: public-only boundary added] [cross: REQ-001 owns the signup gate]
- **AT-007.02 (P0)** — Given a volunteer editing their profile, When they save skills, causes, and availability (hours/week) once without a bio and once with one, Then both saves succeed, the three fields persist, and the supplied bio is returned unchanged — bio is optional, not ignored. [cx: supplied-bio case added]
- **AT-007.03 (P0)** — Given a volunteer with open candidacies AND closed ones (declined, expired, released, consented) in the fixture, When they open their dashboard, Then it shows their linked GitHub handle and exactly the open candidacies — closed ones are excluded. [cx: exclusion assertion added]
- **AT-007.31 (P0)** — Given a volunteer editing their profile's causes, When the picker is inspected, Then it offers only the system's existing emergent cause labels — no free-text entry creates a new one — and saving with zero causes selected succeeds: causes are optional, chosen from what exists, never invented by the volunteer. [d90]

## B. Candidacy

- **AT-007.04 (P0)** — Given a public project page and a signed-in volunteer, When they mark interest ("candidate for this project"), Then a candidacy event is recorded in the match log with a timestamp and the volunteer appears in that project's interested pool.
- **AT-007.05 (P0)** — Given a project with candidacies, When its NGO views any of its surfaces (UI and API), Then no candidacy information is present anywhere — candidacies never surface to the NGO.
> **Resolved [founder, d68]:** the candidacy WINDOW is removed from the PRD entirely — launch liquidity is too low on both sides for an assimilation window to matter. What remains: volunteers mark interest, candidacies feed the admin-only match log, and the concierge matches from the interested pool at its own judgment (no window, no deadline). REQ-007 and REQ-005.5 reworded; the within-vs-after contradiction is moot.

- **AT-007.06 [retired — d68: the candidacy window and its deadline queueing no longer exist]**
- **AT-007.07 [retired — d68: no window to shorten]**
- **AT-007.08 (P0)** — Given an open project with zero candidates, When time passes (controlled clock), Then it stays `open` under Goal-5 aging, still publicly listed — no matching deadline of any kind exists for it. [cx r2] [d68: window reference dropped]

- **AT-007.32 (P0)** — Given a project still in intake or Discovery, When a volunteer marks interest on its intake card, Then the candidacy is recorded in the match log; When the admin attempts to create a match for that project, Then it is rejected until the project is `open`; and after publish the earlier candidacy is in the pool. [d96]

- **AT-007.09 (P0)** — Given a project with a non-empty candidate pool, When the admin creates a match with one of the candidates, Then a match record in state `invited` exists, and no NGO approve/decline surface exists for it — the match is binding on the NGO. [d111: in the pilot there is no candidate pool; the given is a project whose Discovery brief is confirmed and a GitHub-linked volunteer the founder picks, and the match leaves the project unassigned until consent]
- **AT-007.10 (P0)** — Given an NGO caller and a volunteer caller, a volunteer with no linked GitHub account, and a project whose latest Discovery brief revision is not confirmed, When a match is attempted for each, Then each attempt is rejected and no match record exists — only a platform admin matches, and only a GitHub-linked volunteer to a project with a confirmed brief. [d111: pilot restatement while the lifecycle engine stays parked. When it returns, this criterion returns with it: Given a project with a non-empty candidate pool, When the admin attempts an enforce-match with a volunteer NOT in that pool, Then it is rejected — matching draws from the candidate pool.]
- **AT-007.11 (P0)** — Given an `invited` (unconsented) match, When the volunteer's access is probed, Then they have no repo access, no virtual key, no Linear access, and no Tier-2 data introduction — nothing is granted before consent. [d111: in the pilot no volunteer has repo, virtual key or Linear access at all; the probe covers the access the pilot has: the project row, its reference files and the PRD workspace, each opened only by the assigned volunteer]
- **AT-007.12 (P0)** — Given a volunteer who has never signed the first-project disclaimer, When they click consent on their first match, Then the disclaimer fires and consent completes only after it is signed; the signed record exists before any access grant.
- **AT-007.13 (P0)** — Given a volunteer who signed the disclaimer on an earlier match AND the disclaimer text is unchanged, When they consent to a later match, Then no disclaimer re-fires; Given the disclaimer text has had a material change since their signature, Then re-acceptance IS required before consent completes. [cx: conditioned on version] [cx r2: the material-change branch is sourced to Promise §9 (now in this doc's Source line) — the Promise binds every suite, per the AT-REQ-001 precedent; round-2's out-of-isolated-scope flag resolved by citation, not deletion]
- **AT-007.14 (P0)** — Given a consented match, When funding lands, Then kickoff fires with no further volunteer action required — a consented match is kickoff-ready. [cross: REQ-005.5/006]
- **AT-007.15 (P0)** — Given a consented but unfunded match, When provisioning is probed, Then no kickoff side effect has fired, no usable virtual key has been issued to the volunteer, and no volunteer access (repo/Linear/Tier-2) has been granted — kickoff fires only on funding. Resource-record existence timing is owned by the provisioning requirement (a rematch legitimately inherits a surviving workspace). NGO-side Lovable preparation is not prohibited. [cx: resources named] [cx r2: re-scoped to kickoff/key/access — bare nonexistence failed valid rematch cases] [cross: REQ-005.5/027, RM-66]
- **AT-007.16 (P0)** — Given an `invited` match, When the volunteer declines, Then the match log records the `declined` event with timestamp and reason. [cx r2: narrowed to the stated log obligation — freed/state outcomes are owned by REQ-005.5's table]

## D. Match log

- **AT-007.17 (P0)** — Given a project passing through candidacy, invitation, consent — and separately decline, expiry, and release — When an authenticated platform admin reads the match log through the supported UI/API, Then access succeeds and every one of these event types appears with its timestamp and reason. [cx r2: reader identified — a fixture/DB read proved nothing about admin access]
- **AT-007.18 (P0)** — Given an NGO account, a volunteer account, and an unauthenticated caller, When any of them requests the match log or matching queue (UI or API), Then access is denied with no event or candidacy data returned — the log is admin-only and not a public queue; the volunteer's own candidacies remain visible only on their own dashboard. [cx: logged-out probe added]

## E. GitHub-org membership

- **AT-007.19 (P0)** — Given a volunteer's first match consent, When it completes, Then the volunteer is added to the platform GitHub org with repo-creation rights, and the grant is recorded and audited. [cross: REQ-008]
- **AT-007.20 (P0)** — Given a volunteer who has completed signup but never consented to a match, When org membership is probed, Then they are NOT a member — membership is never granted at signup.

## F. Org removal by cause

- **AT-007.21 (P0)** — Given a volunteer with an active project, When they voluntarily deactivate, Then their platform-org membership is removed while their per-project access on the active project persists.
- **AT-007.22 (P0)** — Given an AUP enforcement, When the admin deactivates the account, Then platform writes are rejected immediately and the project's virtual keys are revoked immediately; residual repo, Linear, and org access are removed within 15 minutes (PROVISIONAL AT-defined bound — REQ-007 says only "promptly"; escalated for a founder-pinned number, see open items) with an audit record for each removal; and the NGO receives the prompt to remove the volunteer's Lovable workspace access. [cx: "promptly" pinned to a judgeable bound] [cross: REQ-001, RM-66]
- **AT-007.23 (P0)** — Given a volunteer deactivated through AUP ENFORCEMENT specifically, When the admin re-enables the account and re-issues keys (the manual reversal), Then otherwise-authorized platform writes resume and the newly issued virtual key authenticates — restoration of removed repo/Linear/org/Lovable memberships is NOT asserted (the requirement defines reversal as re-enable + key re-issue only). [cx: narrowed] [cx r2: precondition pinned to the AUP path — the reversal clause belongs to (b), not to voluntary/inactivity deactivation] [cross: REQ-001.31/RM-66]
- **AT-007.24 (P0)** — Given a volunteer with an active project, inactive just short of 24 months (controlled clock), When the inactivity check runs, Then org membership remains; at the 24-month threshold, Then it is removed via the same path as voluntary deactivation — no immediate account-write or key revocation fires, AND their per-project access on the active project still succeeds when probed, exactly as in the voluntary case. [cx: boundary + path behavior] [cx r2: the "as (a)" persisted-access probe added]

## G. Public listing (read-only v1)

- **AT-007.25 (P0)** — Given two open projects posted at different times, When the public listing renders, Then they appear newest-first and each row exposes exactly: title, summary, complexity tier, needed skills, cause tags, NGO name, and posted date.
- **AT-007.26 (P0)** — Given projects in EVERY lifecycle state, When the projects listing renders, Then it holds `discovery_in_progress` and `scoped` projects as intake cards and `open` projects as open cards, and none of `draft`, `matched_pending_fuel`, `in_progress`, `completed`, `cancelled` [d96: `triage` removed; intake-stage projects listed]. The public in-progress showcase is a different surface, owned by REQ-011. [cx: showcase split out] [cx r2: sweep completed — discovery_in_progress and completed were missing] [cross: REQ-005.5/011]
- **AT-007.27 (P0)** — Given the public listing, When its UI, URL/query parameters, and API paths are each probed, Then no browse/sort/filter machinery responds anywhere and no public verification badge exists (deferred), while the in-product mark-interest action IS present for signed-in volunteers. [cx r2: functional probes added — control absence alone missed working query params/endpoints]
- **AT-007.28 (P0)** — Given v1, When any surface is probed for an organic apply/accept flow, Then none exists: no volunteer self-apply endpoint creates a match, volunteer-CREATED matches and all NGO create/approve/decline operations are rejected, and mark-interest produces only a candidacy record — while a volunteer's consent to an ADMIN-created invitation remains the one allowed volunteer action on a match. [cx: added] [cx r2: actor matrix split — the blanket rejection wrongly swallowed the consent gate]
- **AT-007.29 (P0)** — Given a logged-out visitor, When they request an open project's page, Then its public content renders — project pages are public. [cx: added] [cross: AT-001.24 owns the public/authenticated split; REQ-010 owns page content]
- **AT-007.30 (P0)** — Given a signed-in volunteer and an anonymous caller, When either attempts to mutate project or listing content through the listing surface (UI or API), Then the attempt is rejected and the content is unchanged — the listing is read-only. [cx: added — read-only was asserted only as control absence]

## H. Invitation and consent screen (screen design 2026-12-11)

The canvas copy in `design/canvas/volunteer-invitation/project/` is the screen these tests drive, at phone (390 x 844) and desktop (1280 x 900) sizes. In the pilot there is no funding step (the pilot match gate, d111): consent assigns the project and the screen goes straight to the started state (AT-007.40). A consented match never waits for funding (d115): the NGO loads fuel before an invitation is sent, and spending starts when the volunteer accepts.

- **AT-007.33 (P0)** — Given a volunteer with an `invited` match, When they open the invitation, Then `invitation-status` reads "Invitation · waiting for your answer", `project-title` and `ngo-name` name the project and the NGO, `invitation-answer-by` gives the answer-by date (seven days after the invitation is sent), the `brief` shows every `brief-section` of the NGO's confirmed brief and each open question the NGO kept as a `brief-open-question` marked "Still to decide" with its importance, and `project-tier`, `project-skills`, `project-causes` and `project-data-tier` are shown, and focus starts on `project-title`; and Then no reference file, coordinator name or project message is shown: `brief-files-locked` says that the coordinator's name shows after accepting and how many files open when the project starts, and `reference-file-list` is absent.
- **AT-007.34 (P0)** — Given a volunteer who has never agreed to the volunteer terms, When they press `consent-accept-button`, Then `terms-dialog` opens with each `terms-point`, the terms version and date, and `terms-agree-checkbox` unticked; When they press `terms-submit-button` unticked, Then `terms-error` shows, focus moves to the checkbox, and the match stays `invited`; When they tick it and press `terms-submit-button`, Then the signed terms record is stored before the match becomes `consented`, and `consent-confirmed` shows with `next-steps-list`.
- **AT-007.35 (P0)** — Given the open `terms-dialog`, When the volunteer presses `terms-cancel-button` or Escape, Then the dialog closes, no terms record and no consent are stored, focus returns to `consent-accept-button`, and the next opening starts with `terms-agree-checkbox` unticked.
- **AT-007.36 (P0)** — Given a volunteer who agreed to the current terms version on an earlier match, Then `terms-note` says when they agreed and that accepting tells the NGO at once; When they press `consent-accept-button`, Then no `terms-dialog` opens and the match becomes `consented` in one step.
- **AT-007.37 (P0)** — Given a volunteer whose agreed terms version is older than the current one after a material change, When they press `consent-accept-button`, Then `terms-dialog` opens with `terms-changed-note` naming the change and the changed `terms-point` marked "Changed", and consent completes only after they tick `terms-agree-checkbox` again.
- **AT-007.38 (P0)** — Given an `invited` match, When the volunteer presses `consent-decline-button`, Then `decline-dialog` opens with four `decline-reason` choices and `decline-note` (at most 300 characters, counted by `decline-note-count`); When they press `decline-submit-button` with no reason, Then `decline-error` shows and nothing is recorded; When they choose "Something else" with an empty note, Then `decline-note-error` shows; When they decline with a reason, Then the match log records `declined` with the reason and note, `invitation-declined` shows the reason (and the note when given) with `browse-public-button` and `help-open`, and no NGO surface or API returns the reason or note. [cross: AT-007.16 owns the log event]
- **AT-007.39 (P0)** — Given the open `decline-dialog`, When the volunteer presses `decline-cancel-button` or Escape, Then the dialog closes, nothing is recorded, focus returns to `consent-decline-button`, and the next opening shows the reason and note chosen so far.
- **AT-007.40 (P0)** — Given a `consented` match whose funding has landed (kickoff fired), When the volunteer opens the invitation, Then `invitation-status` reads "Accepted · writing the requirements (PRD)", `consent-confirmed` names the NGO coordinator, `reference-file-list` lists each `reference-file-item` with a `reference-file-download` named for its file that opens that file, `prd-workspace-open` and `project-page-link` open the PRD workspace and the project page, and no `consent-step-back`, `help-open`, `consent-accept-button` or `consent-decline-button` is shown (stepping back is not offered in the pilot [d116]).
- **AT-007.41 (P0)** — Given an `invited` match not answered by its answer-by date, When the date passes, Then the match log records `expired` and the volunteer is free for other matches; When the volunteer opens the invitation, Then `invitation-expired` shows with `browse-public-button` and `help-open`, and no `brief`, `consent-accept-button` or `consent-decline-button` is shown. [cross: AT-007.17 owns the log event list]
- **AT-007.42 (P0)** — Given the invitation, When the volunteer presses `terms-read-button`, Then `terms-dialog` opens read-only with each `terms-point` and `terms-close-button`, and no checkbox; Close, Escape or a tap outside closes it and returns focus to `terms-read-button`.
- **AT-007.43 (P0)** — Given any dialog of the screen (`terms-dialog`, `decline-dialog`, `account-dialog`), Then focus moves into it on opening, Tab and Shift+Tab stay inside it (a radio group is one stop), Escape or a tap outside closes it (as Not now or Keep the invitation would) except while an answer is being saved, and while an accept or a decline is being saved, `terms-submit-button`, `decline-submit-button`, `consent-accept-button` and `consent-decline-button` are disabled so one press records one answer; and at 390 px wide no page scrolls sideways and every control's tap target (for a checkbox or a radio button, its label) is at least 44 px high.
- **AT-007.44 [retired — d115: an accepted volunteer starts at once; the NGO loads fuel before an invitation is sent, so no consented match waits for funding]**

## I. Pilot fuel credit

In the pilot ai4good grants an NGO a credit that is usable only as fuel inside ai4good (d117). The NGO loads fuel before an invitation is sent (d115), so the match needs fuel that exists. The credit sits on the NGO, and every project of the NGO draws on it. This is the pilot subset of the REQ-006 ledger: the Stripe top-up comes after the pilot.

- **AT-007.45 (P0)** — Given a platform admin grants an NGO a pilot credit from ai4good, When the NGO's project fuel is read, Then it equals the credit, any other project of the same NGO reads the same balance, a reply spend entry lowers it by its amount, a non-admin grant, a zero or negative amount and a blank reason are refused, and a ledger row cannot be updated or deleted.

## Coverage map

| REQ-007 clause | Tests |
|---|---|
| GitHub link mandatory at signup (gate) | [cross → AT-REQ-001.04/05]; import content: 01 |
| PUBLIC stats populate the profile (private data excluded) | 01 |
| Profile: skills, causes, availability, optional bio (omitted AND supplied) | 02 |
| Causes: picker-only from the existing emergent set, never typed; optional (zero allowed) | 31 [d90] |
| Dashboard: linked handle + OPEN candidacies only | 03 |
| v1 matching concierge-ONLY; organic apply-flow deferred (negative) | 28 [cx] |
| Project pages public | 29 [cx] [cross → AT-001.24/REQ-010] |
| In-product mark-interest; candidacy recorded | 04, 27, 28 |
| Candidacies never surface to the NGO | 05 |
| Candidacy window REMOVED (d68) — concierge matches from the pool at its own judgment; no-candidate projects age under Goal-5 | 08 [06/07 retired] |
| Enforce-match from the pool; binding; no NGO approve/decline | 09, 10 |
| Consent gate (a): volunteer confirms; first-project disclaimer (re-fires only on material change); nothing before disclaimer | 11–13 |
| Consent gate (b): NGO acknowledges at funding | [cross → AT-REQ-006.11–13, 23–24] |
| Kickoff only on funding (no kickoff/usable key/volunteer access before); consented match kickoff-ready | 14, 15 |
| Match log admin-only (admin read proven); every event with timestamp + reason; not a public queue (incl. logged-out probe) | 17, 18 |
| Decline/expiry/release recorded | 16, 17 [freed/state outcomes: cross → AT-REQ-005.5.23/40] |
| Invitation and consent screen: brief before consent, terms at first accept, one-step accept after, decline with reason, answer-by expiry, accepted and waiting views | 33–44 [screen design 2026-12-11] |
| Org membership at first consent, never signup; recorded + audited | 19, 20 |
| Org removal: voluntary / AUP ("promptly" = provisional 15-min bound, founder number pending) / 24-month inactivity (boundary + persisted-access probes); reversal = AUP-path re-enable + key re-issue only | 21–24 |
| Public listing: newest-first, exact field set, open-only (in_progress showcase → REQ-011), read-only v1 (no sort/filter/badge; mutation rejected) | 25–27, 30 [cx] |
| Mark interest from the intake card; matching only once `open` [d96] | 32 |
| Pilot fuel credit from ai4good: an admin grant shows as the NGO's fuel on every project, a reply spend lowers it, the ledger is append-only [d117] | 45 |
