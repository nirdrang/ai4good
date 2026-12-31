import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assemble } from "../assemble.ts";

const IMAGE = "public.ecr.aws/supabase/edge-runtime:v1.74.2";
const out = process.argv[2]!;
const dir = mkdtempSync(join(tmpdir(), "edge-"));
mkdirSync(join(dir, "worker"));
for (const [from, to] of [
  ["main.ts", "main"],
  ["worker.ts", "worker"],
]) {
  const built = await Bun.build({
    entrypoints: [join(import.meta.dir, from!)],
    target: "browser",
    minify: true,
    naming: "index.[ext]",
    outdir: join(dir, to!),
  });
  if (!built.success) throw new Error(built.logs.join("\n"));
}
const docker = (...args: string[]) =>
  Bun.spawnSync(["docker", ...args])
    .stdout.toString()
    .trim();
const id = docker(
  "run",
  "-d",
  "-p",
  "127.0.0.1:18000:8000",
  "-v",
  `${dir}:/trial:ro`,
  IMAGE,
  "start",
  "--main-service",
  "/trial/main",
  "--port",
  "8000",
);
const runtime = JSON.parse(readFileSync(join(out, "runtime.json"), "utf8"));
const screens = join(out, "run-1/repo/screens");
const files = Object.fromEntries(
  readdirSync(screens).map((name) => [
    `screens/${name}`,
    readFileSync(join(screens, name), "utf8"),
  ]),
);
const expected = assemble(files, runtime);
try {
  for (let wait = 0; wait < 50 && !docker("logs", id).includes("Listening"); wait += 1) {
    if (
      await fetch("http://127.0.0.1:18000", { method: "POST", body: "{}" }).then(
        () => true,
        () => false,
      )
    )
      break;
    await Bun.sleep(200);
  }
  for (let run = 1; run <= 10; run += 1) {
    const began = performance.now();
    const response = await fetch("http://127.0.0.1:18000", {
      method: "POST",
      body: JSON.stringify({ files, runtime }),
    });
    const html = await response.text();
    console.log(
      JSON.stringify({
        run,
        status: response.status,
        assembleMs: Number(response.headers.get("x-assemble-ms")),
        wholeRequestMs: Math.round(performance.now() - began),
        sameAsLocal: html === expected,
      }),
    );
  }
} finally {
  docker("rm", "-f", id);
  rmSync(dir, { recursive: true });
}
