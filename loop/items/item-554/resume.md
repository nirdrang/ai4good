# Resume note for item 554 (screens and first drafts)

Read `brief.md` and `architecture.md` first.

- Done: brief, architecture, and the held-credit text with its tests (loop tier of req-007 matches its declaration).
- Done: the records (`20261231190000_screens_and_first_drafts.sql`, `screen-records.selftest.ts`) and the preview (`supabase/functions/_shared/screens/`, `ScreenPreview.tsx`, the frame policy in `src/server.ts`). Reviewed, on this branch, with main merged at e34d8212. Typecheck and at:selftest pass. The live record tests ran before the merge and the new migration number, not after.
- Running: the job lane (`/tmp/lead/e554-job*.md`, main checkout, owns the database) and an independent security review of the preview (`/tmp/lead/e554-sec*.md`, read only, worktree `item-554-preview`).
- Next: review the job, settle the security findings, a drive with the real model, then deslop, no-comments, interrogate (Opus here, Codex and Gemini through their thread), the pull request.
- Open for the founder: the test in Safari on a real iPhone. Nothing is asked yet. WebKit 27.2 on Linux passed all 17 browser tests; that is not an iPhone.
- For the pull request: production needs the vault secret `screen_draft_url`. When it is set, each project that closed earlier and has credit gets paid drafts.
