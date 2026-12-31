import {
  isRecord,
  refuseWrite,
  stringField,
  uuidField,
  type AccountWriteRouteInput,
  type WriteRouteDecision,
} from "../write-routes.ts";

const ACTION_FIELDS: Record<string, readonly string[]> = {
  add: ["id", "title", "requirement"],
  cover: ["id", "criterion"],
  remove: ["screen"],
  restore: ["screen"],
  retry: ["screen"],
  skip: ["criterion"],
  unskip: ["criterion"],
  "confirm-none": [],
};

export type ScreensActionArgs = {
  p_actor: string;
  p_project: string;
  p_action: Record<string, string | null>;
};

function invalid(reason: string): WriteRouteDecision<ScreensActionArgs> {
  return refuseWrite("invalid-request", 400, reason);
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

/** Body: { projectId, action: { kind, ...fields } }. Retry names a screen, or null for the plan. */
export function decideScreensAction({
  body,
  caller,
}: AccountWriteRouteInput): WriteRouteDecision<ScreensActionArgs> {
  const project = uuidField(body.projectId);
  const { action } = body;
  if (project === null || !isRecord(action) || !onlyKeys(body, ["projectId", "action"])) {
    return invalid("The request names the project and one action.");
  }
  const kind = String(action.kind);
  if (!Object.hasOwn(ACTION_FIELDS, kind)) return invalid("That is not a change of the screens.");
  const fields = ACTION_FIELDS[kind]!;
  if (!onlyKeys(action, ["kind", ...fields]))
    return invalid(`The ${kind} action has a field too many.`);
  const parsed: Record<string, string | null> = { kind };
  for (const field of fields) {
    const value = action[field];
    if (kind === "retry" && value === null) {
      parsed[field] = null;
      continue;
    }
    const read =
      field === "id" || field === "screen"
        ? uuidField(value)
        : field === "title" && typeof value === "string"
          ? value
          : stringField(value);
    if (read === null) return invalid(`The ${kind} action needs its ${field}.`);
    parsed[field] = read;
  }
  return { ok: true, args: { p_actor: caller.id, p_project: project, p_action: parsed } };
}

export function renderScreensAction(value: unknown): Record<string, unknown> {
  return isRecord(value) ? { sequence: value.sequence } : {};
}
