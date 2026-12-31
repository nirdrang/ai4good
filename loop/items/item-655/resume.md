# Resume note for item 655 (price for very long requests)

- Built: the failing test, then `supabase/migrations/20261231123000_gpt_6_luna_long_request_price.sql`. It adds price version 2 for `gpt-6-luna` and `prd_rate_card`, which both pricing functions use.
- Proven: prd-money selftest 26 of 26; AT-007.46 green and req-007 integration matches its manifest (31 green, 19 declared red); 117 charges written on the old schema are identical after the migration.
- deslop: nothing to remove.
- Next: comment audit, interrogate (Claude lane through the host; Codex and Gemini in the review thread), pull request, checks, merge under the brief's Closing section, `/controller done 655`.
- Reports: /mnt/project-files/long-request-price-655/.
