# Change order 026: UI Design without turns, with a sign-off that starts the build

Date: 2026-12-31. Decision d127. It replaces the turns and the handover in the Design contract of 2026-09-21.

## Founder rulings

The review record `design/canvas/ui-design/review.md` holds the founder's words and dates. The rulings are:

- The volunteer and the NGO work at the same time. There are no turns.
- The NGO says "Looks right" before the volunteer signs off a screen.
- Sign-off locks the screen, updates its board item, and starts the build.
- The final design does not wait for the founder's yes.

## What the screen design run chose

- The volunteer decides if an NGO request is new scope. The AI proposes words and never the answer: the drawing trial found that a small model gets this wrong.
- AI test users give ideas, and the screen says that they are not a usability test.
- A change after sign-off is a draft of the next version. The signed version keeps its build.
- Sign-off asks once more, because the build uses the project's credit.

## What changes, and where

- REQ-036: "UI Design after PRD close" replaces "Design review after PRD close", with its acceptance criteria.
- REQ-010: the private workspace has no turns.
- REQ-026: a sign-off writes one development item before the planning package exists; the package keeps it.
- AT-036.19 to AT-036.31 added, pending in every tier. AT-036.01 and AT-026.08 amended.
- `loop/decomp/req-036.md`: deliverable D8. `loop/decomp/req-026.md` and `loop/decomp/req-010.md`: the sign-off notes.
- `design/design-ui-contract.md` rewritten, and the notes in `design/ui-ux-instructions.md`.

## Known gaps

- No cost estimate or balance beside Sign off.
- The locked preview frame needs a security review before real projects use it.
