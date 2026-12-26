# Change order 022: The coordinator pushes the boards once the volunteer asks

Date: 2026-12-26. Decision d119. Changes REQ-026 (task management in Linear).

## Founder rulings, in the founder's words

On 2026-12-12 the founder answered whether the project coordinator may push work or only waits for the volunteer to pull it: "I like the way I do it with duet i come and request a push to the project and it suggest and continue pushing unblocked items when items are done and unblocked cordinator try to push fwd as it can without dev request. I want it to push as much as it can without major decisions neede".

On 2026-12-19 the founder said it again: "I want to cordinator to be proactive and be like a Project manager that strive to push the linear boards fwd".

On 2026-12-19 the founder also renamed fuel, saying fuel "Had completely tuned to credits". The new text says "credits".

## What changes

REQ-026 said: "volunteers pull the next unblocked requirement and the coordinator never pushes." The new text keeps the pull and adds a push:

- A volunteer can ask the project's coordinator once to push the project.
- While the push is on, the coordinator starts the next unblocked work each time an item is done or becomes unblocked. It does not wait for another request. On the PM tree, it pulls the requirement for the volunteer who asked. The standing push request is the authority for that pull, and the pull binds attribution to that volunteer. On the dev tree, it starts the next unblocked dev item under a pulled requirement.
- The coordinator stops and asks only at a major decision: a merge, a deploy, spending beyond the project's credits, a delete, an unanswered product question, a conflict with an earlier ruling, or a message outside the project.
- The volunteer can pause or resume the push at any time. While the push is paused, the coordinator starts nothing.
- The coordinator reports each action it takes on a board to the volunteer.
- If no volunteer has asked for a push, the coordinator never starts work.

The write-authority sentence now says that In Progress comes from a pull. That is the volunteer's own pull, or one the coordinator makes under that volunteer's push.

## Tests

- AT-026.12 is amended. Without a push request, or while the push is paused, the coordinator starts nothing.
- AT-026.29 is new. Under a push, the coordinator starts unblocked PM requirements and dev items. Detect-and-revert leaves its pull in place, and the coordinator reports each board action.
- AT-026.30 is new. The coordinator stops at major decisions and starts nothing while the push is paused.
- The REQ-026 manifest gains leaf D4.L4 (push), which these two tests verify.

## Screens

The coordinator's screens do not exist yet. The private mock (https://claude.ai/artifact/6prbLAgf6m6R9sEFc2MoZN) shows the push as follows:

- a Push on/paused pill in the header;
- a "What I did on your boards" card in the coordinator chat;
- notes on dev board cards that the coordinator filed or started.

The mock is not a design canvas. When the first coordinator screen gets its design item, the screen design starts from these rulings.

## Text already merged that this decision touches, not changed here

- `.taskmaster/docs/acceptance/at-req-028.md` (the volunteer's Claude Code Skill), in its resolved tension note, says explicit self-assignment is the sole In Progress authority. A coordinator pull under a push is still a pull bound to the volunteer, so attribution holds. The note's wording changes when REQ-028 is next folded.
- `.taskmaster/docs/prd-new.md` is an older draft and still says "the coordinator never pushes". It is not assembled into the PRD.
