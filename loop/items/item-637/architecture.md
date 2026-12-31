# Item 637 (NGO trial screen build): architecture

Goal: the NGO trial as real app components on sample data, so that AT-026.43 to AT-026.47 pass
at the loop tier on the sample-data shell and a Codex user review as the NGO ends with ALL WORKS.
Screen wiring (the next stage) later replaces the sample transport with an edge function and the
build-stage record.

## Where it lives

The trial card sits on the NGO's coordinator home, and the build stages extend the NGO's
progress page (AT-026.41). Both pages come from the coordinator screens build, which is not on
main yet. This branch is built on that branch (`claude/project-thread-cgzo6p`, merged in at
3ba8d525) and merges after it. To keep the shared surface small, the trial has its own folder,
its own port, its own test file, and two mount points:

- `src/components/coordinator/pages/NgoHome.tsx` renders `<TrialHome onSeeProgress=… />`.
- `src/components/coordinator/pages/NgoProgress.tsx` renders `<TrialProgress />`.

Without a `TrialProvider` both render nothing, so the coordinator screens and their tests do not
change.

## The cut

Server side (sample stand-in now, an edge function in wiring): the build stage and its
append-only log, the project's parts and which are built, the app's address, the reports with
their states and the volunteer's reasons, the "works for us" statement with its time, and the
send-back record (the NGO admin's `ngo_trial` to `building` move with the report as its note).

Client side (`src/components/ngo-trial/`): the open report form, the unsent report and the
unsent check of a fix that survive leaving the page (held above the pages, as the coordinator's
drafts are), the discard question, the "app opened" notes, the flash under the header, the
fix-ready link, and the order of the reports. Pure derivations go in `view.ts`: report order,
each part's progress state, open reports, the fix-ready count.

## Data shape (`src/components/ngo-trial/port.ts`)

```ts
export type BuildStage = "building" | "ngo_trial" | "online" | "complete";
export type Part = { id: PartId; name: string; built: boolean };
export type ReportState =
  | { kind: "sent" }
  | { kind: "beingFixed" }
  | { kind: "fixed" }
  | { kind: "worksNow"; at: string }
  | { kind: "stillNotWorking" }
  | { kind: "notChanged"; reason: string };
export type TrialReport = {
  id: ReportId;
  part: PartId | null;          // null is "Something else"
  text: string;
  sentAt: string;
  keepTrying: boolean;          // false: the report sent the app back
  about: ReportId | null;       // a report about a fix
  state: ReportState;
};
export type TrialWorld = {
  stage: BuildStage;
  appUrl: string;
  volunteer: string;
  parts: Part[];
  reports: TrialReport[];
  works: { at: string } | null;
  sentBack: { part: PartId | null; note: string } | null;
  tried: boolean;               // false before the first trial
};
export type TrialCommand =
  | { kind: "report"; part: PartId | null; text: string; keepTrying: boolean; about: ReportId | null }
  | { kind: "worksSay" }
  | { kind: "worksUndo" }
  | { kind: "fixWorks"; report: ReportId }
  | { kind: "fixWorksUndo"; report: ReportId };
export type TrialPort = {
  load(): Promise<TrialWorld>;
  act(command: TrialCommand): Promise<TrialWorld>;
};
```

The reducer refuses what the PRD refuses: no report while the stage is `building`, no Undo
outside `ngo_trial`, a send-back only from `ngo_trial`.

## Files

- `src/components/ngo-trial/`: `port.ts`, `testids.ts` (every trial `data-testid` on the canvas
  copy, typed), `view.ts`, `state.tsx` (`TrialProvider`, `useTrial`), `TrialHome.tsx`,
  `ReportForm.tsx`, `Reports.tsx`, `TrialProgress.tsx`, `index.ts`.
- `design/astra/src/ngo-trial/`: `sample.ts` (Harbor Community Kitchen's shift app, Priya,
  six parts, four built, as on the canvas), `world.ts` (pure `(world, command) => world`),
  `fixture-port.ts` with a selection from the URL: `trial=trial|reports|building|sentBack|worked`
  beside `coordinator=ngo`, the canvas `start` prop.
- Shell: `design/astra/src/coordinator/CoordinatorShell.tsx` wraps the screen in
  `TrialProvider` when `trial=` is set.
- Tests: `tests/at/suites/req-026/t-trial.test.ts` and `_trial.ts`, on the coordinator helper
  `_screens.ts` and the shared screen harness, phone only (design decision 1).

## Sizes

Phone only, 390 by 844, as the NGO's coordinator pages are.
