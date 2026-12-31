import { useEffect, useReducer, useRef } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsPhone } from "../discovery/use-is-phone";
import { AccountDialog, PlaceholderDialog } from "./Dialogs";
import { Header } from "./Header";
import { IdentityCard } from "./Identity";
import {
  ngoNextStep,
  privateNote,
  publicProjection,
  publicScopeNote,
  waitingJump,
  workspaceEntries,
  type Destination,
  type Viewer,
} from "./model";
import { homeOf, initialState, navItems, reduce } from "./navigation";
import { placeholderCopy } from "./placeholders";
import type { ProjectPagePort, ProjectPageSnapshot } from "./port";
import { FilesSection, NeedSection, RequirementsSection, StepsSection } from "./Sections";
import { testIds } from "./testids";
import { ACTION } from "./ui";
import { WorkspacesPanel } from "./Workspaces";

export type ProjectPageScreenProps = {
  port: ProjectPagePort;
  leave?: (to: Destination, returnTo: string, as: Viewer) => boolean;
  resume?: string | null;
};

function byTestId(testId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(testId)}"]`);
}

function reveal(element: HTMLElement, top: HTMLElement | null) {
  const box = element.getBoundingClientRect();
  const covered = top?.getBoundingClientRect().bottom ?? 0;
  if (box.top >= covered + 8 && box.bottom <= window.innerHeight - 8) return;
  element.scrollIntoView({ block: "center" });
}

function whoLabel(snapshot: ProjectPageSnapshot): string {
  const labels: Record<Viewer, string> = {
    "ngo-admin": snapshot.page.project.ngo.name,
    volunteer: `${snapshot.person?.name ?? "Volunteer"}, volunteer`,
    "platform-admin": "ai4good team",
    public: "Public project",
  };
  return labels[snapshot.viewer];
}

export function ProjectPageScreen({ port, leave, resume = null }: ProjectPageScreenProps) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const phone = useIsPhone();
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    let shown: ProjectPageSnapshot | null = null;
    const stop = port.onSessionEnded?.(() => {
      if (shown?.person === null) return;
      live = false;
      dispatch({ type: "session-ended" });
      port.load().then(
        (snapshot) =>
          dispatch(
            shown ? { type: "signed-out", snapshot } : { type: "loaded", snapshot, focus: resume },
          ),
        () => dispatch({ type: "load-failed" }),
      );
    });
    port.load().then(
      (snapshot) => {
        if (!live) return;
        shown = snapshot;
        dispatch({ type: "loaded", snapshot, focus: resume });
      },
      () => {
        if (live) dispatch({ type: "load-failed" });
      },
    );
    return () => {
      live = false;
      stop?.();
    };
  }, [port, resume]);

  useEffect(() => {
    const request = state.focus;
    if (!request) return;
    if (request.toTop) window.scrollTo(0, 0);
    const element = byTestId(request.testId);
    if (!element) return;
    element.focus({ preventScroll: true });
    if (!request.toTop) reveal(element, topRef.current);
  }, [state.focus]);

  if (state.phase === "failed")
    return (
      <Alert variant="destructive" className="m-4 w-auto rounded-xl">
        This project could not be loaded. Reload the page to try again.
      </Alert>
    );
  const snapshot = state.snapshot;
  if (!snapshot)
    return (
      <div role="status" className="p-4 text-sm text-muted-foreground">
        Loading the project…
      </div>
    );

  const view = state.preview ? publicProjection(snapshot.page) : snapshot.page;
  const entries = workspaceEntries(view, snapshot.asOf);
  const jump = waitingJump(view);
  const ended = view.stage === "not-going-ahead";
  const participant = snapshot.page.workspaces !== null;
  const home = homeOf(snapshot.viewer);
  const open = (to: Destination, returnTo: string) => {
    if (leave?.(to, returnTo, state.preview ? "public" : snapshot.viewer)) return;
    dispatch({ type: "open", to, returnTo });
  };
  const signIn = () =>
    void port.signIn().then((next) => dispatch({ type: "signed-in", snapshot: next }));
  const placeholder = state.placeholder;
  const fileTo = placeholder && typeof placeholder.to === "object" ? placeholder.to.file : null;
  const file = snapshot.page.files.find((item) => item.id === fileTo) ?? null;

  return (
    <div className="min-h-dvh bg-muted/40 text-foreground [overflow-wrap:anywhere]">
      <div ref={topRef} className="sticky top-0 z-20">
        <Header
          phone={phone}
          who={whoLabel(snapshot)}
          nav={navItems(snapshot.viewer)}
          backLabel={state.preview ? "Back to your view" : `Back to ${home.label}`}
          signedIn={snapshot.person !== null}
          onBack={() =>
            state.preview
              ? dispatch({ type: "preview", open: false })
              : open(home.to, testIds.headerBack)
          }
          onNav={(item) => open(item.to, item.testId)}
          onAccount={() => dispatch({ type: "account", open: true })}
          onSignIn={() => open("sign-in", testIds.headerSignIn)}
        />
        {state.preview ? (
          <div
            role="status"
            data-testid={testIds.publicPreviewNotice}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-actor-dev-line bg-actor-dev-soft px-3 py-2"
          >
            <span className="text-sm leading-5 text-actor-dev">
              Public preview: this is what anyone sees, signed in or not.{" "}
              {view.briefPublished ? "The brief, file names" : "File names"} and descriptions are
              public. Only you see your account at the top.
            </span>
            <Button
              type="button"
              data-testid={testIds.publicPreviewExit}
              onClick={() => dispatch({ type: "preview", open: false })}
              className={cn(ACTION, "text-sm")}
            >
              Back to your view
            </Button>
          </div>
        ) : null}
      </div>
      <main
        className={cn(
          "mx-auto flex max-w-[1120px] flex-col",
          phone ? "gap-3.5 px-3 pb-8 pt-3.5" : "gap-5 px-8 pb-10 pt-6",
        )}
      >
        {state.signedOutNotice ? (
          <p
            role="status"
            data-testid={testIds.signedOutNotice}
            className="rounded-[10px] border border-actor-dev-line bg-actor-dev-soft px-3.5 py-3 text-sm leading-5 text-actor-dev"
          >
            You are signed out. This is the public page that anyone can see.
            {ended ? null : " Sign in to see your workspaces."}
          </p>
        ) : null}
        <IdentityCard
          view={view}
          phone={phone}
          scopeNote={publicScopeNote(view)}
          canPreview={participant && !state.preview}
          jump={jump}
          onPreview={() => dispatch({ type: "preview", open: true })}
          nextStep={ngoNextStep(view)}
          onJump={(target) => open(target.opens, testIds.ngoWaitingJump)}
        />
        <div
          className={cn(
            phone
              ? "flex flex-col gap-3.5"
              : "grid grid-cols-[380px_minmax(0,1fr)] items-start gap-5",
          )}
        >
          <div className={cn("flex min-w-0 flex-col", phone ? "gap-3.5" : "gap-5")}>
            {view.workspaces && !ended ? (
              <WorkspacesPanel
                entries={entries}
                privateNote={privateNote(view)}
                phone={phone}
                lockedTried={state.lockedTried}
                onOpen={open}
                onLocked={() => dispatch({ type: "locked-pressed" })}
              />
            ) : null}
            <StepsSection view={view} phone={phone} asOf={snapshot.asOf} />
          </div>
          <div className={cn("flex min-w-0 flex-col", phone ? "gap-3.5" : "gap-5")}>
            <NeedSection view={view} phone={phone} onOpen={open} />
            {ended ? null : <RequirementsSection view={view} phone={phone} />}
            <FilesSection view={view} phone={phone} onOpen={open} />
          </div>
        </div>
      </main>
      {snapshot.person ? (
        <AccountDialog
          open={state.account}
          person={snapshot.person}
          page={snapshot.page}
          onClose={() => dispatch({ type: "account", open: false })}
          onProfile={() => {
            dispatch({ type: "account", open: false });
            open(
              snapshot.person?.account.kind === "ngo" ? "org-profile" : "volunteer-profile",
              testIds.accountButton,
            );
          }}
          onSignOut={() =>
            void port.signOut().then((next) => dispatch({ type: "signed-out", snapshot: next }))
          }
        />
      ) : null}
      <PlaceholderDialog
        copy={placeholder ? placeholderCopy(placeholder.to, snapshot.page, port.notes) : null}
        signIn={placeholder?.to === "sign-in"}
        download={file ? () => port.downloadFile(file) : null}
        onBack={() => dispatch({ type: "placeholder-closed" })}
        onSignIn={signIn}
      />
    </div>
  );
}
