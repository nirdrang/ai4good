# Brief for item 851 (email when a volunteer accepts)

Chain: item 213 (notifications requirement) > item 255 (delivery rules) > item 851 (email when a volunteer accepts)
Branch: claude/project-thread-nrigli (project thread branch; the board's own name is item-851-the-ngo-gets-no-email-when)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-016, the matching line, verbatim:

> - Matching: candidacy marked → admin only (match log, never the NGO); match created → volunteer (email + in-app, consent CTA); consented → NGO (email + in-app, fund-to-kick-off); declined/expired → admin (match log); unmatched open-project aging → platform admin only (Goal 5).

Item text, verbatim:

> The project page and the card on Your projects tell the NGO "We email you when a volunteer accepts." No such email goes out.
> 
> **Cause (read on main at 9d788824):** the event `match.consented` is in the notification taxonomy with the NGO as its receiver, by email and in the app, and `supabase/functions/_shared/notification-copy.ts` has its text. Nothing queues the event when a volunteer accepts an invitation. The email to the volunteer about a match does work: `match_volunteer` queues it in the match's own transaction.
> 
> **The text needs a change too.** It asks the NGO to fund the kickoff. In the pilot ai4good pays for the AI work, so the email must not ask for money. A persona vote chooses the new words. They must agree with what the card and the project page say after a volunteer accepts.
> 
> **Done when:** when a volunteer accepts, the NGO's admin gets one email and one in-app row, queued in the same transaction as the answer. A repeated answer sends nothing more, and a decline sends the NGO nothing. The text names the volunteer's acceptance and the NGO's real next step, and asks for no payment. An integration test finds the email in the local mail catcher.
> 
> 

Acceptance tests: no id names this step alone. The ids of the behaviours it joins carry it:
AT-007.12 and AT-007.16 (tests/at/suites/req-007/b-consent.test.ts, the accept and the decline), AT-016.13
(tests/at/suites/req-016/e-running-delivery.test.ts, the running app delivers a queued email) and AT-016.03
(the wording rule of the taxonomy).

## Facts found at pickup, on main at fdd6aff4
- `answer_volunteer_match` (newest: 20261218120000) returns early with `changed: false` on a repeated answer.
- An organisation has one seat, and its holder is the NGO's admin (`org_memberships`).
- The project page names the volunteer with `person_display_name`, after the accept usually the GitHub name.
- A volunteer can accept while the newest brief revision is not confirmed. The NGO's next step is then to
  finish the planning chat again, not to wait.
- No email goes out when the volunteer asks the NGO a question. The question waits on the project page.
- No setting holds the site's public address, so the email carries no link.
- The requirement and AT-016.03 still name the fund-to-kick-off wording, and so does the taxonomy's payload key.

## Assumptions
- The requirement line changes with the text. The founder's decision of 2026-12-31, relayed by the coordinator, is
  that the platform pays for the AI work in the pilot. The persona vote stands in for a ruling on the words.
- The email agrees with the settled card words in `/mnt/project-files/ux-quorum/815/result.md`.

## The ask
Run this item in poteto-mode, bug fix playbook, and open one pull request from this branch.

## Closing
Merge under the standing rule in CLAUDE.md section 5, then `/controller done 851`. Delete no branch and no worktree.

## The evidence bar
- `bun run at:verify req-007 --tier integration --expect` and the same for req-016 pass on the final head.
- The email of a real accept reaches the local mail catcher, sent by the running app's own pass.
- CI is green on the final head. Discovered work goes in "Not done here".
