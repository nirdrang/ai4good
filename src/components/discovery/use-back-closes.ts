import { useEffect, useRef } from "react";

type Marked = { backCloses?: number } | null;

let settling: Promise<void> | null = null;
let last = 0;

function marker(): number | undefined {
  return (history.state as Marked)?.backCloses;
}

function leave(): void {
  const before = settling ?? Promise.resolve();
  const done = before.then(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener("popstate", () => resolve(), { once: true });
        history.back();
      }),
  );
  settling = done;
  void done.then(() => {
    if (settling === done) settling = null;
  });
}

if (typeof history !== "undefined" && marker() !== undefined) leave();

export function leaveTo(hash: string): void {
  if (marker() === undefined) location.hash = hash;
  else location.replace(`#${hash}`);
}

export function useBackCloses(open: boolean, close: () => void): void {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const id = ++last;
    let live = true;
    let pushed = false;
    const onPop = () => {
      if (marker() === id) return;
      pushed = false;
      closeRef.current();
    };
    const enter = () => {
      if (!live) return;
      history.pushState({ ...(history.state as object | null), backCloses: id }, "");
      pushed = true;
      window.addEventListener("popstate", onPop);
    };
    if (settling) void settling.then(enter);
    else enter();
    return () => {
      live = false;
      window.removeEventListener("popstate", onPop);
      if (pushed && marker() === id) leave();
    };
  }, [open]);
}
