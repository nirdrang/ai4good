# NGO credit in Settings: review record

Requirement: REQ-006 as amended by d117 (pilot credit). Screen: the credit section of the NGO's Settings page and the credit page of one project, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/AyemA88a8aToKfmSg14ZdY
Options page: https://claude.ai/artifact/2iCFaK1dtjQKLSJkmZYBnE

Sample: Dana Okonkwo, admin of Harbor Community Kitchen, with $180.00 of donated credit. Volunteer scheduling holds $5.00, Weekly meal counts report holds $0.00, and Food donation log is a draft.

## Decisions

| Decision | Why | Evidence | Result |
| --- | --- | --- | --- |
| The form opens on a page for each project (option A) | One project's amounts stay in one place, and there is no From or To to set wrongly | Three working prototypes, options page | Built; waits for the founder's pick |
| No confirmation step | Unused credit can move back, and the amounts after the move show before the button is pressed | `allocate_project_credit` accepts a negative amount | Built |
| A draft is named under the list and cannot be opened | The server refuses credit for a draft | Error detail `project-not-posted` | Built |
| Held credit is named, and lowers the amount that can move back | The server refuses to move back what an open reply holds | Error detail `insufficient-project-credit` | Built; the held amount is not in any answer yet, so screen wiring adds it |
| "Credit you bought" stays the read-only line of the Settings page | Request of 2026-12-28: "leave Buy credit for later" | Brief | Built |

## Persona reviews

Persona: Maya, volunteer coordinator and only admin of a small community kitchen, not technical, on a phone. Prompt and reports: `loop/items/AI4DEV-323/codex-review/`.

### Round 1, Claude lane only (Codex and Gemini wait for a sign-in)

All eight tasks completed. Four interactions did not work, and all four are fixed:

| Finding | Fix |
| --- | --- |
| Back did nothing while credit was moving | Back works; the list says the move is running, then shows its result |
| The switch did nothing while credit was moving, and did not look off | It looks off until the move ends |
| Pressing the side of the switch already chosen cleared the amount | The amount stays |
| Focus left the amount field after a move, so Enter did not try again | Focus stays in the field |

| Hint | Decision |
| --- | --- |
| "Add credit" appears twice | Applied: the switch says Add and Move back, the button says Add credit or Move credit back |
| The reassurance is far from the amount | Applied: "Unused credit can move back later" stands beside the amount |
| An empty form shows with nothing to move | Applied: one sentence replaces the form |
| The held amount and "no credit to move back" disagree | Applied: the sentence names the held amount |
| No warning while typing an amount that is too big | Applied |
| Move credit straight from one project to another | Declined: two moves do it, and the page says how |
| Keep the amount when the direction changes | Declined: a kept amount could be moved the wrong way |
| Say what $5 buys | Declined: the founder ruled no price per reply |
| Link the draft to its page | Declined: the founder ruled that Settings holds no links to other screens |
| A list of past moves | Declined for the pilot; listed under Not done here |
