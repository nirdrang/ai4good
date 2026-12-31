import { RUNTIME_CSS, RUNTIME_JS } from "./runtime.gen.ts";
import { moduleOf } from "./source.ts";

export type FlowScreen = { key: string; title: string; source: string };
export type PreviewInput = {
  start: string;
  screens: readonly FlowScreen[];
  missing: Readonly<Record<string, "removed" | "drafting">>;
  dataSource: string;
};
type Module = string | null;

export async function uncheckedPage(
  input: PreviewInput,
  data: Module,
  files: readonly Module[],
): Promise<string> {
  const flow = {
    start: input.start,
    screens: input.screens.map(({ key, title }) => ({ key, title })),
    missing: input.missing,
  };
  const screens = input.screens.map(
    ({ key }, index) => `[${JSON.stringify(key)}, ${files[index]}]`,
  );
  const script =
    `${RUNTIME_JS}\nruntime.start(${JSON.stringify(flow)}, ${data}, [${screens.join(",\n")}]);`
      .replace(/<(?=!--|\/script)/gi, "\\x3c")
      .replace(/\r\n?/g, "\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(script));
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">
<meta http-equiv="Content-Security-Policy" content="script-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${RUNTIME_CSS}</style></head>
<body><div id="root"></div><script type="module">${script}</script></body></html>
`;
}

export function previewPage(input: PreviewInput): Promise<string> {
  return uncheckedPage(
    input,
    moduleOf(input.dataSource, "data"),
    input.screens.map(({ source }) => moduleOf(source, "screen")),
  );
}
