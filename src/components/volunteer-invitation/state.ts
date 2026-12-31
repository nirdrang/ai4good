import { clipNote, type DeclineDraft, type DeclineReason, type MatchState } from "./model";
import type { NextTarget } from "./next-screens";
import type { DeclineEdits, InvitationSnapshot } from "./port";
import { testIds, type TestId } from "./testids";

export type Dialog =
  | { readonly kind: "none" }
  | {
      readonly kind: "terms";
      readonly mode: "accept" | "read";
      readonly ticked: boolean;
      readonly tried: boolean;
    }
  | { readonly kind: "decline"; readonly kept: boolean }
  | { readonly kind: "account" };

export type Saving = null | "accept" | "decline";

export type FocusTarget =
  | { readonly kind: "heading" }
  | { readonly kind: "control"; readonly testId: TestId; readonly key?: string };

export type ReturnPoint = { readonly scrollTop: number; readonly focus: FocusTarget };

export type Placeholder = {
  readonly target: NextTarget;
  readonly fileName: string | null;
  readonly back: ReturnPoint;
};

export type FocusRequest = {
  readonly seq: number;
  readonly target: FocusTarget;
  readonly scrollTop: number | null;
};

export type ScreenState = {
  readonly snapshot: InvitationSnapshot | null;
  readonly failed: { readonly organisation: string | null } | null;
  readonly dialog: Dialog;
  readonly saving: Saving;
  readonly answerFailed: boolean;
  readonly placeholder: Placeholder | null;
  readonly decline: DeclineDraft;
  readonly focus: FocusRequest | null;
};

export type ScreenEvent =
  | {
      readonly type: "loaded";
      readonly snapshot: InvitationSnapshot;
      readonly kept: DeclineEdits | null;
    }
  | { readonly type: "load-failed"; readonly organisation: string | null }
  | { readonly type: "session"; readonly snapshot: InvitationSnapshot }
  | { readonly type: "open-terms"; readonly mode: "accept" | "read" }
  | { readonly type: "open-decline" }
  | { readonly type: "open-account" }
  | { readonly type: "close-dialog" }
  | { readonly type: "tick"; readonly ticked: boolean }
  | { readonly type: "terms-refused" }
  | { readonly type: "pick-reason"; readonly reason: DeclineReason }
  | { readonly type: "note"; readonly note: string }
  | { readonly type: "clear-decline" }
  | { readonly type: "decline-refused"; readonly focus: TestId }
  | { readonly type: "saving"; readonly saving: "accept" | "decline" }
  | { readonly type: "saved"; readonly match: MatchState }
  | { readonly type: "save-failed"; readonly snapshot: InvitationSnapshot | null }
  | {
      readonly type: "open-placeholder";
      readonly target: NextTarget;
      readonly fileName: string | null;
      readonly back: ReturnPoint;
    }
  | { readonly type: "close-placeholder" };

const HEADING: FocusTarget = { kind: "heading" };
const NONE: Dialog = { kind: "none" };

export const initialState: ScreenState = {
  snapshot: null,
  failed: null,
  dialog: NONE,
  saving: null,
  answerFailed: false,
  placeholder: null,
  decline: { reason: null, note: "", tried: false },
  focus: null,
};

function focusOn(state: ScreenState, target: FocusTarget, scrollTop: number | null): FocusRequest {
  return { seq: (state.focus?.seq ?? 0) + 1, target, scrollTop };
}

function control(testId: TestId): FocusTarget {
  return { kind: "control", testId };
}

function opener(dialog: Dialog): FocusTarget {
  switch (dialog.kind) {
    case "terms":
      return control(
        dialog.mode === "read" ? testIds.termsReadButton : testIds.consentAcceptButton,
      );
    case "decline":
      return control(testIds.consentDeclineButton);
    case "account":
    case "none":
      return control(testIds.accountButton);
  }
}

function open(state: ScreenState, dialog: Dialog): ScreenState {
  if (state.saving) return state;
  return {
    ...state,
    dialog,
    answerFailed: false,
    decline: dialog.kind === "decline" ? { ...state.decline, tried: false } : state.decline,
  };
}

export function reduce(state: ScreenState, event: ScreenEvent): ScreenState {
  if (state.snapshot?.kind === "signed-out" && event.type !== "session") return state;
  switch (event.type) {
    case "loaded": {
      const { snapshot, kept } = event;
      const loaded = { ...initialState, snapshot };
      const invited = snapshot.kind === "ready" && snapshot.match.kind === "invited";
      if (kept && invited && kept.open)
        return { ...loaded, decline: kept.decline, dialog: { kind: "decline", kept: true } };
      return {
        ...loaded,
        decline: kept && invited ? kept.decline : initialState.decline,
        focus: focusOn(state, HEADING, 0),
      };
    }
    case "load-failed":
      return { ...state, failed: { organisation: event.organisation } };
    case "session":
      return {
        ...state,
        snapshot: event.snapshot,
        failed: null,
        dialog: NONE,
        saving: null,
        placeholder: null,
        focus: focusOn(state, HEADING, 0),
      };
    case "open-terms":
      return open(state, { kind: "terms", mode: event.mode, ticked: false, tried: false });
    case "open-decline":
      return open(state, {
        kind: "decline",
        kept: state.decline.reason !== null || state.decline.note !== "",
      });
    case "open-account":
      return open(state, { kind: "account" });
    case "close-dialog":
      if (state.saving || state.dialog.kind === "none") return state;
      return {
        ...state,
        dialog: NONE,
        answerFailed: false,
        focus: focusOn(state, opener(state.dialog), null),
      };
    case "tick":
      if (state.dialog.kind !== "terms" || state.saving) return state;
      return { ...state, dialog: { ...state.dialog, ticked: event.ticked } };
    case "terms-refused":
      if (state.dialog.kind !== "terms") return state;
      return {
        ...state,
        dialog: { ...state.dialog, tried: true },
        focus: focusOn(state, control(testIds.termsAgreeCheckbox), null),
      };
    case "pick-reason":
      if (state.saving) return state;
      return { ...state, decline: { ...state.decline, reason: event.reason } };
    case "note":
      if (state.saving) return state;
      return { ...state, decline: { ...state.decline, note: clipNote(event.note) } };
    case "clear-decline":
      if (state.saving || state.dialog.kind !== "decline") return state;
      return {
        ...state,
        dialog: { kind: "decline", kept: false },
        decline: { reason: null, note: "", tried: false },
      };
    case "decline-refused":
      return {
        ...state,
        decline: { ...state.decline, tried: true },
        focus: focusOn(state, control(event.focus), null),
      };
    case "saving":
      return { ...state, saving: event.saving, answerFailed: false };
    case "saved": {
      const snapshot = state.snapshot;
      if (snapshot?.kind !== "ready") return state;
      return {
        ...state,
        snapshot: { ...snapshot, match: event.match },
        saving: null,
        dialog: NONE,
        placeholder: null,
        focus: focusOn(state, HEADING, 0),
      };
    }
    case "save-failed": {
      const snapshot = event.snapshot ?? state.snapshot;
      const refused =
        state.saving === "accept" &&
        snapshot?.kind === "ready" &&
        snapshot.invitation.projectStopped;
      if (snapshot?.kind === "ready" && snapshot.match.kind === "invited" && !refused)
        return {
          ...state,
          snapshot,
          saving: null,
          answerFailed: true,
          dialog:
            state.dialog.kind === "decline"
              ? state.dialog
              : { kind: "terms", mode: "accept", ticked: false, tried: false },
        };
      return {
        ...state,
        snapshot,
        saving: null,
        dialog: NONE,
        placeholder: null,
        focus: focusOn(state, HEADING, 0),
      };
    }
    case "open-placeholder": {
      const back = state.placeholder?.back ?? event.back;
      return {
        ...state,
        dialog: NONE,
        placeholder: { target: event.target, fileName: event.fileName, back },
        focus: focusOn(state, HEADING, 0),
      };
    }
    case "close-placeholder": {
      const placeholder = state.placeholder;
      if (!placeholder) return state;
      return {
        ...state,
        placeholder: null,
        focus: focusOn(state, placeholder.back.focus, placeholder.back.scrollTop),
      };
    }
  }
}
