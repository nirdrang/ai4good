# Brief for item 574 (match email)

Chain: item 213 (notifications requirement) > item 254 (notifications dev root) > item 255 (delivery rules) > item 574 (match email)
Branch: claude/project-thread-wn8efg (project thread branch; the board's own branch name is item-574-email-the-volunteer-when-they-are, and the pull request closes the item with one `Closes #574` line)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-016, the matching line and the delivery rules, verbatim:

> - Matching: candidacy marked → admin only (match log, never the NGO); match created → volunteer (email + in-app, consent CTA); consented → NGO (email + in-app, fund-to-kick-off); declined/expired → admin (match log); unmatched open-project aging → platform admin only (Goal 5).
> Delivery defaults: email for critical events (money, deadlines, blockers, completion, decisions); in-app only for low-tone. One notification per committed event (→ RM-45). **Critical-event reliability guard (money, access, completion):** the notification event is written atomically with its ledger/state transition; recipients resolve at event creation; and it is marked sent only on provider acceptance — an unconfirmed send retries and is never silently dropped. Escalation-tier events notify the NGO and platform admin.

Item text, verbatim:

> When the founder matches a volunteer to a project, the volunteer gets no email. The event `match.created` is registered for the volunteer by email and in the app, and its wording exists, but nothing queues it.
> 
> **Cause (read on main at cc6a523):** the newest `match_volunteer` (migration 20261226120000) only adds the match row.
> 
> **Done when:** a match queues `match.created` once for the matched volunteer, a repeated match call queues nothing more, and the running app delivers the email. Item 257 (send queued emails) built the sender, and it is done.
> 
> **Source:** `.taskmaster/docs/requirements/req-016.md`, the matching events.
> **Not in this item:** an email to the NGO about a PRD question. The requirement has no such event.
> 

Acceptance tests: no test id names this step, so the existing ids of the two behaviours it joins carry it:
AT-007.09 (tests/at/suites/req-007/a-admin-match.test.ts, the match itself) and AT-016.13
(tests/at/suites/req-016/e-running-delivery.test.ts, the running app delivers a queued email).
AT-016.03 keeps the wording rule: the match email carries the consent call to action.

## Read on main at 7e42adee, before the build
- `match_volunteer` (newest: 20261226120000) returns early with `changed: false` when the same volunteer already
  holds the open invitation. The new row is inserted only once, under a lock on the project.
- `match.created` is registered for the volunteer by email and in-app. Its copy ends with the payload's `consentCta`,
  and no approved text for that exists. The only instance is a test placeholder.
- The answer-by date is provisional when the row is inserted. The volunteer's first read sets it again in the browser's
  time zone (20261219200000, `set_answer_by_at_first_read`).
- No setting holds the site's public address, so the email cannot carry a link.

## Wording, settled
The coordinator chose the call to action on 2026-12-31 (the coordinator's choice, not the founder's; the founder can
still change it): "Read the brief. You accept or decline on the invitation page, which shows the date to answer by." The text
stays in one place. The email has no date: the answer-by date is set again in the browser's time zone when the
volunteer first opens the invitation, so an emailed date can be a day wrong. The email has no link, because no setting
holds the site's public address; the pull request lists both as not done and says that the founder can change the
wording.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini lanes run in the
review thread, through the host, with one Gemini run on the final version.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 574`.

## The evidence bar
- `bun run at:verify req-007 --tier integration --expect` and the same for req-016 pass on the final head. Name each
  check, its exit code, its counts and its timestamp.
- The email of a real match reaches the local mail catcher with no test code sending it.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Every integration run resets it. In the cloud, serve
  functions with `bunx supabase functions serve --env-file supabase/functions/.env`.
- Never commit supabase/functions/.env or supabase/functions/.ca-bundle.crt.
- Send no email to a real address. The local mail catcher is the only mail server.
