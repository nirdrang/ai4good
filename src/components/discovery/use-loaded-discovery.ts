import { useEffect, useState } from "react";
import type { DiscoveryState } from "@/lib/discovery-stream";
import type { DiscoveryPort } from "./port";

export function useLoadedDiscovery(
  port: DiscoveryPort,
  active = true,
): { state: DiscoveryState | null; failure: string | null; retry: () => void } {
  const [state, setState] = useState<DiscoveryState | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [wasActive, setWasActive] = useState(active);
  const retry = () => {
    setFailure(null);
    setAttempt((current) => current + 1);
  };
  if (wasActive !== active) {
    setWasActive(active);
    if (active && failure) retry();
  }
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
  }, [port, attempt]);
  useEffect(
    () =>
      port.subscribe((change) => {
        if (change.frozen) setState((current) => (current ? { ...current, ...change } : current));
      }),
    [port],
  );
  return { state, failure, retry };
}
