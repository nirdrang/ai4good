import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { sameAmounts, type Outcome, type PlacedOrder } from "./model";
import type { Credit, CreditPort, MoveAnswer } from "./port";

export type Load =
  | { readonly kind: "loading" }
  | { readonly kind: "failed" }
  | {
      readonly kind: "ready";
      readonly credit: Credit;
      readonly update: "done" | "failed" | "retrying";
    };

export type Move =
  | { readonly kind: "idle" }
  | { readonly kind: "running" | "unknown" | "checking"; readonly order: PlacedOrder }
  | Outcome;

export type MoveDraft = Omit<PlacedOrder, "id">;

type State = { readonly load: Load; readonly move: Move };

type Action =
  | { type: "reading" }
  | { type: "read"; credit: Credit }
  | { type: "read-failed" }
  | { type: "waiting"; kind: "running" | "checking"; order: PlacedOrder }
  | { type: "answered"; outcome: Outcome; credit: Credit }
  | { type: "unconfirmed"; order: PlacedOrder }
  | { type: "dismissed" };

const START: State = { load: { kind: "loading" }, move: { kind: "idle" } };

function reduce(state: State, action: Action): State {
  const known = state.load.kind === "ready" ? state.load : null;
  switch (action.type) {
    case "reading":
      if (!known) return { ...state, load: { kind: "loading" } };
      return known.update === "failed"
        ? { ...state, load: { ...known, update: "retrying" } }
        : state;
    case "read":
      return {
        load: { kind: "ready", credit: action.credit, update: "done" },
        move:
          state.move.kind === "unchanged" && known && !sameAmounts(known.credit, action.credit)
            ? { ...state.move, kind: "changed" }
            : state.move,
      };
    case "read-failed":
      return { ...state, load: known ? { ...known, update: "failed" } : { kind: "failed" } };
    case "waiting":
      return { ...state, move: { kind: action.kind, order: action.order } };
    case "answered":
      return {
        load: { kind: "ready", credit: action.credit, update: "done" },
        move: action.outcome,
      };
    case "unconfirmed":
      return { ...state, move: { kind: "unknown", order: action.order } };
    case "dismissed":
      return isOpen(state.move) ? state : { ...state, move: { kind: "idle" } };
  }
}

export function isWaiting({ kind }: Move): boolean {
  return kind === "running" || kind === "checking";
}

export function isOpen(move: Move): boolean {
  return isWaiting(move) || move.kind === "unknown";
}

function answered({ moved, credit }: MoveAnswer, order: PlacedOrder, before: Credit): Action {
  const kind = moved ? "moved" : sameAmounts(before, credit) ? "unchanged" : "changed";
  return { type: "answered", outcome: { kind, order }, credit };
}

function settle(port: CreditPort, order: PlacedOrder, before: Credit): Promise<Action> {
  return port.settle(order.id).then(
    (answer) => answered(answer, order, before),
    () => ({ type: "unconfirmed", order }),
  );
}

function place(port: CreditPort, order: PlacedOrder, before: Credit): Promise<Action> {
  const { id, projectId, direction, cents } = order;
  return port.move({ id, projectId, direction, cents }).then(
    (answer) => answered(answer, order, before),
    () => settle(port, order, before),
  );
}

export type CreditBook = {
  readonly load: Load;
  readonly current: Move;
  open(): void;
  move(draft: MoveDraft): void;
  check(): void;
  dismiss(): void;
};

const CreditBookContext = createContext<CreditBook | null>(null);

export function useCreditBook(): CreditBook | null {
  return useContext(CreditBookContext);
}

export function CreditProvider({ port, children }: { port: CreditPort; children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, START);
  const latest = useRef(state);
  latest.current = state;
  const job = useRef<{ readonly kind: "read" | "move" } | null>(null);

  const run = useCallback((kind: "read" | "move", work: Promise<Action>) => {
    const mine = { kind };
    job.current = mine;
    void work.then((action) => {
      if (job.current !== mine) return;
      job.current = null;
      dispatch(action);
    });
  }, []);

  const check = useCallback(() => {
    const { load, move: current } = latest.current;
    if (job.current?.kind === "move" || load.kind !== "ready" || current.kind !== "unknown") return;
    dispatch({ type: "waiting", kind: "checking", order: current.order });
    run("move", settle(port, current.order, load.credit));
  }, [port, run]);

  const open = useCallback(() => {
    if (job.current) return;
    if (latest.current.move.kind === "unknown") return check();
    dispatch({ type: "reading" });
    run(
      "read",
      port.read().then(
        (credit) => ({ type: "read", credit }),
        () => ({ type: "read-failed" }),
      ),
    );
  }, [port, run, check]);

  const move = useCallback(
    (draft: MoveDraft) => {
      const { load, move: current } = latest.current;
      if (job.current?.kind === "move" || load.kind !== "ready" || isOpen(current)) return;
      const order = { ...draft, id: crypto.randomUUID() };
      dispatch({ type: "waiting", kind: "running", order });
      run("move", place(port, order, load.credit));
    },
    [port, run],
  );

  const dismiss = useCallback(() => dispatch({ type: "dismissed" }), []);

  const book = useMemo(
    () => ({ load: state.load, current: state.move, open, move, check, dismiss }),
    [state.load, state.move, open, move, check, dismiss],
  );
  return <CreditBookContext.Provider value={book}>{children}</CreditBookContext.Provider>;
}
