import { createContext, useContext, useState, type ReactNode } from "react";

type Params = Record<string, string>;
type Nav = {
  go: (screen: string, params?: Params) => void;
  back: () => void;
  canGoBack: boolean;
  params: Params;
};
type Store = { values: Record<string, unknown>; set: (key: string, value: unknown) => void };

export const NavContext = createContext<Nav>({
  go: () => {},
  back: () => {},
  canGoBack: false,
  params: {},
});
export const StoreContext = createContext<Store>({ values: {}, set: () => {} });

/** Move between screens and read what the last screen passed. */
export const useNav = () => useContext(NavContext);

/** State that every screen in the flow shares. */
export function useShared<T>(key: string, initial: T): [T, (value: T) => void] {
  const store = useContext(StoreContext);
  return [
    key in store.values ? (store.values[key] as T) : initial,
    (value) => store.set(key, value),
  ];
}

/** Every part takes `el`: a stable kebab-case handle that names it, unique on its screen. */
type Part = { el: string; children?: ReactNode };

export function Screen({ el, title, children }: Part & { title: string }) {
  const nav = useNav();
  return (
    <main
      data-el={el}
      className="mx-auto flex min-h-screen max-w-md flex-col gap-4 bg-white p-4 text-neutral-900"
    >
      <header className="flex items-center gap-3 border-b-2 border-neutral-300 pb-3">
        {nav.canGoBack && (
          <button
            data-el="back"
            className="min-h-11 rounded border-2 border-neutral-400 px-3"
            onClick={nav.back}
          >
            Back
          </button>
        )}
        <h1 className="text-xl font-bold">{title}</h1>
      </header>
      {children}
    </main>
  );
}

export function Group({ el, title, children }: Part & { title?: string }) {
  return (
    <section
      data-el={el}
      className="flex flex-col gap-2 rounded border-2 border-dashed border-neutral-300 p-3"
    >
      {title && <h2 className="font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

/** A box that lists one thing. With onTap the whole box is a button. */
export function Card({ el, onTap, children }: Part & { onTap?: () => void }) {
  const look =
    "flex w-full flex-col gap-1 rounded border-2 border-neutral-400 bg-neutral-100 p-3 text-left";
  if (!onTap)
    return (
      <div data-el={el} className={look}>
        {children}
      </div>
    );
  return (
    <button data-el={el} className={look} onClick={onTap}>
      {children}
    </button>
  );
}

export function Text({
  el,
  size = "normal",
  children,
}: Part & { size?: "small" | "normal" | "large" }) {
  const look = {
    small: "text-sm text-neutral-700",
    normal: "text-base",
    large: "text-2xl font-bold",
  }[size];
  return (
    <span data-el={el} className={look}>
      {children}
    </span>
  );
}

export function Tag({ el, children }: Part) {
  return (
    <span
      data-el={el}
      className="self-start rounded-full border-2 border-neutral-500 px-2 text-sm font-semibold"
    >
      {children}
    </span>
  );
}

export function Button({
  el,
  onTap,
  kind = "main",
  disabled,
  children,
}: Part & { onTap: () => void; kind?: "main" | "quiet"; disabled?: boolean }) {
  const look =
    kind === "main" ? "bg-neutral-700 text-white" : "border-2 border-neutral-500 bg-white";
  return (
    <button
      data-el={el}
      disabled={disabled}
      onClick={onTap}
      className={`min-h-12 rounded px-4 text-base font-semibold disabled:bg-neutral-200 disabled:text-neutral-600 ${look}`}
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
    <div data-el={el} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.id}
          data-el={`${el}-${option.id}`}
          aria-pressed={option.id === value}
          onClick={() => onPick(option.id)}
          className={`min-h-11 rounded border-2 px-3 ${option.id === value ? "border-neutral-900 bg-neutral-300 font-semibold" : "border-neutral-400"}`}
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
  const [text, setText] = useState(value);
  return (
    <label data-el={el} className="flex flex-col gap-1">
      <span className="font-semibold">{label}</span>
      <input
        className="min-h-11 rounded border-2 border-neutral-400 px-3"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onChange(event.target.value);
        }}
      />
    </label>
  );
}
