import {
  addSkill,
  cleanSkill,
  draftFromProfile,
  noticeText,
  profileInput,
  sameDraft,
  SKILL_MAX,
  skillNote,
  type ProfileDraft,
  type ProfileInput,
} from "./model";
import type { HomeSnapshot, ProfileEdits, ReadyHome } from "./port";

export type Page = "home" | "profile" | "signed-out";

export type Intent =
  | "cancel"
  | "back"
  | "nav-work"
  | "account-sign-out"
  | "header-home"
  | "browser";

export type Note = { readonly text: string; readonly error: boolean };

export type FormState = {
  readonly saved: ProfileDraft;
  readonly draft: ProfileDraft;
  readonly typed: string;
  readonly note: Note | null;
  readonly tried: boolean;
  readonly saving: { readonly then: Intent | null; readonly duplicate: string | null } | null;
  readonly failed: string | null;
};

export type HistoryMove = "push" | "return" | "none";

export type FocusTarget =
  | "heading"
  | "origin"
  | "account-button"
  | "summary"
  | "skill-input"
  | "opener";

export type State = {
  readonly snapshot: HomeSnapshot | null;
  readonly page: Page | "loading";
  readonly form: FormState | null;
  readonly account: boolean;
  readonly discard: { readonly intent: Intent } | null;
  readonly lockedNoteExpanded: boolean;
  readonly banner: string | null;
  readonly move: {
    readonly seq: number;
    readonly how: HistoryMove;
    readonly page: Page | "loading";
  };
  readonly focus: {
    readonly seq: number;
    readonly target: FocusTarget;
    readonly toTop: boolean;
  } | null;
};

export type Event =
  | {
      readonly type: "loaded";
      readonly snapshot: HomeSnapshot;
      readonly page: Page;
      readonly focusHeading: boolean;
      readonly kept?: ProfileEdits | null;
    }
  | { readonly type: "open-profile"; readonly how: HistoryMove }
  | { readonly type: "go-home"; readonly how: HistoryMove; readonly intent: Intent }
  | { readonly type: "ask-discard"; readonly intent: Intent }
  | { readonly type: "keep-editing" }
  | { readonly type: "draft"; readonly patch: Partial<ProfileDraft> }
  | { readonly type: "typed"; readonly text: string }
  | { readonly type: "add-skill" }
  | { readonly type: "remove-skill"; readonly skill: string }
  | { readonly type: "save-refused"; readonly draft: ProfileDraft; readonly typed: string }
  | {
      readonly type: "save-started";
      readonly draft: ProfileDraft;
      readonly duplicate: string | null;
    }
  | { readonly type: "saved"; readonly snapshot: HomeSnapshot }
  | { readonly type: "save-failed"; readonly reason: string | null }
  | { readonly type: "leave-after-save"; readonly intent: Intent }
  | { readonly type: "account"; readonly open: boolean }
  | { readonly type: "locked-pressed" }
  | { readonly type: "signed-out"; readonly snapshot: HomeSnapshot }
  | { readonly type: "signed-in"; readonly snapshot: HomeSnapshot }
  | { readonly type: "popped"; readonly page: Page };

function savedBanner(duplicate: string | null | undefined): string {
  return duplicate
    ? `Profile saved. “${duplicate}” was already in your skills, so it is listed once.`
    : "Your profile is saved.";
}

export const initialState: State = {
  snapshot: null,
  page: "loading",
  form: null,
  account: false,
  discard: null,
  lockedNoteExpanded: false,
  banner: null,
  move: { seq: 0, how: "none", page: "loading" },
  focus: null,
};

export function readyHome(state: State): ReadyHome | null {
  return state.snapshot?.kind === "ready" ? state.snapshot : null;
}

export function shownPage(named: Page, snapshot: HomeSnapshot): Page {
  if (snapshot.kind === "signed-out") return "signed-out";
  return named === "signed-out" ? "home" : named;
}

export function formDirty(state: State): boolean {
  const form = state.form;
  if (state.page !== "profile" || !form) return false;
  return !sameDraft(form.draft, form.saved) || form.typed.trim() !== "";
}

export type SavePlan =
  | {
      readonly kind: "save";
      readonly draft: ProfileDraft;
      readonly input: ProfileInput;
      readonly duplicate: string | null;
    }
  | { readonly kind: "refused"; readonly draft: ProfileDraft };

export function holdsEditor(state: State): boolean {
  return formDirty(state) || (state.page === "profile" && state.form?.saving != null);
}

export function exitAfterSave(state: State): Intent | null {
  const then = state.form?.saving?.then ?? null;
  return then === "browser" || then === "account-sign-out" ? then : null;
}

export function savePlan(form: FormState): SavePlan {
  const added = form.typed.trim() ? addSkill(form.draft, form.typed) : null;
  const draft = added?.kind === "added" ? added.draft : form.draft;
  const duplicate = added?.kind === "duplicate" ? added.existing : null;
  const input = cleanSkill(form.typed).length > SKILL_MAX ? null : profileInput(draft);
  return input ? { kind: "save", draft, input, duplicate } : { kind: "refused", draft };
}

function focus(state: State, target: FocusTarget, toTop = false): State["focus"] {
  return { seq: (state.focus?.seq ?? 0) + 1, target, toTop };
}

function moved(state: State, how: HistoryMove, page: Page): State["move"] {
  return { seq: state.move.seq + 1, how, page };
}

function newForm(home: ReadyHome): FormState {
  const saved = draftFromProfile(home.profile);
  return { saved, draft: saved, typed: "", note: null, tried: false, saving: null, failed: null };
}

function goTo(state: State, page: Page, how: HistoryMove, extra: Partial<State> = {}): State {
  return {
    ...state,
    page,
    form: null,
    account: false,
    discard: null,
    lockedNoteExpanded: false,
    banner: null,
    move: how === "none" ? state.move : moved(state, how, page),
    focus: focus(state, "heading", true),
    ...extra,
  };
}

function editForm(
  state: State,
  change: (form: FormState) => FormState,
  extra: Partial<State> = {},
): State {
  return state.form?.saving ? state : withForm(state, change, extra);
}

function withForm(
  state: State,
  change: (form: FormState) => FormState,
  extra: Partial<State> = {},
): State {
  if (!state.form || state.page !== "profile") return state;
  return { ...state, form: change(state.form), ...extra };
}

export function reduce(state: State, event: Event): State {
  if (state.page === "signed-out" && event.type !== "signed-in" && event.type !== "popped")
    return state;
  switch (event.type) {
    case "loaded": {
      const snapshot = event.snapshot;
      const heading = event.focusHeading
        ? focus(initialState, event.page === "home" ? "origin" : "heading", true)
        : null;
      if (snapshot.kind === "signed-out")
        return { ...initialState, snapshot, page: "signed-out", focus: heading };
      const banner = snapshot.notice ? noticeText(snapshot.notice, snapshot.project) : null;
      const base: State = { ...initialState, snapshot, page: "home", banner, focus: heading };
      return event.page === "profile"
        ? { ...base, page: "profile", banner: null, form: { ...newForm(snapshot), ...event.kept } }
        : base;
    }
    case "open-profile": {
      const home = readyHome(state);
      if (!home) return state;
      if (state.page === "profile")
        return { ...state, account: false, focus: focus(state, "heading") };
      return goTo(state, "profile", event.how, { form: newForm(home) });
    }
    case "go-home":
      if (state.page === "signed-out" || state.page === "loading") return state;
      if (state.page === "home")
        return {
          ...state,
          account: false,
          lockedNoteExpanded: false,
          focus: focus(state, "heading", true),
        };
      return goTo(state, "home", event.how, {
        focus: focus(
          state,
          event.intent === "cancel" || event.intent === "back" ? "origin" : "heading",
          true,
        ),
      });
    case "ask-discard":
      return { ...state, account: false, discard: { intent: event.intent } };
    case "keep-editing":
      return { ...state, discard: null, focus: focus(state, "opener") };
    case "draft":
      return editForm(state, (form) => ({ ...form, draft: { ...form.draft, ...event.patch } }));
    case "typed":
      return editForm(state, (form) => ({ ...form, typed: event.text, note: null }));
    case "add-skill":
      return editForm(
        state,
        (form) => {
          const result = addSkill(form.draft, form.typed);
          if (result.kind === "added")
            return { ...form, draft: result.draft, typed: "", note: null };
          const note = skillNote(result);
          return result.kind === "duplicate" ? { ...form, typed: "", note } : { ...form, note };
        },
        { focus: focus(state, "skill-input") },
      );
    case "remove-skill":
      return editForm(
        state,
        (form) => ({
          ...form,
          draft: {
            ...form.draft,
            skills: form.draft.skills.filter((skill) => skill !== event.skill),
          },
        }),
        { focus: focus(state, "skill-input") },
      );
    case "save-refused":
      return withForm(
        state,
        (form) => ({
          ...form,
          draft: event.draft,
          typed: cleanSkill(event.typed).length > SKILL_MAX ? event.typed : "",
          note: null,
          tried: true,
        }),
        { focus: focus(state, "summary") },
      );
    case "save-started":
      return withForm(state, (form) => ({
        ...form,
        draft: event.draft,
        typed: "",
        saving: { then: null, duplicate: event.duplicate },
        failed: null,
      }));
    case "saved": {
      if (event.snapshot.kind === "signed-out")
        return goTo(state, "signed-out", "push", { snapshot: event.snapshot });
      const banner = savedBanner(state.form?.saving?.duplicate);
      if (exitAfterSave(state))
        return { ...state, snapshot: event.snapshot, form: newForm(event.snapshot), banner };
      return goTo(state, "home", "return", {
        snapshot: event.snapshot,
        banner,
        focus: focus(state, "origin", true),
      });
    }
    case "save-failed": {
      const then = state.form?.saving?.then;
      const failed =
        event.reason === null
          ? "The profile was not saved. Check your connection and try again."
          : `The profile was not saved: ${event.reason}.`;
      return withForm(state, (form) => ({ ...form, saving: null, failed }), {
        discard: then ? { intent: then } : null,
      });
    }
    case "leave-after-save":
      return withForm(state, (form) =>
        form.saving ? { ...form, saving: { ...form.saving, then: event.intent } } : form,
      );
    case "account":
      if (event.open) return { ...state, account: true };
      return { ...state, account: false, focus: focus(state, "account-button") };
    case "locked-pressed":
      return { ...state, lockedNoteExpanded: true };
    case "signed-out":
      return goTo(state, "signed-out", "push", { snapshot: event.snapshot });
    case "signed-in":
      if (event.snapshot.kind === "signed-out") return state;
      return goTo(state, "home", "push", { snapshot: event.snapshot });
    case "popped": {
      if (!state.snapshot) return state;
      const page = shownPage(event.page, state.snapshot);
      if (page === state.page) return state;
      const home = readyHome(state);
      if (page === "profile" && home) return goTo(state, page, "none", { form: newForm(home) });
      return goTo(state, page, "none", {
        banner: state.banner,
        focus: focus(state, page === "home" ? "origin" : "heading", true),
      });
    }
  }
}
