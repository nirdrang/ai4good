import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Draft } from "./draft";
import type { ReportId, TrialCommand, TrialPort, TrialWorld } from "./port";

export type Slot = "form" | "follow";

export type TrialClient = {
  readonly form: Draft | null;
  readonly follow: Draft | null;
  readonly editing: Slot | null;
  readonly askDiscard: boolean;
  readonly worksOpen: boolean;
  readonly opened: boolean;
  readonly openedFrom: ReportId | null;
  readonly flash: string;
  readonly dropped: Readonly<Record<ReportId, Draft>>;
};

const INITIAL: TrialClient = {
  form: null,
  follow: null,
  editing: null,
  askDiscard: false,
  worksOpen: false,
  opened: false,
  openedFrom: null,
  flash: "",
  dropped: {},
};

type Patch = Partial<TrialClient> | ((client: TrialClient) => Partial<TrialClient>);

export type Trial = {
  readonly world: TrialWorld;
  readonly client: TrialClient;
  readonly busy: boolean;
  patch(change: Patch): void;
  act(command: TrialCommand): Promise<void>;
};

const TrialContext = createContext<Trial | null>(null);

export function useTrial(): Trial | null {
  return useContext(TrialContext);
}

export function TrialProvider({ port, children }: { port: TrialPort; children: ReactNode }) {
  const [world, setWorld] = useState<TrialWorld | null>(null);
  const [client, setClient] = useState<TrialClient>(INITIAL);
  const [busy, setBusy] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let live = true;
    void port.load().then((loaded) => live && setWorld(loaded));
    return () => {
      live = false;
    };
  }, [port]);

  const patch = useCallback((change: Patch) => {
    setClient((current) => ({
      ...current,
      ...(typeof change === "function" ? change(current) : change),
    }));
  }, []);

  const act = useCallback(
    (command: TrialCommand) => {
      const step = queue.current.then(async () => {
        setBusy(true);
        try {
          setWorld(await port.act(command));
        } finally {
          setBusy(false);
        }
      });
      queue.current = step.catch(() => undefined);
      return step;
    },
    [port],
  );

  const value = useMemo<Trial | null>(
    () => (world ? { world, client, busy, patch, act } : null),
    [world, client, busy, patch, act],
  );
  return <TrialContext.Provider value={value}>{children}</TrialContext.Provider>;
}
