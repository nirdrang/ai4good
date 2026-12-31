# Resume note: item 577 (signed-out visitors)

State: the test and the fix are committed. Reviews are running.

- A signed-out visitor who opens /home, /volunteer or /invitations/<id> goes to sign-in, with a
  return address (/home alone has none, because sign-in opens it by default). The real ports'
  `load` does it. The sign-in entry replaces the page in history, so Back leaves.
- After Sign out the "You are signed out" page stays: AT-002.39 and AT-014.16 require it.
- AT-001.24 moved to h-sign-in-return.test.ts and is green at both tiers.
- Runs on 2026-12-31: 001 loop and integration, 002, 007 and 014 integration all match their
  declarations. A 502 on every sign-up after a reset is the local gateway: restart the kong container.

Next: settle the Claude and Codex reviews, one Gemini run on the final head, deslop, pull request, CI, merge, `/controller done 577`.
