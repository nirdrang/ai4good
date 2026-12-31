import { transform } from "sucrase";

export type Files = Record<string, string>;
export type Runtime = { js: string; css: string };

const ALLOWED = new Set(["react", "./kit"]);
const isSource = (path: string) =>
  /^screens\/[a-z0-9-]+\.tsx?$/.test(path) && path !== "screens/kit.tsx";
const nameOf = (path: string) => `./${path.replace(/^screens\//, "").replace(/\.tsx?$/, "")}`;

export function problems(files: Files): string[] {
  const found: string[] = [];
  let ids: string[] = [];
  try {
    const flow = JSON.parse(files["screens/flow.json"] ?? "");
    ids = flow.screens.map((screen: { id: string }) => screen.id);
    if (!ids.includes(flow.start))
      found.push(`flow.json starts at "${flow.start}", which is not in its screens.`);
    for (const id of ids)
      if (!files[`screens/${id}.tsx`])
        found.push(`flow.json names "${id}", but screens/${id}.tsx does not exist.`);
  } catch {
    found.push(
      "screens/flow.json is missing or is not { start, screens: [{ id, title, covers }] }.",
    );
  }
  const sources = Object.keys(files).filter(isSource);
  const local = new Set(sources.map(nameOf));
  for (const path of sources) {
    const text = files[path]!;
    try {
      transform(text, { transforms: ["typescript", "jsx"] });
    } catch (error) {
      found.push(`${path}: ${(error as Error).message}`);
    }
    for (const [, from] of text.matchAll(/\b(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
      if (!ALLOWED.has(from!) && !local.has(from!))
        found.push(`${path}: "${from}" cannot be imported.`);
    }
    for (const [, to] of text.matchAll(/\bgo\s*\(\s*["']([^"']+)["']/g)) {
      if (!ids.includes(to!))
        found.push(`${path}: go("${to}") points to a screen that does not exist.`);
    }
  }
  return found;
}

const closed = (text: string) => text.replace(/<\/(script|style)/gi, "<\\/$1");

export async function page(js: string, css: string): Promise<string> {
  const script = closed(
    `for (const name of ["RTCPeerConnection", "webkitRTCPeerConnection"]) delete window[name];\n${js}`,
  )
    .replaceAll("<!--", "<\\!--")
    .replace(/\r\n?/g, "\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(script));
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${closed(css)}</style></head>
<body><div id="root"></div><script type="module">${script}</script></body></html>
`;
}

export async function assemble(files: Files, runtime: Runtime): Promise<string> {
  const flow = JSON.parse(files["screens/flow.json"]!);
  const sources = Object.keys(files).filter(isSource);
  const modules = sources.map((path) => {
    const { code } = transform(files[path]!, {
      transforms: ["typescript", "jsx", "imports"],
      jsxRuntime: "automatic",
      production: true,
    });
    return `${JSON.stringify(nameOf(path))}: (require, exports) => {${code}\n}`;
  });
  return page(
    `${runtime.js}
const { mount, modules: shared } = window.ai4good;
const sources = {${modules.join(",\n")}};
const loaded = {};
const require = (name) => {
  if (shared[name]) return shared[name];
  if (!loaded[name]) sources[name](require, (loaded[name] = {}));
  return loaded[name];
};
const flow = ${JSON.stringify(flow)};
mount(flow, Object.fromEntries(flow.screens.map(({ id }) => [id, require("./" + id).default])));`,
    runtime.css,
  );
}
