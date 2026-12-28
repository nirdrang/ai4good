# AT-REQ-032 — Project Need Attachments (NGO reference files for Discovery + build)

Source: requirements/req-032.md (prd-mvp.md REQ-032). Dependencies: REQ-004, REQ-005, REQ-010, REQ-028, REQ-030.

**Boundary note:** REQ-032 owns upload moments, types/caps, the access model, the disclosure posture, Discovery/build usage semantics, and the file lifecycle (listing, deletion, audit). Discovery's chat mechanics are REQ-004's; the Skill download helper AT-028.16's; the credential-compromise freeze AT-030.05's; tier definitions REQ-003's — `[cross:]` here.

## A. Upload moments & constraints

- **AT-032.01 (P0)** — Given the two upload moments — during Discovery (on the agent's ask) and the project page before completion — When a file is uploaded at each, Then each upload succeeds and the file is attached to the project, and intake offers no upload [d101]; and Given a COMPLETED project, When an upload is attempted from its page, Then it is rejected — pre-completion is the boundary.
- **AT-032.02 (P0)** — Given one file of each supported type at this stage (PDF, PNG, JPEG, GIF, WebP), When each is uploaded, Then each is accepted; and Given a file of an unsupported type (a CSV), When it is uploaded, Then it is refused with a message that names the supported types, and nothing is stored. [cx r2] [d105: PDFs and images only at this stage; the requirement now names the full list, so the refusal is asserted]
- **AT-032.03 (P0)** — Given the configured per-file and per-project size caps, When a file just under the per-file cap is uploaded, Then it succeeds; just over, Then it is rejected; and When an upload would push the project's aggregate just over the per-project cap, Then it is rejected while the just-under aggregate stands — both caps discriminate independently.

## B. Access model

- **AT-032.04 (P0)** — Given the full actor matrix, When each requests a file: the project's NGO account, the ASSIGNED volunteer, and the platform admin succeed; a different NGO, a non-assigned volunteer, and an unauthenticated request are each rejected — the repo is public but the files are restricted; and Given a volunteer whose assignment is REMOVED (release fixture), When they request a file after the removal, Then the request is rejected — "assigned" is current, not historical. [cx: the stale-access negative added — a never-assigned rejection did not prove revocation]
- **AT-032.05 (P0)** — Given an authorized short-lived link, When used fresh, Then the file downloads; when used after its expiry (controlled clock), Then it is rejected; and When the UI/client bundle and its requests are inspected, Then no storage credential is present anywhere — authorized links are the only access path.

## C. PII posture (governance by disclosure)

- **AT-032.06 (P0)** — Given the upload flow, When the NGO engages it, Then the disclosure is observably delivered: redacted/sample data only — no real beneficiary records — and that ai4good and the volunteer will see the files; and Given a Tier-2 project, When an upload is attempted BEFORE the hard acknowledgment is recorded, Then the upload does not proceed, and the RENDERED acknowledgment text is inspected to carry all three statements — fixtures-only, the NGO connects real data ITSELF in its OWN environment AFTER completion, and NGO risk ownership — with the recorded acknowledgment auditable; and When the SAME Tier-2 upload is retried after the acknowledgment is recorded, Then it succeeds and attaches — the acknowledgment enables the governed flow, not a permanent block. A Tier-1 project requires no REQ-032-SPECIFIC fixtures-only upload acknowledgment (the separate REQ-004/Promise data-responsibility acknowledgments at their own gates are untouched). Neither per-surface repetition nor a once-only cadence is asserted — the requirement defines neither. [cx: content verified, cadence removed] [cx r2: post-ack retry added; Tier-1 negation scoped — the unqualified form contradicted REQ-004/Promise §9] [cross: REQ-003 owns tier assignment]
- **AT-032.07 (P0)** — Given instrumented scan-service calls and the background-job queue, When a sentinel file is uploaded and all post-upload work drains, Then ZERO content-scan invocations and zero scan jobs occurred (synchronous or asynchronous) and the upload was not delayed or blocked on any analysis — the risk allocation itself is proven by the acknowledgment content in AT-032.06. [cx] [cx r2: oracle defined — an async post-upload scanner could have passed the in-path-only check]

## D. Discovery & build usage

- **AT-032.08 (P0)** — Given files with sentinel names, When Discovery runs, Then the file digests ride the agent's context (sentinels observable), and a Discovery question and the Discovery document CAN cite a file (fixture produces a citation). [d94: every uploaded file is read; there is no visibility choice] [founder decision 2026-10-01: a Discovery file is ingested automatically, so the digest is the file's record in context]
- **AT-032.09 (P0)** — Given two equivalent Discovery sessions — one with a file read, one without (differential fixture) — on a free project and on a funded project, When free-credit and project credit consumption are compared, Then the file read adds NO free-credit charge and NO project credit charge, and the session is not interrupted by the read. [d94: the read is free on funded projects too] [founder decision 2026-10-01: a Discovery file is ingested automatically and the read is not a turn] [cx: zero-credit-turn over-assertion corrected — only the READ is free] [cross: REQ-004 owns the credit meter; REQ-006 the credit meter]
- **AT-032.10 (P0)** — Given the assigned volunteer, When they download files, Then the download succeeds from the project page path under their authorization [cross: AT-028.16 owns the Skill helper]; and after the default download flow completes, the files are NOT part of the repo's normal/tracked contents (outcome only — the mechanism, ignore rules or a location outside the repo, is unprescribed) — an accidental-commit residual is accepted at pilot scale and NOT asserted against beyond the default-flow outcome. [cx r2: the seeded-ignore-rules mechanism was an implementation prescription] [cross: AT-008.16 owns seeded hygiene]

- **AT-032.13 (P0)** — Given a project that is not funded, with three files added during Discovery, When the NGO tries to add a fourth file during Discovery, Then the upload is refused with the three-file explanation; When the NGO removes one Discovery file, Then one more upload succeeds; and Given the same project after funding, When the NGO adds a fourth Discovery file, Then it succeeds. [d94] [d101: the intake-file clause left with intake uploads] [cross: REQ-004 owns the screen, AT-004.70]

## E. Listing, deletion & audit

- **AT-032.11 (P0)** — Given uploaded files, When the project page lists them, Then each shows name, type, uploader, and description; When a file is deleted, Then it leaves the listing; When it is RECOVERED, Then it reappears in the listing with its original metadata AND an authorized download returns the original sentinel content — recovery proven, not asserted; after recovery the deletion history is still auditable; and every upload and delete carries an audit record (actor + timestamp). [cx: a no-op recovery could have passed]
- **AT-032.12 (P0)** — Given content-only sentinels embedded INSIDE one file of each supported kind — a phrase in a text PDF, a sentinel rendered in an image, and a sentinel in a scanned PDF that holds only a picture of its text (none present in any file name or description), When Discovery engages the files, Then an observable Discovery question or Discovery-document output derives content from EACH — the files are READ multimodally, scans included, not merely listed. [cx: added] [cx r2: extended to every named format] [d105: the named formats are PDF and images; the scanned PDF proves a scan is read]

## Coverage map

| REQ-032 clause | Tests |
|---|---|
| Two upload moments (Discovery, project page), none at intake; pre-completion boundary | 01 [d101] |
| Supported types (PDF and images) accepted; another type refused with a message | 02 [cx r2] [d105] |
| Per-file + per-project caps (both discriminate) | 03 |
| Access limited to NGO/CURRENTLY-assigned volunteer/admin; others + former volunteer rejected | 04 [cx] |
| Short-lived authorized links; no storage credentials in the UI | 05 |
| Disclosure delivered; Tier-2 hard ack gates upload with CONTENT verified + auditable + post-ack retry succeeds; Tier-1 = no REQ-032-specific ack (other PRD ack gates untouched); no invented cadence | 06 [cx r2] |
| No upload scanning in v1 (instrumented: zero scan calls/jobs, sync or async) | 07 [cx r2] |
| Discovery cites files; names + descriptions ride context; contents READ multimodally from a text PDF, an image and a scanned PDF | 08, 12 [cx r2] [d105] |
| File reads: no free-credit or project credit charge (differential), never interrupt; a read is not a turn | 09 [cx] [d94] [founder decision 2026-10-01] |
| Three Discovery files while not funded; no limit once funded | 13 [d94] [d101] |
| Volunteer download from page; kept out of repo tracked contents (outcome only, mechanism unprescribed; residual accepted) | 10 [cx r2] |
| Page listing metadata; delete → RECOVERY PROVEN (metadata + original content); deletion history auditable; uploads/deletes audited | 11 [cx] |
