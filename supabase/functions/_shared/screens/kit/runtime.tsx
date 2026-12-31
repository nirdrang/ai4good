import * as React from "react";
import { jsx } from "react/jsx-runtime";
import * as kit from "./kit.tsx";
import { lockPage, lockValues } from "./lock.ts";
import { mount, type Flow } from "./mount.tsx";

type Exports = Record<string, unknown>;
type Module = (tools: {
  import: (name: string) => unknown;
  key: (value: unknown) => string;
  exports: Exports;
}) => void;

const parts = new Map<unknown, React.ElementType>();
const elements = new WeakMap<object, React.ReactNode>();

function handle(part: React.ElementType) {
  const made = Object.freeze({});
  parts.set(made, part);
  return made;
}

const content = (value: unknown): React.ReactNode =>
  Array.isArray(value)
    ? Array.from(value, content)
    : (elements.get(value as object) ?? (value as React.ReactNode));

function element(type: unknown, props: Record<string, unknown>, key?: React.Key) {
  const made = Object.freeze({});
  const own = { ...props, ref: undefined, children: content(props.children) };
  elements.set(made, jsx(parts.get(type)!, own, key));
  return made;
}

const Fragment = handle(React.Fragment);
const { useState, useMemo, useCallback, useEffect, useRef, useReducer } = React;
const { useNav, useShared } = kit;
const MODULES: Record<string, unknown> = {
  react: { useState, useMemo, useCallback, useEffect, useRef, useReducer, Fragment },
  "react/jsx-runtime": { jsx: element, jsxs: element, Fragment },
  "./kit": {
    Screen: handle(kit.Screen),
    Group: handle(kit.Group),
    Card: handle(kit.Card),
    Text: handle(kit.Text),
    Tag: handle(kit.Tag),
    Button: handle(kit.Button),
    Choice: handle(kit.Choice),
    Field: handle(kit.Field),
    useNav,
    useShared,
  },
};

function key(value: unknown) {
  const name = `${value}`;
  if (/^(constructor|prototype|__\w+__)$/.test(name)) throw new Error(`"${name}" is not allowed.`);
  return name;
}

/** Each file loads when its screen first opens, so an error in one file stops only its own screen. */
export function start(flow: Flow, data: Module | null, files: [string, Module | null][]) {
  lockPage();
  lockValues(MODULES);
  let loadedData: Exports | undefined;
  const load = (module: Module | null) => {
    if (!module) throw new Error("This file was refused.");
    const exports: Exports = {};
    module({ import: imported, key, exports });
    return exports;
  };
  const imported = (name: string) =>
    name === "./data" ? (loadedData ??= load(data)) : MODULES[name];
  const screens = files.map(([name, file]) => {
    let loaded: Exports | undefined;
    const Drawn = () => {
      loaded ??= load(file);
      const draw = loaded.default as () => unknown;
      return content(draw());
    };
    return [name, Drawn] as const;
  });
  mount(flow, new Map(screens));
}
