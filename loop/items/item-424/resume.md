# Resume note: item 424 (UI Design screen design)

Written 2027-01-01, 01:30 UTC, before persona round 19.

- Boards, review record, requirements, contract, 13 acceptance cases (AT-036.19 to AT-036.31, pending), manifest, decision d133 and change order 026 are committed on `claude/project-thread-bg6760`.
- Persona rounds 1 to 18 and the adversarial reviews (Codex, Claude, Grok) are recorded in `design/canvas/ui-design/review.md`. No known problem is open.
- Grok replaces Gemini in the last persona round. Founder, 2026-12-31, relayed by the coordinator: "We still have 2 days in grok plan use it instead of Gemini". If Grok cannot run, the merge waits for the Gemini reset, 2027-01-02 19:55 UTC.
- Round 17 is settled and recorded. The persona vote chose the flat message bar on the phone, 8 of 8, and it is built.
- Round 18 is settled and recorded: 14 problems, 11 fixed, 3 as intended.
- Round 19 is prepared on `/root/uid/site` and canvas version `1798766665-c3ca`. Do not change the pages before all reports are in. `bash /tmp/lead/wait19.sh` lists the six reports. Start Codex with `/root/uid/persona.sh 19`, with the page server on port 4390.
- The canvas shows the newest version (`get_artifact`). The videos in `/mnt/project-files/item-424/` are older, version `1798745580-7e6b`. Record them again on the final version.
- The board source is `/root/uid/logic.js` and `build.py`; `flow.js` checks. Serve `/root/uid/site` on port 4390 first.

- Draft pull request 878 is open. `gh api -X POST repos/nirdrang/ai4good/pulls/878/ccr/ready_for_review` marks it ready.

Next:

1. Settle the round 19 reports. If a page changes, run the changed pages again.
2. Record the completion call for both sizes and the canvas version. Record and post the videos again only if the changes show in them.
3. Merge main. Check that decision number d133 is still free. Main took this item's number four times.
4. CI green on the exact head, read the thread for holds, squash merge, `/controller done 424`.
