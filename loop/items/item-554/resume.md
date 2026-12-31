# Resume note for item 554 (screens and first drafts)

Read `brief.md` and `architecture.md` first.

- Done: brief, architecture, and the held-credit text with its tests (loop tier of req-007 matches its declaration).
- Done: the records (`20261231210000_screens_and_first_drafts.sql`, `screen-records.selftest.ts`) and the preview (`supabase/functions/_shared/screens/`, `ScreenPreview.tsx`, the frame policy in `src/server.ts`). Reviewed, on this branch, with main merged at e34d8212. Typecheck and at:selftest pass. The live record tests ran before the merge and the new migration number, not after.
- Done: the job and its routes (`draft.ts`, `prompts.ts`, `commit.ts`, `routes.ts`, four edge functions). Three runs with the real model drew 6 screens each in about a minute for about 1.2 cents.
- The first security review of the preview has open findings, so nothing ships yet. Its result is only on this machine (`/tmp/lead/e554-sec.out.md`), because the repository is public.
- The findings are fixed (`language.ts`, `source.ts`, `page.ts`, `kit/lock.ts`). Deslop is done.
- Running on the pushed head: a second security review by a fresh agent (`/tmp/lead/e554-sec2*.md`), interrogate with Opus (`/tmp/lead/e554-adv*.md`), the comment audit (`/tmp/lead/e554-sicko*.md`), and Codex and Gemini through their thread.
- Next: settle every finding, the iPhone test, the pull request.
- Rule for the UI Design screen: open a preview when the person asks for it, because a drawing that never ends can stop the tab in Safari.
- Open for the founder: the test in Safari on a real iPhone. Nothing is asked yet. WebKit 27.2 on Linux passed all 17 browser tests; that is not an iPhone.
- For the pull request: production needs the vault secret `screen_draft_url`. When it is set, each project that closed earlier and has credit gets paid drafts.
