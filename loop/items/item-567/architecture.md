# Item 567 (coordinator screens build): architecture

Goal: the coordinator screens as real app components on sample data, so that AT-026.31 to
AT-026.42 pass at the loop tier on the sample-data shell, and a Codex user review ends with
ALL WORKS. Item 568 (screen wiring) later replaces the sample transport with edge functions
and a real model.

## The cut

Everything the canvas does that a server would do lives behind the transport. The components
render a projected state and send commands. Nothing else.

- Server side (sample stand-in now, edge functions in wiring): the push, thread states, the
  board log, questions and answers, memory rules and what they hold back, suggestions, the
  NGO's answers, credits, and the coordinator's replies, including the reading of typed
  messages and the confirm strip (`typed-check`). At this stage the scripted reading of typed
  messages in the canvas is ported as it is; in wiring a model replaces it.
- Client side (`src/components/coordinator/`): layout, navigation, grouping and folding,
  search, drafts kept between pages, the second press of Stop and Merge, Memory edit fields
  and Undo, scroll restore, focus. Pure display derivations go in `view.ts`.

## Data shape

`src/components/coordinator/port.ts`

```ts
export type Viewer = "volunteer" | "ngo";
export type CoordinatorPort = {
  load(viewer: Viewer): Promise<CoordinatorWorld>;
  act(viewer: Viewer, command: Command): Promise<CoordinatorWorld>;
};
```

- `CoordinatorWorld` is the read model for one viewer: project, push state, threads (state,
  who owes the answer, paused by hand, steps, outputs, people, pull request, last update,
  unread), questions (open, to the NGO, settled, with options and recorded answer), the board
  log (append only), Tonight, memory (facts, rules, asks, how much to do without asking),
  suggestions, credits (level and words, pace, used by), the NGO's projection (questions,
  invitations, weekly update, progress counts), and one transcript per chat place with its
  open confirm check, if any.
- `Command` is a discriminated union, one member per thing a person can do: push on or off,
  pause or resume running threads, stop all, answer, use the NGO's answer, say (text typed in
  a place), confirm or decline a check, stop, merge, pull start, invite, post a question to
  the NGO, remind, memory add, edit and remove, accept and dismiss a suggestion, and the NGO's
  answer, change, keep and chat.
- States are string unions, never loose booleans. A thread's state and its manual pause are
  separate fields, as the canvas keeps them.

## Files

- `src/components/coordinator/`: `port.ts`, `testids.ts` (every `data-testid` from the canvas
  copy, typed), `view.ts`, `CoordinatorScreen.tsx` (frame: header, push pill, credits chip,
  nav, one page slot per view), one file per page.
- `design/astra/src/coordinator/`: `sample.ts` (Harbor Community Kitchen, six threads, as on
  the canvas), `world.ts` (the pure server stand-in: `(world, viewer, command) => world`),
  `fixture-port.ts`, and a selection read from the URL (`?coordinator=volunteer|ngo&start=…&tid=…`,
  the canvas props `viewer`, `start`, `tid`, plus `scenario=push`).
- Shell: `design/astra/src/App.tsx` routes the selection to `CoordinatorScreen`.
- Real route: a TanStack route for the project coordinator that renders `CoordinatorScreen`
  with no port yet (an empty state), as the NGO credit build did.
- Tests: `tests/at/suites/req-026/s-screens.test.ts` and a `_screens.ts` helper, on the shared
  screen harness (`tests/at/harness/screen.ts`), as `tests/at/suites/req-007/_credit.ts` does.

## Sizes

One set of components for both sizes. Desktop is 1280 by 900, phone is 390 by 844. The NGO
has phone pages only (design decision 3).

## Polish the review record gives to this stage

Routes so that Back works; links that open their target (credits rows, open asks, dev
items); keyboard and layout polish; the push pause button beside the pill. Each in the
review record, "Hints and findings declined".
