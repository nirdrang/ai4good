# Resume note for item 602 (site start page)

Branch: claude/project-thread-ai031i. Brief: loop/items/item-602/brief.md. Item claimed In Progress.

Done:
- /controller 602: brief written and pushed (ddea0256).
- Design settled by the lead (only one option fits each, recorded here for the PR's Design
  decisions):
  - The two entries pre-select the account type on sign-up through an optional `as` search
    parameter, because the item says "sign-up as an NGO or as a volunteer". The person can
    still change the type.
  - The entry labels reuse the shipped sign-up type labels and sub-lines.
  - No waitlist form: the UI rules list one, but the pilot has no allow-list.
  - The page is the same for a signed-in visitor; sign-in already sends a signed-in person on.
- Writer lane prompt: /tmp/lead/writer-1.md (Claude opus, medium effort, feature role).

Next:
1. Read /tmp/lead/writer-1.out.md, review the diff, check the screenshots.
2. Codex persona review of the running page (NGO and volunteer), per
   .claude/skills/ui-design/codex-review.md; Gemini one run at most on the final version.
3. deslop, comment audit, interrogate; /doc-sync for the new acceptance test.
4. Open the PR (body starts with the two attribution lines, `Closes #602` alone on its line).
5. The wording is a public claim about ai4good: phone videos (NGO, volunteer) and one card to
   Nir before merge. Merge only after his answer, CI green and reviews settled.
