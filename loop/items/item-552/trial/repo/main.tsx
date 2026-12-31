import type { ComponentType } from "react";
import { mount, type Flow } from "./mount";
import flow from "./screens/flow.json";

const files = import.meta.glob<{ default: ComponentType }>(
  ["./screens/*.tsx", "!./screens/kit.tsx"],
  { eager: true },
);
mount(
  flow as Flow,
  Object.fromEntries(
    Object.entries(files).map(([path, file]) => [path.slice(10, -4), file.default]),
  ),
);
