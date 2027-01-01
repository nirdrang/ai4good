import type { ThreadId, View, Viewer } from "./port";

export type CoordinatorRoute = { readonly view: View; readonly tid: ThreadId | null };

export const SCROLL_KEY = "coordinatorTop";

const VIEWS: readonly View[] = [
  "chat",
  "threads",
  "thread",
  "overview",
  "questions",
  "memory",
  "credits",
  "pm",
  "dev",
  "ngoHome",
];

const NGO_VIEWS: readonly View[] = ["chat", "thread", "credits", "pm", "ngoHome"];

export function homeView(viewer: Viewer): View {
  return viewer === "ngo" ? "ngoHome" : "chat";
}

export function readCoordinatorRoute(params: URLSearchParams, viewer: Viewer): CoordinatorRoute {
  const asked = VIEWS.find((view) => view === params.get("view"));
  const allowed = viewer === "ngo" ? NGO_VIEWS : VIEWS;
  const view = asked && allowed.includes(asked) ? asked : homeView(viewer);
  return { view, tid: view === "thread" ? params.get("tid") : null };
}

export function writeCoordinatorRoute(
  params: URLSearchParams,
  route: CoordinatorRoute,
): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete("start");
  next.set("view", route.view);
  if (route.tid) next.set("tid", route.tid);
  else next.delete("tid");
  return next;
}
