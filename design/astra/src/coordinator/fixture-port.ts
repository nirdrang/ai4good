import type {
  Command,
  CoordinatorPort,
  View,
  Viewer,
} from "../../../../src/components/coordinator/port";
import {
  readCoordinatorRoute,
  type CoordinatorRoute,
} from "../../../../src/components/coordinator/route";
import { initialState, type Scenario, type ServerState } from "./sample";
import { applyCommand, projectWorld } from "./world";

export type CoordinatorSelection = {
  readonly viewer: Viewer;
  readonly scenario: Scenario;
  readonly route: CoordinatorRoute;
  readonly given: readonly (readonly [Viewer, Command])[];
};

const START_ALIASES: Readonly<Record<string, View>> = { fuel: "credits" };

export function coordinatorSelection(search = location.search): CoordinatorSelection {
  const params = new URLSearchParams(search);
  const viewer: Viewer = params.get("coordinator") === "ngo" ? "ngo" : "volunteer";
  const start = params.get("start");
  if (start && !params.has("view")) params.set("view", START_ALIASES[start] ?? start);
  return {
    viewer,
    scenario: params.get("scenario") === "push" ? "push" : "away",
    route: readCoordinatorRoute(params, viewer),
    given: JSON.parse(params.get("given") ?? "[]") as [Viewer, Command][],
  };
}

export function coordinatorFixturePort(
  scenario: Scenario,
  given: CoordinatorSelection["given"] = [],
): CoordinatorPort {
  let state: ServerState = given.reduce(
    (at, [viewer, command]) => applyCommand(at, viewer, command).state,
    initialState(scenario),
  );
  return {
    load: (viewer) => Promise.resolve(projectWorld(state, viewer)),
    act: (viewer, command) => {
      const next = applyCommand(state, viewer, command);
      state = next.state;
      return Promise.resolve(projectWorld(state, viewer, next.effect));
    },
  };
}
