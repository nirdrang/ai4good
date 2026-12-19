# Volunteer home build: shape

Goal: the volunteer home and its profile editor, built in the app's stack on sample data, so the screen tests AT-014.08 to .16 turn green at the loop tier.

## Data (src/components/volunteer-home/model.ts, port.ts)

- `HomeSnapshot` = `signed-out` | `ready { volunteer, invitation | null, project | null, profile, notice: "declined" | null }`.
- `Volunteer` = name, email, GitHub login and URL.
- `Invitation` = project id, title, NGO name, cause, public summary, needed skills, matchedOn, answerBy (ISO dates; days left derived in model.ts from an injected today).
- `AssignedProject` = id, title, NGO name, `repoUrl: string | null` (null until the PRD workspace first opens), `step: "prd" | "design"`, `prdStarted: boolean` (start vs keep writing), `questions: { total, answered, unread, waiting: { text, askedOn }[] }`.
- `Profile` = GitHub figures (public repos, contributions this year, top languages), skills, causes (ids from the platform's cause set), hours (1-40), bio (<= 500).
- `ProfileDraft` + pure `validateDraft` returning a list of `{ field, message }`; skill add returns `added | duplicate | too-long | empty`.
- `VolunteerHomePort`: `load()`, `saveProfile(draft)`, `signOut()`, `signIn()`. Navigation out of the screen (invitation page, PRD workspace, answers, UI Design, read-only PRD, project page) goes through an `onOpen(target)` prop; the screen never decides what those pages are.

## Navigation (navigation.ts)

A reducer over `page: home | profile | signed-out`, `account: open | closed`, `discard: { intent } | null`, `lockedNoteExpanded`. Every way out of the editor is one `intent` (cancel, back, nav-work, account-work, account-sign-out, header-home, browser-back); a dirty draft (differs from saved) turns the intent into a discard prompt. Browser Back: each page change pushes a history entry; popstate from the dirty editor opens the discard prompt and restores the entry. `header-home` returns to the home and scrolls to its top.

## Shell (design/astra only)

Sample data and a fixture port in design/astra/src/volunteer-home-*.ts, scenarios via `?scenario=` (invited, new, prd, prd-unread, design, profile, declined). Placeholders for the outside pages with the canvas's "Act as if I accepted / declined / closed the PRD / read the answers" buttons, which mutate the fixture world. No screen logic there.
