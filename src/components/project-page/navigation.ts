import type { Destination, Viewer } from "./model";
import type { ProjectPageSnapshot } from "./port";
import { testIds } from "./testids";

export type FocusRequest = {
  readonly testId: string;
  readonly toTop: boolean;
  readonly nonce: number;
};

export type Placeholder = { readonly to: Destination; readonly returnTo: string };

export type ScreenState = {
  readonly phase: "loading" | "failed" | "ready";
  readonly snapshot: ProjectPageSnapshot | null;
  readonly preview: boolean;
  readonly signedOutNotice: boolean;
  readonly lockedTried: boolean;
  readonly account: boolean;
  readonly placeholder: Placeholder | null;
  readonly focus: FocusRequest | null;
};

export type ScreenEvent =
  | {
      readonly type: "loaded";
      readonly snapshot: ProjectPageSnapshot;
      readonly focus?: string | null;
    }
  | { readonly type: "load-failed" }
  | { readonly type: "session-ended" }
  | { readonly type: "preview"; readonly open: boolean }
  | { readonly type: "locked-pressed" }
  | { readonly type: "account"; readonly open: boolean }
  | { readonly type: "open"; readonly to: Destination; readonly returnTo: string }
  | { readonly type: "placeholder-closed" }
  | { readonly type: "signed-out"; readonly snapshot: ProjectPageSnapshot }
  | { readonly type: "signed-in"; readonly snapshot: ProjectPageSnapshot };

export const initialState: ScreenState = {
  phase: "loading",
  snapshot: null,
  preview: false,
  signedOutNotice: false,
  lockedTried: false,
  account: false,
  placeholder: null,
  focus: null,
};

function focusOn(state: ScreenState, testId: string, toTop = false): FocusRequest {
  return { testId, toTop, nonce: (state.focus?.nonce ?? 0) + 1 };
}

export function reduce(state: ScreenState, event: ScreenEvent): ScreenState {
  switch (event.type) {
    case "loaded":
      return {
        ...initialState,
        phase: "ready",
        snapshot: event.snapshot,
        focus: event.focus ? focusOn(state, event.focus) : null,
      };
    case "load-failed":
      return { ...state, phase: "failed" };
    case "session-ended":
      return initialState;
    case "preview":
      return {
        ...state,
        preview: event.open,
        lockedTried: false,
        focus: focusOn(state, event.open ? testIds.publicPreviewExit : testIds.publicPreviewOpen),
      };
    case "locked-pressed":
      return { ...state, lockedTried: true };
    case "account":
      return event.open
        ? { ...state, account: true }
        : { ...state, account: false, focus: focusOn(state, testIds.accountButton) };
    case "open":
      return { ...state, account: false, placeholder: { to: event.to, returnTo: event.returnTo } };
    case "placeholder-closed":
      return state.placeholder
        ? { ...state, placeholder: null, focus: focusOn(state, state.placeholder.returnTo) }
        : state;
    case "signed-out":
      return {
        ...initialState,
        phase: "ready",
        snapshot: event.snapshot,
        signedOutNotice: true,
        focus: focusOn(state, testIds.headerSignIn, true),
      };
    case "signed-in":
      return {
        ...initialState,
        phase: "ready",
        snapshot: event.snapshot,
        focus: focusOn(state, testIds.projectTitle, true),
      };
  }
}

export function isParticipant(snapshot: ProjectPageSnapshot): boolean {
  return snapshot.page.workspaces !== null;
}

export type NavItem = {
  readonly testId: string;
  readonly label: string;
  readonly to: Destination;
};

const YOUR_PROJECTS: NavItem = {
  testId: testIds.navProjects,
  label: "Your projects",
  to: "your-projects",
};
const YOUR_WORK: NavItem = { testId: testIds.navWork, label: "Your work", to: "your-work" };
const PUBLIC_LIST: NavItem = {
  testId: testIds.navPublicList,
  label: "Public projects",
  to: "public-list",
};

export function navItems(viewer: Viewer): readonly NavItem[] {
  switch (viewer) {
    case "ngo-admin":
      return [YOUR_PROJECTS, PUBLIC_LIST];
    case "volunteer":
      return [YOUR_WORK];
    case "platform-admin":
    case "public":
      return [PUBLIC_LIST];
  }
}

export function homeOf(viewer: Viewer): NavItem {
  return navItems(viewer)[0] ?? PUBLIC_LIST;
}
