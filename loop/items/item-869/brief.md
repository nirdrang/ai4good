# Brief for item 869 (volunteer accepts a declined request)

Chain: item 223 (volunteer matching requirement) > item 869 (volunteer accepts a declined request)
Branch: claude/project-thread-nrigli (project thread branch; the board's own name is item-869-a-volunteer-can-accept-a-project)
PRD slice: loop/out/pure-s4-req-007-012.md, REQ-007, the consent line, verbatim:

> - **Admin enforce-match (from the candidate pool):** binding; no NGO approve/decline. Two consent gates: (a) the volunteer reads the invitation, which shows the project's confirmed brief without Tier-2 data, and explicitly confirms, which fires the first-project disclaimer if unsigned — no repo/key/Linear access, reference files, coordinator identity, project messages or Tier-2 introduction before that disclaimer; the invitation has an answer-by date seven days after it is sent and expires at 23:59 on that date in the volunteer's own time zone, after which the concierge may match the project with another volunteer, and the expiry is logged; a decline records one of a fixed set of reasons and an optional note of at most 300 characters (required when the reason is "something else"), seen only by the admin and never by the NGO; (b) the NGO acknowledges the match (credit ≠ deliverable, no SLA, names the volunteer) and the project holds at least the minimum credit before the invitation is sent (fund-before-invite). The volunteer's consent fires kickoff with no further step, and credit spending starts then; no consented match waits for funding.

loop/out/pure-s3-req-001-006.md, the decline line, verbatim:

> - **Decline-then-review — every fit decline is read by a person.** The fit decline is the only consequential AI judgment in v1 that reaches a decision on its own, and it is the one an unhappy party never contests, because a declined NGO simply leaves; a miscalibrated decline evaluator would therefore be invisible by construction. So the decline is delivered and reviewed, in that order. **To the NGO:** the decline arrives immediately — kind, plainly reasoned, final in the moment, no waiting state and no service-level promise — and its copy says outright that a person reads every decline and will reach out if it was wrong. **On the project:** a durable decline record — cause, date, and the reshaping suggestion — so the declined project stays visible in the NGO's project list instead of existing only as a chat message. **To the platform:** the decline opens a platform-admin ops item carrying the project, the decline cause, and the full Discovery conversation, with an admin notification (REQ-016). The item stays open until the founder disposes it **upheld** or **overturned**; an overturn reopens Discovery and notifies the NGO. Dispositions are recorded and are the decline evaluator's calibration dataset, exactly as the background-review records are the publication screener's (REQ-023). No decline is auto-approved and none is unauditable.

Item text, verbatim:

> A volunteer can still accept an invitation after the planning chat has declined the NGO's request. The project then has a volunteer, but its planning chat is closed as declined and its brief can't be confirmed again.
> 
> **How it happens:** the NGO confirms its brief, and ai4good invites a volunteer. While the invitation is open, the NGO changes the brief, and the planning chat then declines the changed request. The volunteer accepts, and the app assigns them.
> 
> **Evidence (read on main at e44e7f47):** `answer_volunteer_match` in `supabase/migrations/20261231190000_match_consented_notification.sql` reads `discovery_declines` only to choose the text of the NGO's email. It doesn't refuse the accept. A review ran this sequence against the local stack and the accept went through. In that run the declining reply was written straight to the database, because a real one needs the AI model.
> 
> **Choose first:** what the volunteer sees when the invitation can no longer be accepted. New or changed words go through /ux-decision. The volunteer must not be told that ai4good declined the NGO's request, unless the requirements allow it.
> 
> **Done when:** an accept is refused while the project's request is declined, nobody is assigned, and the NGO gets no "accepted" message. The volunteer sees a clear message and not an error. The volunteer can still say no. An integration test covers the refused accept.
> 
> **Not here:** a decline that comes after the volunteer accepted. Item 864 (card and page wrong after a match) covers what the NGO then sees.

Acceptance tests: no id names this refusal yet. It joins AT-007.12, AT-007.16 and AT-007.56
(tests/at/suites/req-007/b-consent.test.ts) and AT-007.33 to AT-007.43
(tests/at/suites/req-007/h-invitation-screen.test.ts). The item adds one new id under REQ-007.

## Facts found at pickup, on main at 05a9371f
- `answer_volunteer_match` (newest: 20261231190000) locks the project row, then the account, then the match.
- The invitation port reads the invitation again after a 409. If the match is still `invited`, the screen says that the
  answer failed. A refusal alone would therefore look like an error.
- The volunteer home page shows the same invitation as "waiting for your answer", with an answer-by date.
- The requirement lets an overturn reopen a declined planning chat. No code does that yet. The refusal must follow the
  decline record and must not end the match for good.
- The public project page of a declined request already says "This project is not going ahead." to every reader, and it
  does not say that ai4good declined it (persona vote on item 745, 2026-12-31).

## Assumptions
- The match stays `invited` in the database. It still expires on its date, and the volunteer can still decline.
- The volunteer sees the news when the invitation opens, and after a refused accept. The choice of what the page keeps
  and all new words go through `/ux-decision`.

## The ask
Run this item in poteto-mode, bug fix playbook, and open one pull request from this branch.

## Closing
Merge under the standing rule in CLAUDE.md section 5, then `/controller done 869`. Delete no branch and no worktree.

## The evidence bar
- `bun run at:verify req-007 --tier integration --expect` passes on the final head, in at most four starts.
- CI is green on the final head. Discovered work goes in "Not done here".
