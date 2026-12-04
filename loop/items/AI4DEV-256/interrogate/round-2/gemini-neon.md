Eight findings reproduced against the built shell (`design/astra/dist` served on `http://127.0.0.1:4392`). All repro scripts are saved under [repros/](file:///tmp/claude-0/interrogate-256/wt-neon/repros/) (untracked; nothing staged or committed).

---

## Findings

### 1. Public list scrolls the heading out of view when the user's own first card is taller than the remaining viewport (Intent 5)

In [IntakeScreen.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/IntakeScreen.tsx#L179), `card.scrollIntoView({ block: "nearest" })` scrolls the list container down whenever the user's card (even when it is already first in the list) extends past the bottom of the scroll area — e.g. with an 893-character description on a 390×844 phone or a 1,882-character description on a 1280×900 laptop (both within the 2,000-character limit). That pushes `"Projects looking for help"` behind the fixed 68 px header on phone and completely off-screen on laptop.

- **Exact command** (with `python3 -m http.server 4392 --directory design/astra/dist --bind 127.0.0.1` running):
  ```bash
  node repros/repro-1-public-list-heading.cjs
  ```
  Repro file: [repro-1-public-list-heading.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-1-public-list-heading.cjs)
- **Output it printed:**
  ```text
  phone 390x844 (893 chars): {"scrollTop":68,"headerBottom":69,"h2Top":21,"h2Bottom":51,"headingVisible":false,"activeElement":"H3: Community kitchen rota"}
  laptop 1280x900 (1882 chars): {"scrollTop":152,"headerBottom":69,"h2Top":-51,"h2Bottom":-21,"headingVisible":false,"activeElement":"H3: Community kitchen rota"}
  ```
- **Output the intent requires:**
  `scrollTop: 0`, `headingVisible: true` (`h2Top >= headerBottom`), and `activeElement: "H3: Community kitchen rota"` — the public list opens at its top with the heading in view and the user's own card focused without scrolling the heading out of view.

---

### 2. `"Saved ✓"` renders at the far left edge instead of beside the field counter (Intent 4)

In [IntakeForm.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/IntakeForm.tsx#L107-L125), `<Count>` places `ml-auto` on the counter `<span>` instead of wrapping `Saved ✓` and the counter together (or placing `ml-auto` on `Saved ✓`). Whenever there is no field error on the left, `Saved ✓` sits at the far left edge of the form while the counter sits at the far right edge — separated by 260 px on a 390 px phone and 546 px on a 1280 px laptop.

- **Exact command:**
  ```bash
  node repros/repro-2-saved-mark-position.cjs
  ```
  Repro file: [repro-2-saved-mark-position.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-2-saved-mark-position.cjs)
- **Output it printed:**
  ```text
  phone 390x844 {"savedLeft":16,"savedRight":73,"counterLeft":333,"counterRight":374,"horizontalGapPx":260}
  laptop 1280x900 {"savedLeft":152,"savedRight":209,"counterLeft":755,"counterRight":796,"horizontalGapPx":546}
  ```
- **Output the intent requires:**
  `horizontalGapPx` should be a small inline gap (e.g. ~8 px, matching `gap-2`) so `"Saved ✓"` sits immediately beside the counter on both phone and laptop.

---

### 3. `"Saved ✓"` reappears on a text field after the user selects an urgency option (Intent 4)

In [IntakeForm.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/IntakeForm.tsx#L131-L132) and [IntakeForm.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/IntakeForm.tsx#L314-L317), `lastField` is only updated on title/description `onChange` and is never cleared when the user selects an urgency radio option. Selecting an urgency option transitions `state.save` from `"saving"` (hiding `Saved ✓`) back to `"saved"`, causing `"Saved ✓"` to reappear on the title row even though the user just clicked urgency and did not type in the title field.

- **Exact command:**
  ```bash
  node repros/repro-3-saved-mark-urgency.cjs
  ```
  Repro file: [repro-3-saved-mark-urgency.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-3-saved-mark-urgency.cjs)
- **Output it printed:**
  ```text
  after typing title: Saved | 12 / 80
  while saving urgency, field-saved count: 0
  after urgency saved (did not type in title): Saved | 12 / 80
  ```
- **Output the intent requires:**
  After changing urgency, `field-saved` count should remain `0` on the title and description counters (`"Saved ✓"` never appears beside a field the user did not just type in).

---

### 4. Deleting a project and posting another with the same title generates duplicate project IDs, corrupting edit and delete (Intent 2)

In [intake-fixture-port.ts](file:///tmp/claude-0/interrogate-256/wt-neon/design/astra/src/intake-fixture-port.ts#L129-L157), `post()` generates IDs using `projects.length + 1`, while the newly added `deleteProject()` splices from `projects`. Deleting project 1 of 2 and posting a 3rd project with the same title produces two projects with the identical ID `harbor-food-parcels-2`. Editing the 2nd card then renames both cards on `Your projects` while overwriting the wrong card in `publicList()`; deleting one card removes both cards from `Your projects` (`0` remaining) while leaving an orphaned `"Your project"` card on `Public projects` that cannot be edited or deleted.

- **Exact command:**
  ```bash
  node repros/repro-4-duplicate-id-after-delete.cjs
  ```
  Repro file: [repro-4-duplicate-id-after-delete.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-4-duplicate-id-after-delete.cjs)
- **Output it printed:**
  ```text
  project IDs after delete + post: ["harbor-food-parcels-2","harbor-food-parcels-2"]
  after editing 1 card -> home titles: ["Renamed third","Renamed third"] | public own titles: ["Food parcels","Renamed third"]
  after deleting 1 card -> home project count: 0 | public own cards still visible: ["Food parcels"]
  ```
- **Output the intent requires:**
  Each posted project receives a unique ID (e.g. `["harbor-food-parcels-2","harbor-food-parcels-3"]`); editing 1 card updates only that card on both `Your projects` and the public list (`["Food parcels","Renamed third"]` on both); deleting 1 card leaves `home project count: 1` matching the 1 remaining public card.

---

### 5. Pressing `Escape` while a confirmed delete is in progress dismisses the confirmation dialog, yet deletes the project anyway (Intent 2)

In [CardEdit.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/CardEdit.tsx#L51-L58), the `Escape` key listener calls `setConfirming(false)` without checking `busy`. Pressing `Escape` after confirming `Delete the project` immediately hides `project-delete-confirm` and brings back the `Delete the project` button (as if kept), and ~1.4 seconds later the project and its public card are deleted anyway.

- **Exact command:**
  ```bash
  node repros/repro-5-escape-during-delete.cjs
  ```
  Repro file: [repro-5-escape-during-delete.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-5-escape-during-delete.cjs)
- **Output it printed:**
  ```text
  mid-delete after Escape -> confirmCount: 0 | deleteBtnVisible: true
  1.5s later -> homeNotice: Project deleted. Its public card and planning chat are gone. | remainingProjects: 0
  ```
- **Output the intent requires:**
  Once deletion is confirmed and in flight (`busy === true`), `Escape` must not dismiss `project-delete-confirm` (`confirmCount: 1 | deleteBtnVisible: false`), matching the disabled `Keep the project` button.

---

### 6. Header navigation and Account controls stay enabled while saving or deleting a card, allowing navigation away followed by a forced jump back to `Your projects` (Intent 2)

In [CardEdit.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/CardEdit.tsx#L47), `busy` is local state rather than shared in `IntakeState`, so `Header` in [IntakeScreen.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/IntakeScreen.tsx#L76) leaves `Projects` (phone), `Your projects`, `Public projects`, and `Account` enabled during `saveCard` / `deleteProject`. Clicking `Public projects` mid-save shows the stale pre-save card, and on phone tapping `Projects` then `Start a new project` opens the intake form — and in both cases, when `card-saved` finishes in [use-intake.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/use-intake.ts#L254-L262), the user is yanked back to `Your projects`.

- **Exact command:**
  ```bash
  node repros/repro-6-nav-during-card-edit.cjs
  ```
  Repro file: [repro-6-nav-during-card-edit.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-6-nav-during-card-edit.cjs)
- **Output it printed:**
  ```text
  laptop mid-save: {"navPublicDisabled":false,"accountDisabled":false,"headingBefore":"Projects looking for help","midFlightTitle":"Volunteer scheduling","headingAfter":"Your projects"}
  phone mid-save: {"backDisabled":false,"headingBefore":"Tell us what you need","headingAfter":"Your projects"}
  ```
- **Output the intent requires:**
  `navPublicDisabled: true`, `accountDisabled: true`, and `backDisabled: true` while `saveCard` (or `deleteProject`) is running, matching `CardPreview` during `posting` so the user cannot navigate into stale views or get redirected out of another screen.

---

### 7. Validation error alert on `Edit the public card` says `"Before the preview: ..."` even though there is no preview (Intent 2)

In [CardEdit.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/CardEdit.tsx#L219), validation calls `errorSummary(problems)` from [model.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/model.ts#L62-L65), which hardcodes the prefix `"Before the preview: "`. Clearing the title on `Edit the public card` and pressing `Save the public card` displays `"Before the preview: Add a project title."`.

- **Exact command:**
  ```bash
  node repros/repro-7-card-edit-error-wording.cjs
  ```
  Repro file: [repro-7-card-edit-error-wording.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-7-card-edit-error-wording.cjs)
- **Output it printed:**
  ```text
  CardEdit validation alert: ["Before the preview: Add a project title."]
  ```
- **Output the intent requires:**
  The edit view saves directly with no preview step, so the alert should not refer to a preview (e.g. `"Before you save: Add a project title."`).

---

### 8. Closing delete confirmation drops keyboard focus to `BODY` (and Account `Escape` dismisses it underneath), and a prior `"Draft discarded."` status lingers alongside the save confirmation on `Your projects` (Intent 2)

1. In [CardEdit.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/CardEdit.tsx#L276) and [CardEdit.tsx](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/CardEdit.tsx#L51-L58), closing `project-delete-confirm` via `Keep the project` or `Escape` drops focus to `document.body` instead of returning it to `project-delete`; and if the Account dialog is opened while `project-delete-confirm` is visible, pressing `Escape` dismisses both dialogs at once.
2. In [use-intake.ts](file:///tmp/claude-0/interrogate-256/wt-neon/src/components/project-intake/use-intake.ts#L246-L270), `edit-card`, `card-saved`, and `project-deleted` never clear `state.discarded`, so discarding a draft and then saving an edit displays both `"Saved. The public card for “Volunteer rota” is updated."` and `"Draft discarded."` at the same time on `Your projects`.

- **Exact command:**
  ```bash
  node repros/repro-8-card-edit-focus-and-stale-notice.cjs
  ```
  Repro file: [repro-8-card-edit-focus-and-stale-notice.cjs](file:///tmp/claude-0/interrogate-256/wt-neon/repros/repro-8-card-edit-focus-and-stale-notice.cjs)
- **Output it printed:**
  ```text
  {"focusAfterKeep":{"tag":"BODY","testid":null},"focusAfterEsc":{"tag":"BODY","testid":null},"deleteConfirmAfterAccountEsc":0}
  Your projects status messages after discard + edit-save: ["Saved. The public card for “Volunteer rota” is updated.","Draft discarded."]
  ```
- **Output the intent requires:**
  - `focusAfterKeep` and `focusAfterEsc` return focus to `{"tag":"BUTTON","testid":"project-delete"}`, and `Escape` in Account only closes Account (or opening Account closes the inline confirm before Escape).
  - After saving an edit, `Your projects` shows only the confirmation notice `["Saved. The public card for “Volunteer rota” is updated."]`, not a stale `"Draft discarded."` banner.

---

## Commands Run and Outputs

1. `git diff --stat f66ae51..e5534bb && git status --short`
   - Exit 0: 17 files changed, 695 insertions(+), 110 deletions(-); clean working tree.
2. `git diff f66ae51..e5534bb`
   - Exit 0: Full 1,325-line diff inspected.
3. `ls -la src/components/project-intake/ && bun run at:verify req-003 --tier loop --expect`
   - Exit 0: `19 P0: 18 green, 1 red, 0 missing` (`AT-003.18` declared red `capability-pending`; `AT-003.01..05, 12, 14, 16, 17, 19..25, 27, 28` all green; `EXPECTED: the run matches .../tests/at/expected/req-003.json exactly`).
4. `bun run design:astra:build`
   - Exit 0: `✓ 2033 modules transformed.` / `✓ built in 4.47s` into `design/astra/dist`.
5. `python3 -m http.server 4392 --directory design/astra/dist --bind 127.0.0.1` (background daemon, stopped after runs)
   - `Serving HTTP on 127.0.0.1 port 4392 (http://127.0.0.1:4392/) ...`
6. `grep -rn -iE "intake|discovery" src/components/project-intake/ design/astra/src/IntakeShell.tsx design/astra/src/intake-fixture-port.ts` and `grep -rn -iE "intake|discovery" design/astra/src/`
   - Exit 0: Verified no remaining `"Intake"` or `"Discovery"` user-facing strings in `src/components/project-intake/`, `IntakeShell.tsx`, or `intake-fixture-port.ts`.
7. `node -e "const { chromium } = require('playwright'); console.log('playwright ok:', typeof chromium.launch);"`
   - Exit 0: `playwright ok: function`
8. `bun run at:check`
   - Exit 2: `usage: bun run at:check req-0NN`
9. `bun run at:check req-003 && bun run design:astra:check && bun run typecheck`
   - Exit 0: `RESULT: 19 P0 ids in bijection` and `typecheck OK: all four projects clean`.
10. `git log -n 5 --oneline e5534bb` and `git show --no-patch e5534bb`
    - Exit 0: Confirmed HEAD `e5534bb` above `f66ae51`.
11. Exploratory Playwright probes (`node repro_probe.cjs`, `node repro_probe2.cjs`, and inline Playwright check on preview/account/signed-out views):
    - Confirmed no findings on:
      - Intent 1 breakpoint (`width=390` and `767` show `intake-next-steps`, `intake-leave-out`, and `intake-private-details` as closed `<details>` folds with no `<aside>`; `width=768` and `1280` show the full notice and `<aside>` side panel).
      - Intent 3 visible wording & `aria-label` audit across all views (`signed-out-list`, `home-empty`, `home-draft`, `form-expanded`, `form-errors-and-saved`, `preview-clean`, `preview-block`, `preview-warn`, `home-posted`, `card-edit`, `card-edit-block-delete`, `home-after-long-save`, `discovery-chat`, `public-list-from-chat`, `account-dialog`, `signed-out`): `Wording hits: []`.
      - Intent 6 phone layout check at 390×844 across all views listed above (all interactive buttons/inputs/textareas/summaries/urgency-options/confirmation >= 44 px tall and no horizontal overflow): `Layout issues: []`.
      - Intent 2 contact-detail hints/blocking for email, phone, and street address, soft warnings for name/health allowing save, and description + urgency updates trimming and persisting to the public list.
      - Intent 5 lower card in `PublicList` (oldest of 3 cards on 390×844): `scrollTop: 280`, `cardTop: 404.75`, `cardBottom: 843.625`, `activeText: "Volunteer scheduling"`.
12. `rm -f repro_probe.cjs repro_probe2.cjs` — Exit 0.
13. `node repros/repro-1-public-list-heading.cjs` — Exit 0 (output in Finding 1).
14. `node repros/repro-2-saved-mark-position.cjs` — Exit 0 (output in Finding 2).
15. `node repros/repro-3-saved-mark-urgency.cjs` — Exit 0 (output in Finding 3).
16. `node repros/repro-4-duplicate-id-after-delete.cjs` — Exit 0 (output in Finding 4).
17. `node repros/repro-5-escape-during-delete.cjs` — Exit 0 (output in Finding 5).
18. `node repros/repro-6-nav-during-card-edit.cjs` — Exit 0 (output in Finding 6).
19. `node repros/repro-7-card-edit-error-wording.cjs` — Exit 0 (output in Finding 7).
20. `node repros/repro-8-card-edit-focus-and-stale-notice.cjs` — Exit 0 (output in Finding 8).
21. `git status --short` — Exit 0: `?? repros/`.
