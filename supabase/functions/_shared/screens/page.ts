import { transform } from "npm:sucrase@3.35.1";
import { RUNTIME_CSS, RUNTIME_JS } from "./runtime.gen.ts";

export type FlowScreen = { key: string; title: string; source: string };
export type PreviewInput = {
  start: string;
  screens: readonly FlowScreen[];
  missing: Readonly<Record<string, "removed" | "drafting">>;
  dataSource: string;
};

// The inner braces keep a name that the source declares apart from require and exports.
function moduleOf(source: string, transforms: ("typescript" | "jsx")[]): string {
  const { code } = transform(source, {
    transforms: [...transforms, "imports"],
    jsxRuntime: "automatic",
    production: true,
  });
  return `(require, exports) => {{${code}\n}}`;
}

/** One self-contained page for the locked frame. Check each source before it comes here. */
export async function previewPage(input: PreviewInput): Promise<string> {
  const flow = {
    start: input.start,
    screens: input.screens.map(({ key, title }) => ({ key, title })),
    missing: input.missing,
  };
  const files = input.screens.map(
    ({ key, source }) => `${JSON.stringify(key)}: ${moduleOf(source, ["typescript", "jsx"])}`,
  );
  // No policy rule turns this browser feature off, so the one allowed script removes it first.
  const script =
    `for (const name of ["RTCPeerConnection", "webkitRTCPeerConnection"]) delete window[name];
${RUNTIME_JS}
runtime.start(${JSON.stringify(flow)}, ${moduleOf(input.dataSource, ["typescript"])}, {${files.join(",\n")}});`
      .replace(/<(?=!--|\/script)/gi, "\\x3c")
      .replace(/\r\n?/g, "\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(script));
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${RUNTIME_CSS}</style></head>
<body><div id="root"></div><script type="module">${script}</script></body></html>
`;
}
