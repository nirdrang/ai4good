import { ChevronLeft } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { AccountDialog } from "@/components/account/AccountDialog";
import { CardEdit } from "./CardEdit";
import { CardPreview } from "./CardPreview";
import { DiscoveryStart } from "./DiscoveryStart";
import { IntakeForm } from "./IntakeForm";
import type { IntakePort, ProjectId } from "./port";
import { ProjectsHome } from "./ProjectsHome";
import { PublicList } from "./PublicList";
import { SignedOut } from "./SignedOut";
import { testIds } from "./testids";
import { BUTTON, OUTLINE, type ViewProps } from "./ui";
import { useIntake, type FocusTarget, type IntakeState, type StartView } from "./use-intake";

export type IntakeScreenProps = {
  port: IntakePort;
  start?: StartView;
  onSignIn: () => void;
  onOrgProfile: () => void;
  discoveryChat?: (projectId: ProjectId) => ReactNode;
};

const FOCUS_SELECTOR: Record<Exclude<FocusTarget, "heading">, string> = {
  title: "#intake-title",
  description: "#intake-description",
  urgency: `[data-testid="${testIds.urgencyOption}"] [role="radio"]`,
  ack: `[data-testid="${testIds.intakeConfirmNoPersonal}"] [role="checkbox"]`,
  keep: `[data-testid="${testIds.projectDraftDiscardNo}"]`,
  discard: `[data-testid="${testIds.projectDraftDiscard}"]`,
};

function applyFocus(root: HTMLElement, request: NonNullable<IntakeState["focus"]>) {
  const { target, problem } = request;
  if (target === "heading") {
    root.querySelector("h2")?.focus();
    return;
  }
  const element = root.querySelector<HTMLElement>(FOCUS_SELECTOR[target]);
  if (!element) return;
  if (target === "title" || target === "description" || target === "urgency") {
    element.focus({ preventScroll: true });
    const error = problem ? root.querySelector(`#${target}-error`) : null;
    if (error && element.offsetHeight > window.innerHeight * 0.5)
      error.scrollIntoView({ block: "end" });
    else element.scrollIntoView({ block: "center" });
    return;
  }
  element.focus();
}

function Header({
  state,
  actions,
  phone,
  onSignIn,
  onOrgProfile,
}: ViewProps & { onSignIn: () => void; onOrgProfile: () => void }) {
  const { view, viewer, posting, listFrom } = state;
  const signedIn = viewer !== null;
  const toChat = view === "list" && listFrom === "discovery" && signedIn;
  const orgLabel = viewer ? viewer.orgName : "Not signed in";
  const navClass = (active: boolean) =>
    cn("h-11 rounded-lg px-3 text-[15px] font-semibold", active && "bg-accent");
  return (
    <header
      className={cn(
        "flex min-h-[68px] shrink-0 items-center border-b border-border bg-background py-3",
        phone ? "gap-2.5 px-4" : "gap-3.5 px-8",
      )}
    >
      {phone ? (
        <>
          {signedIn && view !== "home" && view !== "signed-out" ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.intakeBack}
              onClick={actions.back}
              disabled={posting}
              aria-label={toChat ? "Back to the planning chat" : "Back to your projects"}
              className={cn(
                BUTTON,
                OUTLINE,
                "shrink-0 gap-1 pr-2.5 pl-1.5 text-sm [&_svg]:size-[18px]",
              )}
            >
              <ChevronLeft aria-hidden="true" />
              {toChat ? "Chat" : "Projects"}
            </Button>
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col gap-px">
            <span className="text-[15px] leading-5 font-bold tracking-[.02em] text-green-800">
              ai4good
            </span>
            <span className="truncate text-[13px] leading-[18px] text-muted-foreground">
              {orgLabel}
            </span>
          </div>
        </>
      ) : (
        <>
          <span className="shrink-0 text-base font-bold tracking-[.02em] text-green-800">
            ai4good
          </span>
          <span className="shrink-0 text-sm text-muted-foreground">{orgLabel}</span>
          <nav aria-label="Main" className="ml-4 flex flex-1 gap-1.5">
            {signedIn ? (
              <Button
                type="button"
                variant="ghost"
                data-testid={testIds.navProjects}
                onClick={actions.home}
                disabled={posting}
                aria-current={view === "home" ? "page" : undefined}
                className={navClass(view !== "list")}
              >
                Your projects
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              data-testid={testIds.navPublicList}
              onClick={actions.list}
              disabled={posting}
              aria-current={view === "list" ? "page" : undefined}
              className={navClass(view === "list")}
            >
              Public projects
            </Button>
          </nav>
        </>
      )}
      {!signedIn && view === "list" ? (
        <Button
          type="button"
          data-testid={testIds.headerSignIn}
          onClick={onSignIn}
          className={cn(BUTTON, "shrink-0 text-sm")}
        >
          Sign in
        </Button>
      ) : null}
      {viewer ? (
        <AccountDialog
          viewer={viewer}
          open={state.accountOpen}
          disabled={posting}
          onOpenChange={actions.account}
          onSignOut={() => void actions.signOut()}
          onOrgProfile={onOrgProfile}
        />
      ) : null}
    </header>
  );
}

export function IntakeScreen({
  port,
  start = "home",
  onSignIn,
  onOrgProfile,
  discoveryChat,
}: IntakeScreenProps) {
  const { state, actions } = useIntake(port, start);
  const phone = useIsMobile();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const shownView = useRef<string | null>(null);
  const viewKey = state.phase === "ready" ? `${state.view}:${state.current ?? ""}` : null;
  const { accountOpen, focus, view, cards, cardFocus } = state;

  useEffect(() => {
    if (viewKey === null) return;
    const previous = shownView.current;
    shownView.current = viewKey;
    if (previous === viewKey) return;
    if (bodyRef.current && previous !== null) bodyRef.current.scrollTop = 0;
    if (!accountOpen) rootRef.current?.querySelector("h2")?.focus({ preventScroll: true });
  }, [viewKey, accountOpen]);

  useEffect(() => {
    if (focus && rootRef.current) applyFocus(rootRef.current, focus);
  }, [focus]);

  const { cardFocused } = actions;
  useEffect(() => {
    if (view !== "list" || cards === null || cardFocus === null) return;
    cardFocused();
    const card = rootRef.current?.querySelector(`[data-testkey="${CSS.escape(cardFocus)}"]`);
    if (!card) return;
    const title = card.querySelector("h3");
    title?.scrollIntoView({ block: "nearest" });
    title?.focus({ preventScroll: true });
  }, [view, cards, cardFocus, cardFocused]);

  const props: ViewProps = { state, actions, phone };
  return (
    <div
      ref={rootRef}
      className="flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-background font-sans text-foreground"
    >
      <Header {...props} onSignIn={onSignIn} onOrgProfile={onOrgProfile} />
      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto bg-muted/50">
        <main
          className={
            phone
              ? "flex flex-col gap-5 px-4 pt-5 pb-8"
              : cn(
                  "mx-auto flex items-start gap-8 px-8 pt-8 pb-12",
                  view === "form" ? "max-w-[1040px]" : "max-w-[720px]",
                )
          }
        >
          {state.phase === "failed" ? (
            <p role="alert" className="m-0 text-[15px] text-destructive">
              {state.failure}
            </p>
          ) : null}
          {state.phase === "ready" ? (
            <>
              {view === "home" ? <ProjectsHome {...props} /> : null}
              {view === "form" ? <IntakeForm {...props} /> : null}
              {view === "review" ? <CardPreview {...props} /> : null}
              {view === "discovery" ? <DiscoveryStart {...props} chat={discoveryChat} /> : null}
              {view === "list" ? <PublicList {...props} /> : null}
              {view === "edit-card" ? <CardEdit {...props} /> : null}
              {view === "signed-out" ? <SignedOut {...props} onSignIn={onSignIn} /> : null}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
