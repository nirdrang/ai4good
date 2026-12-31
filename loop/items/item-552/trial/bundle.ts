import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { build } from "vite";
import { page, type Runtime } from "./assemble.ts";

const HERE = import.meta.dir;
const NODE_MODULES = join(HERE, "../../../../node_modules");

export async function buildRuntime(): Promise<Runtime> {
  const dir = mkdtempSync(join(tmpdir(), "runtime-"));
  cpSync(join(HERE, "repo"), dir, { recursive: true });
  symlinkSync(NODE_MODULES, join(dir, "node_modules"));
  await build({
    root: dir,
    configFile: false,
    logLevel: "error",
    plugins: [react(), tailwindcss()],
    define: { "process.env.NODE_ENV": '"production"' },
    build: {
      lib: {
        entry: join(dir, "runtime.tsx"),
        formats: ["es"],
        fileName: "runtime",
        cssFileName: "runtime",
      },
    },
  });
  const runtime = {
    js: readFileSync(join(dir, "dist/runtime.js"), "utf8"),
    css: readFileSync(join(dir, "dist/runtime.css"), "utf8"),
  };
  rmSync(dir, { recursive: true });
  return runtime;
}

export async function viteBuild(repo: string): Promise<string> {
  await build({ root: repo, logLevel: "error" });
  const assets = join(repo, "dist/assets");
  const read = (ending: string) =>
    readFileSync(join(assets, readdirSync(assets).find((name) => name.endsWith(ending))!), "utf8");
  return page(read(".js"), read(".css"));
}
