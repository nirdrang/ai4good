# NGO credit in Settings: review record

Requirement: REQ-006 as amended by d117 (pilot credit). Screen: the credit section of the NGO's Settings page and the credit page of one project, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/AyemA88a8aToKfmSg14ZdY, version `1798506698-9718`
Options page: https://claude.ai/artifact/2iCFaK1dtjQKLSJkmZYBnE

Sample: Dana Okonkwo, admin of Harbor Community Kitchen, with $180.00 of donated credit. Volunteer scheduling holds $5.00, Weekly meal counts report holds $0.00, and Food donation log is a draft.

## Decisions

| Decision | Why | Evidence | Result |
| --- | --- | --- | --- |
| The form opens on a page for each project (option A) | One project's amounts stay in one place, and there is no From or To to set wrongly | Three working prototypes, options page | Built. A vote of eight personas, run by the project coordinator on 2026-12-28, chose it 7 to 1; the founder did not pick it directly |
| No confirmation step | Unused credit can move back, and the amounts after the move show before the button is pressed | `allocate_project_credit` accepts a negative amount | Built |
| A draft is named under the list and cannot be opened | The server refuses credit for a draft | Error detail `project-not-posted` | Built |
| Held credit is named, and lowers the amount that can move back | The server refuses to move back what an open reply holds | Error detail `insufficient-project-credit` | Built; the held amount is not in any answer yet, so screen wiring adds it |
| "Credit you bought" stays the read-only line of the Settings page | Request of 2026-12-28: "leave Buy credit for later" | Brief | Built |

## Rules for screen build

- The phone's or browser's own Back button on a project's credit page returns to Settings, not out of the app. The preview cannot do this.
- The ledger counts millionths of a dollar. Every amount shown, and every amount that can move, is rounded down to the cent.
- Each move carries an id, so a repeated request after a lost answer moves the credit once.

A judge, a separate Claude agent, reviewed the finished screens on 2026-12-29 and approved them with three more rules:

- When a move back is refused, the message says how much can move back now, and names any held credit. A reply that starts after the page opened can hold credit too.
- Say "Your amounts are unchanged" only when that is known. After a lost answer, read the amounts first.
- Refuse a move only when the amount is too big. The PhoneChanged board also refuses an amount that still fits, only to show the message. Do not copy that.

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

### Round 2, Claude, Codex and Gemini lanes

Every lane completed all eight tasks. Codex and Gemini ended with ALL WORKS. The Claude lane found two interactions that did not work, and a Gemini hint uncovered a third.

| Finding | Fix |
| --- | --- |
| Project rows did nothing while credit was moving, and did not look off | They look off until the move ends |
| The phone's own Back button left Settings | A rule for screen build, above |
| The amount could be typed over while credit was moving | The field is locked until the move ends |

| Hint | Lanes | Decision |
| --- | --- | --- |
| Credit is below the fold on a phone | Codex, Gemini | Applied: the two credit sections stand first in Settings |
| Moving credit between projects takes many taps when no donated credit is left | all three | Applied in part: the empty Add form has a button for each project with credit to move back. One direct move between projects stays declined, as in round 1 |
| The list does not say that credit is held | Claude, Gemini | Applied |
| A failure shown in the list names no project or amount | Claude | Applied: it names both |
| Quick amounts are off without a reason, and Add has no "All" | Claude, Gemini | Applied: an amount that is too big is left out, and "All" shows when $25.00 or less is left. Move back has the same quick amounts plus "All" |
| The project name is small and grey | Claude | Applied |
| "Tap a project" on a computer; no word in Settings that credit can move back | Gemini | Applied: "Choose a project to add credit or move unused credit back." |
| "Request" and "project" are not connected when nothing is posted | Gemini | Applied |
| The currency is not named | Gemini | Applied: "Amounts are in US dollars." |
| Show a total of all credit | Gemini | Declined: a third figure to reconcile; the amounts after the move already show both sides |
| Say what credit pays for in Settings too | Claude | Declined: the project page says it beside the form |
| Say "Return to kitchen" in place of "Move back" | Codex | Declined: the line under it says the credit goes back to the donated credit |
| Enter must not submit the form | Codex | Declined: the amounts after the move show first, and a move can be reversed |
| Change the button to "Try again" after a failure | Codex | Declined: the message now names the amount, and the button already does |
| Draft as a row in the list; link to the draft; link to post a request | Claude, Gemini | Declined: a row that cannot open looks broken, and the founder ruled that Settings holds no links to other screens |

### Round 3, Claude, Codex and Gemini lanes

Every lane finished the tasks. Codex ended with ALL WORKS. The Claude and Gemini lanes each found one interaction that did not work.

| Finding | Lane | Fix |
| --- | --- | --- |
| The result of a move was lost when the admin left Settings before the move ended | Claude | It shows when Settings opens again |
| The keyboard focus outline was cut off on the project rows | Gemini | The outline stands inside the row |

| Hint | Lanes | Decision |
| --- | --- | --- |
| After credit moves back from another project, there is no way back to the first project | all three | Applied: a button opens the first project's credit page |
| Settings does not say what credit pays for, that it is not cash, or the currency | all three | Applied, in one line. This replaces the round 2 decision |
| Name the amount that can move back beside the held amount | Claude | Applied |
| Link the draft to its page | Claude, Gemini | Declined, as before |
| Keep the amount, or offer a button to try again, in Settings after a failure | Claude | Declined: the message names the project and the amount |
| Remind the user that Enter confirms the move | Codex | Declined, as in round 2 |
| Sign out and Organisation profile are lower on a phone | Codex, Gemini | Accepted: credit first was the stronger hint of round 2 |
| A line under the page header; space kept free for the result message; a question before Sign out | Claude, Gemini | Declined: the header and Sign out belong to the Settings page that is already in the app, and the message must stand near the amount |
| A list of past moves | Claude | Listed under Not done here |

### Round 4

The Claude lane finished every task and ended with ALL WORKS.

| Hint | Decision |
| --- | --- |
| After all credit went to one project, the message sounds as if it is lost | Applied: it says that unused credit can move back from this project |
| "$0.60 left · $0.60 held" reads as two amounts | Applied: "$0.60 left, $0.60 of it held for a reply" |
| Settings does not say that a project needs credit before a volunteer is invited | Applied |
| Say what $5 buys; link the draft; a button to try again in Settings; a question before Sign out | Declined, as in earlier rounds |

## Interrogate

### Claude lane, commit 26cb4fea

Seven findings, all proven by a run against the boards or the ledger migration, and all fixed:

| Finding | Fix |
| --- | --- |
| After a paid reply leaves part of a cent, "All" asks for more than the project holds and the ledger refuses it | Amounts round down to the cent; AT-007.49 covers it |
| An NGO that has no credit yet is told that all of it is with its projects | Its own text, a new board, and AT-007.52 |
| "Your amounts are unchanged" is false when the ledger refuses because they changed | Its own message, a new board, and AT-007.51 |
| After a lost answer, "Try again" can move the credit twice | A rule for screen wiring, and AT-007.51 |
| The amount field does not look off while a move runs | It looks off |
| Tests 47 to 53 and the boards disagree in four details | Tests 48, 49 and 53 say what the boards do; the draft note now also shows when no project is posted |
| Change order 025 names one of three REQ-006 sentences that disagree | It names all three |

### Codex lane, commit 26cb4fea

Four findings. Three hold and are fixed, and one is a limit of the preview:

| Finding | Fix |
| --- | --- |
| ",005" is read as $5.00 and moves | A comma counts only between groups of three digits; AT-007.50 covers it |
| "All" asks for part of a cent too much or leaves it behind | The Claude lane found it too. Amounts round down; less than a cent stays in the project |
| A move back does not name the project in its result | It names the project and the donated credit after the move; AT-007.49 covers it |
| Tab leaves the page after the last button | Limit of the preview: the app's dialog keeps the focus, and AT-007.53 covers it |

### Gemini lane, commit 6fa1b9a4

Four findings, all proven by a rerun here, and all fixed:

| Finding | Fix |
| --- | --- |
| "0,005" is read as $5.00 | A number with a comma cannot start with a zero; AT-007.50 covers it |
| The end of a move takes the focus from the project row when the admin is already back in Settings | Focus moves only on the credit page; AT-007.51 covers it |
| No test describes the quick amounts of Move back | AT-007.49 |
| No test covers the note on what credit pays for, or the message of an empty Add form when only this project holds credit | AT-007.47 and AT-007.52 |

### Round 4, Codex lane

Codex finished every task and ended with ALL WORKS.

| Hint | Decision |
| --- | --- |
| The button moves down when the two amounts appear | Applied: the two lines always show, with a dash until there is a valid amount |
| Show the donated credit in the result of a move back | Applied |
| Enter must not move credit; "Try again" button; link to the draft | Declined, as in earlier rounds |

### Round 5, Codex lane

Codex finished every task and found one interaction that did not work: the message for an amount that is too big pushed the buttons down, so a tap on Add credit picked $10. Fixed: the message stands in the place of the line above the field, and nothing moves.

| Hint | Decision |
| --- | --- |
| Explain the free daily replies in Settings too | Applied |
| Enter must not move credit; "Return to the kitchen"; link to the draft | Declined, as in earlier rounds |

### Round 6, Claude and Codex lanes

Both finished every task and ended with ALL WORKS.

| Hint | Lanes | Decision |
| --- | --- | --- |
| When the amounts changed meanwhile, the message does not say what they are now | Claude, Codex | Applied: it names the current amount |
| Keep space for the result message | Claude | Declined: the message is about the move just made and must stand near the amounts |
| "Left to give after this"; "Take back"; a contact link; how much a project needs before an invitation | Claude | Declined: the present words tested well in every round, and the last two belong to other screens |
| Show a total; remind the user to finish the second move; link to the draft; what $5 buys; past moves | Claude, Codex | Declined, as in earlier rounds; the list of past moves is under Not done here |

### Round 6, Gemini lane

Every task worked. One interaction did not, and it is fixed: a tap on the "$" or on the right edge of the amount box did not put the cursor in the box. A scripted run now taps both places, on a phone and on desktop.

| Hint | Decision |
| --- | --- |
| After the amounts changed, an amount that is now too big turns red only on the second press | Applied: it turns red at once |
| Back after the "Move back from" button returns to Settings, not to the first project | Declined: Back on a credit page always returns to Settings |
| How many replies are free, and what $5 buys; one total; US dollars near the top | Declined, as in earlier rounds; the page already says that amounts are in US dollars |

### Round 7, Gemini lane

Every task worked, and the run ended with ALL WORKS.

| Hint | Decision |
| --- | --- |
| Move back on the board where the amounts changed names the project's amount, which had not changed | Applied to the sample data: the project now drops from $5.00 to $3.00, because only a change of that amount can stop a move back |
| Show the donated credit on Move back before an amount is typed | Declined: it shows as soon as an amount is typed, and the result message names it |
| Soften the button until the amount is valid | Declined: a press on it says what is wrong |
| A total; a link to the draft; US dollars near the top | Declined, as in earlier rounds |

The sample data change came after this run. A scripted run checked it over every board.

After round 6 the board's code lost what was left of options B and C. The scripted run over every board gave the same results before and after.

## Completion

The screen is complete on a phone and on desktop: every state has a phone board, and both sizes run the same code. Screen build and screen wiring take the rules for screen build above. Buying credit is a later piece of work.

Decisions that changed the requirement text (d122, REQ-006 "Pilot credit in Settings"): the account page for credit is Settings; a credit page for each posted project; Add and Move back with no minimum amount and no second confirmation; held credit is named; a draft cannot take credit.

## Screen build

The real components stand in `src/components/ngo-credit/`, on sample data. Prompt and reports: `loop/items/item-375/persona-review/`.

### Differences from the boards

| Difference | Why |
| --- | --- |
| While the credit loads, one line says so. When it does not load, a line says so with a "Try again" button | The boards have no loading |
| When a move back is refused, the message names what can move back now and any held credit | The judge's first rule |
| A move that cannot be confirmed keeps its message in Settings and on each credit page, with a "Check again" button. No other credit can move until the app knows what happened | The judge's second rule, and persona round 1 |
| When the app cannot update credit it already shows, the amounts stay, with a line that they may be old and a "Try again" button, in Settings and on each credit page. An open credit page keeps its typed amount | Interrogate, and persona round 2 |
| After a move back for another project, the button to that project fills in the moved amount. Nothing moves before the press | Persona round 1 |

For screen wiring: the port's `settle` says whether an order moved credit, and also ends that order. The server must keep that promise, because then a request that arrives late cannot move the credit a second time.

### Round 1, Claude and Codex lanes

Early feedback only. Gemini did not run, so this round does not count as a complete round.

| Finding | Lanes | Decision |
| --- | --- | --- |
| The message about a move that could not be confirmed disappeared on Back | Claude, Codex | Fixed: it stays until the app knows |
| After that message, the next press of the button settled the earlier move in place of the amount on the button | Claude | Fixed: the form is locked until "Check again" has an answer |
| "All $165.00" ran over the edge of its button | Claude | Fixed, and a test measures it |
| The browser's Back on the Settings list leaves the app | Claude | Not changed here: Settings does this on every screen except the planning chat on a phone. Listed under Not done here in the pull request |
| The browser's Forward does not open a closed credit page again | Claude, Codex | Kept: the planning chat's panels work the same way, and a form for moving credit must not come back with old amounts |

| Hint | Lanes | Decision |
| --- | --- | --- |
| Keep an unconfirmed move in view, with one button to check it | Claude, Codex | Applied |
| Carry the amount over when credit moves from one project to another | Claude, Codex | Applied |
| Show credit on the home page, or name the button "Account & credit" | Claude, Codex | Declined here: it changes the header of every screen |
| Say what is left after credit is added | Claude | Declined: the line above the amount shows it |
| Show the format message while typing | Claude | Declined: it would show in the middle of a correct amount |
| An example amount in the field | Codex | Declined: the field shows 0.00 |
| Say that a declined project cannot hold credit | Claude | Declined: the declined card on the home page says what comes next |
| Soften the button; link to the draft; how many replies are free and what $5 buys | Claude | Declined, as in the design rounds |

### Interrogate, Claude and Codex lanes

Both lanes tried to break the build at commit `2b41db21`. No run moved credit twice or moved a wrong amount.

| Finding | Lanes | Decision |
| --- | --- | --- |
| The result of a move was lost when the read on the next opening failed | Claude, Codex | Fixed: known amounts and the result stay |
| "Your amounts are unchanged" stayed beside amounts that a later read had changed | Claude, Codex | Fixed: the message follows the new amounts |
| A failed read in the background closed the credit page and dropped the typed amount | Claude | Fixed |
| In the planning chat on a phone, the browser's Forward closed Settings | Claude | Fixed in the shared Back handling |
| A second Enter just after a move put "Enter an amount." in place of the result | Claude | Fixed: the result stays |
| Credit held below one cent was not named when it kept the last cent from moving | Claude | Fixed |
| When a reply starts to hold the full balance, the form goes away with the typed amount | Codex | Kept: nothing can move, so AT-007.49's "replaces the form" applies. AT-007.51 keeps the typed amount for a smaller amount that can still move. The message names the refused amount and the held credit |
| Five breaks that no test caught: opening Settings during a move, an old read that arrives after a move, rounding of donated and held credit, the amounts after an amount that is too big, and bought credit | Claude, Codex | Tests added. Each break now fails its test |

### Interrogate, Gemini lane

This lane tried to break the build at commit `0c8e5afe`, after the fixes above.

| Finding | Decision |
| --- | --- |
| Credit held below one cent was named in one place only | Fixed: Settings, the credit page and a refused move say "less than $0.01" |
| "Try again" looked active during a move and did nothing, and the line about old amounts went away before the new amounts came | Fixed: the button is locked while it cannot act, and the line stays until a read succeeds |
| "Your amounts are unchanged" stood below "The amounts below may be old" | Fixed: a message beside amounts that may be old does not say that they are unchanged |
| After "Check again" on a page with nothing to move, the keyboard focus was lost | Fixed: it goes to the amount, or to the heading when there is no amount |
| Three breaks that no test caught: the focus ring on Back, focus after a failed move, and held credit counted as unused | Tests added. Each break now fails its test |

### Round 2, all three lanes

Claude ended with ALL WORKS. Codex and Gemini each found one interaction that did not work.

| Finding | Lanes | Decision |
| --- | --- | --- |
| The line that amounts may be old was in Settings only, not on the credit page | Codex; Claude and Gemini as a hint | Fixed: both show it, with "Try again" |
| Just after a move, a press of the button with an empty amount said nothing | Gemini | Fixed: "Enter an amount." shows, and the result of the move stays |

| Hint | Lanes | Decision |
| --- | --- | --- |
| Name the button "Account & credit", or show credit on the home page | Codex, Gemini | Declined here, as in round 1: it changes the header of every screen |
| After the link from one project to another, Back should return to the first project | Codex, Gemini | Declined: Back always shows Settings (AT-007.53), and after a move a button leads to the first project |
| Say who moved credit and where it went, also when the move still fits | Claude, Gemini | Declined here: the screen shows the current amounts. It needs the list of past moves |
| A list of past moves | Claude | Declined here: a new feature. Listed under Not done here in the pull request |
| Ask for confirmation before a move | Codex | Declined: the button names the amount, both amounts after the move show first, and a move can be undone |
| Hide the amounts after the move while a move is not confirmed | Codex | Declined: the message says that it is not known yet, and nothing can move |
| "Move all unused credit back" in place of "All"; "Move back to your organisation" | Codex, Claude | Declined: the line above says where the credit goes, and how much can move |
| Keep the amount of a failed move after leaving the page; link to the draft; name the declined project; "US$"; say what $5 buys; say what is left after credit is added; close Settings with a click beside it | Claude, Gemini | Declined, as in the earlier rounds or because the page already says it |

### Round 3, all three lanes, on the final build

Claude and Gemini ended with ALL WORKS. Codex named one interaction, which works as designed:

| Finding | Lanes | Decision |
| --- | --- | --- |
| Enter in the amount field moves the credit at once | Codex | Kept: AT-007.48 requires it, and the approved design declined the same request before. The amounts after the move show while the admin types, and a move can be reversed |

Claude's first hint, that the credit page shows no line about old amounts, was an effect of its own script, which printed only lines that were new since the page before. The line is there (AT-007.47 tests it, and Gemini saw it).

| Hint | Lanes | Decision |
| --- | --- | --- |
| Do not show the amounts after the move, or mark the amounts, while a move is not confirmed | Claude, Codex | Declined, as in round 2: the message says that it is not known yet |
| "Credit cannot be paid out" in place of "It cannot be paid out" | Claude | Declined: approved wording, and "It" follows two sentences about credit |
| Show the amount that can move back in the list | Codex | Declined: the list names the held amount |
| "Project" in place of "request" when there is no posted project | Gemini | Declined: an NGO posts a request, and the same line says that it becomes a project |
| Show the format message while typing | Gemini | Declined, as in round 1 |
| Back to the first project; credit on the home page; link to the draft; say what is left after credit is added; what $5 buys; the declined project; "US dollars" beside the amount; say that the balance changed when the move still fits | Claude, Codex, Gemini | Declined, as in the earlier rounds |

## A deleted project that still holds credit

Item 610, 2026-12-31. The server refuses every add to a deleted project, but the credit page offered Add. Ballots, screens and votes: `/mnt/project-files/ux-quorum/610/` in the project files.

Eight NGO admin personas voted, five on Claude and three on Codex. Gemini was left out because its weekly quota was nearly used up. Six of eight settles a choice.

| Choice | Votes | Result |
| --- | --- | --- |
| The credit page has no Add and no switch, or the switch stays with Add greyed out | 8 to 0 for no Add | Built: one sentence says why, and the form moves credit back |
| The row in Settings says "Deleted project", or does not change | 8 to 0 for "Deleted project" | Built |
| Is "You can still move its unused credit back" clear? | 4 yes, 4 no: it does not say where the credit goes | Changed: "back to your donated credit" |

| Hint | Decision |
| --- | --- |
| "Choose a project to add credit or move unused credit back" is not true of a deleted project (4 voters) | Declined: the line is about the whole list, the row says "Deleted project", and its page says what can be done |
| Say that the project leaves the list when its credit is back; say where to check the amount (2 voters) | Declined: the message after the move names the amount and the new donated credit |
| Say who deleted the project, and when | Declined: the credit answer does not hold it, and it does not change what the admin can do |
| The amount starts empty; the line about what credit pays for does not help here | Declined, as in the earlier rounds: the page is the same for every project |

When a project is deleted while its credit page is open, an add moves nothing, the message says that the project is deleted, and the page changes to the move back. An amount that was typed to add is cleared; an amount that was typed to move back stays.

The same eight personas then answered two questions on the built screens. Three or more "no" is a problem to fix.

| Question | Yes | Decision |
| --- | --- | --- |
| Does the page of a deleted project say what you can do, and where the credit goes? | 8 of 8 | Kept |
| Does the message after a refused add say what happened to the $10.00, and what you can do? | 6 of 8 | Kept, with one sentence more, because all eight asked for it: "You now have $180.00 of donated credit." The screen already uses this sentence after a move back |

| Hint | Decision |
| --- | --- |
| Say what happens to the credit held for a reply (4 voters) | Declined: it is the same line on every project, tested in the design rounds |
| Say whether a move back can be undone | Declined: the page says that a deleted project cannot take more credit |

### Interrogate, Claude and Codex lanes, commit 67823754

Gemini did not run: a small fix.

| Finding | Lane | Decision |
| --- | --- | --- |
| An amount typed to move back was erased when the project turned out to be deleted | Claude | Fixed, and AT-007.54 covers it |
| Settings opened again just after the project was deleted can offer Add from the amounts it already had, until the new read ends, or after it fails | Codex | Kept: until a read answers, the app cannot know of the deletion. AT-007.47 keeps the form usable on the known amounts, with a line that they may be old. An add moves nothing, says that the project is deleted, and the page then offers only the move back |
