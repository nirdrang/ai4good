# Resume note for item 655 (price for very long requests)

- Built: the failing test, then `supabase/migrations/20261231123000_gpt_6_luna_long_request_price.sql`. It adds price version 2 for `gpt-6-luna` and `prd_rate_card`, which both pricing functions use.
- Proven: prd-money selftest 26 of 26; AT-007.46 green and req-007 integration matches its manifest (31 green, 19 declared red); 117 charges written on the old schema are identical after the migration.
- req-036: the loop tier matches its manifest (18 green). One integration run (08:08Z): AT-036.05, the live charge test, ends as declared. Three deviate. AT-036.01 and AT-036.06 expect no table with "board" in its name, and main has `board_items` and `board_item_blockers`. AT-036.18 (phone workspace) timed out reading the page; the cause is not found, and no comparison with main exists.
- Do not repeat that integration run in a cloud thread without asking: the session proxy refuses the GitHub calls it makes, and the test runner drops the proxy variables, so it goes around the proxy. A first run was stopped at ten minutes, so it may have left test repositories in the test organization.
- deslop: nothing to remove.
- Reviewed: comment audit clean. Claude and Codex lanes found nothing. Gemini is a recorded dropout: no allowance.
- Next: pull request, checks, merge under the brief's Closing section, `/controller done 655`.
- Reports: /mnt/project-files/long-request-price-655/.
