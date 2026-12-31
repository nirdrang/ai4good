import {
  isRecord,
  refuseWrite,
  uuidField,
  type AccountWriteRouteInput,
  type WriteRouteDecision,
} from "./write-routes.ts";

const MICROS_PER_CENT = 10_000;
const MOVE_KEYS: ReadonlySet<string> = new Set([
  "action",
  "orderId",
  "projectId",
  "direction",
  "cents",
]);
const SETTLE_KEYS: ReadonlySet<string> = new Set(["action", "orderId"]);

export type ProjectCreditArgs = {
  readonly p_account_id: string;
  readonly p_order_id: string;
  readonly p_project_id: string | null;
  readonly p_amount_micros: number | null;
};

function invalid(reason: string): WriteRouteDecision<ProjectCreditArgs> {
  return refuseWrite("invalid-request", 400, reason);
}

export function decideProjectCredit({
  body,
  caller,
}: AccountWriteRouteInput): WriteRouteDecision<ProjectCreditArgs> {
  const allowed =
    body.action === "move" ? MOVE_KEYS : body.action === "settle" ? SETTLE_KEYS : null;
  if (allowed === null) return invalid("the action must be move or settle");
  const extras = Object.keys(body).filter((key) => !allowed.has(key));
  if (extras.length > 0)
    return invalid(`the ${body.action} action does not accept ${extras.join(", ")}`);
  const orderId = uuidField(body.orderId);
  if (orderId === null) return invalid("the request must name the order by id (orderId)");
  if (body.action === "settle")
    return {
      ok: true,
      args: {
        p_account_id: caller.id,
        p_order_id: orderId,
        p_project_id: null,
        p_amount_micros: null,
      },
    };

  const projectId = uuidField(body.projectId);
  if (projectId === null) return invalid("the move must name the project by id (projectId)");
  if (body.direction !== "add" && body.direction !== "back")
    return invalid("the direction must be add or back");
  const { cents } = body;
  if (
    typeof cents !== "number" ||
    !Number.isInteger(cents) ||
    cents <= 0 ||
    !Number.isSafeInteger(cents * MICROS_PER_CENT)
  )
    return invalid("cents must be a whole number more than zero that the ledger can hold");
  const micros = cents * MICROS_PER_CENT;
  return {
    ok: true,
    args: {
      p_account_id: caller.id,
      p_order_id: orderId,
      p_project_id: projectId,
      p_amount_micros: body.direction === "add" ? micros : -micros,
    },
  };
}

export function renderProjectCredit(value: unknown): Record<string, unknown> {
  if (!isRecord(value) || typeof value.moved !== "boolean")
    throw new Error("move_project_credit answered without an outcome");
  return { moved: value.moved, credit: value.credit };
}
