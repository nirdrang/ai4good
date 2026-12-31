# Resume note for item 554 (screens and first drafts)

Read `brief.md` and `architecture.md` first.

- Done: brief, architecture, and the held-credit text with its tests (loop tier of req-007 matches its declaration).
- Done: the records (`20261231210000_screens_and_first_drafts.sql`, `screen-records.selftest.ts`) and the preview (`supabase/functions/_shared/screens/`, `ScreenPreview.tsx`, the frame policy in `src/server.ts`). Reviewed, on this branch, with main merged at e34d8212. Typecheck and at:selftest pass. The live record tests ran before the merge and the new migration number, not after.
- Done: the job and its routes (`draft.ts`, `prompts.ts`, `commit.ts`, `routes.ts`, four edge functions). Three runs with the real model drew 6 screens each in about a minute for about 1.2 cents.
- Two security reviews of the preview and one review with interrogate (Opus) are done. Every finding is fixed or has a ruling. The details are only on the thread's machine, in `/tmp/lead/e554-*.out.md`, because the repository is public.
- Main is merged at 6312bbd4. Typecheck and at:selftest pass after the merge.
- Running: a check of the last security fixes by a reviewer (`/tmp/lead/e554-sec3.md`), and Codex and then Grok in their own thread. Gemini is a recorded dropout: no allowance until 2 January.
- Next: settle what they find, the iPhone test, the pull request.
- Rule for the UI Design screen: open a preview when the person asks for it, because a drawing that never ends can stop the tab in Safari.
- Open for the founder: the test in Safari on a real iPhone. A test page is ready for it. WebKit 27.2 on Linux passed all 39 preview tests; that is not an iPhone.
- For the pull request: production needs the vault secret `screen_draft_url`. When it is set, each project that closed earlier and has credit gets paid drafts.
