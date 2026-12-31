# Brief for item 789 (ended session on open pages)

Chain: item 212 (sign-in and organisation membership) > item 789 (ended session on open pages)
Branch: claude/project-thread-vahskw (this thread's only pushable branch; the board's own name is item-789-open-pages-handle-an-ended-session)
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

> Reviews of the change that sends signed-out visitors to sign-in found three older problems. They were on main before that change.
>
> **What the screens do today:**
>
> - If the session ends while an organisation admin edits the profile, Save sends the admin to sign-in and drops the edits. The note on a declined invitation is lost in the same way.
> - After a person signs out in one browser tab, another open tab keeps the signed-in page on the screen until it reloads. The public project list keeps the old account header in the same way.
> - An organisation account that signs in from a volunteer link sees "Your work could not be loaded". The message does not say that the account is of the wrong type, and a reload does not help.
>
> **Done when:**
>
> - A person who signs in again after the session ended finds the profile edits or the decline note still there.
> - When a person signs out in one tab, every other open tab stops showing signed-in content without a reload.
> - An organisation account on a volunteer page learns that the page is for volunteers, and has a way to its own home.
> - A browser test covers each of the three.
>
> **Checked on:** main at `b6ed7d88`, by reading the review reports of that change. The review runs were on its branch.

Acceptance tests: none names these three cases yet. This item adds them to REQ-001 as new ids, in
tests/at/suites/req-001/. AT-001.24, AT-001.50, AT-001.51, AT-002.39 and AT-014.16 cover the
neighbouring behaviour and stay green.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no other item id in
the pull request. Put `Closes #789` alone on its line in the body. Put no closing word next to an
issue number in a commit message. Follow `/ux-decision` for a UX choice where two options both fit.

## Closing
Merge without asking when CI is green on the exact head, the reviews are finished with every
finding settled, and no question or usability hint to the founder is open. Gemini has no allowance
until 2 January, so its review is a recorded dropout. Read the thread for a hold before the merge
and before each board change. Then `/controller done 789`. Delete no branch and no worktree.

## The evidence bar
- `bun run at:verify 001 --tier loop --expect` and `--tier integration --expect` pass on the final
  head, with exit code, counts and time in the pull request. The same for 002, 007 and 014, whose
  screens change.
- CI is green on the final head.
- Discovered work goes in "Not done here" in the pull request body.
