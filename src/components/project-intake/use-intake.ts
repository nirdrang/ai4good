import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import {
  fieldCheck,
  formProblems,
  hasProblems,
  isBlank,
  publicPlace,
  reviewNotice,
  sameText,
} from "./model";
import type {
  DraftText,
  IntakeEdits,
  IntakePort,
  IntakeSnapshot,
  ListedProject,
  PostedProject,
  ProjectId,
  PublicCard,
  Result,
  Urgency,
  Viewer,
} from "./port";

export type View = "home" | "form" | "review" | "discovery" | "list" | "edit-card" | "signed-out";
export type StartView = "home" | "list" | "form";
export type FocusTarget =
  | "heading"
  | "title"
  | "description"
  | "urgency"
  | "ack"
  | "keep"
  | "discard";

export type IntakeState = {
  phase: "loading" | "ready" | "failed";
  failure: string;
  viewer: Viewer | null;
  view: View;
  draft: DraftText;
  hasDraft: boolean;
  draftStep: "form" | "review";
  save: "idle" | "saving" | "saved";
  tried: boolean;
  ack: boolean;
  ackTried: boolean;
  posting: boolean;
  confirmingDiscard: boolean;
  discarded: boolean;
  homeNotice: string;
  projects: ListedProject[];
  current: ProjectId | null;
  cardText: DraftText;
  justPosted: boolean;
  listFrom: "discovery" | null;
  cards: PublicCard[] | null;
  cardFocus: ProjectId | null;
  openings: Partial<Record<ProjectId, { kind: "said"; text: string } | { kind: "ai-unavailable" }>>;
  accountOpen: boolean;
  focus: { target: FocusTarget; seq: number; problem: boolean } | null;
};

const EMPTY_DRAFT: DraftText = { title: "", description: "", urgency: null };
const SAVE_DELAY_MS = 400;

type Event =
  | { type: "loaded"; snapshot: IntakeSnapshot; start: StartView; kept: IntakeEdits | null }
  | { type: "load-failed"; message: string }
  | { type: "home" }
  | { type: "list" }
  | { type: "form" }
  | { type: "back" }
  | { type: "continue-draft" }
  | { type: "edit"; patch: Partial<DraftText> }
  | { type: "saved" }
  | { type: "review" }
  | { type: "fix"; field: "title" | "description" }
  | { type: "ask-discard" }
  | { type: "keep-draft" }
  | { type: "discard" }
  | { type: "ack"; checked: boolean }
  | { type: "ack-missing" }
  | { type: "posting" }
  | { type: "posted"; project: PostedProject }
  | { type: "post-failed" }
  | { type: "open-project"; id: ProjectId }
  | { type: "edit-card"; id: ProjectId }
  | { type: "card-text"; text: DraftText }
  | { type: "card-saved"; project: PostedProject; projects: ListedProject[] }
  | { type: "projects"; projects: ListedProject[] }
  | { type: "project-deleted"; id: ProjectId }
  | { type: "open-card" }
  | { type: "back-to-discovery" }
  | { type: "cards"; cards: PublicCard[] }
  | { type: "card-focused" }
  | { type: "opening"; id: ProjectId; opening: IntakeState["openings"][ProjectId] }
  | { type: "account"; open: boolean }
  | { type: "signed-out" };

function focus(state: IntakeState, target: FocusTarget, problem = false): IntakeState["focus"] {
  return { target, seq: (state.focus?.seq ?? 0) + 1, problem };
}

function initialState(): IntakeState {
  return {
    phase: "loading",
    failure: "",
    viewer: null,
    view: "home",
    draft: EMPTY_DRAFT,
    hasDraft: false,
    draftStep: "form",
    save: "idle",
    tried: false,
    ack: false,
    ackTried: false,
    posting: false,
    confirmingDiscard: false,
    discarded: false,
    homeNotice: "",
    projects: [],
    current: null,
    cardText: EMPTY_DRAFT,
    justPosted: false,
    listFrom: null,
    cards: null,
    cardFocus: null,
    openings: {},
    accountOpen: false,
    focus: null,
  };
}

function withDeclines(projects: ListedProject[], read: ListedProject[]): ListedProject[] {
  return projects.map((project) => ({
    ...project,
    decline: read.find((item) => item.id === project.id)?.decline ?? project.decline,
  }));
}

function placeOf(state: IntakeState, id: ProjectId): string {
  return publicPlace(state.projects.find((project) => project.id === id));
}

function reduce(state: IntakeState, event: Event): IntakeState {
  switch (event.type) {
    case "loaded": {
      const { viewer, draft, projects } = event.snapshot;
      const view: View =
        event.start === "list" || (viewer !== null && viewer.kind !== "member")
          ? "list"
          : !viewer
            ? "signed-out"
            : event.start;
      const loaded: IntakeState = {
        ...state,
        phase: "ready",
        viewer,
        view,
        draft: draft ?? EMPTY_DRAFT,
        hasDraft: draft !== null && !isBlank(draft),
        save: draft ? "saved" : "idle",
        projects,
      };
      const card = event.kept?.card;
      if (card && projects.some((project) => project.id === card.id))
        return { ...loaded, view: "edit-card", current: card.id, cardText: card.text };
      return event.kept?.draft ? { ...loaded, view: "form" } : loaded;
    }
    case "load-failed":
      return { ...state, phase: "failed", failure: event.message };
    case "home":
      return { ...state, view: "home", listFrom: null, confirmingDiscard: false, homeNotice: "" };
    case "list":
      return {
        ...state,
        view: "list",
        listFrom: null,
        confirmingDiscard: false,
        cards: null,
        homeNotice: "",
      };
    case "form":
      return {
        ...state,
        homeNotice: "",
        ...(state.hasDraft ? {} : { draft: EMPTY_DRAFT, tried: false }),
        view: "form",
        confirmingDiscard: false,
        discarded: false,
        draftStep: "form",
      };
    case "back":
      if (state.view === "list" && state.listFrom === "discovery" && state.viewer)
        return { ...state, view: "discovery", listFrom: null };
      return {
        ...state,
        view: state.viewer ? "home" : "signed-out",
        listFrom: null,
        confirmingDiscard: false,
        homeNotice: "",
      };
    case "continue-draft": {
      const toReview = state.draftStep === "review" && !hasProblems(formProblems(state.draft));
      return {
        ...state,
        view: toReview ? "review" : "form",
        confirmingDiscard: false,
        discarded: false,
      };
    }
    case "edit": {
      const draft = { ...state.draft, ...event.patch };
      return {
        ...state,
        draft,
        hasDraft: !isBlank(draft),
        save: "saving",
        ack: false,
        ackTried: false,
        discarded: false,
      };
    }
    case "saved":
      return { ...state, save: state.hasDraft ? "saved" : "idle" };
    case "review": {
      const problems = formProblems(state.draft);
      if (hasProblems(problems)) {
        const first = problems.title ? "title" : problems.description ? "description" : "urgency";
        return { ...state, tried: true, focus: focus(state, first, true) };
      }
      return { ...state, view: "review", tried: false, ackTried: false, draftStep: "review" };
    }
    case "fix":
      return { ...state, view: "form", draftStep: "form", focus: focus(state, event.field) };
    case "ask-discard":
      return { ...state, confirmingDiscard: true, focus: focus(state, "keep") };
    case "keep-draft":
      return { ...state, confirmingDiscard: false, focus: focus(state, "discard") };
    case "discard":
      return {
        ...state,
        confirmingDiscard: false,
        draft: EMPTY_DRAFT,
        hasDraft: false,
        save: "idle",
        tried: false,
        ack: false,
        draftStep: "form",
        discarded: true,
        focus: focus(state, "heading"),
      };
    case "ack":
      return state.posting ? state : { ...state, ack: event.checked };
    case "ack-missing":
      return { ...state, ackTried: true, focus: focus(state, "ack") };
    case "posting":
      return { ...state, posting: true };
    case "posted":
      if (state.viewer === null) return state;
      return {
        ...state,
        posting: false,
        projects: [...state.projects, { ...event.project, decline: null }],
        current: event.project.id,
        view: "discovery",
        justPosted: true,
        draft: EMPTY_DRAFT,
        hasDraft: false,
        save: "idle",
        ack: false,
        ackTried: false,
        tried: false,
        draftStep: "form",
      };
    case "post-failed":
      return { ...state, posting: false };
    case "open-project":
      return { ...state, view: "discovery", current: event.id, justPosted: false, homeNotice: "" };
    case "edit-card": {
      const project = state.projects.find((item) => item.id === event.id);
      if (!project) return state;
      const { title, description, urgency } = project;
      return {
        ...state,
        view: "edit-card",
        current: event.id,
        cardText: { title, description, urgency },
        confirmingDiscard: false,
        discarded: false,
        homeNotice: "",
      };
    }
    case "card-text":
      return { ...state, cardText: event.text };
    case "projects":
      return { ...state, projects: withDeclines(state.projects, event.projects) };
    case "card-saved": {
      if (state.viewer === null) return state;
      const saved: IntakeState = {
        ...state,
        projects: withDeclines(state.projects, event.projects).map((project) =>
          project.id === event.project.id ? { ...project, ...event.project } : project,
        ),
      };
      return {
        ...saved,
        view: "home",
        posting: false,
        homeNotice: `Saved. The ${placeOf(saved, event.project.id)} for “${event.project.title}” is updated.`,
      };
    }
    case "project-deleted":
      if (state.viewer === null) return state;
      return {
        ...state,
        projects: state.projects.filter((project) => project.id !== event.id),
        current: null,
        view: "home",
        posting: false,
        homeNotice: `Project deleted. Its ${placeOf(state, event.id)} and planning chat are gone.`,
      };
    case "open-card":
      return {
        ...state,
        view: "list",
        listFrom: "discovery",
        cards: null,
        cardFocus: state.current,
      };
    case "back-to-discovery":
      return { ...state, view: "discovery", listFrom: null };
    case "cards":
      return { ...state, cards: event.cards };
    case "card-focused":
      return { ...state, cardFocus: null };
    case "opening":
      return { ...state, openings: { ...state.openings, [event.id]: event.opening } };
    case "account":
      return {
        ...state,
        accountOpen: event.open,
        confirmingDiscard: event.open ? false : state.confirmingDiscard,
      };
    case "signed-out":
      if (state.viewer === null && state.phase === "ready") return state;
      return {
        ...state,
        phase: "ready",
        viewer: null,
        posting: false,
        accountOpen: false,
        view: state.viewer?.kind === "member" ? "signed-out" : "list",
        focus: focus(state, "heading"),
        listFrom: null,
        confirmingDiscard: false,
      };
  }
}

function unsavedEdits(state: IntakeState, signingOut: boolean): IntakeEdits | null {
  const project = state.projects.find((item) => item.id === state.current);
  const card =
    !signingOut && state.view === "edit-card" && project && !sameText(state.cardText, project)
      ? { id: project.id, text: state.cardText }
      : null;
  const draft = state.save === "saving" ? state.draft : null;
  return card || draft ? { card, draft } : null;
}

export function useIntake(port: IntakePort, start: StartView) {
  const [state, dispatch] = useReducer(reduce, undefined, initialState);
  const latest = useRef(state);
  latest.current = state;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveRevision = useRef(0);
  const savePending = useRef(false);
  const signingOut = useRef(false);
  const openingAsked = useRef(new Set<ProjectId>());
  const portQueue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T>(run: () => Promise<T>): Promise<T> => {
    const next = portQueue.current.then(run);
    portQueue.current = next.catch(() => undefined);
    return next;
  }, []);

  const ended = useCallback(() => {
    clearTimeout(saveTimer.current);
    savePending.current = false;
    const { viewer } = latest.current;
    const edits = unsavedEdits(latest.current, signingOut.current);
    if (viewer?.kind === "member" && edits) port.session?.keep(viewer.email, edits);
    dispatch({ type: "signed-out" });
  }, [port]);

  const send = useCallback(
    async <T>(run: () => Promise<Result<T>>): Promise<Result<T>> => {
      const result = await enqueue(run);
      if (!result.ok && result.refusal.kind === "signed-out") ended();
      return result;
    },
    [enqueue, ended],
  );

  const edit = useCallback(
    (patch: Partial<DraftText>) => {
      const draft = { ...latest.current.draft, ...patch };
      dispatch({ type: "edit", patch });
      clearTimeout(saveTimer.current);
      const revision = ++saveRevision.current;
      const empty = isBlank(draft);
      savePending.current = true;
      saveTimer.current = setTimeout(
        () => {
          savePending.current = false;
          void send(() => port.saveDraft(draft)).then((result) => {
            if (result.ok && revision === saveRevision.current) dispatch({ type: "saved" });
          });
        },
        empty ? 0 : SAVE_DELAY_MS,
      );
    },
    [port, send],
  );

  useEffect(() => {
    let live = true;
    const stop = port.session?.onEnded(() => {
      live = false;
      ended();
    });
    void port.load().then((result) => {
      if (!live) return;
      if (!result.ok) {
        dispatch({ type: "load-failed", message: result.refusal.message });
        return;
      }
      const { viewer } = result.value;
      const taken = viewer && port.session?.take(viewer.email);
      const kept = viewer?.kind === "member" && taken ? taken : null;
      dispatch({ type: "loaded", snapshot: result.value, start, kept });
      if (kept?.draft) edit(kept.draft);
    });
    return () => {
      live = false;
      stop?.();
    };
  }, [port, start, ended, edit]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  useEffect(() => {
    if (state.view !== "list" || state.cards !== null) return;
    let live = true;
    void port.publicList().then((result) => {
      if (live) dispatch({ type: "cards", cards: result.ok ? result.value : [] });
    });
    return () => {
      live = false;
    };
  }, [port, state.view, state.cards]);

  const current = state.current;
  const readProjects = useCallback(async () => {
    const result = await port.listProjects();
    return result.ok ? result.value : [];
  }, [port]);

  const askOpening = useCallback(
    (id: ProjectId) => {
      dispatch({ type: "opening", id, opening: undefined });
      void port.discoveryOpening(id).then(async (result) => {
        if (result.ok) dispatch({ type: "opening", id, opening: { kind: "said", text: result.value } });
        else if (result.refusal.kind === "ai-unavailable")
          dispatch({ type: "opening", id, opening: { kind: "ai-unavailable" } });
        dispatch({ type: "projects", projects: await readProjects() });
      });
    },
    [port, readProjects],
  );
  useEffect(() => {
    if (state.view !== "discovery" || current === null || openingAsked.current.has(current)) return;
    openingAsked.current.add(current);
    askOpening(current);
  }, [askOpening, state.view, current]);

  const actions = useMemo(
    () => ({
      askOpening,
      home: () => dispatch({ type: "home" }),
      list: () => dispatch({ type: "list" }),
      form: () => dispatch({ type: "form" }),
      back: () => dispatch({ type: "back" }),
      continueDraft: () => dispatch({ type: "continue-draft" }),
      title: (title: string) => edit({ title }),
      description: (description: string) => edit({ description }),
      urgency: (urgency: Urgency) => edit({ urgency }),
      review: () => dispatch({ type: "review" }),
      fix: (field: "title" | "description") => dispatch({ type: "fix", field }),
      askDiscard: () => dispatch({ type: "ask-discard" }),
      keepDraft: () => dispatch({ type: "keep-draft" }),
      discard: async () => {
        clearTimeout(saveTimer.current);
        const pending = savePending.current;
        savePending.current = false;
        saveRevision.current += 1;
        const result = await send(() => port.discardDraft());
        if (result.ok) {
          dispatch({ type: "discard" });
          return;
        }
        if (result.refusal.kind === "signed-out") return;
        dispatch({ type: "keep-draft" });
        if (pending) edit({});
      },
      ack: (checked: boolean) => dispatch({ type: "ack", checked }),
      post: async () => {
        const s = latest.current;
        const { draft } = s;
        const blocked = reviewNotice(fieldCheck(draft.title), fieldCheck(draft.description));
        if (s.posting || blocked?.kind === "block" || !draft.urgency) return;
        if (!s.ack) {
          dispatch({ type: "ack-missing" });
          return;
        }
        dispatch({ type: "posting" });
        clearTimeout(saveTimer.current);
        savePending.current = false;
        saveRevision.current += 1;
        const urgency = draft.urgency;
        const result = await send(() =>
          port.post({
            title: draft.title.trim(),
            description: draft.description.trim(),
            urgency,
          }),
        );
        dispatch(result.ok ? { type: "posted", project: result.value } : { type: "post-failed" });
      },
      openProject: (id: ProjectId) => dispatch({ type: "open-project", id }),
      editCard: (id: ProjectId) => dispatch({ type: "edit-card", id }),
      cardText: (text: DraftText) => dispatch({ type: "card-text", text }),
      saveCard: async (
        id: ProjectId,
        input: { title: string; description: string; urgency?: Urgency },
      ) => {
        dispatch({ type: "posting" });
        const result = await send(() => port.updateCard(id, input));
        dispatch(
          result.ok
            ? { type: "card-saved", project: result.value, projects: await readProjects() }
            : { type: "post-failed" },
        );
        return result;
      },
      deleteProject: async (id: ProjectId) => {
        dispatch({ type: "posting" });
        const result = await send(() => port.deleteProject(id));
        dispatch(result.ok ? { type: "project-deleted", id } : { type: "post-failed" });
        return result;
      },
      openCard: () => dispatch({ type: "open-card" }),
      backToDiscovery: () => dispatch({ type: "back-to-discovery" }),
      cardFocused: () => dispatch({ type: "card-focused" }),
      account: (open: boolean) => dispatch({ type: "account", open }),
      signOut: async () => {
        signingOut.current = true;
        if (savePending.current) {
          clearTimeout(saveTimer.current);
          savePending.current = false;
          const draft = latest.current.draft;
          void send(() => port.saveDraft(draft));
        }
        await enqueue(() => port.signOut());
        dispatch({ type: "signed-out" });
      },
    }),
    [port, edit, enqueue, send, askOpening, readProjects],
  );

  return { state, actions };
}

export type IntakeActions = ReturnType<typeof useIntake>["actions"];
