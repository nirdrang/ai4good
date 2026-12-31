import { useCallback, useEffect, useReducer, useRef, useState, type RefObject } from "react";
import { OrganisationAccount } from "@/components/account/session";
import { VolunteersOnly } from "@/components/account/VolunteersOnly";
import { VolunteerSettings } from "@/components/account/VolunteerSettings";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { DeclineDialog } from "./DeclineDialog";
import { Header } from "./Header";
import { ConsentActions, InvitationView, type OpenNext } from "./InvitationView";
import { declineProblems } from "./model";
import { PLACEHOLDER } from "./next-screens";
import type { InvitationPort, InvitationSnapshot, ReadyInvitation } from "./port";
import { initialState, reduce, type FocusRequest, type FocusTarget } from "./state";
import { TermsDialog } from "./TermsDialog";
import { testIds } from "./testids";
import { HEADING_FOCUS, PRIMARY, SECONDARY } from "./ui";

export type InvitationScreenProps = { port: InvitationPort; onProfile: () => void };

const FOCUSABLE = "button:not([disabled]), input:not([disabled]), textarea:not([disabled])";
const MARGIN = 16;

function findTarget(body: HTMLElement, target: FocusTarget): HTMLElement | null {
  if (target.kind === "heading") return body.querySelector<HTMLElement>("h1");
  const scope = target.key === undefined ? "" : `[data-testkey="${CSS.escape(target.key)}"] `;
  const found = document.querySelector<HTMLElement>(`${scope}[data-testid="${target.testId}"]`);
  if (!found || found.matches(FOCUSABLE)) return found;
  return found.querySelector<HTMLElement>(FOCUSABLE);
}

function reveal(body: HTMLElement, element: HTMLElement) {
  if (!body.contains(element)) {
    element.scrollIntoView({ block: "nearest" });
    return;
  }
  const frame = body.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  if (box.top >= frame.top && box.bottom <= frame.bottom) return;
  body.scrollTop += box.top - frame.top - Math.max(MARGIN, (frame.height - box.height) / 2);
}

function useFocusRequest(request: FocusRequest | null, bodyRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const body = bodyRef.current;
    if (!request || !body) return;
    if (request.scrollTop !== null) body.scrollTop = request.scrollTop;
    const element = findTarget(body, request.target);
    if (!element) return;
    element.focus({ preventScroll: true });
    if (request.scrollTop === null) reveal(body, element);
  }, [request, bodyRef]);
}

export function InvitationScreen({ port, onProfile }: InvitationScreenProps) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const phone = useIsMobile();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);

  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  const ended = useCallback(() => {
    const { snapshot, decline, dialog } = latest.current;
    if (snapshot?.kind === "signed-out") return;
    if (snapshot && (decline.reason !== null || decline.note !== ""))
      port.session?.keep(snapshot.viewer.email, {
        decline: { ...decline, tried: false },
        open: dialog.kind === "decline",
      });
    dispatch({ type: "session", snapshot: { kind: "signed-out" } });
  }, [port]);

  useEffect(() => {
    let live = true;
    const stop = port.session?.onEnded(() => {
      live = false;
      ended();
    });
    port.load().then(
      (snapshot) => {
        if (!live) return;
        if (snapshot.kind === "signed-out")
          void port.signIn().then((next) => dispatch({ type: "session", snapshot: next }));
        else {
          const kept = port.session?.take(snapshot.viewer.email) ?? null;
          dispatch({ type: "loaded", snapshot, kept });
        }
      },
      (error) =>
        live &&
        dispatch({
          type: "load-failed",
          organisation: error instanceof OrganisationAccount ? error.organisation : null,
        }),
    );
    return () => {
      live = false;
      stop?.();
    };
  }, [port, ended]);

  useFocusRequest(state.focus, bodyRef);

  if (state.failed?.organisation)
    return <VolunteersOnly organisation={state.failed.organisation} />;
  if (state.failed)
    return (
      <Alert variant="destructive" className="m-4 w-auto rounded-xl">
        Your invitation could not be loaded. Reload the page to try again.
      </Alert>
    );
  if (!state.snapshot)
    return (
      <div role="status" className="p-4 text-sm text-muted-foreground">
        Loading your invitation…
      </div>
    );

  const ready = state.snapshot.kind === "ready" ? state.snapshot : null;
  const { dialog, saving, placeholder } = state;
  const match = ready?.match ?? null;

  function save(kind: "accept" | "decline", work: () => Promise<ReadyInvitation>) {
    dispatch({ type: "saving", saving: kind });
    work().then(
      (snapshot) => dispatch({ type: "saved", snapshot }),
      () =>
        port.load().then(
          (snapshot) =>
            snapshot.kind === "signed-out" ? ended() : dispatch({ type: "save-failed", snapshot }),
          () => dispatch({ type: "save-failed", snapshot: null }),
        ),
    );
  }

  function accept() {
    if (saving || match?.kind !== "invited") return;
    if (match.terms.kind === "current")
      save("accept", () => port.accept({ agreedTermsVersion: null }));
    else dispatch({ type: "open-terms", mode: "accept" });
  }

  function agree() {
    if (saving || !ready || dialog.kind !== "terms") return;
    if (!dialog.ticked) dispatch({ type: "terms-refused" });
    else save("accept", () => port.accept({ agreedTermsVersion: ready.terms.version }));
  }

  function decline() {
    if (saving) return;
    const { reason, note } = state.decline;
    if (reason === null) dispatch({ type: "decline-refused", focus: testIds.declineReason });
    else if (declineProblems(state.decline).note)
      dispatch({ type: "decline-refused", focus: testIds.declineNote });
    else save("decline", () => port.decline({ reason, note: note.trim() || null }));
  }

  const openNext: OpenNext = (target, from, fileName) =>
    dispatch({
      type: "open-placeholder",
      target,
      fileName: fileName ?? null,
      back: { scrollTop: bodyRef.current?.scrollTop ?? 0, focus: { kind: "control", ...from } },
    });

  const session = (work: Promise<InvitationSnapshot>) =>
    void work.then((snapshot) => dispatch({ type: "session", snapshot }));

  const consented = match?.kind === "started";
  const onPage = ready !== null && placeholder === null;
  const stopped = ready?.invitation.projectStopped === true;
  const invited = onPage && match?.kind === "invited" && !stopped ? match : null;
  const actions = {
    saving: saving !== null,
    acceptSaving: saving === "accept" && dialog.kind === "none",
    onAccept: accept,
    onDecline: () => dispatch({ type: "open-decline" }),
    onReadTerms: () => dispatch({ type: "open-terms", mode: "read" }),
  };

  return (
    <div
      ref={setRoot}
      className="flex h-dvh flex-col overflow-hidden bg-muted/40 text-foreground [overflow-wrap:anywhere]"
    >
      <Header
        phone={phone}
        viewer={ready?.viewer ?? null}
        busy={saving !== null}
        onMyProjects={(from) =>
          openNext("my-projects", {
            testId: from === "home-link" ? testIds.homeLink : testIds.navMyProjects,
          })
        }
        onPublicProjects={() => openNext("public", { testId: testIds.navPublicProjects })}
        onAccount={() => dispatch({ type: "open-account" })}
      />
      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <main
          className={cn(
            "mx-auto box-border flex max-w-[1120px] flex-col gap-4",
            phone ? "px-4 pb-7 pt-[18px]" : "px-8 pb-12 pt-7",
          )}
        >
          {!ready ? (
            <section data-testid={testIds.signedOut} className="flex flex-col gap-3.5 py-6">
              <h1 tabIndex={-1} className={cn("text-2xl font-bold leading-8", HEADING_FOCUS)}>
                You are signed out
              </h1>
              <p className="text-base leading-6 text-foreground/80">
                Sign in again to see your invitation. The sign-in page is on its own canvas; here
                the button signs you straight back in.
              </p>
              <Button
                type="button"
                data-testid={testIds.signInButton}
                onClick={() => session(port.signIn())}
                className={cn(PRIMARY, "self-start px-5")}
              >
                Sign in
              </Button>
            </section>
          ) : placeholder ? (
            <section data-testid={testIds.placeholderPage} className="flex flex-col gap-3.5 py-6">
              <h1 tabIndex={-1} className={cn("text-2xl font-bold leading-8", HEADING_FOCUS)}>
                {PLACEHOLDER[placeholder.target].title}
                {placeholder.fileName ? `: ${placeholder.fileName}` : ""}
              </h1>
              <p className="text-base leading-6 text-foreground/80">
                {PLACEHOLDER[placeholder.target].text}
              </p>
              <Button
                type="button"
                variant="outline"
                data-testid={testIds.placeholderBack}
                onClick={() => dispatch({ type: "close-placeholder" })}
                className={cn(SECONDARY, "self-start px-5")}
              >
                {consented ? "Back to the project" : "Back to the invitation"}
              </Button>
            </section>
          ) : (
            <InvitationView
              {...actions}
              phone={phone}
              invitation={ready.invitation}
              match={ready.match}
              onOpen={openNext}
            />
          )}
        </main>
        {invited && phone && ready ? (
          <ConsentActions
            {...actions}
            layout="phone"
            invitation={ready.invitation}
            standing={invited.terms}
          />
        ) : null}
      </div>
      {onPage && ready && dialog.kind === "terms" && match?.kind === "invited" ? (
        <TermsDialog
          phone={phone}
          container={root}
          mode={dialog.mode}
          terms={ready.terms}
          standing={match.terms}
          ticked={dialog.ticked}
          tried={dialog.tried}
          failed={state.answerFailed}
          saving={saving !== null}
          onTick={(ticked) => dispatch({ type: "tick", ticked })}
          onSubmit={agree}
          onClose={() => dispatch({ type: "close-dialog" })}
        />
      ) : null}
      {onPage && ready && dialog.kind === "decline" ? (
        <DeclineDialog
          phone={phone}
          container={root}
          ngoShortName={ready.invitation.ngoShortName}
          draft={state.decline}
          kept={state.dialog.kind === "decline" && state.dialog.kept}
          failed={state.answerFailed}
          saving={saving !== null}
          onReason={(reason) => dispatch({ type: "pick-reason", reason })}
          onNote={(note) => dispatch({ type: "note", note })}
          onClear={() => dispatch({ type: "clear-decline" })}
          onSubmit={decline}
          onClose={() => dispatch({ type: "close-dialog" })}
        />
      ) : null}
      {ready && dialog.kind === "account" ? (
        <VolunteerSettings
          open
          onOpenChange={(open) => (open ? undefined : dispatch({ type: "close-dialog" }))}
          container={root}
          initialFocus="account-close"
          name={ready.viewer.name}
          email={ready.viewer.email}
          github={ready.viewer.github}
          onProfile={onProfile}
          onSignOut={() => session(port.signOut())}
        />
      ) : null}
    </div>
  );
}
