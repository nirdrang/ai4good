# Change order 022: The coordinator pushes the boards once the volunteer asks

Date: 2026-12-26. Decision d119. Changes REQ-026 (task management in Linear).

## Founder rulings, in the founder's words

On 2026-12-12 the founder answered whether the project coordinator may push work or only waits for the volunteer to pull it: "I like the way I do it with duet i come and request a push to the project and it suggest and continue pushing unblocked items when items are done and unblocked cordinator try to push fwd as it can without dev request. I want it to push as much as it can without major decisions neede".

On 2026-12-19 the founder said it again: "I want to cordinator to be proactive and be like a Project manager that strive to push the linear boards fwd".

On 2026-12-19 the founder also renamed fuel, saying fuel "Had completely tuned to credits". The PRD still says "fuel" in 112 places and also uses "credits" for other things (Lovable credits, the free Discovery credit pool, completion credit). So the new REQ-026 text says "fuel", to match the rest of the PRD. The rename is its own change, done across the whole PRD at once.

## What changes

REQ-026 said: "volunteers pull the next unblocked requirement and the coordinator never pushes." The new text keeps the pull and adds a push:

- The project coordinator is the project's AI agent. It is not the platform's human coordinator role that the PRD names elsewhere.
- A volunteer can ask the project coordinator once to push the project.
- While the push is on, the coordinator starts all unblocked work. It does this when the push is asked for or resumed, and again each time an item is done or becomes unblocked. It does not wait for another request. On the PM tree, it pulls the requirement for the volunteer who asked. The standing push request is the authority for that pull, and the pull binds attribution to that volunteer. On the dev tree, it starts the next unblocked dev item under a pulled requirement.
- Each requirement the coordinator pulls runs in its own coordinator thread. That thread counts as the requirement's worktree, both for the binding and for the norm of one PM requirement in progress per worktree.
- The coordinator stops and asks only at a major decision: a merge, a deploy, spending beyond the project's fuel, a delete, an unanswered product question, a conflict with an earlier ruling, or a message outside the project.
- The volunteer can pause or resume the push at any time. While the push is paused, the coordinator starts nothing.
- The push ends when its volunteer is released or removed from the project. The requirements returned to the backlog are not pulled again under it.
- The coordinator reports each action it takes on a board to the volunteer.
- If no volunteer has asked for a push, the coordinator never starts work.

The model paragraph and the write-authority sentence now say that In Progress comes from a pull. That is the volunteer's own pull, or one the coordinator makes under that volunteer's push.

## Tests

- AT-026.12 is amended. Without a push request, or while the push is paused, the coordinator starts nothing.
- AT-026.29 is new. Under a push, the coordinator starts unblocked PM requirements and dev items, including work already unblocked when the push is asked for or resumed. Detect-and-revert leaves its pull in place, and the coordinator reports each board action.
- AT-026.30 is new. The coordinator stops at major decisions, starts nothing while the push is paused, and ends the push when its volunteer leaves.
- The REQ-026 manifest gains leaf D4.L4 (push), which these two tests verify.

## Screens

`design/ui-ux-instructions.md` says In Progress comes only from the volunteer's pull, in three places: the PM-tree note, the NGO status panel rule, and the list of things never shown. All three now say "a pull, the volunteer's own or the coordinator's under that volunteer's push". The NGO panel itself does not change.

The coordinator's screens do not exist yet. The private mock (https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN) shows the push as follows:

- a Push on/paused pill in the header;
- a "What I did on your boards" card in the coordinator chat;
- notes on dev board cards that the coordinator filed or started.

The mock is not a design canvas. When the first coordinator screen gets its design item, the screen design starts from these rulings.

## Text already merged that this decision touches, not changed here

- `.taskmaster/docs/acceptance/at-req-028.md` (the volunteer's Claude Code Skill), in its resolved tension note, says explicit self-assignment is the sole In Progress authority. A coordinator pull under a push is still a pull bound to the volunteer, so attribution holds. The note's wording changes when REQ-028 is next folded.
- The volunteer's Skill (REQ-028) tests say a pull binds per worktree (AT-028.06), comes from the Skill's pick-next (AT-028.11) or the manual pull route (AT-028.19). The coordinator's pull is a third route. It binds the volunteer and the coordinator thread, and attribution of the thread's metered use follows that binding (REQ-034, AT-034.01). These tests gain the coordinator route when REQ-028 and REQ-034 are next folded.
- The resolved note at the top of `.taskmaster/docs/acceptance/at-req-026.md` ("explicit self-assignment → In Progress") is a dated record and stays as written. AT-026.29 now governs.
- Open decision OD-1 (merge authority) lists "coordinator" as an option. Under this decision the project coordinator never merges. OD-1's "coordinator" means the human role.
- `.taskmaster/docs/prd-new.md` is an older draft and still says "the coordinator never pushes". It is not assembled into the PRD.
