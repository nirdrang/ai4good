# Resume: item 870 (links in emails)

- Design: the delivery pass (`notification-pass`) reads the setting `APP_PUBLIC_URL` and adds one line and a link to the
  email only. The stored body, which the in-app row shares, does not change. One table maps an event and its payload to a
  page and a line. `match_volunteer` adds `matchId` to its payload, and `answer_volunteer_match` adds `organizationId`
  and `projectId`; `claim_notification_deliveries` also returns the event and the payload.
- Pages: invitation -> `/invitations/<match>`. Accepted -> `/sign-in?return=/projects/<org>/<project>`, because a signed-out
  reader sees only the public project page there. Accepted with a changed brief -> `/discovery/<org>/<project>`.
  Declined and vetting -> `/home` (Your projects). The admin's decline email gets no link: there is no page for it.
- A missing or invalid setting, or an old queued row without ids: the email goes out as today, with no link.
- Deploy: `preview.yml` sends `APP_PUBLIC_URL` from a repository variable. Add a line to docs/pilot-runbook.md.
- Red test committed: AT-016.13 at integration, "the vetting email has no link" (12 of 13 green, 2026-12-31).
- Vote on the words settled 8 of 8 for the lines that name the task: /mnt/project-files/ux-quorum/870/result.md.
- Built. Integration on 2026-12-31: req-016 13 of 13 green (18:20Z), req-007 34 green and 19 red as declared (18:26Z).
- Browser check on the running app: the invitation, accepted, changed-brief and declined links each open the right page,
  signed out and signed in. Script and pictures: /tmp/lead/870/drive.ts and shots/. A project that was never posted has no page.
- Codex review: two findings, one cause, fixed: a malformed host name passed the address check. Gemini: dropout, no allowance.
- Next: Claude review and comment audit (host lanes), pull request, green CI, hold check, merge, `/controller done 870`.
