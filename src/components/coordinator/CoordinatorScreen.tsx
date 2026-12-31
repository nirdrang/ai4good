import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBackCloses } from "@/components/discovery/use-back-closes";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Credits } from "./pages/Credits";
import { DevBoard } from "./pages/DevBoard";
import { Memory } from "./pages/Memory";
import { NgoChat } from "./pages/NgoChat";
import { NgoHome } from "./pages/NgoHome";
import { NgoProgress } from "./pages/NgoProgress";
import { Overview } from "./pages/Overview";
import { PmBoard } from "./pages/PmBoard";
import { ProjectChat } from "./pages/ProjectChat";
import { Questions } from "./pages/Questions";
import { ThreadPage } from "./pages/ThreadPage";
import { Threads } from "./pages/Threads";
import { PrChip, StepRing } from "./parts";
import type { CoordinatorPort, CoordinatorWorld, Viewer } from "./port";
import { SCROLL_KEY, type CoordinatorRoute } from "./route";
import { CoordinatorProvider, useCoordinator } from "./state";
import { testIds } from "./testids";
import {
  everything,
  menuLabel,
  navItems,
  pushLabel,
  stepText,
  threadNavTitle,
  type NavKey,
} from "./view";

export type CoordinatorScreenProps = {
  readonly port?: CoordinatorPort;
  readonly viewer: Viewer;
  readonly route: CoordinatorRoute;
  readonly navigate: (route: CoordinatorRoute) => void;
};

type Load =
  | { readonly kind: "loading" }
  | { readonly kind: "failed" }
  | { readonly kind: "ready"; readonly world: CoordinatorWorld };

export function CoordinatorScreen({ port, viewer, route, navigate }: CoordinatorScreenProps) {
  if (!port)
    return (
      <Notice
        title="Project coordinator"
        text="The project coordinator is not connected to this project yet. Its chat, threads and boards show here once it is."
      />
    );
  return <Connected port={port} viewer={viewer} route={route} navigate={navigate} />;
}

function Connected({ port, viewer, route, navigate }: Required<CoordinatorScreenProps>) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const mainRef = useRef<HTMLElement | null>(null);
  const open = useCallback(() => {
    setLoad({ kind: "loading" });
    port.load(viewer).then(
      (world) => setLoad({ kind: "ready", world }),
      () => setLoad({ kind: "failed" }),
    );
  }, [port, viewer]);
  useEffect(open, [open]);
  if (load.kind === "loading")
    return <Notice title="Project coordinator" text="Loading the project…" />;
  if (load.kind === "failed")
    return (
      <Notice title="Project coordinator" text="The project did not load.">
        <Button variant="outline" onClick={open}>
          Try again
        </Button>
      </Notice>
    );
  return (
    <CoordinatorProvider
      port={port}
      initial={load.world}
      route={route}
      navigate={navigate}
      mainRef={mainRef}
    >
      <Frame mainRef={mainRef} />
    </CoordinatorProvider>
  );
}

function Notice({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background p-6 text-center text-foreground">
      <h1 className="text-xl font-bold">{title}</h1>
      <p role="status" className="max-w-md text-sm text-muted-foreground">
        {text}
      </p>
      {children}
    </div>
  );
}

function Frame({ mainRef }: { mainRef: RefObject<HTMLElement | null> }) {
  const { world, route, client, go, patch } = useCoordinator();
  const phone = useIsMobile();
  const navOpen = client.navOpen;
  const setNavOpen = useCallback((open: boolean) => patch({ navOpen: open }), [patch]);
  const navRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const saved: unknown = window.history.state?.[SCROLL_KEY];
    if (typeof saved === "number") main.scrollTop = saved;
    else main.scrollTop = route.view === "chat" ? main.scrollHeight : 0;
  }, [route.view, route.tid, mainRef]);

  useEffect(() => {
    if (!navOpen) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNavOpen(false);
        return;
      }
      if (event.key !== "Tab" || !navRef.current) return;
      const buttons = [...navRef.current.querySelectorAll("button")];
      if (!buttons.length) return;
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      event.preventDefault();
      buttons[(at + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [navOpen, setNavOpen]);

  useBackCloses(phone && navOpen, () => setNavOpen(false));

  const showNav = !phone || navOpen;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <Header phone={phone} onMenu={() => setNavOpen(!navOpen)} />
      <div className="relative flex min-h-0 flex-1">
        {phone && navOpen && (
          <div
            data-testid={testIds.navBackdrop}
            className="absolute inset-0 z-40 bg-slate-900/25"
            onClick={() => setNavOpen(false)}
          />
        )}
        <nav
          ref={navRef}
          aria-label="Project"
          className={cn(
            "flex-col gap-0.5 overflow-y-auto border-r bg-sidebar p-3",
            showNav ? "flex" : "hidden",
            phone ? "absolute inset-y-0 left-0 z-50 w-[290px] shadow-xl" : "w-[250px] shrink-0",
          )}
        >
          {navItems(world).map((item) => (
            <NavButton
              key={item.key}
              navKey={item.key}
              current={route.view === item.view}
              onClick={() => go({ view: item.view })}
            >
              <span className="grow">{item.label}</span>
              {item.badge > 0 && (
                <span
                  aria-label={item.badgeLabel}
                  className="min-w-5 rounded-full bg-orange-700 px-1.5 text-center text-[11px] font-bold text-white"
                >
                  {item.badge}
                </span>
              )}
            </NavButton>
          ))}
          {(world.viewer === "volunteer" || world.threads.length > 0) && (
            <>
              <div className="mx-1 mt-3.5 mb-1 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                {threadNavTitle(world.viewer)}
              </div>
              {world.threads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  data-testid={testIds.threadNav}
                  data-testkey={thread.id}
                  aria-current={
                    route.view === "thread" && route.tid === thread.id ? "page" : "false"
                  }
                  onClick={() => go({ view: "thread", tid: thread.id })}
                  className={cn(
                    "flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent",
                    route.view === "thread" && route.tid === thread.id && "bg-accent",
                  )}
                >
                  <span className="mt-0.5">
                    <StepRing thread={thread} />
                  </span>
                  <span className="flex min-w-0 grow flex-col gap-px">
                    <span className="text-[13px] font-semibold">{thread.title}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {thread.statusLabel} · {stepText(thread)}
                    </span>
                  </span>
                  {thread.pr && <PrChip pr={thread.pr} />}
                </button>
              ))}
            </>
          )}
        </nav>
        <main
          ref={mainRef}
          className="min-w-0 flex-1 overflow-y-auto p-3 [overflow-wrap:anywhere] md:px-7 md:py-5"
        >
          <PaneSwitch />
          <Page />
        </main>
      </div>
    </div>
  );
}

function NavButton({
  navKey,
  current,
  onClick,
  children,
}: {
  navKey: NavKey;
  current: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={`nav-${navKey}`}
      aria-current={current ? "page" : "false"}
      onClick={onClick}
      className={cn(
        "flex min-h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm hover:bg-accent",
        current ? "bg-accent font-bold" : "font-medium",
      )}
    >
      {children}
    </button>
  );
}

const LEVEL_BAR = { green: "bg-usage-ok", yellow: "bg-usage-warn", red: "bg-usage-stop" } as const;

const PILL =
  "inline-flex min-h-9 items-center rounded-full border px-2 text-xs font-semibold whitespace-nowrap md:px-3 md:text-[13px]";

function Header({ phone, onMenu }: { phone: boolean; onMenu: () => void }) {
  const { world, route, go, back } = useCoordinator();
  const { credits, project } = world;
  const openQuestions = world.viewer === "ngo" ? world.badges.ngoHome : 0;
  const volunteer = world.viewer === "volunteer";
  return (
    <header className="shrink-0 border-b">
      <div className="flex h-[52px] items-center gap-2 px-2.5 md:h-14 md:gap-3.5 md:px-5">
        {phone && (
          <button
            type="button"
            data-testid={testIds.menu}
            aria-label={menuLabel(world)}
            onClick={onMenu}
            className={cn(
              "relative inline-flex h-10 shrink-0 items-center rounded-[10px] border bg-background",
              volunteer ? "w-10 justify-center" : "gap-1.5 px-2.5 text-[13px] font-semibold",
            )}
          >
            <Menu aria-hidden="true" />
            {!volunteer && <span aria-hidden="true">Menu</span>}
            {openQuestions > 0 && (
              <span
                data-testid={testIds.menuBadge}
                className="absolute -top-1.5 -right-1.5 h-[18px] min-w-[18px] rounded-full bg-orange-700 px-1 text-[11px] leading-[18px] font-bold text-white"
              >
                {openQuestions}
              </span>
            )}
          </button>
        )}
        <span className="flex min-w-0 flex-col leading-tight md:flex-row md:items-center md:gap-3.5">
          <span className="text-base font-bold tracking-tight md:text-xl">ai4good</span>
          <span aria-hidden="true" className="hidden h-[22px] w-px bg-border md:block" />
          {!phone && (
            <span
              data-testid={testIds.projectName}
              className="truncate text-[11px] text-muted-foreground md:text-sm"
            >
              {project.organization} · {project.name}
            </span>
          )}
        </span>
        <span className="grow" />
        {volunteer && !phone && <PushButtons phone={false} />}
        <button
          type="button"
          data-testid={testIds.creditsChip}
          aria-label={"Project credits: " + credits.label}
          onClick={() => (route.view === "credits" ? back() : go({ view: "credits" }))}
          className="inline-flex min-h-9 items-center gap-2 rounded-full border bg-background px-3 text-[13px]"
        >
          <span className="text-xs font-semibold md:text-[13px]">Credits</span>
          <span className="flex h-2.5 w-10 overflow-hidden rounded bg-slate-200 md:w-[110px]">
            <span
              className={cn("h-2.5", LEVEL_BAR[credits.level])}
              style={{ width: credits.leftPercent + "%" }}
            />
          </span>
          {!phone && <span>{credits.label}</span>}
        </button>
      </div>
      {phone && (
        <div
          data-testid={testIds.projectName}
          className={cn("px-2.5 text-xs text-muted-foreground", !volunteer && "pb-1.5")}
        >
          {project.organization} · {project.name}
        </div>
      )}
      {phone && volunteer && (
        <div data-testid={testIds.headRow} className="flex flex-wrap gap-2 px-2.5 pt-1 pb-1.5">
          <PushButtons phone />
        </div>
      )}
    </header>
  );
}

function PushButtons({ phone }: { phone: boolean }) {
  const { world, act } = useCoordinator();
  const { push } = world;
  const label = pushLabel(push, phone);
  const all = everything(push);
  return (
    <>
      <button
        type="button"
        data-testid={testIds.headPush}
        aria-label={"Push: " + label}
        onClick={() => void act({ type: "push", on: push.state !== "on", from: "header" })}
        className={cn(
          PILL,
          push.state === "on"
            ? "border-actor-dev-line bg-actor-dev-soft text-actor-dev"
            : "border-slate-300 bg-slate-50 text-slate-500",
        )}
      >
        {label}
      </button>
      {all && (
        <button
          type="button"
          data-testid={testIds.headAll}
          onClick={() => void act({ type: "everything", action: all.action })}
          className={cn(PILL, "border-slate-300 bg-background text-foreground")}
        >
          {all.label}
        </button>
      )}
    </>
  );
}

function PaneSwitch() {
  const { world, route, go } = useCoordinator();
  if (world.viewer !== "volunteer" || !["chat", "threads", "thread"].includes(route.view))
    return null;
  const chatOn = route.view === "chat";
  const tab = (on: boolean) =>
    cn(
      "min-h-10 flex-1 rounded-[10px] border text-sm font-bold",
      on ? "border-primary bg-primary text-primary-foreground" : "border-slate-300 bg-background",
    );
  return (
    <div
      data-testid={testIds.paneSwitch}
      role="tablist"
      aria-label="Project chat or threads"
      className="sticky -top-3 z-[6] -mx-3 -mt-3 mb-3 flex gap-1.5 border-b bg-background px-3 py-2 md:-top-5 md:-mx-7 md:-mt-5 md:px-7"
    >
      <button
        type="button"
        role="tab"
        data-testid={testIds.switchChat}
        aria-selected={chatOn}
        onClick={() => go({ view: "chat" })}
        className={tab(chatOn)}
      >
        Project chat
      </button>
      <button
        type="button"
        role="tab"
        data-testid={testIds.switchThreads}
        aria-selected={!chatOn}
        onClick={() => go({ view: "threads" })}
        className={tab(!chatOn)}
      >
        Threads · {world.threads.length}
      </button>
    </div>
  );
}

function Page() {
  const { world, route } = useCoordinator();
  const ngo = world.viewer === "ngo";
  switch (route.view) {
    case "chat":
      return ngo ? <NgoChat /> : <ProjectChat />;
    case "threads":
      return <Threads />;
    case "thread":
      return <ThreadPage tid={route.tid ?? world.threads[0]?.id ?? ""} />;
    case "overview":
      return <Overview />;
    case "questions":
      return <Questions />;
    case "memory":
      return <Memory />;
    case "credits":
      return <Credits />;
    case "pm":
      return ngo ? <NgoProgress /> : <PmBoard />;
    case "dev":
      return <DevBoard />;
    case "ngoHome":
      return <NgoHome />;
  }
}
