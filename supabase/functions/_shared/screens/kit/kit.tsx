import { createContext, useContext, type ReactNode } from "react";

type Params = Record<string, string>;
type Nav = {
  go: (screen: string, params?: Params) => void;
  back: () => void;
  canGoBack: boolean;
  params: Params;
};
type Store = { values: ReadonlyMap<string, unknown>; set: (key: string, value: unknown) => void };

export const NavContext = createContext<Nav>({
  go: () => {},
  back: () => {},
  canGoBack: false,
  params: {},
});
export const StoreContext = createContext<Store>({ values: new Map(), set: () => {} });

/** Move between screens, and read the params that the last screen passed to go. */
export const useNav = () => useContext(NavContext);

/** State that every screen of the flow shares, by key. */
export function useShared<T>(key: string, initial: T): [T, (value: T) => void] {
  const { values, set } = useContext(StoreContext);
  return [values.has(key) ? (values.get(key) as T) : initial, (value) => set(key, value)];
}

/** Every part takes `el`: a stable kebab-case handle that names it, unique on its screen. */
type Part = { el: string; children?: ReactNode };

/** The whole screen. It shows its title, and a Back button when there is a screen to go back to. */
export function Screen({ el, title, children }: Part & { title: string }) {
  const nav = useNav();
  return (
    <main data-el={el} className="screen">
      <header>
        {nav.canGoBack && (
          <button type="button" data-el="back" className="quiet" onClick={() => nav.back()}>
            Back
          </button>
        )}
        <h1>{title}</h1>
      </header>
      {children}
    </main>
  );
}

/** Parts that belong together, with an optional heading. */
export function Group({ el, title, children }: Part & { title?: string }) {
  return (
    <section data-el={el} className="group">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

/** A box that lists one thing. With onTap the whole box is a button, so put no Button in it. */
export function Card({ el, onTap, children }: Part & { onTap?: () => void }) {
  if (!onTap)
    return (
      <div data-el={el} className="card">
        {children}
      </div>
    );
  return (
    <button type="button" data-el={el} className="card" onClick={() => onTap()}>
      {children}
    </button>
  );
}

export function Text({
  el,
  size = "normal",
  children,
}: Part & { size?: "small" | "normal" | "large" }) {
  return (
    <span data-el={el} className={`text ${size}`}>
      {children}
    </span>
  );
}

/** A short label for a state, such as "Full". */
export function Tag({ el, children }: Part) {
  return (
    <span data-el={el} className="tag">
      {children}
    </span>
  );
}

export function Button({
  el,
  onTap,
  kind = "main",
  disabled = false,
  children,
}: Part & { onTap: () => void; kind?: "main" | "quiet"; disabled?: boolean }) {
  return (
    <button
      type="button"
      data-el={el}
      className={kind}
      aria-disabled={disabled}
      onClick={disabled ? undefined : () => onTap()}
    >
      {children}
    </button>
  );
}

/** One choice out of a few, such as a filter. */
export function Choice({
  el,
  options,
  value,
  onPick,
}: {
  el: string;
  options: { id: string; label: string }[];
  value: string;
  onPick: (id: string) => void;
}) {
  return (
    <div data-el={el} role="group" className="choice">
      {Array.from(options, (option) => (
        <button
          type="button"
          key={option.id}
          data-el={`${el}-${option.id}`}
          className="quiet"
          aria-pressed={option.id === value}
          onClick={() => onPick(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Field({
  el,
  label,
  value,
  onChange,
}: {
  el: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label data-el={el} className="field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
