import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsPhone } from "../discovery/use-is-phone";
import { OrganisationAccount } from "@/components/account/session";
import { VolunteersOnly } from "@/components/account/VolunteersOnly";
import { VolunteerSettings } from "@/components/account/VolunteerSettings";
import { DiscardDialog } from "./DiscardDialog";
import { Header } from "./Header";
import { readEntry, writeEntry } from "./history";
import { HomeView } from "./HomeView";
import {
  exitAfterSave,
  formDirty,
  holdsEditor,
  initialState,
  readyHome,
  reduce,
  savePlan,
  shownPage,
  type FocusTarget,
  type Intent,
  type State,
} from "./navigation";
import { ProfileNotSaved, type AskToLeave, type OpenTarget, type VolunteerHomePort } from "./port";
import { ProfileEditor } from "./ProfileEditor";
import { testIds } from "./testids";
import { CARD, FIELD_ID, FOCUS, SMALL_MAIN } from "./ui";

export type VolunteerHomeScreenProps = {
  port: VolunteerHomePort;
  onOpen: (target: OpenTarget) => void;
  today?: string;
  startOn?: "home" | "profile";
  focusHeading?: boolean;
  onEditsHeld?: (askToLeave: AskToLeave | null) => void;
};

function localToday(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function VolunteerHomeScreen({
  port,
  onOpen,
  today = localToday(),
  startOn = "home",
  focusHeading = false,
  onEditsHeld,
}: VolunteerHomeScreenProps) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const [failed, setFailed] = useState<{ organisation: string | null } | null>(null);
  const phone = useIsPhone();
  const latest = useRef<State>(state);
  const opener = useRef<HTMLElement | null>(null);
  const lastField = useRef<HTMLElement | null>(null);
  const origin = useRef<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.scrollPaddingTop;
    root.style.scrollPaddingTop = phone ? "72px" : "80px";
    return () => {
      root.style.scrollPaddingTop = before;
    };
  }, [phone]);
  const at = useRef(0);
  const pending = useRef(0);
  const released = useRef(false);
  const ownPath = useRef(window.location.pathname);
  const hostLeave = useRef<(() => void) | null>(null);
  const opened = useRef(onOpen);

  useEffect(() => {
    latest.current = state;
    opened.current = onOpen;
  });

  const ended = useCallback(() => {
    const current = latest.current;
    const home = readyHome(current);
    if (home && current.form && formDirty(current)) {
      const { draft, typed } = current.form;
      port.session?.keep(home.volunteer.email, { draft, typed });
    }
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
        const entry = readEntry(history.state);
        const kept = port.session?.take(snapshot.volunteer.email) ?? null;
        const page = kept ? "profile" : entry && "page" in entry ? entry.page : startOn;
        origin.current = entry && "page" in entry ? (entry.from ?? null) : null;
        dispatch({
          type: "loaded",
          snapshot,
          page,
          focusHeading: focusHeading || kept !== null,
          kept,
        });
        at.current = entry?.at ?? 0;
        if (kept) {
          writeEntry({ at: at.current, page: "home" }, "replace");
          writeEntry({ at: ++at.current, page: "profile" }, "push");
          return;
        }
        const shown = shownPage(page, snapshot);
        writeEntry(
          origin.current
            ? { at: at.current, page: shown, from: origin.current }
            : { at: at.current, page: shown },
          "replace",
        );
      },
      (error) => {
        if (live)
          setFailed({
            organisation: error instanceof OrganisationAccount ? error.organisation : null,
          });
      },
    );
    return () => {
      live = false;
      stop?.();
    };
  }, [port, startOn, focusHeading, ended]);

  const { move } = state;
  useEffect(() => {
    if (move.page === "loading") return;
    if (move.how === "push") writeEntry({ at: ++at.current, page: move.page }, "push");
    else if (move.how === "return" && at.current > 0) history.back();
    else if (move.how === "return") writeEntry({ at: at.current, page: move.page }, "replace");
  }, [move]);

  useEffect(() => {
    const popped = (event: PopStateEvent) => {
      if (window.location.pathname !== ownPath.current) return;
      const entry = readEntry(event.state);
      if (!entry) return;
      const to = entry.at;
      const from = at.current;
      if (to === from) return;
      const current = latest.current;
      const toEditor = "page" in entry && entry.page === "profile";
      if (!released.current && !toEditor && holdsEditor(current)) {
        if (!current.discard)
          opener.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        pending.current = to - from;
        history.go(from - to);
        if (current.form?.saving) dispatch({ type: "leave-after-save", intent: "browser" });
        else if (!current.discard) dispatch({ type: "ask-discard", intent: "browser" });
        return;
      }
      released.current = false;
      at.current = to;
      if ("away" in entry) opened.current(entry.away);
      else dispatch({ type: "popped", page: entry.page });
    };
    window.addEventListener("popstate", popped);
    return () => window.removeEventListener("popstate", popped);
  }, []);

  useEffect(() => {
    const request = state.focus;
    if (!request) return;
    const from = request.target === "origin" ? startedFrom() : null;
    if (from) {
      from.scrollIntoView({ block: "center" });
      from.focus({ preventScroll: true });
      return;
    }
    if (request.toTop) window.scrollTo(0, 0);
    focusOn(request.target)?.focus({ preventScroll: request.toTop });
  }, [state.focus]);

  function startedFrom(): HTMLElement | null {
    const testId = origin.current;
    return testId ? document.querySelector<HTMLElement>(`[data-testid="${testId}"]`) : null;
  }

  function leaveHome(): string | null {
    if (latest.current.page !== "home") return null;
    const active = document.activeElement;
    origin.current = active instanceof HTMLElement ? (active.dataset.testid ?? null) : null;
    return origin.current;
  }

  function openProfile() {
    leaveHome();
    dispatch({ type: "open-profile", how: "push" });
  }

  function focusOn(target: FocusTarget): HTMLElement | null {
    const byTestId = (testId: string) =>
      document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
    switch (target) {
      case "heading":
      case "origin":
        return document.querySelector<HTMLElement>("main h1");
      case "account-button":
        return byTestId(testIds.accountButton);
      case "summary":
        return byTestId(testIds.profileErrorSummary);
      case "skill-input":
        return document.getElementById(FIELD_ID.skills);
      case "opener": {
        const usable = (element: HTMLElement | null) =>
          element?.isConnected && element !== document.body ? element : null;
        return (
          usable(opener.current) ?? usable(lastField.current) ?? byTestId(testIds.profileFormSave)
        );
      }
    }
  }

  const home = readyHome(state);
  const dirty = formDirty(state);
  const holds = holdsEditor(state);

  useEffect(() => {
    if (!onEditsHeld) return;
    if (!holds) {
      onEditsHeld(null);
      return;
    }
    onEditsHeld((leave) => {
      const current = latest.current;
      if (!holdsEditor(current)) {
        leave();
        return;
      }
      hostLeave.current = leave;
      if (current.form?.saving) dispatch({ type: "leave-after-save", intent: "browser" });
      else if (!current.discard) {
        opener.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        dispatch({ type: "ask-discard", intent: "browser" });
      }
    });
    return () => onEditsHeld(null);
  }, [holds, onEditsHeld]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function finish(intent: Intent) {
    if (intent === "account-sign-out")
      void port.signOut().then((snapshot) => dispatch({ type: "signed-out", snapshot }));
    else if (intent === "browser") {
      const leaveTo = hostLeave.current;
      hostLeave.current = null;
      if (leaveTo) leaveTo();
      else {
        released.current = true;
        history.go(pending.current);
      }
    } else dispatch({ type: "go-home", how: "push", intent });
  }

  function leave(intent: Intent) {
    if (!holdsEditor(state)) {
      finish(intent);
      return;
    }
    opener.current =
      intent === "account-sign-out"
        ? document.querySelector<HTMLElement>(`[data-testid="${testIds.accountButton}"]`)
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    dispatch(
      state.form?.saving ? { type: "leave-after-save", intent } : { type: "ask-discard", intent },
    );
  }

  function save() {
    const form = state.form;
    if (!form || form.saving) return;
    const plan = savePlan(form);
    if (plan.kind === "refused") {
      dispatch({ type: "save-refused", draft: plan.draft, typed: form.typed });
      return;
    }
    dispatch({ type: "save-started", draft: plan.draft, duplicate: plan.duplicate });
    port.saveProfile(plan.input).then(
      (snapshot) => {
        const exit = exitAfterSave(latest.current);
        if (snapshot.kind === "signed-out") {
          ended();
          if (exit === "account-sign-out") finish(exit);
          return;
        }
        dispatch({ type: "saved", snapshot });
        if (exit) finish(exit);
      },
      (error) =>
        dispatch({
          type: "save-failed",
          reason: error instanceof ProfileNotSaved ? error.reason : null,
        }),
    );
  }

  if (failed?.organisation) return <VolunteersOnly organisation={failed.organisation} />;
  if (failed)
    return (
      <Alert variant="destructive" className="m-4 w-auto rounded-xl">
        Your work could not be loaded. Reload the page to try again.
      </Alert>
    );
  if (state.page === "loading")
    return (
      <div role="status" className="p-4 text-sm text-muted-foreground">
        Loading your work…
      </div>
    );

  const signedIn = home !== null && state.page !== "signed-out";

  return (
    <div className="flex min-h-dvh flex-col bg-muted/40 text-foreground [overflow-wrap:break-word]">
      <Header
        phone={phone}
        signedIn={signedIn}
        current={state.page === "home" || state.page === "profile" ? state.page : null}
        onHome={() => leave("header-home")}
        onProfile={openProfile}
        onAccount={() => dispatch({ type: "account", open: true })}
      />
      <div className={phone ? "px-4 pb-8 pt-4" : "mx-auto w-full max-w-[1080px] px-8 pb-12 pt-8"}>
        {state.page === "home" && home ? (
          <HomeView
            home={home}
            today={today}
            phone={phone}
            banner={state.banner}
            lockedNoteExpanded={state.lockedNoteExpanded}
            onOpen={(target) => {
              const from = leaveHome();
              writeEntry(
                from ? { at: at.current, page: "home", from } : { at: at.current, page: "home" },
                "replace",
              );
              writeEntry({ at: ++at.current, away: target }, "push");
              onOpen(target);
            }}
            onLocked={() => dispatch({ type: "locked-pressed" })}
            onProfile={openProfile}
          />
        ) : null}
        {state.page === "profile" && home && state.form ? (
          <div
            onFocus={(event) => {
              if (event.target.matches("input, textarea, [role=checkbox]"))
                lastField.current = event.target;
            }}
          >
            <ProfileEditor
              form={state.form}
              phone={phone}
              github={home.volunteer.github}
              figures={home.profile.github}
              onBack={() => leave("back")}
              onCancel={() => leave("cancel")}
              onSave={save}
              onDraft={(patch) => dispatch({ type: "draft", patch })}
              onTyped={(text) => dispatch({ type: "typed", text })}
              onAddSkill={() => dispatch({ type: "add-skill" })}
              onRemoveSkill={(skill) => dispatch({ type: "remove-skill", skill })}
            />
          </div>
        ) : null}
        {state.page === "signed-out" ? (
          <main className={cn(CARD, "flex flex-col gap-3 p-5")}>
            <h1 tabIndex={-1} className={cn("rounded text-[22px] font-bold leading-7", FOCUS)}>
              You are signed out
            </h1>
            <p className="text-[15px] leading-[22px] text-foreground/80">
              Sign in again to see your invitations and your project.
            </p>
            <Button
              type="button"
              data-testid={testIds.signedOutSignIn}
              onClick={() =>
                void port.signIn().then((snapshot) => dispatch({ type: "signed-in", snapshot }))
              }
              className={SMALL_MAIN}
            >
              Sign in
            </Button>
          </main>
        ) : null}
      </div>
      {home && signedIn ? (
        <VolunteerSettings
          open={state.account}
          onOpenChange={(open) => (open ? undefined : dispatch({ type: "account", open: false }))}
          name={home.volunteer.name}
          email={home.volunteer.email}
          github={home.volunteer.github.login}
          dirty={dirty}
          onProfile={openProfile}
          onSignOut={() => leave("account-sign-out")}
        />
      ) : null}
      <DiscardDialog
        intent={state.discard?.intent ?? null}
        phone={phone}
        onKeep={() => {
          hostLeave.current = null;
          dispatch({ type: "keep-editing" });
        }}
        onDiscard={() => {
          const intent = state.discard?.intent;
          if (intent) finish(intent);
        }}
      />
    </div>
  );
}
