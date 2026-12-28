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
