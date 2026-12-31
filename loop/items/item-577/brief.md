# Brief for item 577 (signed-out visitors)

Chain: item 212 (sign-in and organisation membership) > item 577 (signed-out visitors)
Branch: claude/project-thread-2ol51a (this thread's only pushable branch; the board's own name is item-577-signed-out-visitors-reach-only-public)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-001:

> #### REQ-001: User Authentication & Org Membership
> 
> Two-layer authorization: a global account type (NGO / volunteer / platform admin) plus a per-NGO role (admin / member, NGO accounts only); "NGO admin" means the admin role in that NGO. NGO users may belong to multiple NGOs; volunteers are individual accounts.
> 
> - Sign-in by email/password, GitHub, or Google. A GitHub link is mandatory at volunteer signup; linking runs volunteer GitHub onboarding (REQ-007). Once volunteer signup is complete, that GitHub link is permanent: the volunteer cannot unlink the GitHub identity.
> - **Single-seat NGO in v1:** one NGO is one account performing every NGO-side action — funding, acknowledgments, scope edits, volunteer offboarding — without precluding later multi-member support (→ RM-12). Guards: every acknowledgment captures the acting person's name, title, and authority attestation (to bind the NGO, fund non-refundable credit, accept no-SLA); an org email is preferred and shared credentials are prohibited (acknowledgments are per named human); an audited platform-admin contact-transfer/recovery path moves ownership to a new account, deactivates the old one, and preserves history; one non-login escalation contact is captured at concierge onboarding.
> - **Single-dev projects in v1:** one volunteer per project; no collaborator seats or co-volunteers (→ RM-13). (OD-1's "peer volunteer" is a bench reviewer, not a second project member.)
> - NGO data is visible only to its own account and the assigned volunteer, plus the platform admin (whose role spans all accounts for operations and support).
> - Password reset, email verification, and session management.
> - Sign-up starts with the account type, NGO or volunteer; platform admin is never offered. Passwords have at least 8 characters. An email sign-up confirms its email before it can sign in. Sign-up is complete only after its finish step: for an NGO, the organisation name, the signer's name, title and authority, and the ToS + Platform-Promise acceptance; for a volunteer, the GitHub link and the ToS + Platform-Promise acceptance. A sign-in to an account that has not finished returns to that step. A password-reset request gives the same answer whether or not the email has an account (screen design 2026-11-27).
> - Lifecycle state (active/deactivated) gates every write (REQ-007 AUP) (→ RM-14).
> 
> Dependencies: none.
> 
> ---

Item text:

> AT-001.24 is red on both tiers. The screens now exist, but the browser part of the test was never written. The integration body checks the data access and the public project page, and then stops as pending.
> 
> **What the screens do today:** the planning chat and the PRD workspace go to the sign-in screen by themselves. The organisation home and the volunteer home show a "signed out" page with a Sign in button. The requirement says that every signed-in screen redirects to sign-in.
> 
> **Done when:**
> 
> - A browser test opens every route while signed out. The public pages (the public list and the public project page) show. Every signed-in screen leads to sign-in and shows no private content.
> - The two home pages redirect as the requirement says, or the requirement is changed to allow the "signed out" page.
> - AT-001.24 is green, and its pending entry is gone from `tests/at/expected/req-001.json`.
> 
> **Checked on:** main at `7e42adee`
> 

Acceptance tests: AT-001.24 in tests/at/suites/req-001/, both tiers.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no other item id in
the pull request. Put `Closes #577` alone on its line in the body. Put no closing word next to an
issue number in a commit message.

## Closing
Merge without asking when CI is green on the exact head, the reviews are finished with every
finding settled, and no question or usability hint to the founder is open. Read the thread for a
hold before the merge and before each board change. Then `/controller done 577`. Delete no branch
and no worktree. Leave the item's parent to the board thread.

## The evidence bar
- `bun run at:verify 001 --tier loop --expect` and `--tier integration --expect` pass on the final
  head, with exit code, counts and time in the pull request.
- CI is green on the final head.
- Discovered work goes in "Not done here" in the pull request body.
