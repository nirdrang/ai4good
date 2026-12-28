import { useEffect, useState } from "react";
import type { DiscoveryState } from "@/lib/discovery-stream";
import type { DiscoveryPort } from "./port";

export function useLoadedDiscovery(
  port: DiscoveryPort,
  active = true,
): { state: DiscoveryState | null; failed: boolean } {
  const [state, setState] = useState<DiscoveryState | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    port.load().then(
      (result) => {
        if (!live) return;
        if (result.ok) setState(result.value);
        else setFailed(true);
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [port, active]);
  useEffect(
    () =>
      port.subscribe((change) => {
        if (change.frozen) setState((current) => (current ? { ...current, ...change } : current));
      }),
    [port],
  );
  return { state, failed: failed && state === null };
}
