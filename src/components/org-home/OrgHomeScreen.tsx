import { useCallback, useEffect, useReducer, useRef, useState, type RefObject } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsPhone } from "../discovery/use-is-phone";
import { NgoSettings } from "@/components/account/NgoSettings";
import { OrganisationsOnly } from "@/components/account/OrganisationsOnly";
import { VolunteerAccount } from "@/components/account/session";
import { Header } from "./Header";
import { HomeView } from "./HomeView";
import { readLogo } from "./logo";
import { profileInput } from "./model";
import {
  formDirty,
  formOf,
  initialState,
  reduce,
  type FocusRequest,
  type FocusTarget,
  type FormState,
  type HomeReturn,
  type NextTarget,
  type OpenedProject,
  type ScreenEvent,
  type View,
} from "./navigation";
import { NextScreenView } from "./NextScreen";
import { nextScreenName } from "./next-screens";
import type { HomeSnapshot, OrgHomePort } from "./port";
import { ProfileForm } from "./ProfileForm";
import { testIds } from "./testids";
import { CARD, FOCUS, MAIN_ACTION } from "./ui";

export type OrgHomeScreenProps = {
  port: OrgHomePort;
  leave?: (target: NextTarget, projectId: string | null, back: HomeReturn) => void;
  resume?: HomeReturn | null;
  startOn?: "home" | "profile";
  onProfileDone?: () => void;
};

const MARGIN = 16;

function revealIn(body: HTMLElement | null, element: HTMLElement) {
  if (!body) return;
  const frame = body.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  if (box.top >= frame.top + MARGIN && box.bottom <= frame.bottom - MARGIN) return;
  body.scrollTop += box.top - frame.top - Math.max(MARGIN, (frame.height - box.height) / 2);
}

function findTarget(root: HTMLElement, body: HTMLElement, target: FocusTarget): HTMLElement | null {
  switch (target.kind) {
    case "heading":
      return body.querySelector<HTMLElement>("h1");
    case "summary":
      return root.querySelector<HTMLElement>(`[data-testid="${testIds.orgProfileErrorSummary}"]`);
    case "control": {
      const control = `[data-testid="${target.testId}"]`;
      if (target.key === undefined) return root.querySelector<HTMLElement>(control);
      const card = root.querySelector<HTMLElement>(`[data-testkey="${CSS.escape(target.key)}"]`);
      return (
        card?.querySelector<HTMLElement>(control) ??
        card?.querySelector<HTMLElement>("button") ??
        null
      );
    }
  }
}

function useFocusRequest(
  request: FocusRequest | null,
  rootRef: RefObject<HTMLDivElement | null>,
  bodyRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!request || !root || !body) return;
    if (request.scrollTop !== null) body.scrollTop = request.scrollTop;
    const element = findTarget(root, body, request.target);
    if (!element) return;
    element.focus({ preventScroll: true });
    const replaced =
      request.target.kind === "control" && element.dataset.testid !== request.target.testId;
    if ((request.scrollTop === null || replaced) && body.contains(element)) revealIn(body, element);
  }, [request, rootRef, bodyRef]);
}

function headerNav(view: View): "home" | "public-list" | "other" | null {
  switch (view.kind) {
    case "home":
      return "home";
    case "next-screen":
      return view.target === "public-list" || view.target === "public-card"
        ? "public-list"
        : "other";
    default:
      return null;
  }
}

function backDestination(view: View): string {
  return view.kind === "edit" && view.returnTo.kind === "next-screen"
    ? nextScreenName(view.returnTo.target)
    : "Your projects";
}

function orgNameOf(snapshot: HomeSnapshot | null): string | null {
  if (snapshot?.kind === "ready") return snapshot.profile.name;
  if (snapshot?.kind === "needs-profile") return snapshot.saved.name;
  return null;
}

export function OrgHomeScreen({
  port,
  leave,
  resume = null,
  startOn = "home",
  onProfileDone,
}: OrgHomeScreenProps) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const [failed, setFailed] = useState<{ volunteer: string | null } | null>(null);
  const phone = useIsPhone();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  const ended = useCallback(() => {
    const { snapshot, view } = latest.current;
    const form = formOf(view);
    if (form && formDirty(view) && snapshot && snapshot.kind !== "signed-out")
      port.session?.keep(snapshot.person.email, form.draft);
    setFailed(null);
    dispatch({ type: "signed-out", snapshot: { kind: "signed-out" } });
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
        if (snapshot.kind === "signed-out") {
          void port.signIn().then((next) => dispatch({ type: "signed-in", snapshot: next }));
          return;
        }
        const kept = port.session?.take(snapshot.person.email) ?? null;
        dispatch({ type: "loaded", snapshot, resume, kept });
        if (startOn === "profile") dispatch({ type: "open-edit" });
      },
      (error) => {
        if (live)
          setFailed({ volunteer: error instanceof VolunteerAccount ? error.volunteer : null });
      },
    );
    return () => {
      live = false;
      stop?.();
    };
  }, [port, resume, startOn, ended]);

  const visiting = useRef(startOn === "profile" && onProfileDone !== undefined);
  const editing = state.view.kind === "edit";
  const home = state.view.kind === "home";
  const wasEditing = useRef(editing);
  useEffect(() => {
    if (visiting.current && wasEditing.current && home) {
      visiting.current = false;
      onProfileDone?.();
    }
    wasEditing.current = editing;
  }, [editing, home, onProfileDone]);

  useFocusRequest(state.focus, rootRef, bodyRef);
  const reveal = useCallback((element: HTMLElement) => revealIn(bodyRef.current, element), []);

  const { view, snapshot } = state;
  const form = formOf(view);
  const scrollTop = () => bodyRef.current?.scrollTop ?? 0;
  const after = (work: Promise<HomeSnapshot>, event: (snapshot: HomeSnapshot) => ScreenEvent) =>
    work.then((next) => dispatch(event(next)));

  function save() {
    if (!form || form.saving) return;
    if (form.logoReads > 0) dispatch({ type: "save-waiting" });
    else submit(form);
  }

  function submit(current: FormState) {
    const input = profileInput(current.draft);
    if (!input) {
      dispatch({ type: "save-refused" });
      return;
    }
    dispatch({ type: "save-started" });
    port.saveProfile(input).then(
      (next) =>
        next.kind === "signed-out" ? ended() : dispatch({ type: "saved", snapshot: next }),
      () => dispatch({ type: "save-failed" }),
    );
  }

  function chooseLogo(file: File) {
    dispatch({ type: "logo-reading" });
    void readLogo(file).then((read) =>
      dispatch(
        read.ok
          ? { type: "logo-added", logo: read.logo }
          : { type: "logo-refused", reason: read.reason },
      ),
    );
  }

  function open(target: NextTarget, project: OpenedProject | null, focus: FocusTarget) {
    const back = { scrollTop: scrollTop(), focus };
    if (leave)
      leave(target, project?.id ?? null, {
        ...back,
        openDeclines: state.openDeclines,
        detailsOpen: state.detailsOpen,
      });
    else dispatch({ type: "open-next", target, project: project?.title ?? null, back });
  }

  useEffect(() => {
    if (form?.saveWaiting && form.logoReads === 0) submit(form);
  });

  const signIn = () => void after(port.signIn(), (next) => ({ type: "signed-in", snapshot: next }));

  if (failed?.volunteer) return <OrganisationsOnly volunteer={failed.volunteer} />;
  if (failed)
    return (
      <Alert variant="destructive" className="m-4 w-auto rounded-xl">
        Your organisation could not be loaded. Reload the page to try again.
      </Alert>
    );
  if (view.kind === "loading")
    return (
      <div role="status" className="p-4 text-sm text-muted-foreground">
        Loading your organisation…
      </div>
    );

  const orgName = orgNameOf(snapshot);
  const person =
    snapshot?.kind === "ready" || snapshot?.kind === "needs-profile" ? snapshot.person : null;

  return (
    <div
      ref={rootRef}
      className="flex h-dvh flex-col overflow-hidden bg-muted/40 text-foreground [overflow-wrap:anywhere]"
    >
      <Header
        phone={phone}
        orgName={orgName}
        nav={orgName === null ? null : headerNav(view)}
        back={orgName !== null && (view.kind === "edit" || view.kind === "next-screen")}
        backTo={
          visiting.current && view.kind === "edit" ? "the previous screen" : backDestination(view)
        }
        busy={form?.saving ?? false}
        onBack={() =>
          dispatch(
            view.kind === "edit"
              ? { type: "cancel", origin: "back", scrollTop: scrollTop() }
              : { type: "back-home" },
          )
        }
        onHome={() => dispatch({ type: "go-home" })}
        onPublicList={() =>
          open("public-list", null, { kind: "control", testId: testIds.navPublicList })
        }
        onAccount={() => dispatch({ type: "account", open: true })}
        onSignIn={signIn}
      />
      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className={phone ? "px-4 pb-8 pt-4" : "mx-auto max-w-[1040px] px-8 pb-12 pt-8"}>
          {view.kind === "profile-setup" || view.kind === "edit" ? (
            <ProfileForm
              mode={view.kind === "edit" ? "edit" : "setup"}
              form={view.form}
              phone={phone}
              backTo={
                visiting.current && view.kind === "edit"
                  ? "the previous screen"
                  : backDestination(view)
              }
              onBack={() =>
                dispatch({ type: "cancel", origin: "form-back", scrollTop: scrollTop() })
              }
              onField={(field, value) => dispatch({ type: "field", field, value })}
              onLogoFile={chooseLogo}
              onRemoveLogo={() => dispatch({ type: "logo-removed" })}
              onSave={save}
              onCancel={() =>
                dispatch({ type: "cancel", origin: "cancel", scrollTop: scrollTop() })
              }
              onKeepEditing={() => dispatch({ type: "keep-editing" })}
              onDiscard={() => dispatch({ type: "discard-changes" })}
              onDismissCancel={() => dispatch({ type: "dismiss-cancel" })}
              reveal={reveal}
            />
          ) : null}
          {view.kind === "home" && snapshot?.kind === "ready" ? (
            <HomeView
              profile={snapshot.profile}
              projects={snapshot.projects}
              phone={phone}
              banner={state.banner}
              draftDiscarded={state.draftDiscarded}
              confirmDiscard={state.confirmDiscard}
              openDeclines={state.openDeclines}
              detailsOpen={state.detailsOpen}
              onDetailsToggle={(isOpen) => dispatch({ type: "details-toggled", open: isOpen })}
              onEdit={() => dispatch({ type: "open-edit" })}
              onOpen={open}
              onAskDiscard={(projectId) => dispatch({ type: "ask-discard", projectId })}
              onKeepDraft={(projectId) => dispatch({ type: "keep-draft", projectId })}
              onDismissDiscard={() => dispatch({ type: "dismiss-discard" })}
              onDiscard={(projectId) =>
                void after(port.discardDraft(projectId), (next) => ({
                  type: "draft-discarded",
                  snapshot: next,
                }))
              }
              onDeclineToggle={(projectId, isOpen) =>
                dispatch({ type: "decline-toggled", projectId, open: isOpen })
              }
              reveal={reveal}
            />
          ) : null}
          {view.kind === "next-screen" ? (
            <NextScreenView
              target={view.target}
              project={view.project}
              banner={state.banner}
              onBack={() => dispatch({ type: "back-home" })}
            />
          ) : null}
          {view.kind === "signed-out" ? (
            <div className={cn(CARD, "flex flex-col gap-3 p-5")}>
              <h1 tabIndex={-1} className={cn("text-[22px] font-bold leading-7", FOCUS)}>
                You are signed out
              </h1>
              <p className="text-[15px] leading-[22px] text-foreground/80">
                {view.unfinished
                  ? "Sign in again to finish your organisation profile."
                  : "Sign in again to see your organisation's projects."}
              </p>
              <Button
                type="button"
                data-testid={testIds.signedOutSignIn}
                onClick={signIn}
                className={cn(MAIN_ACTION, "self-start")}
              >
                Sign in
              </Button>
            </div>
          ) : null}
        </div>
      </div>
      {person && orgName !== null ? (
        <NgoSettings
          open={state.account}
          onOpenChange={(open) => (open ? undefined : dispatch({ type: "account", open: false }))}
          name={person.name}
          email={person.email}
          organisation={orgName}
          form={view.kind === "profile-setup" ? "setup" : view.kind === "edit" ? "edit" : null}
          dirty={formDirty(view)}
          onOrgProfile={() => dispatch({ type: "open-edit" })}
          onSignOut={() =>
            void after(port.signOut(), (next) => ({ type: "signed-out", snapshot: next }))
          }
        />
      ) : null}
    </div>
  );
}
