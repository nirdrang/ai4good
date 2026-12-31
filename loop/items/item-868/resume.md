# Resume note for item 868 (five unreliable planning chat tests)

Causes, each with its evidence from the running stack on 2026-12-31:

- Gateway: `supabase db reset` restarts the sign-in server, which can come back at a new address. Kong keeps the old one. A forced address change made sign-up fail 3 of 3 times before the change to `tests/at/harness/local-stack.ts`, and 0 of 4 times after it.
- AT-004.10: a product fault. The app refused complete AI answers for their form: an optional field as null, a space in a field name, a blank cause label, an underscore in a new topic id. 4 of 84 live conversations stopped before the change. 0 of 180 stopped after it.
- AT-004.76 and AT-004.77: one refused reply, forced, makes both differ from their declarations. The texts of their first failures were not saved, so the link to those runs is inferred.
- AT-004.74: the live AI reopened the settled owner topic in 3 of 197 replies. The test helper then overwrote the data answer, and the product correctly rated the brief Tier 2. Old helper: the known failure 3 of 3 times. New helper: 0 of 3.
- AT-004.78: the live AI replaced the options of the next question. The text "no option named Name and phone only" was seen in a solo run. The test types the answer now.
- AT-004.59 (not one of the five, but it broke full run 2): a product fault that is older than this branch. The live AI sometimes writes the word `unknown` as a cause label, and a finished chat publishes it to the shared label list. Later chats then copy it: 28 of 48 thin conversations with `unknown` in the list, 0 of 48 without it. The reply reader now drops the word. After the change: 0 of 192, half of them with the word in the list.

Not done here:

- The live AI sometimes asks again about an answer that the brief already has (3 of 197 replies).
- When the AI reopens the data topic, and the NGO then confirms the same answer, the app rates the brief Tier 2 until the AI rates it again. Main does the same. It would make AT-004.74 fail, but the live AI did it in 0 of 257 replies. The helper does not hide it.
- A confirmed brief at Tier 2 answers a file add with `sample-data-agreement-needed`, not with `finished`.
- The local function server answered one request with 503 while it retired a worker, under eight parallel conversations. The full runs did not show it.
- A label list on a hosted database may already hold `unknown`. The change stops new briefs from using it, but does not delete the row. Not checked.

Full integration runs of req-004: run 1 on b0a77519 matches. Run 2 on cd74e059, with main merged, differs in AT-004.59 only. Run 3 on 9cac63d6, with the label fix, matches: 49 green, 21 red as declared. Run 4 goes on the final code after the reviews.
Codex on 9cac63d6 found three faults in the new reply reading, all fixed with tests: two fields that became one name could lower the data rating, a null data report skipped the follow-up question, and the follow-up request lost the text of a reply with a padded `text` name.
Claude review on 595a8283: the live chat showed no text for a reply with a padded `text` name. Fixed with a test. Its second finding is below in "Not done here". The comment audit keeps the one new comment.
Reviews: Codex and Claude done, comment audit done. Gemini is a dropout, no allowance until 2 January.
Logs: /mnt/project-files/unreliable-chat-tests/item-868/.
Next: settle the reviews, open the pull request, checks, merge under the brief's Closing section, `/controller done 868`.
