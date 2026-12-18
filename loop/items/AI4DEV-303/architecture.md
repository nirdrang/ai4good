# Architecture for the volunteer invitation screen build (AI4DEV-303)

Goal: the real volunteer invitation and consent screen in `src/components/volunteer-invitation/`, running on
sample data in the fixture shell, with AT-007.33 to .44 green at the loop tier.

Specification: `design/canvas/volunteer-invitation/project/Main.dc.html` (read all of it, logic included; the other
boards only set its `device` and `start` props) and `design/canvas/volunteer-invitation/review.md` (what the screen
does, lead calls, and the hints left for screen build). Acceptance text: `.taskmaster/docs/acceptance/at-req-007.md`
section H (AT-007.33 to .44). Copy the canvas's words exactly (headings, notes, errors, button labels, dates as the
canvas writes them). Copy only its `data-testid` names. Rebuild everything else in the app's stack: React, Tailwind
with the tokens in `src/styles.css`, and shadcn/ui components in `src/components/ui/` (Button, Checkbox, RadioGroup,
Textarea, Dialog, Sheet if the phone terms sheet needs it). No inline styles, no canvas class names, and almost no
comments (project CLAUDE.md: only a constraint forced by a vendor or platform, or a doc comment on a public API).

Precedents to follow for layout of files, the fixture port and the tests: `src/components/org-home/` (screen,
`port.ts`, `testids.ts`, `next-screens.ts` placeholders, `AccountDialog.tsx`), `design/astra/src/org-home-*.ts`,
and `tests/at/suites/req-002/_screen.ts` with `g-org-home-screen.test.ts`.

Out of scope: TanStack routes and edge functions (screen wiring), browser Back (real routes come with screen
wiring), the volunteer home card that links here (its own design), real terms text (RM-1).

## Data shape

`src/components/volunteer-invitation/port.ts` (types may live in `model.ts` if that reads better):

```ts
export type Viewer = { readonly name: string; readonly email: string };
export type DeclineReason = "no-time" | "skills" | "not-interested" | "other";
export type TermsPoint = { readonly id: string; readonly title: string; readonly text: string };
export type Terms = {
  readonly version: number;
  readonly date: string;            // ISO date of this version
  readonly points: readonly TermsPoint[];
};
export type TermsStanding =
  | { readonly kind: "never" }
  | { readonly kind: "current"; readonly agreedOn: string }
  | { readonly kind: "outdated"; readonly agreedOn: string; readonly change: string; readonly changedPointIds: readonly string[] };
export type ReferenceFile = { readonly id: string; readonly name: string };
export type Invitation = {
  readonly projectTitle: string;
  readonly ngoName: string;
  readonly ngoPlace: string;
  readonly answerBy: string;        // ISO date, seven days after the invitation
  readonly brief: {
    readonly sections: readonly { readonly heading: string; readonly text: string }[];
    readonly openQuestions: readonly { readonly text: string; readonly importance: string }[];
  };
  readonly facts: { readonly tier: string; readonly skills: readonly string[]; readonly causes: readonly string[]; readonly dataTier: string };
  readonly fileCount: number;       // shown locked before the project starts
};
export type MatchState =
  | { readonly kind: "invited"; readonly terms: TermsStanding }
  | { readonly kind: "waiting"; readonly coordinator: string }                       // consented, funding not landed
  | { readonly kind: "started"; readonly coordinator: string; readonly files: readonly ReferenceFile[] }
  | { readonly kind: "declined"; readonly reason: DeclineReason; readonly note: string | null }
  | { readonly kind: "expired" };
export type InvitationSnapshot =
  | { readonly kind: "signed-out" }
  | { readonly kind: "ready"; readonly viewer: Viewer; readonly invitation: Invitation; readonly terms: Terms; readonly match: MatchState };

export interface InvitationPort {
  load(): Promise<InvitationSnapshot>;
  /** Stores the agreed terms version first when given, then consents. */
  accept(input: { readonly agreedTermsVersion: number | null }): Promise<MatchState>;
  decline(input: { readonly reason: DeclineReason; readonly note: string | null }): Promise<MatchState>;
  signOut(): Promise<InvitationSnapshot>;
  signIn(): Promise<InvitationSnapshot>;
}
```

The match state is a discriminated union: the page renders one of five bodies from it, never from booleans.
`model.ts` holds pure functions and tables: `DECLINE_REASONS` (key, label, in canvas order), `NOTE_MAX = 300`,
grapheme `textLength`, `declineProblems(draft)` with the canvas messages, `statusChip(match)` text, and date
formatting in the canvas's form ("17 December 2026", `en-GB`, UTC).

## Screen state

One reducer (`use-invitation.ts` or inside the screen) holds what the port does not:

```ts
type Dialog =
  | { kind: "none" }
  | { kind: "terms"; mode: "accept" | "read"; ticked: boolean; tried: boolean }
  | { kind: "decline" }
  | { kind: "account" };
type Saving = null | "accept" | "decline";
type Placeholder = null | { target: NextTarget; scrollTop: number };   // My projects, Public projects, project page, PRD workspace, Help, sign in, a file
type DeclineDraft = { reason: DeclineReason | null; note: string; tried: boolean };   // kept across closing the dialog (review round 9)
```

Rules from the canvas and the acceptance text the tests check:

- `terms` with `mode: "accept"` opens on Accept when the standing is `never` or `outdated`; `current` accepts in one
  step. `ticked` starts false on every opening (AT-007.35). Submit unticked shows `terms-error` and focuses the box.
- While `saving` is set, `terms-submit-button`, `decline-submit-button`, `consent-accept-button`,
  `consent-decline-button` and `terms-read-button` are disabled and the dialog does not close on Escape or outside tap.
- Escape closes every dialog; an outside tap closes the Account dialog and the read-only terms, and per review lead
  call (rounds 6 to 10) every dialog except while saving. Follow the canvas's final behaviour.
- Focus: the page heading (`project-title`, tabIndex -1) on load and after a state change; into a dialog on opening;
  back to the opener on closing (`consent-accept-button`, `consent-decline-button`, `terms-read-button`,
  `account-button`). Use Radix Dialog for the trap; a radio group is one Tab stop.
- Placeholders keep the scroll place and offer `placeholder-back`.
- Phone or desktop layout from `useIsMobile()` (`src/hooks/use-mobile.tsx`): render one layout, never both, so each
  `data-testid` exists once. Phone: brief first and a sticky bottom bar inside the scroller; terms as a sheet with a
  sticky footer. Desktop: side column with actions on top, facts, "If you accept".
- At 390 px nothing scrolls sideways; every control, and the label of a checkbox or radio, is at least 44 px high.

## The fixture shell

`design/astra/src/volunteer-invitation-fixture-data.ts` and `-fixture-port.ts`: sample data (Priya Raman,
"Volunteer shift scheduling", Harbor Community Kitchen, London, coordinator Dana Okonkwo, the canvas brief, terms,
dates and two files) and an in-memory `InvitationPort` only, no screen logic. Scenarios via `?scenario=`:
`invitation-first`, `invitation-signed`, `invitation-changed`, `invitation-expired`, `invitation-waiting`
(consented, funding not landed), `invitation-started` (consented and started). Accept in the pilot scenarios returns
`started`; in `invitation-waiting`-style data (a `fundingLanded: false` flag in the data) it returns `waiting`.
Pace `test` (default) and `demo` for accept and decline, as the org-home port does. Wire a route
`volunteer-invitation` in `design/astra/src/App.tsx`, `components.tsx` and `screens.json` the way org-home did.

## Tests

`tests/at/suites/req-007/_screen.ts` in the style of `tests/at/suites/req-002/_screen.ts`.
`tests/at/suites/req-007/h-invitation-screen.test.ts`: AT-007.33 to .44, each with a `loop` body that proves its
Given/When/Then from the acceptance text through what a user sees (test ids, text, focus, disabled state, boxes),
and the integration tier pending (`sut-missing`, "the invitation screen is wired to edge functions in screen
wiring"). Phrases in the acceptance text that need the backend (the signed terms record stored before consent, the
match log, no NGO API returns the reason) are proven at the loop tier through the fixture port's record of calls
where a user cannot see them, and stay owned by their cross-referenced ids. Remove the twelve ids from
`z-pending.test.ts`. Update `tests/at/expected/req-007.json`: loop lists the twelve green, integration keeps them
pending. Run phone and desktop where the acceptance text names a size; otherwise phone.

## Success

- `bun run at:verify req-007 --tier loop --expect` exits 0 with AT-007.09, .10 and .33 to .44 green.
- `bun run at:check` passes; the shell type-checks (`bunx tsc -p design/astra/tsconfig.json --noEmit`) and `bunx tsc --noEmit` passes on the app.
- `bun run lint` passes on the changed files.
- Small commits: model and port, components, shell, tests. Each message cites AI4DEV-303.
