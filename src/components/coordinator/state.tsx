import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { backSettled } from "@/components/discovery/use-back-closes";
import type {
  Action,
  Command,
  CoordinatorPort,
  CoordinatorWorld,
  Destination,
  Effect,
  MemoryLine,
  MemoryList,
  ThreadId,
} from "./port";
import { SCROLL_KEY, type CoordinatorRoute } from "./route";

export type NgoDraft = {
  readonly pick: number | null;
  readonly note: string;
  readonly own: string;
};

export type ClientState = {
  readonly chatDraft: string;
  readonly chatAbout: string;
  readonly steerDrafts: Readonly<Record<ThreadId, string>>;
  readonly askDraftOpen: boolean;
  readonly askDraft: string | null;
  readonly confirm: { readonly tid: ThreadId; readonly kind: "stop" | "merge" } | null;
  readonly sendBox: string | null;
  readonly memoryEdit: {
    readonly list: MemoryList;
    readonly index: number;
    readonly draft: string;
  } | null;
  readonly memoryKept: Readonly<Record<string, string>>;
  readonly memoryGone: {
    readonly list: MemoryList;
    readonly index: number;
    readonly line: MemoryLine;
  } | null;
  readonly ruleDraft: string;
  readonly ngoDrafts: Readonly<Record<string, NgoDraft>>;
  readonly seen: Readonly<Record<ThreadId, boolean>>;
  readonly collapsed: Readonly<Record<string, boolean>>;
  readonly search: { readonly open: boolean; readonly query: string };
  readonly showHistory: boolean;
  readonly catchUp: boolean;
  readonly focus: Destination["focus"] | null;
  readonly highlight: readonly string[];
  readonly navOpen: boolean;
  readonly creditsFrom: CoordinatorRoute | null;
};

const INITIAL_CLIENT: ClientState = {
  chatDraft: "",
  chatAbout: "",
  steerDrafts: {},
  askDraftOpen: false,
  askDraft: null,
  confirm: null,
  sendBox: null,
  memoryEdit: null,
  memoryKept: {},
  memoryGone: null,
  ruleDraft: "",
  ngoDrafts: {},
  seen: {},
  collapsed: {},
  search: { open: false, query: "" },
  showHistory: false,
  catchUp: true,
  focus: null,
  highlight: [],
  navOpen: false,
  creditsFrom: null,
};

type ClientPatch = Partial<ClientState> | ((client: ClientState) => Partial<ClientState>);

export type Coordinator = {
  readonly world: CoordinatorWorld;
  readonly route: CoordinatorRoute;
  readonly client: ClientState;
  readonly busy: boolean;
  patch(change: ClientPatch): void;
  act(command: Command): Promise<void>;
  go(to: Destination): void;
  run(action: Action): void;
  back(): void;
  scrollToEnd(): void;
};

const CoordinatorContext = createContext<Coordinator | null>(null);

export function useCoordinator(): Coordinator {
  const value = useContext(CoordinatorContext);
  if (!value) throw new Error("useCoordinator needs a CoordinatorProvider");
  return value;
}

export function CoordinatorProvider({
  port,
  initial,
  route,
  navigate,
  mainRef,
  children,
}: {
  port: CoordinatorPort;
  initial: CoordinatorWorld;
  route: CoordinatorRoute;
  navigate: (route: CoordinatorRoute) => void;
  mainRef: React.RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const [world, setWorld] = useState(initial);
  const [client, setClient] = useState<ClientState>(INITIAL_CLIENT);
  const [busy, setBusy] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const routeRef = useRef(route);
  routeRef.current = route;
  const navOpenRef = useRef(client.navOpen);
  navOpenRef.current = client.navOpen;

  const patch = useCallback((change: ClientPatch) => {
    setClient((current) => ({
      ...current,
      ...(typeof change === "function" ? change(current) : change),
    }));
  }, []);

  const questionOpen = world.decision.open;
  useEffect(() => {
    if (!questionOpen) patch({ askDraftOpen: false, askDraft: null });
  }, [questionOpen, patch]);

  const endWanted = useRef(false);
  const toEnd = useCallback(() => {
    const main = mainRef.current;
    if (main) main.scrollTop = main.scrollHeight;
  }, [mainRef]);
  const scrollToEnd = useCallback(() => {
    endWanted.current = true;
    toEnd();
  }, [toEnd]);
  useLayoutEffect(() => {
    if (!endWanted.current) return;
    endWanted.current = false;
    toEnd();
  }, [world, toEnd]);

  const go = useCallback(
    (to: Destination) => {
      const here = routeRef.current;
      const next: CoordinatorRoute = {
        view: to.view,
        tid: to.view === "thread" ? (to.tid ?? null) : null,
      };
      const change = (current: ClientState): Partial<ClientState> => ({
        confirm: null,
        sendBox: null,
        focus: to.focus ?? null,
        highlight: to.highlight ?? [],
        navOpen: false,
        memoryGone: here.view === "memory" && to.view !== "memory" ? null : current.memoryGone,
        ...(to.about !== undefined ? { chatAbout: to.about } : {}),
        ...(to.view === "credits" && here.view !== "credits" ? { creditsFrom: here } : {}),
      });
      const top = mainRef.current?.scrollTop ?? 0;
      const leave = () => {
        window.history.replaceState({ ...window.history.state, [SCROLL_KEY]: top }, "");
        navigate(next);
      };
      if (!navOpenRef.current) {
        patch(change);
        leave();
        return;
      }
      flushSync(() => patch(change));
      void backSettled().then(leave);
    },
    [navigate, patch, mainRef],
  );

  const back = useCallback(() => {
    if (client.creditsFrom) window.history.back();
    else navigate({ view: world.viewer === "ngo" ? "ngoHome" : "chat", tid: null });
  }, [client.creditsFrom, navigate, world.viewer]);

  const follow = useCallback(
    (effect: Effect | null) => {
      if (!effect) return;
      const target = effect.open;
      if (target) go(target);
      const tid = target?.tid ?? routeRef.current.tid;
      if (effect.confirm !== undefined)
        patch({ confirm: effect.confirm && tid ? { tid, kind: effect.confirm } : null });
      if (effect.askDraft) patch({ askDraftOpen: true });
    },
    [go, patch],
  );

  const act = useCallback(
    (command: Command) => {
      const step = queue.current.then(async () => {
        setBusy(true);
        try {
          const next = await port.act(world.viewer, command);
          setWorld(next);
          follow(next.effect);
        } finally {
          setBusy(false);
        }
      });
      queue.current = step.catch(() => undefined);
      return step;
    },
    [port, world.viewer, follow],
  );

  const run = useCallback(
    (action: Action) => {
      if (action.kind === "open") go(action.to);
      else void act(action.command);
    },
    [go, act],
  );

  const value = useMemo<Coordinator>(
    () => ({ world, route, client, busy, patch, act, go, run, back, scrollToEnd }),
    [world, route, client, busy, patch, act, go, run, back, scrollToEnd],
  );
  return <CoordinatorContext.Provider value={value}>{children}</CoordinatorContext.Provider>;
}
