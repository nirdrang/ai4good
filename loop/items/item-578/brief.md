# Brief for item 578 (sign-in rate limit test)

Chain: item 212 (sign-in and organisation membership) > item 578 (sign-in rate limit test)
Branch: claude/project-thread-2ol51a (this thread's only pushable branch; the board's own name is item-578-sign-in-rate-limit-needs-its)
PRD slice: loop/out/pure-s7-nfr-tech-roadmap-scope.md, Security:

> - Authentication and sessions are managed, with automatic refresh, and access ends on expiry or revocation. Tenant isolation covers NGO records, projects, credit transactions, task comments, and project files; project-file access is time-bounded and granted only after a current-membership check. Rate limits apply to the auth, Discovery, and match-consent flows. Every inbound webhook is signature-verified.

Item text:

> The requirement's sign-in rate limit needs its test on the running stack.
>
> **Done when:** AT-001.34 is green on the running stack, and its pending entry is gone from `tests/at/expected/req-001.json`.
>
> **Checked on:** main at `7e42adee`

Acceptance tests: AT-001.34 in tests/at/suites/req-001/f-lifecycle-and-audit.test.ts, integration tier.

> - **AT-001.34 (P0)** — Given the auth flow, When sign-in attempts exceed the configured rate limit, Then further attempts are rejected/throttled while legitimate use within the limit still works [NFR Security rate limits]. [cx: added]

## Measured before the start (2026-12-31, CLI stack, gotrue v2.193.0)
- 200 wrong-password sign-ins from one address, with X-Forwarded-For, got 200 answers of 400. The
  local stack does not throttle.
- The Auth service throttles only when GOTRUE_RATE_LIMIT_HEADER names the header that carries the
  caller's address. The CLI never sets it, and config.toml has no key for it.
- The same image with the same settings plus that one value answers 30 sign-ins, then 429
  `over_request_rate_limit`. Another address is not affected.
- `token_refresh` sets the speed for password sign-in: at 150, 5 sign-ins came back after 10
  seconds; at 600, all 20; at 10, none. `sign_in_sign_ups` (seen as GOTRUE_RATE_LIMIT_OTP) made no
  difference. The burst of 30 is fixed in the vendor's code.

## Reading of the item
"Running stack" is the integration tier. The loop tier has no Auth service, so its entry stays
pending, as for the other tests that only the integration tier can prove.

## The ask
Run this item in poteto-mode and open one pull request from this branch. Name no other item id in
the pull request. Put `Closes #578` alone on its line in the body. Put no closing word next to an
issue number in a commit message.

## Closing
Merge without asking when CI is green on the exact head, the reviews are finished with every
finding settled, and no question or usability hint to the founder is open. Read the thread for a
hold before the merge and before each board change. Then `/controller done 578`. Delete no branch
and no worktree. Leave the item's parent to the board thread.

## The evidence bar
- `bun run at:verify 001 --tier loop --expect` and `--tier integration --expect` pass on the final
  head, with exit code, counts and time in the pull request.
- CI is green on the final head.
- Discovered work goes in "Not done here" in the pull request body.
