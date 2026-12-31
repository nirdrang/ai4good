# UI Design contract

Status: revised 2026-12-31 from the finished screen design [d133]. It replaces the contract of 2026-09-21, which had turns and a handover between the volunteer and the NGO.

This contract covers the private UI Design workspace only. The requirement is REQ-036 (shared PRD workspace), section "UI Design after PRD close". Where an older interface instruction differs, this contract is the later one.

| What | Where |
| --- | --- |
| Visual target, phone and desktop, with every control working | `design/canvas/ui-design/project/`, board `Main.dc.html` |
| Decisions, persona rounds, rules for screen build | `design/canvas/ui-design/review.md` |
| Acceptance | AT-036.19 to AT-036.31 |
| What the drawing trial found | `loop/items/item-552/README.md` |

"The volunteer" is the project's assigned developer.

## Entry and screens

UI Design opens when the PRD closes. One job proposes the screens from the closed PRD, with their requirement and criteria, and draws the first version of each. The volunteer can add and remove screens. A coverage check names each criterion that no screen covers.

There are no turns. The volunteer and the NGO work at the same time, each in their own chat with the AI, and each sees the other's changes without a reload.

A screen always shows its state in words and an icon.

| State | Volunteer reads | NGO reads |
| --- | --- | --- |
| The first version is being made | Drafting | Being drawn |
| It could not be drawn | Draft failed | Priya needs to try again |
| No credit | Waiting for credit | Waiting for credit |
| The NGO must look | Waiting for Maya's OK | Needs your look, or Priya made your change |
| The NGO sent a request | Changes requested by Maya | Waiting for Priya |
| The volunteer asked a question | Waiting for Maya's answer | Priya asked you |
| The NGO is not sure | You need to settle a question | Priya is deciding |
| The NGO said "Looks right" | Ready to sign off | You said it looks right |
| Signed off | Signed off, with the build state | Approved, with the build state |

Priya and Maya stand for the first names of the volunteer and the NGO person.

The state of a screen is separate from the project's lifecycle and from the status of a development item.

## Versions and drafts

A change that the volunteer asks for is a draft. The preview marks each changed part and has a Before view. Only the volunteer's confirmation makes the next version. A new version clears "Looks right". An older version opens for reading; its only main action goes to the latest version.

AI test users tap through each version and give the volunteer ideas. The screen says that this is not a usability test.

## Requests and questions

The NGO asks for a change in its own words. The AI writes a request, and the NGO sends it. The volunteer reads the NGO's words and the AI's draft, and must choose New: must have, New: nice to have, or Already in the plan before accepting. Nothing is chosen in advance.

The volunteer asks the NGO a question about a screen or one part of it. An open question holds back "Looks right" and sign-off on that screen only. "Not sure" gives the question back to the volunteer, who settles it with a note.

## Sign-off

Only the volunteer signs off, and only after the NGO said "Looks right" to the current version, with no open request and no open question. A second tap confirms it, because the build uses the project's credit.

Sign-off locks the version, creates or updates the screen's one development item under its PM requirement, and starts the build of that screen. It waits for no other screen. A repeated sign-off makes no second item and no second build. If the board does not answer or the project has no credit, the sign-off stays and the work continues later.

After sign-off, a change starts a draft of the next version. The signed version keeps its build until the next sign-off. The next sign-off updates the item, or opens a follow-up item when the item is Done. The NGO can report a problem on an approved screen without losing the approval. The NGO checks the message before it goes to the volunteer.

Sign-off completes no development item and no PM requirement.

After the last sign-off, one job writes the planning package. A reopened screen makes it wait.

## Access and boundary

- The NGO reads the screens, their states, and its own chat. It has no access to the development board, and no page of the NGO names it.
- The public project page keeps its PM projection.
- Edge functions enforce membership, role, current version, and sign-off authority. UI code calls edge functions and never the database.
- The preview is generated code. It runs in a locked frame with no network, no storage, and no access to the page around it.

## Open work

- A cost estimate and the balance beside Sign off. Both personas asked for it.
- A security review of the locked frame before real projects use it.
- Pointing at a free region of a screen, instead of one part.
