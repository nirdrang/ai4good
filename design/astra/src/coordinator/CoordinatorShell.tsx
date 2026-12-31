import { useEffect, useState } from "react";
import {
  CoordinatorScreen,
  writeCoordinatorRoute,
  type CoordinatorRoute,
} from "@/components/coordinator";
import { TrialProvider } from "@/components/ngo-trial";
import { trialFixturePort, trialSelection } from "../ngo-trial/fixture-port";
import { coordinatorFixturePort, coordinatorSelection } from "./fixture-port";

export function CoordinatorShell() {
  const [selection] = useState(() => coordinatorSelection());
  const [port] = useState(() => coordinatorFixturePort(selection.scenario, selection.given));
  const [trialPort] = useState(() => {
    const start = trialSelection();
    return start ? trialFixturePort(start) : null;
  });
  const [route, setRoute] = useState<CoordinatorRoute>(selection.route);

  useEffect(() => {
    const popped = () => setRoute(coordinatorSelection().route);
    window.addEventListener("popstate", popped);
    return () => window.removeEventListener("popstate", popped);
  }, []);

  function navigate(next: CoordinatorRoute) {
    if (next.view === route.view && next.tid === route.tid) return;
    const params = writeCoordinatorRoute(new URLSearchParams(location.search), next);
    history.pushState(null, "", `?${params}${location.hash}`);
    setRoute(next);
  }

  const screen = (
    <CoordinatorScreen port={port} viewer={selection.viewer} route={route} navigate={navigate} />
  );
  return (
    <div className="coordinator-shell" data-runtime="fixtures-only">
      {trialPort ? <TrialProvider port={trialPort}>{screen}</TrialProvider> : screen}
    </div>
  );
}
