import { useEffect, useReducer, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsPhone } from "../discovery/use-is-phone";
import { AccountDialog } from "./AccountDialog";
import { DiscardDialog } from "./DiscardDialog";
import { Header } from "./Header";
import { HomeView } from "./HomeView";
import {
  formDirty,
  initialState,
  readyHome,
  reduce,
  savePlan,
  type FocusTarget,
  type Intent,
  type Page,
  type State,
} from "./navigation";
import type { OpenTarget, VolunteerHomePort } from "./port";
import { ProfileEditor } from "./ProfileEditor";
import { testIds } from "./testids";
import { CARD, FIELD_ID, FOCUS, SMALL_MAIN } from "./ui";

export type VolunteerHomeScreenProps = {
  port: VolunteerHomePort;
  onOpen: (target: OpenTarget) => void;
  today?: string;
  startOn?: "home" | "profile";
  focusHeading?: boolean;
};

const PAGES: readonly Page[] = ["home", "profile", "signed-out"];

function pageOf(entry: unknown): Page | null {
  const page = (entry as { volunteerHome?: unknown } | null)?.volunteerHome;
  return PAGES.find((known) => known === page) ?? null;
}

function remember(page: Page, how: "push" | "replace") {
  const entry = { ...(history.state as object | null), volunteerHome: page };
  if (how === "push") history.pushState(entry, "");
  else history.replaceState(entry, "");
}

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
}: VolunteerHomeScreenProps) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const [failed, setFailed] = useState(false);
  const phone = useIsPhone();
  const latest = useRef<State>(state);
  const opener = useRef<HTMLElement | null>(null);
  const lastField = useRef<HTMLElement | null>(null);

  useEffect(() => {
    latest.current = state;
  });

  useEffect(() => {
    let live = true;
    const page = pageOf(history.state) === "profile" ? "profile" : startOn;
    port.load().then(
      (snapshot) => {
        if (!live) return;
        dispatch({ type: "loaded", snapshot, page, focusHeading });
        remember(snapshot.kind === "signed-out" ? "signed-out" : page, "replace");
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [port, startOn, focusHeading]);

  const { move, page } = state;
  useEffect(() => {
    if (move.how === "push" && page !== "loading") remember(page, "push");
    else if (move.how === "back") history.back();
  }, [move, page]);

  useEffect(() => {
    const popped = (event: PopStateEvent) => {
      const target = pageOf(event.state);
      if (!target) return;
      const current = latest.current;
      if (current.page === "profile" && target !== "profile" && formDirty(current)) {
        opener.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        history.forward();
        if (!current.discard) dispatch({ type: "ask-discard", intent: "browser-back" });
        return;
      }
      dispatch({ type: "popped", page: target });
    };
    window.addEventListener("popstate", popped);
    return () => window.removeEventListener("popstate", popped);
  }, []);

  useEffect(() => {
    const request = state.focus;
    if (!request) return;
    if (request.toTop) window.scrollTo(0, 0);
    focusOn(request.target)?.focus({ preventScroll: request.toTop });
  }, [state.focus]);

  function focusOn(target: FocusTarget): HTMLElement | null {
    const byTestId = (testId: string) =>
      document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
    switch (target) {
      case "heading":
        return document.querySelector<HTMLElement>("main h1");
      case "account-button":
        return byTestId(testIds.accountButton);
      case "summary":
        return byTestId(testIds.profileErrorSummary);
      case "skill-input":
        return document.getElementById(FIELD_ID.skills);
      case "opener": {
        const form = byTestId(testIds.profileForm);
        const back = byTestId(testIds.profileBack);
        const usable = (element: HTMLElement | null) =>
          element?.isConnected && (form?.contains(element) || element === back) ? element : null;
        return (
          usable(opener.current) ?? usable(lastField.current) ?? byTestId(testIds.profileFormSave)
        );
      }
    }
  }

  const home = readyHome(state);
  const dirty = formDirty(state);

  function finish(intent: Intent) {
    if (intent === "account-sign-out")
      void port.signOut().then((snapshot) => dispatch({ type: "signed-out", snapshot }));
    else dispatch({ type: "go-home", how: intent === "browser-back" ? "back" : "push" });
  }

  function leave(intent: Intent) {
    if (!formDirty(state)) {
      finish(intent);
      return;
    }
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dispatch({ type: "ask-discard", intent });
  }

  function save() {
    const form = state.form;
    if (!form || form.saving) return;
    const plan = savePlan(form);
    if (!plan.input) {
      dispatch({ type: "save-refused", draft: plan.draft, typed: form.typed });
      return;
    }
    dispatch({ type: "save-started", draft: plan.draft });
    port.saveProfile(plan.input).then(
      (snapshot) => dispatch({ type: "saved", snapshot }),
      () => dispatch({ type: "save-failed" }),
    );
  }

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
        onProfile={() => dispatch({ type: "open-profile", how: "push" })}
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
            onOpen={onOpen}
            onLocked={() => dispatch({ type: "locked-pressed" })}
            onProfile={() => dispatch({ type: "open-profile", how: "push" })}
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
        <AccountDialog
          open={state.account}
          phone={phone}
          volunteer={home.volunteer}
          dirty={dirty}
          onClose={() => dispatch({ type: "account", open: false })}
          onWork={() =>
            state.page === "home"
              ? dispatch({ type: "go-home", how: "none" })
              : leave("account-work")
          }
          onProfile={() => dispatch({ type: "open-profile", how: "push" })}
          onSignOut={() => leave("account-sign-out")}
        />
      ) : null}
      <DiscardDialog
        intent={state.discard?.intent ?? null}
        phone={phone}
        onKeep={() => dispatch({ type: "keep-editing" })}
        onDiscard={() => {
          const intent = state.discard?.intent;
          if (intent) finish(intent);
        }}
      />
    </div>
  );
}
