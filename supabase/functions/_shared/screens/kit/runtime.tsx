import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import * as kit from "./kit.tsx";
import { mount, type Flow } from "./mount.tsx";

type Exports = Record<string, unknown>;
type Module = (require: (name: string) => unknown, exports: Exports) => void;

const load = (module: Module, require: (name: string) => unknown) => {
  const exports: Exports = {};
  module(require, exports);
  return exports;
};

/** Each file loads when its screen first opens, so an error in one file stops only its own screen. */
export function start(flow: Flow, data: Module, files: Record<string, Module>) {
  let loadedData: Exports | undefined;
  const shared: Record<string, unknown> = {
    react: React,
    "react/jsx-runtime": jsxRuntime,
    "./kit": kit,
  };
  const require = (name: string) =>
    name === "./data" ? (loadedData ??= load(data, require)) : shared[name];
  const screens = Object.entries(files).map(([key, file]) => {
    let loaded: Exports | undefined;
    const Drawn = () => {
      const Drawing = (loaded ??= load(file, require)).default as React.ComponentType;
      return <Drawing />;
    };
    return [key, Drawn] as const;
  });
  mount(flow, Object.fromEntries(screens));
}
