# Sign-in screen build: the shape

Goal: the real sign-up, sign-in and reset screens, built in the app's stack on sample data, so
that the screen wiring stage only swaps the transport. Spec: `design/canvas/sign-in/project/Main.dc.html`
(every word, rule and data-testid) and `design/canvas/sign-in/review.md`.

## Files

- `src/components/sign-in/` the shipped screen. No sample data, no preview text.
  - `model.ts` the domain types and pure rules (below). No React.
  - `port.ts` the `AuthPort` interface the screen reads and writes through.
  - `AuthScreen.tsx` the screen: layout (phone header, desktop brand panel), the step views, focus rules.
  - one file per step view if that keeps files under ~250 lines.
  - `index.ts` exports.
- `design/astra/src/auth-fixture-world.ts` the sample accounts and the sample outbox. Implements `AuthPort`.
- `design/astra/src/AuthShell.tsx` the shell around the screen: hash routing, the sample outbox
  panel ("Design preview only"), and the signed-in end page.
- `design/astra/src/App.tsx` renders `AuthShell` full screen (no app navigation) when the hash starts with `auth/`.
- `tests/at/suites/req-001/_sign-in-screen.ts` the page object; `g-sign-in-screens.test.ts` the eight tests.
- `tests/at/expected/req-001.json` AT-001.42 to .49 move to `green` at the loop tier only.

## Domain model (`model.ts`)

```ts
export type AccountType = "ngo" | "volunteer";
export type Provider = "google" | "github";
export type GithubProfile = { handle: string; languages: string[]; repositories: number; contributions: number };
export type Account = {
  email: string;
  type: AccountType;
  via: "email" | Provider;          // how this session signed in; drives the "Email confirmed / Signed in with" line
  github: GithubProfile | null;     // volunteers: null until linked
  who: string | null;               // set once sign-up is finished
};
export type AuthSession =
  | { kind: "signed-out" }
  | { kind: "awaiting-confirmation"; email: string; type: AccountType }
  | { kind: "unfinished"; account: Account }
  | { kind: "signed-in"; account: Account; justFinished: boolean };

export type Step = "sign-up" | "check-email" | "finish" | "sign-in" | "forgot" | "forgot-sent" | "reset" | "home";
```

Pure rules, each one function, unit-testable: `emailProblem`, `passwordProblem` (counts with
`Array.from`, message "Use at least 8 characters. It has N."), `ngoProblems`, and
`resolveStep(requested: Step, session: AuthSession): Step`, which makes illegal screens
unreachable: `finish` without an unfinished session goes to `sign-in`; an unfinished session on
`sign-in`/`sign-up`/`home` goes to `finish`... only after a sign-in, not on purpose (see the
canvas: "Finish later" signs out). Signed in on any auth step goes to `home`. `check-email`
without `awaiting-confirmation` goes to `sign-up`. `reset` needs a reset token from the port
(the fixture sets it when the outbox link is opened). Decide the exact table from the canvas and
write it as a table (a `Record`), not a chain of ifs.

## Port (`port.ts`)

Every call is async and returns `Result<T>` with a typed refusal union, like
`src/components/discovery/port.ts`:

```ts
export type AuthRefusal =
  | { kind: "wrong-credentials" }
  | { kind: "unconfirmed"; email: string }
  | { kind: "unavailable"; message: string };

export interface AuthPort {
  session(): Promise<AuthSession>;
  subscribe(listener: (session: AuthSession) => void): () => void;   // the outbox link confirms from outside
  signUp(input: { type: AccountType; email: string; password: string }): Promise<Result<AuthSession>>;
  resendConfirmation(email: string): Promise<Result<void>>;
  signIn(input: { email: string; password: string }): Promise<Result<AuthSession>>;
  continueWith(provider: Provider, type: AccountType | null): Promise<Result<AuthSession>>; // sign-up passes the type, sign-in passes null
  linkGithub(): Promise<Result<GithubProfile>>;
  finishNgo(input: { orgName: string; fullName: string; title: string; authority: true; terms: true }): Promise<Result<AuthSession>>;
  finishVolunteer(input: { terms: true }): Promise<Result<AuthSession>>;
  finishLater(): Promise<Result<void>>;          // signs out; the next sign-in returns to finish
  requestReset(email: string): Promise<Result<void>>;   // same answer for any well-formed email
  hasResetToken(): Promise<boolean>;
  saveNewPassword(password: string): Promise<Result<void>>;
  signOut(): Promise<Result<void>>;
}
```

The authority statement text is shipped copy: take it word for word from the canvas
(`finish-authority`), and check it against the statement `supabase/functions/complete-signup`
requires; if they differ, stop and report. Export it as a constant from `model.ts`.

## Screen behaviour

- `AuthScreen` props: `{ port: AuthPort; step: Step; navigate(step: Step, opts?: { replace?: boolean }): void; back(): void; onSignedIn(account: Account, justFinished: boolean): void }`.
  The URL owns the step, so browser Back works. The screen keeps one draft (type, email,
  password, NGO fields, ticks) in a `useReducer` for the whole flow, so "Use a different email"
  and "Forgot password?" carry the email and password as the canvas does.
- The in-page Back (`auth-back`) shows when the canvas shows it (in-flow trail not empty); it calls `back()`.
  Transitions the canvas makes with `history: []` use `replace` and clear the trail.
- Match every board: copy, order, errors, focus rules (first invalid field focused and scrolled to;
  heading focused on step change; password field focused after reset), Show/Hide with `aria-pressed`
  and the labels "Show password"/"Hide password", a failed submit hides the password, a sign-in error from the
  screen's own check (malformed email, empty field) clears as soon as the input is fixed, and a
  refusal from the service (wrong password, unconfirmed email) stays until the next submit (Nir
  2026-12-04: do what people are used to from other services), busy labels ("Creating your account…", "Opening GitHub…", …).
- Round 5 hints the review record moves to this stage: a "You can finish later" line under the NGO
  finish introduction; on sign-in after "Finish later" for an email account, the email form comes
  first and the GitHub note sits above the GitHub button. "Change your email address" as its own
  step is NOT in scope (keep the canvas behaviour).
- Phone below 768 px (`src/components/discovery/use-is-phone.ts` breakpoint; use Tailwind `md:`):
  header with "ai4good" and `header-sign-in` on sign-up; Back in the header. Desktop: the 520 px
  green brand panel, `intro-sign-in` in the sign-up intro, Back above the form.
- Every control at least 44 px high; no horizontal scroll at 320 px.
- shadcn/ui components from `src/components/ui/` (button, input, label, checkbox, radio-group,
  collapsible or a native details) and Tailwind tokens from `src/styles.css`. Dark slate primary
  buttons, green brand. No inline styles, no canvas class names, no comments.

## Shell

- Hash routes `#auth/<step>`; `?scenario=` seeds the fixture world: `sign-up` (default),
  `check` (Dana awaiting confirmation), `finish-ngo` (Dana unfinished, via email),
  `finish-volunteer` (Sam unfinished, via email, GitHub not linked), `sign-in`, `forgot`.
  Accounts as in the canvas: Dana `dana@harborkitchen.org` / `Harbor-2026` (NGO, finished),
  Sam `sam.rivera@gmail.com` / `Rivera-2026` (volunteer, finished). Google signs in as Dana
  (or the Google email used at sign-up), GitHub as Sam with handle `samrivera`.
- The sample outbox panel holds the canvas's "Design preview only" box: `preview-confirm`
  ("Open the confirmation link") while a confirmation mail is pending, `preview-reset-link`
  ("Open the reset link") after a reset request for a known email, and the unknown-email line
  otherwise. Render it next to the screen (below it on a phone), so the screen itself has no
  preview code.
- The signed-in end page: `signed-in-home`, the "Sign-up complete"/"Signed in" line, the title and
  text per account kind, `preview-end`, `signed-in-as`, `sign-out`, as the canvas `home` view.
  After an NGO finish it names the organisation (the organisation profile screen is a later item).

## Tests

`_sign-in-screen.ts` drives the shell with `useScreenDriver({ viteConfig: 'design/astra/vite.config.ts', enabled: TIER === 'loop' })`
and `shellUrl(base, scenario, 'auth/<step>')`, locating by `testId` (and role where a test needs it).
Each of AT-001.42 to .49 asserts the observable behaviour in `.taskmaster/docs/acceptance/at-req-001.md`
on phone and desktop where the text names a size. Outside the loop tier each test throws
`AtPending(id, 'sut-missing', 'screen wiring connects the sign-in screens to the backend')`,
so the integration tier stays as declared. Parts that need the backend (the acknowledgment row,
a real session) are asserted through the fixture world's observable result at the loop tier
and left to screen wiring at integration.
