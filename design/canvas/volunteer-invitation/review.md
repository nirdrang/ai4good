# Volunteer invitation and consent: review record

Requirement: REQ-007 (the concierge match and its consent gate). Screen: the invitation a volunteer opens after the ai4good team matches them to a project, with accept, the first-project terms, decline, and the accepted, declined and expired states, on a phone (390 by 844) and on desktop (1280 by 900).
Canvas: https://claude.ai/artifact/WfBYBWYPcoc1P6YVmv4zLB, version 13 (1797009317-5602).
Copy for screen build: `design/canvas/volunteer-invitation/project/` (all boards and `canvas.json`). The canvas player (`support.js`) is not committed.

## How this design was made

The coordinator started this item on 2026-12-11 after the founder asked to keep working through the boards without waiting. The screen design skill runs fully autonomously: the design lead makes the product calls and the founder reviews the screen once, at the pull request. Persona reviews on three model lanes took the place of a walkthrough. The thread "Design the volunteer home" designed the home card that leads here, and the two designs were aligned on 2026-12-11 (see Lead calls, 9).

## Boards

- `Main.dc.html`: the whole flow in one component, with props `device` (`phone` or `desktop`) and `start` (`first`, `signed`, `changed`, `expired` or `waiting`).
- `Main` (phone) and `Desktop`: the invitation for the volunteer's first project; the terms are not yet agreed.
- `PhoneSigned` / `DesktopSigned`: the volunteer agreed to the current terms on an earlier project (4 December 2026).
- `PhoneChanged` / `DesktopChanged`: the terms changed (version 3, 1 December 2026) since the volunteer agreed on 18 November 2026.
- `PhoneExpired` / `DesktopExpired`: the volunteer did not answer by the answer-by date.
- `PhoneWaiting` / `DesktopWaiting`: the volunteer accepted, and funding has not landed (after the pilot, when the NGO pays).

Sample: the volunteer Priya Raman; the project "Volunteer shift scheduling" for Harbor Community Kitchen, London, coordinator Dana Okonkwo. The pilot scope has no funding step. My projects, Public projects, the project page, the PRD workspace, Help, the sign-in page and the file viewer have their own designs; here they open a placeholder with a way back.

## What the screen does

1. The status chip reads "Invitation · waiting for your answer". The intro names the project, the organisation and the answer-by date, 17 December 2026.
2. The confirmed brief shows before the volunteer decides: the need, priority, the information involved, the owner, the users and the success measure. A dashed box says what comes only after accepting: the 2 reference files, the coordinator's name, and the project messages on the project page.
3. Desktop: the side column has the actions on top (a note above Accept, Accept, Decline, "Read the volunteer terms"), then the project facts (including the data tier), then "If you accept" (no deadline, no pay, public MIT code, ai4good pays the AI costs). Phone: the brief comes first, and a bottom bar holds Decline, Accept, the note and the terms link.
4. The note above Accept says whether the terms are needed, and that accepting tells the kitchen at once and the volunteer can still step back by telling the ai4good team.
5. First project: Accept opens "Before your first project" with the six terms points, the version and date, a tick box, "Agree and accept" and "Not now". Without the tick, "Agree and accept" says "Tick the box to agree before you accept." and moves focus to the box. On the phone the box and the buttons stay in a sticky footer.
6. Terms already agreed: Accept accepts in one step; the note says when the volunteer agreed.
7. Terms changed: Accept opens the terms with "What changed in version 3 (1 December 2026) since you agreed on 18 November 2026" and a "Changed" badge on point 5. The volunteer ticks again.
8. "Read the volunteer terms" opens the terms read-only, with Close and no tick box.
9. While accepting or declining, the button reads "Accepting…" or "Declining…" and the controls lock.
10. Accepted: the chip reads "Accepted · writing the requirements (PRD)". A panel says what is done, what is now (write the requirements with Dana Okonkwo, "Open the PRD workspace"), and what comes later (the build and the project AI key). The reference files appear with Open buttons, and the coordinator's name shows. "Open the project page" and "Contact the ai4good team" are there, with a line on how to step back.
11. Decline opens a dialog with four reasons (no time now, skills do not fit, not interested in this project, something else) and a note of at most 300 characters with a counter. "Something else" needs a note. The dialog says the kitchen never sees the reason, and that a decline cannot be undone. "Keep the invitation" or Escape leaves it and clears the choice.
12. Declined: the page shows the reason, the note if given, who sees them, "See other public projects" and "Contact the ai4good team".
13. Accepted, funding not landed: the chip reads "Accepted · waiting for the project to start". The panel says the project starts when its AI costs are paid for and there is nothing to do until then. The reference files stay locked and there is no PRD workspace button; the project page and Contact are there.
14. Expired: the page says the volunteer did not answer by 8 December 2026, the project went to another volunteer, and that this does not count against them, with "See other public projects" and "Contact the ai4good team".
15. Every dialog takes focus, keeps Tab and Shift+Tab inside, closes on Escape, and returns focus to the control that opened it. A tap outside closes the Account dialog and the read-only terms; it does not close a dialog that asks for a decision. The page heading takes focus on load, so reading keys scroll at once.
16. Account opens a dialog with Sign out; signed out, the page shows no navigation and offers Sign in.

## Persona reviews

Each persona drove the boards, served locally with the canvas player, with Playwright in a headless Chromium, and judged its own screenshots. Reports: `loop/items/AI4DEV-300/codex-review/round-N-<lane>.md`.

- Priya: a developer in Manchester who reads invitations on a phone. Codex, GPT-6.2 Sol, extra-high effort.
- Tom: a senior backend engineer in Berlin who uses the keyboard and is wary of legal terms. Gemini 4 Neon through the Antigravity CLI.
- Aisha: a junior developer in Lagos, English as a second language, worried about doing something wrong. Claude Opus.

| Round | Canvas | Does not work (Priya on Codex, Tom on Gemini, Aisha on Claude) | Changed after |
| --- | --- | --- | --- |
| 1 | v3 | 7, no report, 0 | Help became a real control; Escape after a tap outside; the tick resets after Not now; no account button or navigation when signed out |
| 2 | v4 | 5, 2, 1 | The phone footer no longer covers the tick box; reading keys scroll at load; focus after accept and after Public projects; tap outside the Account dialog |
| 3 | v5 | 1, no report, 1 | The terms dates agree; tap outside the read-only terms closes them |
| 4 | v6 | 2, dropped, 0 | Swipes on the phone bar scroll the page (the bar is sticky inside the scroller); Back from a placeholder keeps the scroll place |
| 5 | v7 | 1, dropped, 1 | The terms link is disabled while an answer is saved. Aisha's browser Back moves to screen wiring (real routes) |
| 6 | v8 | 7, dropped, 0 | None: every Codex item was a click made before the board appeared (wrapper boards render about 100 ms after the load event, measured); round 7 waited for the screen |
| 7 | v8 | 0, dropped, – | – |
| 8 | v9 (after the adversarial review) | 3, dropped, 0 | The wordmark opens My projects; a tap outside closes every dialog except while saving |
| 9 | v10 | 1, dropped, 0 | Closing Decline keeps the reason and note |
| 10 | v11 | 1, dropped, 0 | The invitation says when the files open (after the project starts; in the pilot that is at once) and who pays after the pilot |
| 11 | v12 | 0, dropped, 0 | – |

Gemini (Tom): round 1 ended with no report (it ran its scripts in the background); round 2 reported; in round 3 a command was refused near the end and the report was lost. After the Antigravity CLI updated itself at 15:36 UTC, its auto mode refused every shell command, and the safety check refuses the skip-permissions flag, so the lane dropped from round 4 on. Gemini's two round 2 defects were also found by Codex.

## Lead calls (under the founder's delegation, for review)

Calls marked PRD changed the requirement text (decision d111); the rest stay on the boards.

1. PRD. The brief shows before consent; the reference files, the coordinator's name, the project messages and all access come only after consent and the first-project terms. Reason: informed consent needs the brief, and AT-007.12 fires the terms at the consent click. A second model (Claude Sonnet) preferred showing the brief only after the terms; the lead kept brief first. The earlier text said the terms precede "any project introduction"; it now says any project access or Tier-2 introduction, and the brief shows without Tier-2 data.
2. The first-project terms are a tick-box dialog at the first Accept, not a separate page. Reason: one action from the invitation, and the volunteer sees what they are agreeing to and why at that moment.
3. After the terms are agreed, accept is one step, with the binding words next to the button ("the kitchen is told at once"). Sonnet agreed. A confirm step was declined: the requirement asks for one-action consent.
4. A material change of the terms shows what changed and a "Changed" badge, and asks again.
5. PRD. A decline takes one of four reasons and an optional note of at most 300 characters (needed for "something else"); only the ai4good team sees it.
6. PRD. The invitation has an answer-by date seven days after it is sent; then it expires and the expiry is logged.
7. PRD. Kickoff stays on funding. In the pilot the platform pays, so funding lands at consent and the accepted state is "Accepted · writing the requirements (PRD)" at once. Without funding, the screen shows "Accepted · waiting for the project to start" (added after the adversarial review).
8. The volunteer's header in the pilot: My projects, Public projects, Account.
9. Phone: a bottom bar with the actions; desktop: the actions on top of the side column. Aligned with the volunteer home design: its card "Read the invitation" (`invitation-open`) leads here, and accept and decline happen only here.
10. The data tier shows in the project facts.
11. A read-only "Read the volunteer terms" link, so the terms can be read before deciding (round 2 hint).

## Persona suggestions applied

- Round 1: Help became a real control; a tap outside the dialog plus Escape no longer leaves the page in a wrong state; the tick resets after "Not now"; no account button or navigation when signed out.
- Round 2: the phone footer no longer covers the tick box; reading keys scroll at load; focus after accept and after Public projects returns where expected; the read-only terms link; the note above Accept on desktop; "Back to the project"; "Something else" needs a note; Contact on the expired page; brief first on the phone; desktop actions on top.
- Round 3: a tap outside the read-only terms closes them; plainer chip and locked-files texts; full dates with the year; the decline "who sees" text names the note only when there is one; the expired page says it does not count against the volunteer; the terms dates agree (signed volunteer agreed to the current version on 4 December 2026), and the change note names the version and its date.
- Rounds 6 to 10: the wordmark opens My projects; a tap outside closes every dialog except while saving (two lanes expected it); closing Decline keeps the reason and note; the waiting board says who pays after the pilot and when files open; the brief shows the open question the NGO kept ("Still to decide").
- Round 4: "You cannot undo a decline" stands alone in bold; the declined page offers "Contact the ai4good team"; the locked box says the messages are on the project page; after accepting changed terms the Done line names version 3.

## Persona suggestions not taken

- Show the sample volunteer's own name (persona names differ from the sample): sample data.
- A confirm step after one-step accept: the requirement asks for one-action consent; the binding words sit beside the button instead.
- A time estimate in evenings, or a way to ask about scope before accepting: there is no data for an estimate yet; Contact the ai4good team is on the page after accept and on the expired and declined pages. Screen wiring may add a question channel if the pilot asks for one.
- The full legal terms and the jurisdiction: legal terms wait for counsel (roadmap RM-1); see Known gaps.
- A time and time zone on the answer-by date: screen wiring stores the date as a time and shows it in the volunteer's own time zone.
- A before-and-after view of the changed terms: the change note names the change; one point changed.
- "No delivery deadline" next to the buttons on the phone: the bar is already a quarter of the screen (Aisha asked for a shorter bar); "If you accept" says it.
- A shorter phone bar and a hint beside "Agree and accept" before pressing: hints for screen build.
- A tap outside a decision dialog closes it: kept closed on purpose, so a decision is not lost by a stray tap.
- The invitation date on the expired page: a hint for screen wiring, which has the date.
- "Accept and notify the kitchen" as the one-step button label (Codex, every round from 3): the note beside the button says it; one label for Accept keeps the phone and desktop patterns the same. Screen build may revisit with the real button width.
- A cue that the phone terms sheet scrolls (Codex and Claude): a hint for screen build, which owns the sheet's real scroll styling.
- A softer focus ring on the page heading (Claude): focus on the heading lets reading keys scroll at once (round 2 defect); screen build styles the ring.
- An "I do not feel ready yet" decline reason (Claude): the four reasons stay; "Something else" with a note covers it, and the admin reads the note.
- Account dialog focus on Close instead of Sign out (Claude, round 11): a hint for screen build.

## Completion call

The screen is complete in both sizes. Both completed lanes ended with ALL WORKS on all ten boards at version 13, and every acceptance test of section H names handles that exist on the boards. Nothing moves to screen build except the hints listed above and browser Back (real routes come with screen wiring).

## Known gaps

- The pilot's funding at consent is an operating step of the pilot money mode; REQ-006 and REQ-005.5 do not yet say it.
- The volunteer IP attestation the PRD names for the first-match disclaimer is not among the board's terms points yet; screen wiring takes the final legal text.
- The terms text is a sample of the six points the PRD names, not legal text (RM-1).
