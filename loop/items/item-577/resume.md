# Resume note: item 577 (signed-out visitors)

State: the fix and the test are final. Claude and Codex reviews are settled. Left: one Gemini
review, CI, merge, `/controller done 577`.

- A signed-out visitor who opens /home, /volunteer or /invitations/<id> goes to sign-in, with a
  return address (/home alone has none, because sign-in opens it by default). The screens do it
  when their first load says signed out, behind their `live` check. It was in the ports at first;
  both reviewers proved that a late 401 then overrode browser Back.
- After Sign out the "You are signed out" page stays: AT-002.39 and AT-014.16 require it.
- AT-001.24 lives in h-sign-in-return.test.ts. It fails when a private page shows any heading
  before the redirect, when a return address is wrong, and when a new route is not classified.
- Accepted, not changed: the volunteer home's own older history entries each lead to sign-in on
  Back. They are private pages. Main needs the same number of Back presses.
- Runs on 2026-12-31, all matching their declarations: 001, 002, 007 and 014 at both tiers. The
  001 integration run takes about 5 minutes. If every sign-up answers 502, restart the kong container.
