import { createSocket } from "node:dgram";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type FrameLocator, type Page } from "playwright-core";
import { build, type Rollup } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  previewPage,
  type PreviewInput,
} from "../../../supabase/functions/_shared/screens/page.ts";
import { screenProblems } from "../../../supabase/functions/_shared/screens/source.ts";
import { eventually } from "./screen.ts";
import { runtimeFile } from "./generate-screens-kit.ts";

vi.mock("@tanstack/react-start/server-entry", () => ({
  default: {
    fetch: () =>
      new Response(
        `<!doctype html><title>Platform</title><style>body{margin:0}#root{height:100vh}iframe{width:100%;height:100%;border:0}</style><div id="root"></div><script type="module" src="/host.js"></script>`,
        { headers: { "content-type": "text/html" } },
      ),
  },
}));

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const PLATFORM = "https://platform.example/";
const OUTSIDE = "https://outside.example/";
const HOST_ID = `${ROOT}host.js`;
const HOST = `
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { ScreenPreview } from "${ROOT}src/components/screen-preview/ScreenPreview.tsx";
const root = createRoot(document.getElementById("root"));
window.told = [];
window.show = (html, pointing) => root.render(createElement(ScreenPreview, {
  html, pointing, title: "Preview",
  onScreen: (screen) => window.told.push({ screen }),
  onPoint: (part) => window.told.push({ part }),
}));`;

type Server = {
  default: { fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> };
};
type Told = { screen: string } | { part: { screen: string; el: string } };
type HostWindow = { told: Told[]; show: (html: string, pointing: boolean) => void };

let browser: Browser;
let hostScript: string;

beforeAll(async () => {
  const [bundle] = (await build({
    root: ROOT,
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    esbuild: { jsx: "automatic", jsxDev: false },
    plugins: [
      {
        name: "host",
        resolveId: (id) => (id === HOST_ID ? id : null),
        load: (id) => (id === HOST_ID ? HOST : null),
      },
    ],
    build: { write: false, lib: { entry: HOST_ID, formats: ["es"] } },
  })) as Rollup.RollupOutput[];
  hostScript = bundle!.output[0].code;
  browser = await chromium.launch({ headless: true });
}, 60_000);
afterAll(() => browser?.close());

type Opened = {
  page: Page;
  frame: FrameLocator;
  outside: string[];
  told: () => Promise<Told[]>;
  point: (on: boolean) => Promise<void>;
};

async function open(input: PreviewInput): Promise<Opened> {
  const { default: server } = await vi.importActual<Server>("../../../src/server.ts");
  const html = await previewPage(input);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const outside: string[] = [];
  await page.route(PLATFORM, async (route) => {
    const response = await server.fetch(new Request(PLATFORM), {}, {});
    await route.fulfill({
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    });
  });
  await page.route(`${PLATFORM}host.js`, (route) =>
    route.fulfill({ contentType: "text/javascript", body: hostScript }),
  );
  await page.route(`${OUTSIDE}**`, (route) => {
    outside.push(route.request().url());
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    });
  });
  await page.goto(PLATFORM);
  const show = (pointing: boolean) =>
    page.evaluate(([text, on]) => (window as unknown as HostWindow).show(text, on), [
      html,
      pointing,
    ] as const);
  await show(false);
  return {
    page,
    frame: page.frameLocator("iframe"),
    outside,
    told: () => page.evaluate(() => (window as unknown as HostWindow).told),
    point: show,
  };
}

const LIST = `import { Button, Card, Field, Screen, Text, useNav, useShared } from "./kit";
import { shifts } from "./data";
export default function List() {
  const nav = useNav();
  const [name, setName] = useShared("name", "");
  return (
    <Screen el="list" title="Shifts">
      <Field el="name" label="Your name" value={name} onChange={setName} />
      {shifts.map((shift) => (
        <Card key={shift.id} el={"shift-" + shift.id} onTap={() => nav.go("details", { id: shift.id })}>
          <Text el={"text-" + shift.id}>{shift.name}</Text>
        </Card>
      ))}
      <Button el="full" disabled onTap={() => nav.go("details")}>Full</Button>
      <Button el="old" onTap={() => nav.go("old")}>Old</Button>
      <Button el="next" onTap={() => nav.go("next")}>Next</Button>
      <Button el="broken" onTap={() => nav.go("broken")}>Broken</Button>
    </Screen>
  );
}`;
const DETAILS = `import { Screen, Text, useNav, useShared } from "./kit";
import { shifts } from "./data";
export default function Details() {
  const { params } = useNav();
  const [name] = useShared("name", "");
  const shift = shifts.find((one) => one.id === params.id);
  return <Screen el="details" title="Details"><Text el="who">{name + " takes " + shift?.name}</Text></Screen>;
}`;
const FLOW: PreviewInput = {
  start: "list",
  screens: [
    { key: "list", title: "Shifts", source: LIST },
    { key: "details", title: "Details", source: DETAILS },
    {
      key: "broken",
      title: "Broken",
      source: `throw new Error("no"); export default function Broken() { return null; }`,
    },
  ],
  missing: { old: "removed", next: "drafting" },
  dataSource: `export const shifts: { id: string; name: string }[] = [{ id: "a", name: "Morning" }, { id: "b", name: "Evening </script> <!-- shift" }];`,
};

describe("the preview", () => {
  it("has a built kit that matches its source", async () => {
    const built = readFileSync(
      new URL("../../../supabase/functions/_shared/screens/runtime.gen.ts", import.meta.url),
      "utf8",
    );
    expect(
      built.replaceAll("\r\n", "\n") === (await runtimeFile()),
      "run bun run screens:kit",
    ).toBe(true);
  });

  it("moves between screens and keeps shared state", async () => {
    expect(screenProblems(LIST, ["list", "details", "old", "next", "broken"])).toEqual([]);
    const { page, frame, told } = await open(FLOW);
    await frame.getByLabel("Your name").fill("Dana");
    await frame.getByRole("button", { name: "Evening" }).press("Enter");
    await expect
      .poll(() => frame.locator('[data-el="who"]').innerText())
      .toBe("Dana takes Evening </script> <!-- shift");
    await frame.getByRole("button", { name: "Back" }).click();
    await expect.poll(() => frame.getByLabel("Your name").inputValue()).toBe("Dana");
    await expect
      .poll(told)
      .toEqual([{ screen: "list" }, { screen: "details" }, { screen: "list" }]);
    await page.close();
  });

  it("says why a link opens nothing, and shows a plain line for a screen with an error", async () => {
    const { page, frame, told } = await open(FLOW);
    await frame.getByRole("button", { name: "Old" }).click();
    await expect
      .poll(() => frame.getByRole("status").innerText())
      .toBe("This screen was removed from the list.");
    await frame.getByRole("button", { name: "Next" }).click();
    await expect
      .poll(() => frame.getByRole("status").innerText())
      .toBe("This screen is not drawn yet.");
    await expect.poll(told).toEqual([{ screen: "list" }]);
    await frame.getByRole("button", { name: "Broken" }).click();
    await frame.getByText("This screen has an error and cannot be shown.").waitFor();
    await frame.getByRole("button", { name: "Back" }).click();
    await frame.getByRole("heading", { name: "Shifts" }).waitFor();
    await page.close();
  });

  it("gives the part that the next tap marks, and does not press it", async () => {
    const { page, frame, told, point } = await open(FLOW);
    await expect.poll(told).toEqual([{ screen: "list" }]);
    await point(true);
    await frame.locator("[data-pointing]").waitFor();
    await frame.getByText("Morning").click();
    await eventually("the part arrives", told, (all) => all.length === 2);
    expect((await told())[1]).toEqual({ part: { screen: "list", el: "text-a" } });
    await point(false);
    await point(true);
    await frame.locator("[data-pointing]").waitFor();
    await frame.getByRole("button", { name: "Full" }).click({ force: true });
    await eventually("the second part arrives", told, (all) => all.length === 3);
    expect((await told())[2]).toEqual({ part: { screen: "list", el: "full" } });
    await frame.getByText("Morning").click();
    await frame.getByRole("heading", { name: "Details" }).waitFor();
    await page.close();
  });

  it("has targets of at least 44 pixels", async () => {
    const { page, frame } = await open(FLOW);
    await frame.getByRole("heading", { name: "Shifts" }).waitFor();
    for (const target of await frame.locator("button, input").all())
      expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.close();
  });

  it("takes messages from its own frame only", async () => {
    const { page, told } = await open(FLOW);
    await expect.poll(told).toEqual([{ screen: "list" }]);
    await page.evaluate(() => window.postMessage({ type: "screen", screen: "details" }, "*"));
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          addEventListener("message", () => done(), { once: true });
          window.postMessage({}, "*");
        }),
    );
    expect(await told()).toEqual([{ screen: "list" }]);
    await page.close();
  });
});

describe("the protection holds for", () => {
  const PORT = 18_998;
  const calls = createSocket("udp4");
  let packets = 0;
  beforeAll(async () => {
    calls.on("message", () => (packets += 1));
    await new Promise<void>((ready) => calls.bind(PORT, "127.0.0.1", ready));
  });
  afterAll(() => {
    calls.close();
  });

  const call = (from: string) =>
    `const line = new ${from}.RTCPeerConnection({ iceServers: [{ urls: "turn:127.0.0.1:${PORT}?transport=udp", username: "a", credential: "b" }] }); line.createDataChannel("a"); await line.setLocalDescription(await line.createOffer());`;
  const nested = (html: string) =>
    `const inner = document.createElement("iframe"); inner.srcdoc = '<div id="root"></div>' + ${html}; document.body.append(inner);`;

  it.each([
    ["a call", call("window"), "refused"],
    [
      "a call from a new frame",
      `const inner = document.createElement("iframe"); document.body.append(inner); ${call("inner.contentWindow")}`,
      "refused",
    ],
    [
      "a call from a nested page",
      nested(`"<script>(async () => {" + ${JSON.stringify(call("window"))} + "})()</scr" + "ipt>"`),
      "done",
    ],
    [
      "a call from a nested copy of the page script",
      `if (window.parent !== window.top) { ${call("window")} } ${nested(`document.querySelector("script").outerHTML`)}`,
      "done",
    ],
    [
      "text that ends a script",
      `const text = "</SCRIPT><b>out</b>"; if (!document.querySelector("b")) throw new Error(text);`,
      "refused",
    ],
    ["a request", `await fetch("${OUTSIDE}a");`, "refused"],
    [
      "a picture",
      `await new Promise((yes, no) => { const picture = new Image(); picture.onload = yes; picture.onerror = no; picture.src = "${OUTSIDE}a.svg"; });`,
      "refused",
    ],
    ["the platform page", `window.parent.document.title;`, "refused"],
    ["the browser storage", `window.localStorage.length;`, "refused"],
    ["moving the platform page", `window.top.location = "${OUTSIDE}top";`, "refused"],
    [
      "moving its own frame",
      `await new Promise((ready) => setTimeout(ready, 300)); window.location = "${OUTSIDE}frame";`,
      null,
    ],
  ])("%s", async (_name, body, expected) => {
    packets = 0;
    const source = `import { useEffect, useState } from "react";
import { Screen, Text } from "./kit";
export default function Case() {
  const [said, say] = useState("waiting");
  useEffect(() => { (async () => { ${body} })().then(() => say("done"), () => say("refused")); }, []);
  return <Screen el="case" title="Case"><Text el="said">{said}</Text></Screen>;
}`;
    const { page, frame, outside, told } = await open({
      start: "case",
      screens: [{ key: "case", title: "Case", source }],
      missing: {},
      dataSource: "",
    });
    await eventually("the screen opens", told, (all) => all.length > 0);
    if (expected)
      await expect.poll(() => frame.locator('[data-el="said"]').innerText()).toBe(expected);
    await page.waitForTimeout(1_000);
    expect({ outside, packets, at: page.url() }).toEqual({ outside: [], packets: 0, at: PLATFORM });
    await page.close();
  });
});
