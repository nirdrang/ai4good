import { useEffect, useState } from "react";
import {
  CoordinatorScreen,
  readCoordinatorRoute,
  writeCoordinatorRoute,
  type CoordinatorRoute,
} from "@/components/coordinator";
import { coordinatorFixturePort, coordinatorSelection } from "./fixture-port";

export function CoordinatorShell() {
  const [selection] = useState(() => coordinatorSelection());
  const [port] = useState(() => coordinatorFixturePort(selection.scenario));
  const [route, setRoute] = useState<CoordinatorRoute>(selection.route);

  useEffect(() => {
    const popped = () =>
      setRoute(readCoordinatorRoute(new URLSearchParams(location.search), selection.viewer));
    window.addEventListener("popstate", popped);
    return () => window.removeEventListener("popstate", popped);
  }, [selection.viewer]);

  function navigate(next: CoordinatorRoute) {
    if (next.view === route.view && next.tid === route.tid) return;
    const params = writeCoordinatorRoute(new URLSearchParams(location.search), next);
    history.pushState(null, "", `?${params}${location.hash}`);
    setRoute(next);
  }

  return (
    <div className="coordinator-shell" data-runtime="fixtures-only">
      <CoordinatorScreen port={port} viewer={selection.viewer} route={route} navigate={navigate} />
    </div>
  );
}
