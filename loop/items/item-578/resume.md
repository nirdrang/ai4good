# Resume note: item 578 (sign-in rate limit test)

State: test written and proven; reviews running (comment audit, Claude, Codex).

- Design: one suite module, `_rate-limited-auth.ts`, starts the stack's own Auth image with the running
  container's settings plus GOTRUE_RATE_LIMIT_HEADER, for this test only. Rejected: a new member on the
  accounts test contract, because the fixture would have to fake it; and a header on the main stack,
  because the CLI has no key for it.
- The loop entry stays pending. The loop tier has no Auth service.
- Left: review the writer's diff, both req-001 runs, deslop, no-comments, interrogate (Codex and Gemini
  through the reviews thread, Claude through the host), pull request, CI, merge, `/controller done 578`.
- Runs on 2026-12-31 at e40b6ca2: 001 integration 34 green and 14 red as declared (08:35 UTC), loop 42 and 6 as declared
  (08:36 UTC), typecheck and at:check clean. The test alone passed 3 of 3. With the header removed it
  failed ("151 sign-ins from one address were all let through").
- Gemini gets one run, on the final version, through the reviews thread.
