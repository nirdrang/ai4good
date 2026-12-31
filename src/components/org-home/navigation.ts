import {
  draftFromProfile,
  sameDraft,
  type Logo,
  type ProfileDraft,
  type ProfileField,
} from "./model";
import type { HomeSnapshot } from "./port";
import { testIds, type TestId } from "./testids";

export type NextTarget =
  | "intake"
  | "discovery"
  | "brief"
  | "past-chat"
  | "project-page"
  | "requirements"
  | "public-card"
  | "public-list";

export type OpenedProject = { readonly id: string; readonly title: string };

export type FocusTarget =
  | { readonly kind: "heading" }
  | { readonly kind: "summary" }
  | { readonly kind: "control"; readonly testId: TestId; readonly key?: string };

export type ReturnPoint = { readonly scrollTop: number; readonly focus: FocusTarget };

export type HomeReturn = ReturnPoint & {
  readonly openDeclines: readonly string[];
  readonly detailsOpen: boolean;
};

export type CancelOrigin = "cancel" | "back" | "form-back";

const CANCEL_ORIGIN: Readonly<Record<CancelOrigin, TestId>> = {
  cancel: testIds.orgProfileCancel,
  back: testIds.headerBack,
  "form-back": testIds.orgProfileBack,
};

export type FormState = {
  readonly saved: ProfileDraft;
  readonly draft: ProfileDraft;
  readonly tried: boolean;
  readonly saving: boolean;
  readonly saveWaiting: boolean;
  readonly logoReads: number;
  readonly saveFailed: boolean;
  readonly logoError: string | null;
  readonly logoStatus: "added" | "removed" | null;
  readonly confirming: { readonly origin: CancelOrigin; readonly scrollTop: number } | null;
};

export type NextScreen = {
  readonly kind: "next-screen";
  readonly target: NextTarget;
  readonly project: string | null;
  readonly back: ReturnPoint;
};

export type View =
  | { readonly kind: "loading" }
  | { readonly kind: "signed-out"; readonly unfinished: boolean }
  | { readonly kind: "profile-setup"; readonly form: FormState }
  | { readonly kind: "home" }
  | {
      readonly kind: "edit";
      readonly form: FormState;
      readonly returnTo: { readonly kind: "home" } | NextScreen;
    }
  | NextScreen;

export type FocusRequest = {
  readonly seq: number;
  readonly target: FocusTarget;
  readonly scrollTop: number | null;
};

export type ScreenState = {
  readonly snapshot: HomeSnapshot | null;
  readonly view: View;
  readonly banner: string | null;
  readonly draftDiscarded: boolean;
  readonly confirmDiscard: string | null;
  readonly openDeclines: readonly string[];
  readonly detailsOpen: boolean;
  readonly account: boolean;
  readonly focus: FocusRequest | null;
};

export type ScreenEvent =
  | {
      readonly type: "loaded";
      readonly snapshot: HomeSnapshot;
      readonly resume?: HomeReturn | null;
      readonly kept?: ProfileDraft | null;
    }
  | { readonly type: "signed-in"; readonly snapshot: HomeSnapshot }
  | { readonly type: "signed-out"; readonly snapshot: HomeSnapshot }
  | { readonly type: "field"; readonly field: ProfileField; readonly value: string }
  | { readonly type: "logo-reading" }
  | { readonly type: "logo-added"; readonly logo: Logo }
  | { readonly type: "logo-refused"; readonly reason: string }
  | { readonly type: "logo-removed" }
  | { readonly type: "save-refused" }
  | { readonly type: "save-waiting" }
  | { readonly type: "save-started" }
  | { readonly type: "save-failed" }
  | { readonly type: "saved"; readonly snapshot: HomeSnapshot }
  | { readonly type: "cancel"; readonly origin: CancelOrigin; readonly scrollTop: number }
  | { readonly type: "keep-editing" }
  | { readonly type: "dismiss-cancel" }
  | { readonly type: "discard-changes" }
  | { readonly type: "open-edit" }
  | {
      readonly type: "open-next";
      readonly target: NextTarget;
      readonly project: string | null;
      readonly back: ReturnPoint;
    }
  | { readonly type: "back-home" }
  | { readonly type: "go-home" }
  | { readonly type: "account"; readonly open: boolean }
  | { readonly type: "ask-discard"; readonly projectId: string }
  | { readonly type: "keep-draft"; readonly projectId: string }
  | { readonly type: "dismiss-discard" }
  | { readonly type: "draft-discarded"; readonly snapshot: HomeSnapshot }
  | { readonly type: "decline-toggled"; readonly projectId: string; readonly open: boolean }
  | { readonly type: "details-toggled"; readonly open: boolean };

const HEADING: FocusTarget = { kind: "heading" };

export const initialState: ScreenState = {
  snapshot: null,
  view: { kind: "loading" },
  banner: null,
  draftDiscarded: false,
  confirmDiscard: null,
  openDeclines: [],
  detailsOpen: false,
  account: false,
  focus: null,
};

function newForm(saved: ProfileDraft, draft = saved): FormState {
  return {
    saved,
    draft,
    tried: false,
    saving: false,
    saveWaiting: false,
    logoReads: 0,
    saveFailed: false,
    logoError: null,
    logoStatus: null,
    confirming: null,
  };
}

function viewFor(snapshot: HomeSnapshot, kept?: ProfileDraft | null): View {
  switch (snapshot.kind) {
    case "signed-out":
      return { kind: "signed-out", unfinished: false };
    case "needs-profile":
      return { kind: "profile-setup", form: newForm(snapshot.saved, kept ?? undefined) };
    case "ready":
      return kept
        ? {
            kind: "edit",
            form: newForm(draftFromProfile(snapshot.profile), kept),
            returnTo: { kind: "home" },
          }
        : { kind: "home" };
  }
}

export function formOf(view: View): FormState | null {
  return view.kind === "profile-setup" || view.kind === "edit" ? view.form : null;
}

export function formDirty(view: View): boolean {
  const form = formOf(view);
  return form !== null && !sameDraft(form.draft, form.saved);
}

function focusOn(state: ScreenState, target: FocusTarget, scrollTop: number | null): FocusRequest {
  return { seq: (state.focus?.seq ?? 0) + 1, target, scrollTop };
}

function show(
  state: ScreenState,
  view: View,
  extra: Partial<ScreenState> = {},
  focus: ReturnPoint = { scrollTop: 0, focus: HEADING },
): ScreenState {
  return {
    ...state,
    view,
    banner: null,
    draftDiscarded: false,
    confirmDiscard: null,
    account: false,
    focus: focusOn(state, focus.focus, focus.scrollTop),
    ...extra,
  };
}

function withForm(
  state: ScreenState,
  change: (form: FormState) => FormState,
  extra: Partial<ScreenState> = {},
): ScreenState {
  const view = state.view;
  if (view.kind !== "profile-setup" && view.kind !== "edit") return state;
  return { ...state, view: { ...view, form: change(view.form) }, ...extra };
}

function leaveEdit(
  state: ScreenState,
  banner: string | null,
  snapshot = state.snapshot,
): ScreenState {
  const view = state.view;
  if (view.kind === "profile-setup") return show(state, { kind: "home" }, { snapshot, banner });
  if (view.kind !== "edit") return state;
  return show(state, view.returnTo, { snapshot, banner });
}

const SAVED_FIRST =
  "Your organisation profile is saved. Start your first project when you are ready.";
const SAVED_CHANGES = "Profile changes saved.";
const LOGO_NOT_ADDED = " The logo you chose last was not added.";

export function reduce(state: ScreenState, event: ScreenEvent): ScreenState {
  if (state.view.kind === "signed-out" && event.type !== "signed-in") return state;
  if (
    (event.type === "saved" || event.type === "draft-discarded") &&
    event.snapshot.kind === "signed-out"
  )
    return reduce(state, { type: "signed-out", snapshot: event.snapshot });
  switch (event.type) {
    case "loaded": {
      const view = viewFor(event.snapshot, event.kept);
      const loaded = { ...initialState, snapshot: event.snapshot, view };
      if (event.kept) return { ...loaded, focus: focusOn(initialState, HEADING, 0) };
      const resume = event.resume;
      if (!resume || view.kind !== "home") return loaded;
      return {
        ...loaded,
        openDeclines: resume.openDeclines,
        detailsOpen: resume.detailsOpen,
        focus: focusOn(initialState, resume.focus, resume.scrollTop),
      };
    }
    case "signed-in":
      return show(state, viewFor(event.snapshot), { snapshot: event.snapshot, openDeclines: [] });
    case "signed-out": {
      const view: View =
        event.snapshot.kind === "signed-out"
          ? { kind: "signed-out", unfinished: state.snapshot?.kind === "needs-profile" }
          : viewFor(event.snapshot);
      return show(state, view, { snapshot: event.snapshot, openDeclines: [] });
    }
    case "field":
      return withForm(state, (form) => ({
        ...form,
        draft: { ...form.draft, [event.field]: event.value },
      }));
    case "logo-reading":
      return withForm(state, (form) => ({ ...form, logoReads: form.logoReads + 1 }));
    case "logo-added":
      return withForm(state, (form) => ({
        ...form,
        logoReads: Math.max(0, form.logoReads - 1),
        draft: { ...form.draft, logo: event.logo },
        logoError: null,
        logoStatus: "added",
      }));
    case "logo-refused":
      return withForm(
        state,
        (form) => ({
          ...form,
          logoReads: Math.max(0, form.logoReads - 1),
          logoError: event.reason,
        }),
        {
          focus: focusOn(state, { kind: "control", testId: testIds.orgLogoError }, null),
        },
      );
    case "logo-removed":
      return withForm(
        state,
        (form) => ({
          ...form,
          draft: { ...form.draft, logo: null },
          logoError: null,
          logoStatus: "removed",
        }),
        {
          focus: focusOn(state, { kind: "control", testId: testIds.orgLogoInput }, null),
        },
      );
    case "save-refused":
      return withForm(
        state,
        (form) => ({ ...form, tried: true, saving: false, saveWaiting: false }),
        { focus: focusOn(state, { kind: "summary" }, null) },
      );
    case "save-waiting":
      return withForm(state, (form) => ({ ...form, saving: true, saveWaiting: true }));
    case "save-started":
      return withForm(state, (form) => ({
        ...form,
        tried: true,
        saving: true,
        saveWaiting: false,
        saveFailed: false,
      }));
    case "save-failed":
      return withForm(state, (form) => ({ ...form, saving: false, saveFailed: true }));
    case "saved": {
      const form = formOf(state.view);
      if (!form) return state;
      const base = state.view.kind === "profile-setup" ? SAVED_FIRST : SAVED_CHANGES;
      return leaveEdit(state, base + (form.logoError ? LOGO_NOT_ADDED : ""), event.snapshot);
    }
    case "cancel":
      if (!formDirty(state.view)) return leaveEdit(state, null);
      return withForm(
        state,
        (form) => ({ ...form, confirming: { origin: event.origin, scrollTop: event.scrollTop } }),
        {
          focus: focusOn(state, { kind: "control", testId: testIds.orgProfileCancelNo }, null),
        },
      );
    case "keep-editing": {
      const confirming = formOf(state.view)?.confirming;
      if (!confirming) return state;
      return withForm(state, (form) => ({ ...form, confirming: null }), {
        focus: focusOn(
          state,
          { kind: "control", testId: CANCEL_ORIGIN[confirming.origin] },
          confirming.scrollTop,
        ),
      });
    }
    case "dismiss-cancel":
      return withForm(state, (form) => ({ ...form, confirming: null }));
    case "discard-changes":
      return leaveEdit(state, null);
    case "open-edit": {
      const snapshot = state.snapshot;
      const view = state.view;
      if (snapshot?.kind !== "ready" || (view.kind !== "home" && view.kind !== "next-screen"))
        return state;
      const returnTo = view.kind === "home" ? ({ kind: "home" } as const) : view;
      return show(state, {
        kind: "edit",
        form: newForm(draftFromProfile(snapshot.profile)),
        returnTo,
      });
    }
    case "open-next":
      return show(state, {
        kind: "next-screen",
        target: event.target,
        project: event.project,
        back: event.back,
      });
    case "back-home":
      if (state.view.kind !== "next-screen") return state;
      return show(state, { kind: "home" }, {}, state.view.back);
    case "go-home":
      if (state.view.kind === "home") return { ...state, focus: focusOn(state, HEADING, 0) };
      return show(state, { kind: "home" });
    case "account":
      if (event.open) return { ...state, account: true };
      return {
        ...state,
        account: false,
        focus: focusOn(state, { kind: "control", testId: testIds.accountButton }, null),
      };
    case "ask-discard":
      return {
        ...state,
        confirmDiscard: event.projectId,
        draftDiscarded: false,
        focus: focusOn(state, { kind: "control", testId: testIds.projectDraftDiscardNo }, null),
      };
    case "keep-draft":
      return {
        ...state,
        confirmDiscard: null,
        focus: focusOn(
          state,
          { kind: "control", testId: testIds.projectDraftDiscard, key: event.projectId },
          null,
        ),
      };
    case "dismiss-discard":
      return { ...state, confirmDiscard: null };
    case "draft-discarded":
      return {
        ...state,
        snapshot: event.snapshot,
        confirmDiscard: null,
        draftDiscarded: true,
        focus: focusOn(state, HEADING, 0),
      };
    case "decline-toggled": {
      const others = state.openDeclines.filter((id) => id !== event.projectId);
      return { ...state, openDeclines: event.open ? [...others, event.projectId] : others };
    }
    case "details-toggled":
      return { ...state, detailsOpen: event.open };
  }
}
