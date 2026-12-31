# Brief for item 655 (price for very long requests)

Chain: item 655 (price for very long requests), standalone: the board gives it no parent
Branch: claude/project-thread-mx86ws (project thread branch; the pull request closes the item with one `Closes #655` line)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, verbatim:

> **Effort and spending:** the composer has no effort selector; each request uses a fixed service setting, which is not decided yet. Each PRD chat turn runs in an edge function, which calls the model with the PRD tools, runs each tool the model asks for, and streams the reply; the model and its provider are a setting. Hold the reservation for the whole turn. Price each model request's reported tokens with versioned rates for the model that served it and settle it once per model request. A turn stops calling the model once its settled spend reaches the reservation. Retain the ledger's platform fee separately and preserve fractional cents. Missing usage remains Pending with its reservation; it is not zero. A turn the provider rejects before any model request releases its reservation. The chat shows no per-reply receipt; provider cost, platform fee, and total stay in the ledger. The USD gauge writes this phase's available and pending funds as text. The bar shows settled spend, with pending spend as a hatched part of it. The color band uses settled spend only, unrounded: green below 80%, yellow from 80% through 95%, red above 95%. Color does not replace funding checks. There are no PRD free-turn credits. Automatic scoring and the planning package use explicit service effort settings.

Item text, verbatim:

> The stored `gpt-6-luna` price for very long requests is higher than what OpenAI charges, and it starts too early. It decides what the NGO's project credit pays.
> 
> | | Stored today | OpenAI's price page, 2026-12-31 |
> |---|---|---|
> | The higher price starts above | 100,000 input tokens | 272,000 input tokens, cached input included |
> | Input, per million tokens | $0.50 | $0.20 |
> | Output | $2.50 | $0.75 |
> | Cached input | $0.05 | $0.02 |
> | Cache write | $0.625 | $0.25 (30 minutes) |
> 
> The normal prices match. A request between 100,000 and 272,000 input tokens is charged five times its cost today.
> 
> Where: the rate table and the 100,000 limit in `supabase/migrations/20261024180000_prd_money.sql`.
> 
> Done when: a request below, at and above 272,000 input tokens is charged OpenAI's price for it, shown by a test, and charges that are already recorded do not change.
> 
> **Source:** https://developers.openai.com/api/docs/pricing and the trial's findings, `loop/items/item-552/README.md`
> 
>

Found while writing this brief: the 100,000 limit stands in two functions, not one. `prd_settle_event` prices PRD
replies, and `discovery_reply_cost_micros` (migration 20261226200000) prices paid planning-chat replies.

Acceptance tests: AT-036.05 and AT-007.46 name the rule (each model request is priced with versioned rates) and do not
change. The proof is in tests/at/harness/prd-money.selftest.ts and AT-007.46.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
Another branch edits tests/at/suites/req-036/_charge.ts and _record.ts: keep the changes there small.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini lanes run in the
review thread, through the host.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 655`.

## The evidence bar
- A request below, at and above 272,000 input tokens is charged OpenAI's price in both functions, by a test that fails
  before the fix. A turn reserved on the old price version still settles on it, and recorded charges stay as they are.
- `bun run at:verify req-007 --tier integration --expect` and req-036 at the integration tier match their manifests.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
