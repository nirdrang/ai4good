# Brief for 602 (site start page)

Chain: item 602 (site start page). No requirement root; run as standalone (the lead could not
ask at pickup in a reused thread). It blocks item 603 (persona rehearsal on hosted site).
Branch: claude/project-thread-ai031i (reused project thread; the board's `branch:` line,
item-602-start-page-of-the-site, is not used here)
PRD slice: loop/out/pure-s1-framing.md, "Executive Summary", verbatim:

> NGOs need custom internal tools (scheduling, CRMs, grant trackers, dashboards) but cannot
> afford bespoke development. **ai4good: a nonprofit-operated, open-source marketplace turning
> NGO software needs into volunteer-built, AI-powered tools the NGO runs and keeps evolving
> itself.** A volunteer builds the first version via Claude Code orchestrating Lovable (the
> UI/app layer); the NGO then evolves the deployed app via chat. "Credit" (prepaid,
> fully-consumable, non-cash metered Stripe credits) funds build-phase AI compute; the platform
> share (the "skim") is configurable (default ~15%), taken at consumption, not pay-in. Revenue is
> blended — skim, grants, and donations, never skim alone. Target: 25 NGOs with a working
> deployed tool and 100 active volunteer developers in the first 12 months.

The same file's "Platform Promise & Disclaimers" (no delivery obligation, open source, no SLA)
bounds what the page may promise.

Item text:

> The first page of the site shows only the name "ai4good". A new NGO or volunteer sees no
> explanation and no way to sign up.
>
> **Who acts:** a thread. The founder approves the design.
>
> This is a screen, so it goes through screen design, screen build and screen wiring.
>
> **Done when:** a first-time visitor understands what ai4good does, and gets from this page to
> sign-up as an NGO or as a volunteer.

Acceptance tests: none exist. Register a new id through `atTest` under the requirement that owns
sign-up (tests/at/suites/req-001/), asserting: a signed-out visitor at `/` sees what ai4good
does, and each of the two entries reaches sign-up with nonprofit or volunteer developer chosen.

Facts found at pickup:
- Today `src/routes/index.tsx` renders only `<h1>ai4good</h1>`.
- Sign-up is `/sign-in?step=sign-up`; the account type is picked inside the step
  (`SignUpStep.tsx`, draft field `type: AccountType | null`). The route's `validateSearch` takes
  only `step` and `return`, so pre-selecting a type needs a small search parameter.
- A signed-in user who opens `/` is not covered by the item; keep today's behaviour unless the
  vote says otherwise.

Rulings that replace parts of the item text:
- "The founder approves the design" is replaced by the founder's 2026-12-31 rule "No, don't wait
  for me" (ux-decision skill): personas check the design, the build goes on.
- The three screen stages collapse into this one leaf: the page has no backend, so there is no
  wiring stage, and no Claude Design canvas agent is reachable from this thread.
- Wording that states what ai4good is or promises is a public claim about ai4good. The
  coordinator's note keeps those with Nir. Take every claim from the PRD slice above, and send
  the wording to Nir as a video card (ux-decision "Show") before the merge.

## The ask
Run this item in poteto-mode and open one pull request from this branch. One pull request is
a project rule; it overrides the playbook's preference for narrow pull requests.
Send lookups that do not depend on each other together in one message. Each message is one
step, and each step re-reads the whole conversation.
Send a question whose answer is a fact or a short list to a subagent: where something is,
which files use something, what a value is. Write it as facts to locate, and ask for
`file:line` references with the key lines verbatim. Read the exact lines yourself before you
edit them.
In the design arena, give every runner a distinct structural direction.
When the item meets a UX choice where two options both fit, a persona's usability hint, or a
UI question for the founder, follow `/ux-decision` before you hand the work to a writer.
In the pull request title and body, name no item id except this branch's own, and name each
unit by its short label in words. Put the line `Closes #602` in the body, alone on its line.
The merge closes the item through that line; the branch name alone does not. Put no closing
word next to an issue number in a commit message.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. Wait until all of these hold: CI is green on the exact head of the pull request, the
   reviews are finished and every finding is fixed or answered, no question to the founder
   is open, and no usability hint to the founder is unanswered. Then merge without asking.
2. Merge with `gh api` (REST) as a squash. The merge closes the item on the board through the
   `Closes` line in the pull request body. Never touch the board yourself. Delete no branch and
   no worktree.
3. Invoke `/controller done 602`.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes. Start it with `bun run db:start`;
  every integration run resets it.
- Codex answers here. Gemini (agy) returned a short 429 at about 07:47Z and has about 10% of its
  weekly allowance until 2 January 21:55 Israel time: one run on the final version at most.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
