# Brief for item 860 (gaps when a session ends)

Chain: item 212 (sign-in and organisation membership) > item 860 (gaps when a session ends)
Branch: claude/project-thread-vahskw (this thread's only pushable branch; the board's own name is item-860-close-three-gaps-left-when-a)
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

> The change that keeps unsaved edits when a session ends left three gaps. An NGO or a volunteer can meet each of them on the way through the pilot.
>
> **What the screens do today:**
>
> - If the session ends while an NGO edits the card of a posted project, the unsaved changes are lost after signing in again. The last half second of typing in a new project draft is lost in the same way.
> - A volunteer who opens the organisation home sees only a load error. An organisation account on a volunteer page already learns who the page is for and gets a way to its own home.
> - A volunteer who saves the profile after the session ended gets the older message to sign in again, and has to find the way alone. An NGO in the same case goes to sign-in and finds the edits again.
>
> **Done when:**
>
> - A person who signs in again after the session ended finds the changes to a posted project card, and all text of a new project draft, still there. Another account on the same browser never sees them.
> - A volunteer on the organisation home learns that the page is for organisations, and has a way to the volunteer home.
> - A volunteer whose profile save meets an ended session goes to sign-in, comes back to the profile and finds the edits there.
> - A browser test covers each of the three.
> - The restore of kept text is also checked on a production build, because the development server hid a fault there in the change before this one.
> - A persona vote settles any new wording.
>
> **Checked on:** reported by the closing notes of the earlier change, merged as `80555f5a`. Reproduce each gap before fixing it.

Acceptance tests: none names these three cases yet. This item adds them to REQ-001 as new ids, in
tests/at/suites/req-001/. AT-001.51, AT-001.53, AT-001.54 and AT-001.55 cover the neighbouring
behaviour and stay green.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no other item id in
the pull request. Put `Closes #860` alone on its line in the body. Put no closing word next to an
issue number in a commit message. Follow `/ux-decision` for any new wording.

## Closing
Merge without asking when CI is green on the exact head, the reviews are finished with every
finding settled, and no question or usability hint to the founder is open. Gemini has no allowance
until 2 January, so its review is a recorded dropout. Read the thread for a hold before the merge
and before each board change. Then `/controller done 860`. Delete no branch and no worktree.

## The evidence bar
- `bun run at:verify 001 --tier loop --expect` and `--tier integration --expect` pass on the final
  head, with exit code, counts and time in the pull request. The same for every other requirement
  whose screens change.
- The restore of kept text is checked on a production build.
- CI is green on the final head.
- Discovered work goes in "Not done here" in the pull request body.
