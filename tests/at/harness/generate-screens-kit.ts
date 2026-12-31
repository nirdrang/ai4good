import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build, type Rollup } from "vite";

const SCREENS = new URL("../../../supabase/functions/_shared/screens/", import.meta.url);
const read = (name: string) =>
  readFileSync(new URL(`kit/${name}`, SCREENS), "utf8").replaceAll("\r\n", "\n");

export async function runtimeFile(): Promise<string> {
  const [bundle] = (await build({
    root: fileURLToPath(SCREENS),
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    esbuild: { jsx: "automatic", jsxDev: false },
    build: {
      write: false,
      target: "es2022",
      lib: {
        entry: fileURLToPath(new URL("kit/runtime.tsx", SCREENS)),
        formats: ["iife"],
        name: "runtime",
      },
    },
  })) as Rollup.RollupOutput[];
  const constants = {
    RUNTIME_JS: bundle!.output[0].code,
    RUNTIME_CSS: read("style.css"),
    KIT_SOURCE: read("kit.tsx"),
  };
  return [
    "// Generated from kit/ by: bun run screens:kit",
    ...Object.entries(constants).map(
      ([name, text]) => `export const ${name}: string = ${JSON.stringify(text)};`,
    ),
    "",
  ].join("\n");
}

if (import.meta.main) writeFileSync(new URL("runtime.gen.ts", SCREENS), await runtimeFile());
