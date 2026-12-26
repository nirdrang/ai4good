## Open Questions & Risks

### Open Questions

**Resolved / superseded (trail only):** Q1+Q8: moot — volunteer AI access is platform-managed, attributed per volunteer, and instantly revocable, with no external-provisioning dependency (RM-66). Q2: resolved; no product impact. Q5: the v1 reward is completion credit plus the "Shipped first tool" badge only (REQ-014); NGO tips at completion → v1.5; honoraria revisited only if Goal 2 underperforms. Q6: the pilot uses 10 free turns per enrolled project per UTC day, or 30 when vetted, across at most 20 NGOs with one sponsored project each. Free turns precede paid USD credit, including on funded projects (REQ-002/004/006). Vetting raises the daily grant from 10 to 30.

**Still open:**

- **Q3, NGO verification:** v1 is a vetted flag, shown as "Vetted by ai4good" and set after a manual check of the organisation's registration details. The v1.5 bar: `verified` needs a registration document, a public reference link, and manual admin review; `kyc_verified` adds tax-exempt documentation and an NGO-admin identity check (provider selected). Open: which jurisdictions' tax-exempt documents v1 accepts (US 501(c)(3), UK Charity Commission, EU equivalents).
- **Q4, skim rate:** flat 15% vs NGO-size-tiered vs sub-$200 waivers. Owner: business; due pre-public-launch; affects the revenue model.
- **Q7, platform-level Lovable usage visibility — resolved in v1; one vendor ask open:** the platform reads each workspace's credit status through its own read-only monitoring account (REQ-021), so visibility no longer depends on the volunteer's session. Still open with Lovable: a durable service-account / API-key and a member-management API — today the platform's read depends on an interactive sign-in and all workspace invites/removals are manual dashboard actions.

#### Open decisions register — founder calls still owed (none block the PRD-dissection pass; each blocks only the build item named)

- OD-1: reviewer identity + merge authority per project (coordinator / peer / agent-assisted human click; governance, not plumbing) → REQ-026 merge flow + reviewer role
- OD-2: NGO Status-Panel scope + workspace onboarding → REQ-010/013 panel
- OD-4: misuse-detection enforcement sensitivity → RM-66
- OD-5: deferred second spend-verification layer scope → v1.5
- OD-6: usage-metering operational home (deferred) → RM-66
- OD-7: PRD completion-gate threshold + scorer configuration (pilot-tuned) → REQ-036
- OD-8: retired — v1 background review has no autonomous screener (every project is founder-read once when it goes public, REQ-023); the threshold/model questions move to RM-64's activation gate

### Risks & Mitigation

Rows: risk (severity): mitigation → contingency.

- Volunteers exceed credit without enforcement (High): low-balance alerts, a hard zero cut-off, a transparent ledger → NGO top-up; the platform absorbs week-1 pilot overruns.
- AI consumes credit with no viable deliverable (High): the first-match disclaimer, a per-project credit cap bounding exposure, user-test checkpoints during builds, the Goal 4 target, and burn-per-deliverable on the NGO panel (REQ-034) → transparency + post-mortem; no refund; the completion record notes the outcome (REQ-012).
- Malicious NGO posts a commercial need (High): the founder vetting gate + founder background review of every project when its intake goes public (assisted by advisory findings) → return, decline, or break-glass hide; deactivate; policy documented. Accepted exposure: every NGO's intake — vetted or not — is public before review; personal data typed into an intake is public until hidden (the form warns); later edits and the Discovery document are not re-reviewed.
- Volunteers ghost mid-project (High): a 14-day inactivity reminder → 21-day auto-release → re-opened; the NGO can request re-match; responsiveness shown on the project page.
- Payment succeeds but credit is not added (High): tight-cadence reconciliation detects and auto-corrects to Stripe truth → undecidable cases surface to the founder (money dashboard + notification).
- Anthropic outage stops Discovery (High): a "service degraded" banner, queued intakes, a manual scope option → alternate provider post-v1.
- NGOs sign up but never fund (Medium): the free Discovery funnel; the $50 minimum at match-acceptance, not publish; abandonment detection → loosen if funnel-killing; unfunded projects tagged clearly.
- NGO expects an SLA / completion guarantee (Medium): the mandatory no-SLA acknowledgment at signup and every match acceptance; the Promise link per top-up → admin outreach; next-match priority.
- AI-code license/quality issues (Medium): MIT by default (Platform Promise); the first-match disclaimer carries the volunteer IP attestation (REQ-007, no v1 CLA); the NGO may open GitHub Issues on its repo post-completion (REQ-012); a remediation playbook is published.
- Regulators deem verification documents sensitive PII (Medium): restricted access; a DPA available → explicit consent + a data-minimization review.
- Credit-cost inflation, Anthropic price rises (Medium): the percentage skim scales; changes communicated to NGOs in advance → a monthly rate-card adjustment.
- Lovable security incident hits the integration (Medium): exposure bounded — ai4good's only seat is a read-only monitoring account (editor role, no billing or admin; build Tier-2 is fixtures-only) and volunteers use their own accounts → rotate volunteer and monitoring-account credentials; pause Lovable recommendations until remediation is confirmed; in-flight projects continue on the fallback build path (REQ-021).

---
