import { useEffect, useState } from "react";
import type { DiscoveryState } from "@/lib/discovery-stream";
import type { DiscoveryPort } from "./port";

export function useLoadedDiscovery(port: DiscoveryPort): { state: DiscoveryState | null; failure: string | null } {
  const [state, setState] = useState<DiscoveryState | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    port.load().then(
      (result) => {
        if (!live) return;
        if (result.ok) setState(result.value);
        else setFailure(result.refusal.kind);
      },
      () => {
        if (live) setFailure("request-failed");
      },
    );
    return () => {
      live = false;
    };
  }, [port]);
  useEffect(
    () =>
      port.subscribe((change) => {
        if (change.frozen) setState((current) => (current ? { ...current, ...change } : current));
      }),
    [port],
  );
  return { state, failure };
}
