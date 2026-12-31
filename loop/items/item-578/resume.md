# Resume note: item 578 (sign-in rate limit test)

State: first reviews settled, pull request open. Left: Codex check of the final version, CI, merge, `/controller done 578`.

- Design: one suite module, `_rate-limited-auth.ts`, starts the stack's own Auth image with the running
  container's settings plus GOTRUE_RATE_LIMIT_HEADER, for this test only. Rejected: a new member on the
  accounts test contract, because the fixture would have to fake it; and a header on the main stack,
  because the CLI has no key for it.
- The loop entry stays pending. The loop tier has no Auth service.
- Runs on 2026-12-31 at e40b6ca2: 001 integration 34 green and 14 red as declared (08:35 UTC), loop 42 and 6 as declared
  (08:36 UTC), typecheck and at:check clean. The test alone passed 3 of 3. With the header removed it
  failed ("151 sign-ins from one address were all let through").
- Comment audit: nothing to remove. Claude and Codex findings, accepted and changed in ef4cddee: a limit
  that refills too fast passed, a token could show in a failure diff, a killed run left the container,
  and a failed removal went unnoticed. The attempts now go out together, so slow requests matter less.
- Deliberate breaks that now fail the test: no address header, one limit for everybody, a refill rate of
  600, 300 or 1 in place of 150, and a failed container removal. After a kill the container ends itself.
- Runs at f01b320a (main merged): 001 integration 34 green and 14 red as declared (11:58 UTC), loop 42
  and 6 (11:51 UTC), typecheck and at:check clean.
- Gemini is a dropout: 2% of its allowance is left until 2 January 21:55 Israel time.
- If volunteer sign-ups are refused in a run, the functions container was started from another worktree
  without supabase/functions/.env. Run db:stop and db:start in this checkout.
