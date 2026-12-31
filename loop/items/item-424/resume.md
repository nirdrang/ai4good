# Resume note: item 424 (UI Design screen design)

Written 2026-12-31, 19:40 UTC, after persona round 13.

- Boards, review record, requirements, contract, 13 acceptance cases (AT-036.19 to AT-036.31, pending), manifest, decision d133 and change order 026 are committed on `claude/project-thread-bg6760`.
- Persona rounds 1 to 13 and both adversarial reviews (Codex, Claude) are recorded in `design/canvas/ui-design/review.md`. No known problem is open.
- Gemini has no weekly quota until 2027-01-02 19:55 UTC. The founder ruling of 2026-12-17 in `codex-review.md` says that a round does not run without it. So the last full round, and the merge, wait for that time.
- The canvas shows version `1798745580-7e6b`. The videos in `/mnt/project-files/item-424/` show that version, and the founder has them.
- The board source is `/root/uid/logic.js` and `build.py`; `flow.js` checks. Serve `/root/uid/site` on port 4390 first.

- Draft pull request 878 is open. Mark it ready through GraphQL or the site, or open a new one, because REST cannot take a draft out of draft.

Next:

1. After the Gemini reset, run the full round with all three lanes until each says ALL WORKS. Codex: `/root/uid/persona.sh 14`. Claude: `/tmp/lead/round-12-{vol,ngo}.md` with a new round number. Gemini: `/tmp/lead/agy-{vol,ngo}.txt` in `/root/uid/agy-{vol,ngo}`, with a fresh copy of `site/`, one after the other. Then the Gemini adversary, if the quota is enough.
2. Record the completion call for both sizes and the canvas version. Record and post the videos again only if the changes show in them.
3. Merge main. Check that decision number d133 is still free. Main took this item's number four times.
4. CI green on the exact head, read the thread for holds, squash merge, `/controller done 424`.
