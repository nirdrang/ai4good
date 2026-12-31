# Resume note: item 578 (sign-in rate limit test)

State: brief done, item In Progress, design chosen, one writer lane asked for.

- Design: one suite module, `_rate-limited-auth.ts`, starts the stack's own Auth image with the running
  container's settings plus GOTRUE_RATE_LIMIT_HEADER, for this test only. Rejected: a new member on the
  accounts test contract, because the fixture would have to fake it; and a header on the main stack,
  because the CLI has no key for it.
- The loop entry stays pending. The loop tier has no Auth service.
- Left: review the writer's diff, both req-001 runs, deslop, no-comments, interrogate (Codex and Gemini
  through the reviews thread, Claude through the host), pull request, CI, merge, `/controller done 578`.
