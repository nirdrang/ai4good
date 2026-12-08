# Architecture for the intake screen build (AI4DEV-256)

Goal: the real intake screen components in `src/components/project-intake/`, running on sample data in the
fixture shell, with AT-003.19 to .25 and .27 green at the loop tier.

Specification: `design/canvas/project-intake/project/Main.dc.html` (read all of it, logic included) and
`design/canvas/project-intake/review.md`. Acceptance text: `.taskmaster/docs/acceptance/at-req-003.md`
lines 41-49. Copy the canvas's words exactly (headings, hints, errors, button labels, warning sentences).
Copy only its `data-testid` names. Rebuild everything else in the app's stack: React, Tailwind with the tokens in
`src/styles.css` (bg-background, text-foreground, border-border, text-muted-foreground, destructive, etc.; amber
and red notice colours may use Tailwind palette classes such as `bg-amber-50 border-amber-500 text-amber-900`),
and shadcn/ui components in `src/components/ui/` (Button, Input, Textarea, Checkbox, RadioGroup, Dialog). No
inline styles, no canvas class names, no comments beyond what CLAUDE.md allows (almost none).

Out of scope: the member-without-admin-role boards (AT-003.26 is retired; members wait until after the pilot),
TanStack routes and edge functions (screen wiring), the old Astra `Intake` in `design/astra/src/screens.tsx` (leave it).

## Data shape

`src/components/project-intake/port.ts`

```ts
export type Urgency = "urgent" | "soon" | "flexible";
export type ProjectId = string & { readonly __brand: "ProjectId" };
export type Viewer = { name: string; email: string; orgName: string };      // the admin; null = signed out
export type DraftText = { title: string; description: string; urgency: Urgency | null };
export type PostedProject = { id: ProjectId; title: string; description: string; urgency: Urgency };
export type PublicCard = {
  id: ProjectId; title: string; description: string; urgency: Urgency | null;
  orgName: string; state: "intake" | "open"; posted: string /* "Posted today", "Posted 3 days ago" */; mine: boolean;
};
export type IntakeSnapshot = { viewer: Viewer | null; draft: DraftText | null; projects: PostedProject[] };
export type IntakeRefusal = { kind: "personal-details" | "invalid" | "signed-out" | "unavailable"; message: string };
export type Result<T> = { ok: true; value: T } | { ok: false; refusal: IntakeRefusal };

export interface IntakePort {
  load(): Promise<Result<IntakeSnapshot>>;
  /** Saves the one draft. A draft whose title and description are both blank is deleted instead. */
  saveDraft(draft: DraftText): Promise<Result<DraftText | null>>;
  discardDraft(): Promise<Result<null>>;
  /** Posts the trimmed draft, makes its intake card public and starts Discovery. Refuses contact details. */
  post(input: { title: string; description: string; urgency: Urgency }): Promise<Result<PostedProject>>;
  publicList(): Promise<Result<PublicCard[]>>;       // newest first
  discoveryOpening(projectId: ProjectId): Promise<Result<string>>;  // the AI's first message
  signOut(): Promise<void>;
}
```

`src/components/project-intake/model.ts`: pure functions, no React. Port the canvas logic faithfully,
it was tuned over seven persona rounds and three adversarial reviews:

- `URGENCIES`: a readonly table `{ key, label, sub, chip }` for the three urgencies (canvas `urgencyList`).
- `textLength(s)`: grapheme count via `Intl.Segmenter`.
- `TITLE_MAX = 80`, `DESCRIPTION_MAX = 2000`.
- `formProblems(draft): { title?: string; description?: string; urgency?: string }` with the canvas messages.
- `fieldCheck(text): { contacts: ContactKind[]; name: string; health: string }` where
  `ContactKind = "an email address" | "a phone number" | "a street address"` (canvas `contacts`, `isPhone`,
  `addressRes`, `nameIn`, `healthIn`, including the skip list and the rule that address words never count as a name).
- `fieldHint(field: "title" | "description", check)`: the hint text and its tone (`"block" | "warn" | null`).
- `reviewNotice(title: FieldCheck, description: FieldCheck)`: either `{ kind: "block", what, where, verb }`,
  `{ kind: "warn", text, where }` or `null`, with the canvas sentences.

`src/components/project-intake/use-intake.ts`: one reducer as the state machine. State:

```ts
type View = "home" | "form" | "review" | "discovery" | "list" | "signed-out";
type IntakeState = {
  phase: "loading" | "ready" | "failed";
  viewer: Viewer | null;
  view: View;
  draft: DraftText;          // the form's text; empty strings and null urgency when there is no draft
  hasDraft: boolean;         // a saved, non-empty draft exists
  draftStep: "form" | "review";
  save: "idle" | "saving" | "saved";
  tried: boolean;            // the preview button was pressed with problems
  ack: boolean; ackTried: boolean;
  posting: boolean;
  confirmingDiscard: boolean; discarded: boolean;
  projects: PostedProject[]; current: ProjectId | null; justPosted: boolean;
  listFrom: "discovery" | null; cards: PublicCard[] | null;
  opening: string | null;    // the AI's first message for the current project; null while it is written
  accountOpen: boolean;
};
```

Effects own the port calls: autosave (debounced; "Saving…" shows from the first keystroke until the save
resolves), post (all edit controls, Account, the navigation and the back buttons are disabled while it runs),
the public list load, and the opening message. A blank title and description clears `hasDraft` and calls
`saveDraft`, which deletes the draft. Any edit clears `ack`, `ackTried` and `discarded`.

## Components

`IntakeScreen({ port, start = "home", onSignIn })`: the header, the body and the Account dialog.
`start: "list"` opens the public list (the signed-out visitor's page). `onSignIn` is called by `sign-in-again`;
the host decides what signing in means (the fixture shell signs the sample admin back in; screen wiring routes
to the sign-in screen). Phone or desktop layout comes from `useIsMobile()` in `src/hooks/use-mobile.tsx`
(phone below 768 px): render one layout, never both, so each `data-testid` exists once.

Files, one per view: `ProjectsHome.tsx`, `IntakeForm.tsx`, `CardPreview.tsx`, `DiscoveryStart.tsx`,
`PublicList.tsx`, `SignedOut.tsx`, `AccountDialog.tsx`, plus `IntakeScreen.tsx`, `testids.ts` (every
`data-testid` as a constant, as `src/components/prd-workspace/testids.ts` does), and `index.ts`.

Behaviour that the tests check (see the canvas for the rest):

- On every view change: scroll the body to the top and focus that view's `h2` (tabIndex -1), unless the Account
  dialog is open.
- Account: shadcn `Dialog` (Radix) gives focus on open, the Tab trap, Escape and focus return to `account-button`.
  Its content: "<name> (sample account)" is canvas wording for the sample; in the component show the viewer's name
  without "(sample account)", then email, "<org> · Admin", `sign-out`, `account-close`.
- Discard confirmation: inline `role="alertdialog"` region, focus on `project-draft-discard-no`; No or Escape
  returns focus to `project-draft-discard`; Yes discards, shows `project-draft-discarded`, focuses the heading.
- Preview with problems: stay on the form, show the errors and `intake-error-summary`, focus the first field with
  a problem and keep its error in view (canvas `focusFirstProblem`).
- Enter in the title opens the preview.
- `View your public card` (`project-card-link`) and `intake-card-link` open the list, scroll to that project's
  `public-intake-card` and focus its `h3` (tabIndex -1); `list-back-to-chat` sits inside that card after the
  heading text, so the next Tab reaches it.
- Every control is at least 44 px high (`min-h-11`), and nothing scrolls sideways at 390 px
  (`overflow-wrap:anywhere` on user text, `min-w-0` on flex children).
- The screen fills its container (`h-dvh` or `h-full` with an internal scrolling body), like the canvas root.

## The fixture shell

`design/astra/src/intake-fixture-port.ts`: sample data and an in-memory `IntakePort` only, no screen logic.
Scenarios via `?scenario=`: `intake-empty` (admin Dana Okonkwo, dana@harborkitchen.org, Harbor Community Kitchen,
no draft, no projects), `intake-filled` (the canvas sample draft with urgency `soon`), `intake-posted` (one posted
project "Volunteer scheduling"), `intake-signed-out` (viewer null, start on the list). The two other public cards
and the scripted Discovery opening are the canvas's. Pace `test` (default) and `demo`: save takes 300 ms (demo
800), post takes 1500 ms (demo 1100), the opening takes 300 ms (demo 900). `post` repeats the contact-detail
check with `fieldCheck` and refuses with `personal-details`, as the edge function will.

`design/astra/src/App.tsx` and `components.tsx`: a new route `project-intake` that renders
`<IntakeScreen>` full page (no Astra header or sidebar), with the port and `start` chosen from the scenario.
Leave every other route alone.

## Tests

`tests/at/suites/req-003/_screen.ts`: a helper in the style of `tests/at/suites/req-036/_screen.ts` that opens
`shellUrl(base, scenario, "project-intake")` through `useScreenDriver({ viteConfig: "design/astra/vite.config.ts",
enabled: TIER === "loop" })` at the `phone` or `desktop` viewport, and small helpers built on `ScreenPage`.

`tests/at/suites/req-003/h-intake-screen.test.ts`: each of AT-003.19, .20, .21, .22, .23, .24, .25, .27 with a
`loop` body that proves its Given/When/Then from the acceptance text, and `default` pending
(`sut-missing`, "the intake screen is wired to edge functions in screen wiring"). Use `surface: "ui"` and a loop
timeout of 60 s. Assert what a user sees (test ids, text, focus, disabled state, boxes), never internals.
Run phone and desktop where the acceptance text names a size; otherwise phone.

`tests/at/expected/req-003.json`: the loop tier lists the eight ids as green; the integration tier keeps them
pending.

## Success

- `bun run at:verify req-003 --tier loop --expect` exits 0 with the eight ids green.
- `bun run design:astra:check` (or `bunx tsc -p design/astra/tsconfig.json --noEmit`) and the repository's
  `bun run lint` (if it exists) pass on the changed files.
- Commit in small units on branch `ai4dev-256-writer`: model and port, components, shell, tests. Each commit
  message cites AI4DEV-256 and ends with the attribution lines given in the kickoff.
