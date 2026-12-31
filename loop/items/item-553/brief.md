# Brief for item 553 (charge screen work to credit)

Chain: item 227 (shared PRD workspace requirement) > item 377 (UI Design backend and wiring) > item 379 (UI Design screen wiring) > item 553 (charge screen work to credit)
Branch: claude/project-thread-awd974 (reused project thread; the board's `branch:` line is item-553-charge-screen-work-to-the-project, not used here)
Stacked on: claude/project-thread-olatqn at d6232dda, item 611 (PRD chats spend project credit), not merged yet.
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, two passages, verbatim:

> Authoring and scoring consume project USD and record requirement attribution (REQ-006/034, RM-66).

> Hold the reservation for the whole turn. Price each model request's reported tokens with versioned rates for the model that served it and settle it once per model request. A turn stops calling the model once its settled spend reaches the reservation. Retain the ledger's platform fee separately and preserve fractional cents. Missing usage remains Pending with its reservation; it is not zero. A turn the provider rejects before any model request releases its reservation.

Plan: .taskmaster/docs/proposals/ui-design/README.md, unit 5.1 and the "Money" paragraph.

Item text (issue 553, verbatim):

> Screen turns, NGO chats, drafts and persona runs reserve and spend from the same project balance as the planning chat. Today the credit ledger accepts spending only from planning-chat turns.
>
> Done when: each kind of screen work lowers the balance once, reservations are held back from credit moves, and work stops when the credit runs out.
>
> **Blocked by:** item 552 (the spike)
> **Plan:** `.taskmaster/docs/proposals/ui-design/README.md`, unit 5.1

Acceptance tests: no registered acceptance id names screen work. AT-036.05 and AT-036.07 state the same money rules for PRD work and must stay green with their manifest. The proof for this item is a selftest under tests/at/harness/, beside prd-money.selftest.ts, against the one stack.

## Constraints from the coordinator (relayed, not founder words)
- Leave persona runs out. Whether the first app has them is open with Nir.
- Build on item 611, not beside it, and merge after it.
- Use the same single fee setting as 611: `prd_money_config` key `fee-basis-points`. Do not merge before Nir answers whether a fee applies.
- Codex and Gemini reviews go through the thread "Run Codex and Gemini reviews". Record Gemini as unavailable if it declines.

## Constraints from the item 611 thread
- Give screen work its own spend function and add one more term to `project_fuel_available_micros`. Add its holds to the check on moving credit back.
- Do not edit the 611 migration. Replace a function in a later migration that starts from the 611 body, and merge after 611. If 611 changes one of those bodies before it merges, take the change over here.
- Item 655 (price for very long requests) stays separate.

## Facts that shape the design
- No screen, revision, chat or draft record exists. Item 554 (screens and first drafts) and the chat items after it build them and call this layer. Item 632 (charge build work) needs the same behaviour later.
- A closed PRD takes no new PRD turn, so `prd_turns` cannot carry screen work.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message.
In the design arena, give every runner a distinct structural direction.
In the pull request title and body, name no item id except this branch's own. Put the line `Closes #553` in the body, alone on its line. Put no closing word next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing
1. Wait until all of these hold: item 611 is merged and this branch is rebased on it, CI is green on the exact head, the reviews are finished and every finding is fixed or answered, and no question to the founder is open (the fee question is one). Check the thread for holds. Then merge without asking.
2. Squash-merge through `gh api`. The merge closes the item through the `Closes` line. Delete no branch and no worktree.
3. Invoke `/controller done 553`.

## The evidence bar
- The new selftest, prd-money.selftest.ts, the credit tests of req-007 and the req-036 suite pass on the final head. Name each check, its exit code, its counts and its timestamp in the Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Every integration run resets it.
- Run the acceptance suite yourself: `bun run at:verify <req> --tier integration --expect`, in the background, to a file.
- Codex and Gemini are not signed in on this machine.
