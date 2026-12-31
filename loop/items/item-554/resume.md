# Resume note for item 554 (screens and first drafts)

Read `brief.md` and `architecture.md` first.

- Done: brief, architecture, and the held-credit text with its tests (loop tier of req-007 matches its declaration).
- Done: the records (`20261231210000_screens_and_first_drafts.sql`, `screen-records.selftest.ts`) and the preview (`supabase/functions/_shared/screens/`, `ScreenPreview.tsx`, the frame policy in `src/server.ts`). Reviewed, on this branch, with main merged at e34d8212. Typecheck and at:selftest pass. The live record tests ran before the merge and the new migration number, not after.
- Done: the job and its routes (`draft.ts`, `prompts.ts`, `commit.ts`, `routes.ts`, four edge functions). Three runs with the real model drew 6 screens each in about a minute for about 1.2 cents.
- The first security review of the preview has open findings, so nothing ships yet. Its result is only on this machine (`/tmp/lead/e554-sec.out.md`), because the repository is public.
- The findings are fixed (`language.ts`, `source.ts`, `page.ts`, `kit/lock.ts`). Deslop is done.
- The second security review and interrogate with Opus are done, with findings but no double charge and no way past the check. Results only on this machine: `/tmp/lead/e554-sec2.out.md`, `/tmp/lead/e554-adv.out.md`, `/tmp/lead/e554-sicko.out.md`.
- Running: the lane that fixes them (`/tmp/lead/e554-fix2*.md`, with a ruling on each finding).
- Codex and then Grok review the head after that lane, in their own thread. Gemini is a recorded dropout: no allowance until 2 January.
- Next: a check of the security fixes by a reviewer, the iPhone test, the pull request.
- Rule for the UI Design screen: open a preview when the person asks for it, because a drawing that never ends can stop the tab in Safari.
- Open for the founder: the test in Safari on a real iPhone. Nothing is asked yet. WebKit 27.2 on Linux passed all 17 browser tests; that is not an iPhone.
- For the pull request: production needs the vault secret `screen_draft_url`. When it is set, each project that closed earlier and has credit gets paid drafts.
