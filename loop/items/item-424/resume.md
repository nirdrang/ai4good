# Resume note: item 424 (UI Design screen design)

Written 2026-12-31, after the seventh persona review.

- Boards, review record, requirements, contract, 13 acceptance cases (AT-036.19 to AT-036.31, pending), manifest, decision d131 and change order 026 are committed on `claude/project-thread-bg6760`.
- Persona rounds 1 to 7 are fixed and recorded in `design/canvas/ui-design/review.md`. The first adversarial review (Codex) is fixed and recorded there too.
- Running: persona round 8 with two Claude lanes, and the Claude adversary. Reports: `/tmp/lead/round-8-claude-{vol,ngo}.md`, `/tmp/int/claude.md`.
- The board source is `/root/uid/logic.js` and `build.py`; `run.sh` builds, `flow.js` checks. Serve `/root/uid/site` on port 4390 first.

Next:

1. Fix what the three reports prove. Repeat a persona round until ALL WORKS.
2. One Gemini run on the final version, persona and adversary together if the quota is short.
3. Record the completion call for both sizes and the canvas version.
4. Record both videos again (`node video.js ngo`, `node video.js volunteer`), look at the frames, save them under `/mnt/project-files/item-424/`, and post them.
5. Deslop, comment audit, pull request, CI, read the thread for holds, merge, `/controller done 424`.
