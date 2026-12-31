# Brief for item 607 (data rating follows the latest answers)

Chain: item 218 (planning chat requirement) > item 607 (data rating follows the latest answers)
Branch: claude/project-thread-mx86ws (project thread branch; the pull request closes the item with one `Closes #607` line)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-004, verbatim:

> - **Data-sensitivity tiers** (Discovery asks what data the tool will handle before assigning one): Tier 0 (no restriction); Tier 1 (ordinary PII — a minimization reminder and NGO data-responsibility acknowledgment); Tier 2 (special-category or high-volume PII — synthetic/anonymized fixtures only during build, the NGO connecting real data itself after completion; real Tier-2 data never reaches Anthropic, Lovable, or the volunteer). The NGO owns the exposure risk and the founder's background review confirms the tier; when unsure, Tier 2; health, immigration, abuse-victim, and financial data are never below Tier 2.

> - **NGO confirmation:** the NGO reviews and confirms the current brief before Discovery completes (REQ-005.5). If information remains missing, require explicit acknowledgment of those gaps alongside the existing scope and data acknowledgments. Record the approver, brief revision, timestamp, and the accepted gaps with their reasons. Confirmation with accepted gaps survives reload. The AI cannot approve for the NGO. Edits invalidate approval of an older revision. Reading, manual edits, reviews, and approval consume no free turns or paid AI usage.

Item text, verbatim:

> A project's data rating is worked out from the NGO's answers about the data that the project uses. Each time one of those answers changes, the rating must be worked out again from the latest answers.
>
> **Done when:**
>
> - After each change to an answer about data, in the chat or in the brief, the stored rating matches the latest answers.
> - When the AI's reply leaves the data report out, the app asks for it before it stores the reply.
> - Tests on the real database cover both, and the existing data rating tests stay green.

Acceptance tests: AT-004.26 to .31 and .50 in tests/at/suites/req-004/k-data-tiers.test.ts. No new acceptance id.

Rules that bound the design:
- AT-004.62: "Opening Finish, accepting, and finishing make no model call and consume no turn or credit." AT-004.64: an edit
  creates a revision "at no cost". So a change in the brief cannot ask the AI for a rating.
- AT-004.26: Discovery asks what data the tool will handle before it assigns a rating.
- "when unsure, Tier 2".

## The ask
Run this item in poteto-mode and open one pull request from this branch.
In the pull request title and body, name no item id except this branch's own. The repository is public: describe the
change neutrally.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini lanes run in the
review thread, through the host.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 607`.

## The evidence bar
- Tests that fail before the change: a data answer changed in the chat, by an edit, by an accepted suggestion and by its
  undo; and a reply without a data report. The same is covered on the real database.
- `bun run at:verify req-004 --tier integration --expect` run on the final code; the data rating tests are green, and
  each difference is explained.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
