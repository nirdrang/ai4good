import { Component, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NavContext, StoreContext, useNav } from "./kit.tsx";

export type Flow = {
  start: string;
  screens: readonly { key: string; title: string }[];
  missing: Readonly<Record<string, "removed" | "drafting">>;
};
type Screens = Record<string, ComponentType>;
type Place = { screen: string; params: Record<string, string> };

const tell = (message: Record<string, string>) => window.parent.postMessage(message, "*");

const missingLine = (flow: Flow, key: string) =>
  flow.missing[key] === "removed"
    ? "This screen was removed from the list."
    : "This screen is not drawn yet.";

function PlainLine({ children }: { children: string }) {
  const nav = useNav();
  return (
    <main className="screen">
      <p>{children}</p>
      {nav.canGoBack && (
        <button type="button" className="quiet" onClick={nav.back}>
          Back
        </button>
      )}
    </main>
  );
}

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <PlainLine>This screen has an error and cannot be shown.</PlainLine>
    ) : (
      this.props.children
    );
  }
}

function App({
  flow,
  screens,
  onOpen,
}: {
  flow: Flow;
  screens: Screens;
  onOpen: (screen: string) => void;
}) {
  const [path, setPath] = useState<Place[]>([{ screen: flow.start, params: {} }]);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [notice, setNotice] = useState("");
  const here = path[path.length - 1]!;
  const Current = Object.hasOwn(screens, here.screen) ? screens[here.screen] : undefined;

  useEffect(() => {
    if (!Current) return;
    window.scrollTo(0, 0);
    document.title = flow.screens.find(({ key }) => key === here.screen)?.title ?? "";
    onOpen(here.screen);
  }, [Current, flow, here, onOpen]);

  const nav = useMemo(
    () => ({
      go: (screen: string, params = {}) => {
        if (!Object.hasOwn(screens, screen)) return setNotice(missingLine(flow, screen));
        setNotice("");
        setPath((past) => [...past, { screen, params }]);
      },
      back: () => {
        setNotice("");
        setPath((past) => (past.length > 1 ? past.slice(0, -1) : past));
      },
      canGoBack: path.length > 1,
      params: here.params,
    }),
    [flow, screens, path.length, here],
  );
  const store = useMemo(
    () => ({
      values,
      set: (key: string, value: unknown) => setValues((all) => ({ ...all, [key]: value })),
    }),
    [values],
  );
  return (
    <NavContext.Provider value={nav}>
      <StoreContext.Provider value={store}>
        <Guard key={path.length}>
          {Current ? <Current /> : <PlainLine>{missingLine(flow, here.screen)}</PlainLine>}
        </Guard>
        <p role="status" className="notice">
          {notice}
        </p>
      </StoreContext.Provider>
    </NavContext.Provider>
  );
}

function listenForPointing(openScreen: () => string) {
  let pointing = false;
  let marked: Element | null = null;
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || event.data?.type !== "point") return;
    pointing = event.data.on === true;
    document.documentElement.toggleAttribute("data-pointing", pointing);
  });
  document.addEventListener(
    "click",
    (event) => {
      if (!pointing) return;
      event.preventDefault();
      event.stopPropagation();
      const part = (event.target as Element).closest<HTMLElement>("[data-el]");
      if (!part) return;
      marked?.removeAttribute("data-pointed");
      marked = part;
      part.setAttribute("data-pointed", "");
      pointing = false;
      document.documentElement.removeAttribute("data-pointing");
      tell({ type: "pointed", screen: openScreen(), el: part.dataset.el! });
    },
    true,
  );
}

export function mount(flow: Flow, screens: Screens) {
  let open = flow.start;
  listenForPointing(() => open);
  const onOpen = (screen: string) => {
    open = screen;
    tell({ type: "screen", screen });
  };
  createRoot(document.getElementById("root")!).render(
    <App flow={flow} screens={screens} onOpen={onOpen} />,
  );
}
