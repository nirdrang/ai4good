# Resume: item 850 (lists show declined requests as new)

- Playbook: poteto-mode, Bug fix. pstack 1.23.0. Item claimed, brief pushed. No hold in the thread at 2026-12-31 17:30Z.
- Cause: `public_project_cards()` and `intake_home()` never read `discovery_declines`, so both lists treat every posted
  project as a running planning chat. Reproduced on the local database: /mnt/project-files/lists-after-decline-850/repro.sql.
- Decided by the requirement (AT-004.54), no vote: the NGO's list beside the request form keeps the request with its decline
  record. It copies the "Not a fit" card of Your projects.
- Vote, 8 of 8 each: the request leaves the public list; the urgency and the size leave its project page; the text of the
  edit screen is clear. Records: /mnt/project-files/ux-quorum/votes/850/. Decision d134. Causes are hidden when empty.
- The edit button is "Edit the text on the public project page": 4 to 4 in the second vote, then a fresh judge. The heading
  of the edit screen uses the same words, with its text directly under it.
- The edit screen does not ask for the urgency of a declined request (lead decision, no vote).
- No public note says why a request left the list. Only the NGO may know about the decline.
- Lead decisions: every declined request leaves the public list, also after a match, because a matched project does not look
  for help. The other words on the edit screen say "public project page" in place of "public card".
- The documents are amended first: REQ-007, REQ-010, REQ-011, AT-003.29 (new), AT-007.26, AT-010.28, AT-011.10.
- The writer's task is /tmp/lead/writer-1.md, its result /tmp/lead/writer-1.out.md. It commits failing tests, then the fix.
- Noticed, not done here: both lists also show a published or matched project as "New request" or "Planning chat in progress".
- Main is merged in. The migration is 20261231230000_lists_after_decline.sql and the decision is d134.
- First review at 8c8bb405: a decline that came while the screen was open stayed hidden, and a save sent the hidden urgency.
  Both are fixed. The header of the past planning chat and `decline: null` for other requests stay as they are.
- The number 20261231230000 is after main and used by no open branch. Check main again just before the merge.
- Second Codex review at 7954b5b8: stopped by OpenAI's safety filter, a dropout. Its partial findings are settled: the
  edit screen sends the urgency only when the user changed it, and the read of the declines holds back no other call.
  Accepted: after a failed read the screen keeps what it had; a public list that is already open changes when it opens again.
- Claude review at 85ba295c: a slow read after a save locked the screen, and a late decline dropped the keyboard focus. Both
  are fixed. Accepted: an urgency that the user picked before the decline is stored; a request posted without an urgency
  keeps none until another one is picked.
- Grok reviewed 09b0d0d4 in full, in Gemini's place: no findings. Main is merged in again after it, with the AI failure
  messages on the same screen.
- HOLD on the merge until a complete Codex review is settled. The stopped one runs again on the newest version with the same
  instructions. If the filter stops it again, do not reword it: the question stays with the founder.
- Before the merge: check main again for the migration number (20261231230000) and the decision id (d134). Another open branch,
  claude/project-thread-bg6760, still has d133 and will also need the next free id.
