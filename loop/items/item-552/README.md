# Trial: the AI drafts screens and their preview

Item 552 (trial of AI drafting screens), run on 2026-12-31. It tests decisions D4 (a drawn draft beside the current screen) and D9 (screens as code, with a static preview) of `.taskmaster/docs/proposals/ui-design/README.md`.

## Verdict

**Static previews work. Keep D9.** All 32 previews opened as one self-contained file in a locked frame at phone size. A tap moved between the two screens in every one. A normal edge function can build the preview, so no server or build machine is needed for each project.

**Drawn drafts are cheap and fast enough. Keep D4.** An NGO request with a drawing took 10 seconds and 0.17 cents (median of 5). The same request in words took 3 seconds and 0.09 cents. The pass marks, set before the runs, were less than 5 cents (the hold the product places on each PRD reply) and less than one minute.

**The persona run is cheap, but it finds only broken steps.** See "Test users" below before the persona item is built.

## Numbers

The model is `gpt-6-luna`, the model the product uses, at medium effort. Each step ran 5 times, and the persona walk 15 times. The table gives the median and the range. Cost comes from the token counts of the provider and the rates in `supabase/migrations/20261024180000_prd_money.sql`. It leaves out the platform fee, which is a placeholder of 10%.

| Step | Seconds | Cents |
|---|---|---|
| First draft of two linked screens | 34 (29 to 44) | 0.36 (0.31 to 0.45) |
| Preview build in an edge worker, whole request (10 calls) | 0.015 (0.1 on the first call) | 0 |
| One revision | 7 (5 to 10) | 0.13 (0.13 to 0.19) |
| NGO request with a drawing | 10 (8 to 12) | 0.17 (0.16 to 0.18) |
| The same request in words only | 3 (2 to 4) | 0.09 (0.08 to 0.09) |
| One persona run: three walks and the merge | 15 (12 to 16) | 0.25 (0.21 to 0.30) |

At medium effort no persona run led to a drawing. Add about 0.13 cents for each fix that is drawn, the cost of a revision.

What limits the time is the model. At medium effort it takes 89% to 100% of each step that calls it, not counting the time to open the browser for a walk. The full tables, with low effort beside medium, are in `results/summary.md`, and each run is one line in `results/*.jsonl`. The recorded runs cost 11 cents, and the runs that tested the code about 4 cents more. The costs include the tokens that the provider wrote to its cache, but the saved lines do not list that count.

**Use medium effort for screens.** Low effort drew the first draft in 8 seconds for 0.13 cents. But none of its 5 first drafts showed the right 14 shifts for the two weeks in the PRD, and in none did the places left go down after a volunteer claimed a shift. At medium effort all 5 were right on both.

## How the preview works

1. The AI writes files in `screens/`. It may use only the parts in `kit.tsx`, which are grey boxes, and React. Every part has a handle, `el`.
2. A check reads the files without running them: the syntax, the imports, and links to screens that do not exist. It reads text, so unusual code can pass it.
3. `assemble.ts` turns the files into plain JavaScript and puts them in one page with React and the kit. React and the kit are built once for each kit version.
4. The platform puts the page in an `<iframe sandbox="allow-scripts" srcdoc>`.

A Vite build of the same repository also works. It takes 0.7 seconds and peaks at about 230 MB under Node and 290 MB under Bun. An edge worker has 256 MB. We did not try Vite in one, because `assemble.ts` makes it unnecessary. The repository keeps its Vite setup, so another tool can still import and build it.

**Pointing at a part works.** The platform sends the frame a message, the person taps, and the frame answers with the screen and the handle. It gave the right handle in all 32 previews. None of the 22 changes lost a handle that `check.ts` could see. It opens the calendar and the shifts, but not states such as an empty filter. Nothing forces the model to keep them, so the server should still compare the handles before and after each change. It must compare the drawn page, because the source text can change while the handle stays the same.

**No attack that we tried got data out or moved the platform page.** `hostile.ts` runs eleven attacks and `results/hostile.jsonl` has the results. The product needs all three parts of this protection:

- **The locked frame.** It stops a screen from reading the platform page or the browser storage, and from moving the platform page.
- **The preview's own content security policy.** It stops requests and outside pictures. It allows one script only, by its hash, so a page that a screen nests inside the preview cannot run its own code. The one script starts by deleting the browser's video call feature (WebRTC), because no rule in the policy stops a call: `webrtc 'block'` had no effect in this Chromium. The deletion must be in the same script. When it was in a separate one, a nested page ran the main script without it and sent data out.
- **`frame-src 'none'` in the policy of the platform page.** Without it, a screen can move its frame to another site. If the platform page must show other frames, list only those.

Reviewers found two of these gaps after the first version, so do not treat this as a security review. The product build needs one of its own. Keep secrets and real personal data out of the preview.

## Test users

Three personas tapped through a real browser at phone size. On the normal screens they made one report in 15 walks. To learn if the screens were good or the personas blind, `planted.ts` broke one screen in three ways and sent the personas in 5 times each:

| Planted fault | Reported |
|---|---|
| The claim button does nothing | 10 of 10 walks that used it |
| The details show no date and no place | 1 of 15 walks |
| The claim button says "Submit" | 0 of 10 walks that used it |

So with these instructions a persona run finds a dead end, and misses the usability problems that the founder asked for. Money is not the limit: a whole run costs 0.25 cents. The persona item must first find instructions, or a stronger model, that catch planted faults like the last two.

A walk also needs a real browser, and an edge function cannot run one. The persona item must choose where that browser runs. This trial used the browser of its own machine, and its cost is not in the table.

## Other findings for the build

- **The AI cannot decide what is new scope.** For the same NGO request it answered "new scope" in 10 of 20 runs. The volunteer must make that choice.
- **The credit hold is large enough.** The dearest step cost 0.45 cents, and the hold is 5 cents.
- **The stored price for very long requests looks out of date.** Our table raises the `gpt-6-luna` price above 100,000 input tokens, to $0.50 in and $2.50 out. OpenAI's price page on 2026-12-31 showed the higher price above 272,000 tokens, at $0.20 in and $0.75 out. No request here was that long.

## What this does not show

- Only two screens and one PRD, written for this trial from the design shell's volunteer scheduling sample. The prompt carries the whole PRD and every screen, so cost grows with both.
- Only Chromium. Safari on an iPhone was not tested.
- Only `gpt-6-luna`.
- The check does not run the screens, so it cannot see a crash or a blank page. None of the 32 previews had either.

## Files

- `sample/`: medium run 1. `1-first-draft.html`, `2-revision.html` and `3-ngo-draft.html` are the previews: download one and open it. `test-repo.bundle` is the test repository with its `main` and `draft/ngo-request` branches: `git clone test-repo.bundle`.
- `trial/`: the throwaway code. It is not a base for the product code.

```sh
EFFORT=medium bun loop/items/item-552/trial/run.ts /tmp/trial/medium 1 5
bun loop/items/item-552/trial/check.ts /tmp/trial/medium
EFFORT=medium bun loop/items/item-552/trial/planted.ts /tmp/trial/medium 5
bun loop/items/item-552/trial/edge/run.ts /tmp/trial/medium
bun loop/items/item-552/trial/hostile.ts /tmp/trial/medium
bun loop/items/item-552/trial/summary.ts /tmp/trial/medium
```

`planted.ts` edits the exact text of medium run 1, so on a new run its three replacements need the new text.
