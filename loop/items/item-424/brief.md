# Brief for item 424 (UI Design screen design)

Chain: item 227 (shared PRD workspace, the requirement) > item 424 (UI Design screen design)
Branch: claude/project-thread-bg6760 (cloud project thread; the board's branch name is item-424-screen-design-ui-design)
Blocks: item 378 (UI Design screen build), item 379 (UI Design wiring), item 377 (UI Design backend).
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, the part this screen serves, verbatim:

**Design review after PRD close:** the platform derives the screen inventory from the closed PRD and opens the UI Design workspace. The developer and AI lead each screen review. The NGO joins when the developer asks a screen question. The accepted interface is recorded in `design/design-ui-contract.md`, with the reviewed fixture in `design/astra/design-review-preview.html`.

Only the small screen badges form a horizontal carousel. The selected preview stays in place. Each screen carries a status icon and text: white for Not started, yellow for In progress, orange for Waiting for NGO, and green for Signed off. These are review states, not project lifecycle states.

One human owns the conversation turn. The composer and primary controls use that actor's color, and Send is a round up-arrow icon. Ask NGO and Sign off screen sit below the composer. Ask NGO opens an editable question with the screen and revision attached. Send question & hand over records the question and transfers the turn. The NGO can discuss it with the AI and explicitly hands control back. An answer alone does not transfer control. An unresolved question keeps the screen waiting. The developer applies resolved guidance and reviews the new revision before sign-off.

Sign-off records the current revision and materializes its UI development item (REQ-026). The developer can start Build after one signed-off screen. Other screens can remain in Design. Reopening invalidates the current review approval. Re-signing updates the existing item with the new accepted revision. The NGO cannot sign off, and an older displayed revision cannot receive a new sign-off.

The ai4good backend enforces actor authority and routes agent work through an API. UI code calls edge functions. The project agent edits files and produces preview revisions in its workspace. Its provider and preview connection remain implementation decisions. General element selection and region annotation require a separate design follow-up. The reviewed mock demonstrates fixed anchors and scripted replies only.

**Design acceptance criteria:**
- [ ] The closed PRD supplies the screen inventory and requirement links. Only badges scroll horizontally; changing the selected screen replaces one stationary preview.
- [ ] Status labels and icons distinguish all four review states. Long conversations retain actor, screen, and revision context.
- [ ] Backend authorization enforces the active human turn, draft preservation, explicit NGO handoff and return, and developer-only sign-off.
- [ ] Ask NGO opens an editable draft. Cancel keeps developer control. Send transfers control and marks the screen Waiting for NGO.
- [ ] Unresolved NGO questions and stale displayed revisions prevent sign-off of that screen. They do not block unrelated signed-off work.
- [ ] Sign-off and reopening follow the task-management contract. One signed-off screen can produce workable Build UI while the others remain in Design.

The existing PRD-gate acceptance suite predates these Design criteria. Register the additional cases before closing the production implementation.

The founder's decisions D1 to D9, the 34 persona changes and the progress rules in
`.taskmaster/docs/proposals/ui-design/README.md` replace this text where they disagree.

Item text:

The screen design stage of the UI Design screen, the step after the PRD in the project's process bar (Intake, Discovery, Volunteer match, PRD, UI Design, Build plan, Build, Handoff). The ui-design skill runs this item.

Where it comes from: the PRD workspace design session (canvas versions 52 to 54, 2026-10-12). There, Close PRD became a freeze only. The workspace shows "PRD closed at revision 15 · UI Design starts from it" with an Open UI Design button, and nothing is written to the board at close. That session named this screen as its own item.

What this screen owns, according to that session:

* It reads its screen list straight from the closed PRD.
* Each screen is designed and signed off here. A sign-off updates the PRD once.
* Each sign-off creates one build item (decision D6 of the plan below). After the last sign-off, one job writes the rest: the requirements, the acceptance cases and the other development items. That job's progress and its Retry belong to this screen.

It makes the screen on a Claude Design canvas from the PRD, in desktop and phone sizes. The canvas is a design, not app code, and this stage commits nothing under src/ or supabase/. The founder changes it in chat, and Codex reviews it as the screen's user until every interaction works. When the founder agrees the screen is complete, it updates the PRD for contract changes and big changes or additions, and it writes the acceptance tests as pending stubs.

Open point: the older post-PRD Design workspace mock in design/astra/ and its approval item cover the same step. Decide at the start whether this item replaces that mock.

Done when: the founder agrees the screen is complete, the canvas copy is in design/canvas/ui-design/project/, and the new acceptance tests are pending stubs.

Decisions D1 to D9 are in `.taskmaster/docs/proposals/ui-design/README.md`. The design covers the 34 persona changes and the progress rules listed there. It ends with a doc-sync (REQ-036, REQ-010, REQ-026, AT-026.08, AT-036.01, `design/design-ui-contract.md`) and the acceptance tests as pending stubs. The canvas can start now. The doc-sync and the stubs wait for the spike (item 552), which does not block this item as a whole.

Founder's word after the plan (2026-12-31, ai4good-pm chat, relayed by the coordinator): "B: Locks and builds".
Sign-off locks the screen, updates its item on the NGO project's own board, and starts the build with the volunteer.
Roles stand as in D5: the NGO marks "Looks right", the volunteer signs off (coordinator correction, 2026-12-31 06:07Z).

Acceptance tests: none turn green here. New ids register as pending stubs, after the spike (item 552, AI-drawn screens test).

Assumption: the canvas covers the whole step. If some later UI Design items turn out to be after the pilot,
screen build leaves those parts out.

## The ask
Follow the ui-design skill. It opens the pull request and closes the item.

Holds: the doc-sync and the acceptance stubs (skill steps 6 and 7) wait for item 552. The founder approves the
finished screens, shown as phone screenshots with a recommendation, before a merge. Gemini runs on the final version only.

## The evidence bar
- The verify suite for the acceptance tests above passes on the final head, run as background
  shell commands. Name each check, its exit code, its counts and its timestamp in the
  Verification section.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.

## Environment facts
- One database, the stack `supabase/config.toml` describes, local and cloud alike. Start it
  with `bun run db:start`; every integration run resets it.
- codex needs `codex login --device-auth` once per fresh VM. The session banner says when.
- The `mechanical` agent takes tool-heavy work that needs no judgment: the rebase into
  ordered commits, the verify-ai4good drive, and the merge commands. Give it exact
  instructions and check its result once. Spawn it with no `model` parameter; its definition
  owns the model. Do not use a fork for this, because a fork runs on your own model.
- Run the acceptance suite yourself, never in a lane:
  `bun run at:verify <req> --tier integration --expect` as background shell commands that
  write to a file. Read back only the exit code and the green and red counts. CI runs only
  the loop tier. A lane costs about eighty thousand tokens whatever it runs; ten verification
  lanes once cost 746k tokens for thirty minutes of commands.
- The verify skill for this project is `verify-ai4good`, not the built-in verify.
- Spawn the comment audit with `subagent_type: "pstack:comment-sicko", model: "sonnet"`. It
  is the one helper you spawn with a model parameter, because its definition pins none and
  would otherwise run on your model.
- A writer that dies after finishing its work is recovered by running the pin and committing
  the finished tree, not by rerunning the writer.
