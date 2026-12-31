# Brief for item 870 (links in emails)

Chain: item 213 (notifications requirement) > item 255 (delivery rules) > item 870 (links in emails)
Branch: claude/project-thread-vahskw (project thread branch; the board's own name is item-870-emails-have-no-link-to-the)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-016, the lines of the emails that go out today, verbatim:

> - Project decisions: published and live / returned-to-scoped by the background review (with reason) / terminally declined → NGO (email + in-app). A kept project sends no notice. Vetting outcome (vetted/unvetted) → NGO.
> - Discovery fit decline (REQ-004, decline-then-review) — two rows from one decline, split by audience: decline delivered → NGO (email + in-app), carrying the cause, the reshaping suggestion, and the sentence that a person reviews every decline; decline review → platform admin (email + in-app) **+ exactly one ops item** carrying the project, the cause, and the full Discovery conversation. Disposition: upheld → no NGO notification (the decline already stands); overturned → NGO (email + in-app, Discovery reopened). The NGO never sees the review row, the ops item, or the admin's deliberation.
> - Matching: candidacy marked → admin only (match log, never the NGO); match created → volunteer (email + in-app, consent CTA); consented → NGO (email + in-app; names the volunteer and the project, gives the NGO's next step, asks for no payment); declined/expired → admin (match log); unmatched open-project aging → platform admin only (Goal 5).

Item text, verbatim:

> The emails that the app sends tell people to do something in ai4good, but they have no link to the page. The reader must find the site and the project on their own.
>
> **Cause (read on main at e44e7f47):** no setting holds the public address of the app, and `supabase/functions/_shared/notification-copy.ts` writes no link.
>
> **What to build:** one setting for the app's public address, and a link in each email to the page where the reader acts, such as the project page or the invitation. The deploy must send the setting to the hosted site.
>
> **Choose first:** which page each email links to, and the words of the link. New or changed words go through /ux-decision.
>
> **Done when:**
>
> - Each email that is about a project or an invitation has a link that opens the right page for its reader, also when the reader must sign in first.
> - When the setting is missing or is not a valid address, the email still goes out without a link, and its text still makes sense.
> - An integration test finds the link in the local mail catcher, and a test covers the missing setting.

Coordinator's message, 2026-12-31: "A missing or invalid public address must not break an email. New wording goes through /ux-decision."

Acceptance tests: AT-016.13 (tests/at/suites/req-016/e-running-delivery.test.ts, the running app delivers a queued email).
No id names the link, so the pull request adds what is missing.

## Facts found at pickup, on main at 05a9371f
- Four events send an email to an NGO or a volunteer today: `match.created`, `match.consented`, `discovery.fit_declined`
  and `vetting.outcome`. `discovery.fit_decline_review` goes to the platform admin, who has no page for it.
- Email and in-app rows share one body, so the link belongs to the send, not to the stored body.
- No stored notification names its project, organisation or match.
- `/invitations/<match>`, `/discovery/<org>/<project>` and `/home` send a signed-out reader to sign-in and back.
  `/projects/<org>/<project>` shows a signed-out reader the public page with a sign-in button.
- After a decline, the project page tells the NGO to open Your projects for the reason.
- `.github/workflows/preview.yml` sends the function secrets to the hosted site.

## The ask
Run this item in poteto-mode, bug fix playbook, and open one pull request from this branch.
The words of the links, and any page choice where two fit, go through /ux-decision.

## Closing
Merge under the standing rule in CLAUDE.md section 5, then `/controller done 870`. Delete no branch and no worktree.

## The evidence bar
- `bun run at:verify req-016 --tier integration --expect` and the same for req-007 pass on the final head.
- The link of a real email is read from the local mail catcher, and a test covers a missing and an invalid setting.
- CI is green on the final head. Discovered work goes in "Not done here".
