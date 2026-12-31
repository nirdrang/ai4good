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
  | { readonly kind: "ready"; readonly credit: Credit };

export type Move =
  | { readonly kind: "idle" }
  | { readonly kind: "running"; readonly order: PlacedOrder }
  | Outcome;

export type MoveDraft = Omit<PlacedOrder, "id">;

type State = {
  readonly load: Load;
  readonly move: Move;
  readonly unsettled: PlacedOrder | null;
};

type Settled = {
  readonly move: Outcome;
  readonly credit: Credit | null;
};

type Action =
  | { type: "reading" }
  | { type: "read"; credit: Credit }
  | { type: "read-failed" }
  | { type: "placed"; order: PlacedOrder }
  | { type: "settled"; settled: Settled }
  | { type: "dismissed" };

const START: State = { load: { kind: "loading" }, move: { kind: "idle" }, unsettled: null };

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "reading":
      return state.load.kind === "failed" ? { ...state, load: { kind: "loading" } } : state;
    case "read":
      return { ...state, load: { kind: "ready", credit: action.credit } };
    case "read-failed":
      return { ...state, load: { kind: "failed" } };
    case "placed":
      return { ...state, move: { kind: "running", order: action.order } };
    case "settled": {
      const { move, credit } = action.settled;
      return {
        load: credit ? { kind: "ready", credit } : state.load,
        move,
        unsettled: move.kind === "unknown" ? move.order : null,
      };
    }
    case "dismissed":
      return state.move.kind === "idle" || state.move.kind === "running"
        ? state
        : { ...state, move: { kind: "idle" } };
  }
}

const lost = () => null;

function answered({ moved, credit }: MoveAnswer, order: PlacedOrder, before: Credit): Settled {
  const kind = moved ? "moved" : sameAmounts(before, credit) ? "unchanged" : "changed";
  return { move: { kind, order }, credit };
}

async function settle(port: CreditPort, order: PlacedOrder, before: Credit): Promise<Settled> {
  const answer = await port.settle(order.id).catch(lost);
  return answer
    ? answered(answer, order, before)
    : { move: { kind: "unknown", order }, credit: null };
}

async function place(
  port: CreditPort,
  order: PlacedOrder,
  before: Credit,
  earlier: PlacedOrder | null,
): Promise<Settled> {
  if (earlier) {
    const settled = await settle(port, earlier, before);
    if (settled.move.kind === "moved" || settled.move.kind === "unknown") return settled;
  }
  const { id, projectId, direction, cents } = order;
  const answer = await port.move({ id, projectId, direction, cents }).catch(lost);
  return answer ? answered(answer, order, before) : settle(port, order, before);
}

export type CreditBook = {
  readonly load: Load;
  readonly current: Move;
  open(): void;
  move(draft: MoveDraft): void;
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

  const open = useCallback(() => {
    if (job.current) return;
    const { load, unsettled } = latest.current;
    if (unsettled && load.kind === "ready") {
      run(
        "read",
        settle(port, unsettled, load.credit).then((settled) => ({
          type: "settled",
          settled,
        })),
      );
      return;
    }
    dispatch({ type: "reading" });
    run(
      "read",
      port.read().then(
        (credit) => ({ type: "read", credit }),
        () => ({ type: "read-failed" }),
      ),
    );
  }, [port, run]);

  const move = useCallback(
    (draft: MoveDraft) => {
      const { load, unsettled } = latest.current;
      if (job.current?.kind === "move" || load.kind !== "ready") return;
      const order = { ...draft, id: crypto.randomUUID() };
      dispatch({ type: "placed", order });
      run(
        "move",
        place(port, order, load.credit, unsettled).then((settled) => ({
          type: "settled",
          settled,
        })),
      );
    },
    [port, run],
  );

  const dismiss = useCallback(() => dispatch({ type: "dismissed" }), []);

  const book = useMemo(
    () => ({ load: state.load, current: state.move, open, move, dismiss }),
    [state.load, state.move, open, move, dismiss],
  );
  return <CreditBookContext.Provider value={book}>{children}</CreditBookContext.Provider>;
}
