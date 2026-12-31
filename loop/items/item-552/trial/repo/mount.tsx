import { useEffect, useMemo, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { NavContext, StoreContext } from "./screens/kit";
import "./style.css";

export type Flow = { start: string; screens: { id: string; title: string; covers: string[] }[] };
type Place = { screen: string; params: Record<string, string> };

const tell = (message: Record<string, unknown>) => window.parent.postMessage(message, "*");

function App({ flow, screens }: { flow: Flow; screens: Record<string, ComponentType> }) {
  const [path, setPath] = useState<Place[]>([{ screen: flow.start, params: {} }]);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [pointing, setPointing] = useState(false);
  const here = path[path.length - 1]!;
  const Current = screens[here.screen];

  useEffect(() => tell({ type: "screen", screen: here.screen }), [here.screen]);
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source === window.parent && event.data?.type === "point")
        setPointing(event.data.on === true);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);
  useEffect(() => {
    if (!pointing) return;
    const pick = (event: MouseEvent) => {
      const part = (event.target as Element).closest<HTMLElement>("[data-el]");
      if (!part) return;
      event.preventDefault();
      event.stopPropagation();
      part.style.outline = "4px solid black";
      tell({ type: "pointed", screen: here.screen, el: part.dataset.el });
      setPointing(false);
    };
    document.addEventListener("click", pick, true);
    return () => document.removeEventListener("click", pick, true);
  }, [pointing, here.screen]);

  const nav = useMemo(
    () => ({
      go: (screen: string, params = {}) => setPath((past) => [...past, { screen, params }]),
      back: () => setPath((past) => (past.length > 1 ? past.slice(0, -1) : past)),
      canGoBack: path.length > 1,
      params: here.params,
    }),
    [path.length, here],
  );
  const store = useMemo(
    () => ({
      values,
      set: (key: string, value: unknown) => setValues((all) => ({ ...all, [key]: value })),
    }),
    [values],
  );
  if (!Current) throw new Error(`There is no screen "${here.screen}".`);
  return (
    <NavContext.Provider value={nav}>
      <StoreContext.Provider value={store}>
        <Current key={path.length} />
      </StoreContext.Provider>
    </NavContext.Provider>
  );
}

export function mount(flow: Flow, screens: Record<string, ComponentType>) {
  createRoot(document.getElementById("root")!).render(<App flow={flow} screens={screens} />);
}
