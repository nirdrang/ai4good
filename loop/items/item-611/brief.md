# Brief for item 611 (PRD chats spend project credit)

Chain: item 227 (shared PRD workspace requirement) > item 611 (PRD chats spend project credit)
Branch: claude/project-thread-olatqn (reused project thread; the board's `branch:` line is item-611-prd-chats-spend-the-project-s, not used here)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, two passages, verbatim:

> Authoring and scoring consume project USD and record requirement attribution (REQ-006/034, RM-66).

> **Effort and spending:** the composer has no effort selector; each request uses a fixed service setting, which is not decided yet. Each PRD chat turn runs in an edge function, which calls the model with the PRD tools, runs each tool the model asks for, and streams the reply; the model and its provider are a setting. Hold the reservation for the whole turn. Price each model request's reported tokens with versioned rates for the model that served it and settle it once per model request. A turn stops calling the model once its settled spend reaches the reservation. Retain the ledger's platform fee separately and preserve fractional cents. Missing usage remains Pending with its reservation; it is not zero. A turn the provider rejects before any model request releases its reservation. The chat shows no per-reply receipt; provider cost, platform fee, and total stay in the ledger. The USD gauge writes this phase's available and pending funds as text. The bar shows settled spend, with pending spend as a hatched part of it. The color band uses settled spend only, unrounded: green below 80%, yellow from 80% through 95%, red above 95%. Color does not replace funding checks. There are no PRD free-turn credits. Automatic scoring and the planning package use explicit service effort settings.

Item text (issue 611, verbatim):

> PRD chats (main, section and side chats, the completion check) read their own balance: `prd_funds` sums `prd_fund_credits` minus PRD ledger spend. Only tests call `prd_fund_credit`, so on a real project the PRD chat has no money and refuses every reply. A platform admin could fill it by hand, but then the NGO's project credit does not go down.
>
> Change: a PRD chat turn holds, settles and is refused against the same project credit that paid planning-chat replies use (`project_fuel_available_micros`, the `fuel_ledger_entries` ledger). Each settled PRD turn lowers the project credit by its cost, and a project with too little credit refuses the next PRD reply. `prd_fund_credits` stops being a source of money.
>
> Done when: an integration-tier test shows a PRD reply on a project with allocated credit settles, and the project credit falls by the reply's cost; a project with no credit refuses the PRD reply.
>
> Open money question for Nir before the build: the PRD path also books a platform fee (a placeholder rate of 10%) on each model request. Paid planning-chat replies charge no fee. Whether that fee comes off the NGO's project credit is his decision.

Acceptance tests: tests/at/suites/req-036/workspace.test.ts (AT-036.05 settlement once per model request, AT-036.07 funded attempts and refusal when short); the PRD money selftest tests/at/harness/prd-money.selftest.ts; the project credit tests in the req-007 suite that read `project_fuel_available_micros`.

## Constraints from the coordinator (relayed, not founder words)
- The platform fee question is open with Nir. Keep the fee rate in one setting (today `prd_money_config` key `fee-basis-points`), so either answer is a one-line change. The recommendation sent to Nir: charge only the provider cost to project credit until Nir sets a rate.
- Do not merge until Nir has answered the fee question.
- PR 609 (connect the NGO credit screen to real credit) is open on the same credit code. Rebase on main after it merges.
- Gemini allowance is nearly used up until 2 January 21:55 Israel time: one Gemini run at most, on the final version; if it is unavailable, record that and go on.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message. Each message is one step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is, which files use something, what a value is. Write it as facts to locate, and ask for `file:line` references with the key lines verbatim. Read the exact lines yourself before you edit them.
In the design arena, give every runner a distinct structural direction.
In the pull request title and body, name no item id except this branch's own. Put the line `Closes #611` in the body, alone on its line. Put no closing word next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the reviews are finished and every finding is fixed or answered, no question to the founder is open (the fee question is one), and no usability hint to the founder is unanswered. Then merge without asking.
2. `gh pr merge <n> --squash`. The merge closes the item through the `Closes` line. Delete no branch and no worktree.
3. Invoke `/controller done 611`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background shell commands. Name each check, its exit code, its counts and its timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`; every integration run resets it. A new edge function needs `bunx supabase functions serve --env-file supabase/functions/.env`.
- Run the acceptance suite yourself: `bun run at:verify <req> --tier integration --expect` as background shell commands that write to a file. Read back only the exit code and the green and red counts.
- The verify skill for this project is `verify-ai4good`.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`.
