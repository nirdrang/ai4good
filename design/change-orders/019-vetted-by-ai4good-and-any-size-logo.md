# Change order 019: "Vetted by ai4good", vetting is a registration check, and the logo has no size limit

Date: 2026-12-08. Decision d109. Screen: the organisation profile and Your projects (REQ-002, screen design d108).

## Founder rulings, in the founder's words

The user review of the organisation profile and home build gave eleven usability hints (`loop/items/AI4DEV-282/usability-hints.md`). On 2026-12-04 the founder answered them on a decision page. Three of the answers change REQ-002:

- On the hint "Rename founder-vetted", the founder chose Apply. The proposal they applied was to change the label to "Vetted by ai4good".
- On the hint "Say what vetting changes", the founder chose Apply, with the note: "Vetting is not by a call but some sort of kyc".
- On the logo hint, the founder chose Apply, with the note: "Logo shouldn’t be limited in size".

On 2026-12-08, on a decision card, the founder chose "All in PR #125": this change goes in the same pull request as the screen build, backend included.

## What changes

REQ-002, in `loop/out/pure-s3-req-001-006.md` (assembled into `.taskmaster/docs/prd-mvp.md` and `.taskmaster/docs/requirements/req-002.md`).

Before:

> NGOs sign up (email-verified) and complete an org profile. v1 trust is a founder-vetted flag applied during concierge onboarding; the verification machinery is deferred (→ RM-6). Two tiers:

After:

> NGOs sign up (email-verified) and complete an org profile. v1 trust is a vetted flag, shown as "Vetted by ai4good": during concierge onboarding the ai4good team checks the organisation's registration details, not by a call, and records the result with the audited vet action. The automated verification machinery is deferred (→ RM-6). Two tiers:

Before:

> 2. **Vetted** — one audited admin action at concierge onboarding. May publish and fund.

After:

> 2. **Vetted** — one audited admin action at concierge onboarding, after the ai4good team checks the organisation's registration details. In v1 that check is manual: the vet action records the evidence type, and there is no automated KYC workflow. May publish and fund.

Before:

> The logo is a PNG, JPEG or WebP image of at most 2 MB; without one the organisation's initials show.

After:

> The logo is a PNG, JPEG or WebP image of any size; before it is saved, the browser shrinks it to at most 512 px on its longest side and stores it as a PNG or WebP image under 2 MB. Without a logo the organisation's initials show.

Before:

> - **No public "verified" claim in v1** — the flag may show only as "founder-vetted" (→ RM-6).

After:

> - **No public "verified" claim in v1** — the flag may show only as "Vetted by ai4good" (→ RM-6).

The same label change is made in the framing (`pure-s1`), the out-of-scope list (`pure-s7`), the MVP decisions (`pure-s8`) and the open questions (`pure-s9`).

Acceptance, tagged `[d109]` in `.taskmaster/docs/acceptance/at-req-002.md`:

- AT-002.23 and AT-002.35: the label is exactly "Vetted by ai4good".
- AT-002.30 and AT-002.18 stay true as written. Vetting is a check of the registration details by the ai4good team; in v1 that check is the manual vet action, which records the evidence type. There is no automated KYC workflow and no document-review status. The screen line "ai4good checks your organisation's registration details" claims no document review.
- AT-002.34: a PNG, JPEG or WebP image of any size is added after it is shrunk to at most 512 px on its longest side and stored as PNG or WebP under 2 MB. Another file type and a file that does not open as an image are still refused.

Manifests: `loop/decomp/req-002.md` D5.L3 and `loop/decomp/req-011.md` (the public-surface label sweep) name the new label. No leaf, dependency or verify set moved.

## The screens

- Your projects, organisation card: `org-vetting` reads "Not vetted yet" or "Vetted by ai4good". The vetted line reads: ai4good checked your organisation's registration details. Volunteers see "Vetted by ai4good" on your cards. The not-vetted line already says "ai4good checks your organisation's registration details" and names no call.
- Profile form, logo: the hint reads "PNG, JPEG or WebP, any size. A square image looks best. Without a logo, your initials show." The screen no longer refuses a large image. It checks the file type and the image signature, opens the image, and draws it on a canvas at most 512 px on its longest side. It stores the result as WebP, or as PNG where the browser cannot make WebP. A wrong type or a file that does not open as an image is still refused with `org-logo-error`.
- `design/ui-ux-instructions.md` row 3 and the "verified" rule in the list of things never shown carry the new label and logo rule.
- The approved canvas in `design/canvas/org-home/project/` still shows "founder-vetted" and "up to 2 MB". The canvas revision is a separate step and is not part of this change order.

## Code

- `supabase/functions/_shared/notification-copy.ts`: the vetting-outcome subjects are "Your organisation is vetted by ai4good" and "Your organisation is no longer vetted by ai4good".
- `supabase/functions/_shared/org-vetting.ts`: the publishing refusal reads "publishing needs an organisation vetted by ai4good — this organisation is not vetted by ai4good".
- Internal values stay: the screen model's `Vetting` value `"founder-vetted"` (`src/components/org-home/model.ts`, the sample shell's fixture port) is a state key, never shown; the database keeps its `vetted` boolean and `org_vetting` table. No migration holds the label, so no migration is added.

## Note for screen wiring

The backend does not limit the logo's size. `set-organization-profile` stores the logo as unconstrained text (`supabase/migrations/20260915120000_organization_profile.sql`), and no request-body limit applies to it. The screen now always sends a logo of at most 512 px on its longest side, so it is under 2 MB. If screen wiring moves the logo to Storage, set the bucket's `file_size_limit` to 2 MB or more, and the shrunk image fits.
